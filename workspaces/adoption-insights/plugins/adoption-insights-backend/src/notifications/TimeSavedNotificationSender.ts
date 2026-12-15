/*
 * Copyright Red Hat, Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { setTimeout as sleep } from 'node:timers/promises';
import { LoggerService } from '@backstage/backend-plugin-api';
import {
  NotificationSendOptions,
  NotificationService,
} from '@backstage/plugin-notifications-node';
import { TimeSavedNotificationStore } from '../database/TimeSavedNotificationStore';
import {
  SummaryPeriod,
  TIME_SAVED_FREQUENCIES,
  TimeSavedFrequency,
  UserTimeSavedTotal,
} from '../types/notification';
import { buildTimeSavedNotification } from './buildTimeSavedNotification';
import { getSummaryPeriod } from './summaryPeriods';

/** Outcome of one run of the time-saved notification job. */
export type TimeSavedNotificationRunResult = {
  /** Notifications accepted by the notifications service. */
  sent: number;
  /** Sends that still failed after every retry. Those users stay due. */
  failed: number;
  /** True when the run stopped before every due user was processed. */
  stoppedEarly: boolean;
};

/**
 * Waits before each retry of a failed send: three retries over about 20
 * seconds, enough to ride out a short restart of the notifications backend.
 * A retry sends the same scope, so if an earlier attempt reached the backend
 * after all, the retry updates that notification instead of adding a second.
 */
export const DEFAULT_SEND_RETRY_DELAYS_MS: readonly number[] = [
  1_000, 5_000, 15_000,
];

/**
 * After this many users in a row whose send still failed after every retry,
 * the notifications service is treated as unavailable and the run stops,
 * instead of logging one warning per user.
 */
export const MAX_CONSECUTIVE_SEND_FAILURES = 3;

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** Thrown internally to end a run early; never escapes `run()`. */
class RunStopped extends Error {}

type RunState = {
  result: TimeSavedNotificationRunResult;
  consecutiveFailures: number;
  signal?: AbortSignal;
};

/**
 * Sends every user with estimated time saved in the latest finished daily,
 * weekly, and monthly period one in-app notification per period. The
 * notifications backend drops the ones a user has turned off in their
 * notification settings.
 *
 * `run()` never rejects. A failed send is retried a few times with a backoff
 * and then logged. Users who were not sent a summary stay due, so later runs
 * retry them while their period is still the latest finished one. The job
 * runs every hour, so a failed daily summary gets retried until the UTC day
 * ends.
 */
export class TimeSavedNotificationSender {
  private readonly store: Pick<
    TimeSavedNotificationStore,
    'listDueTotals' | 'markSent'
  >;
  private readonly notifications: NotificationService;
  private readonly logger: LoggerService;
  private readonly retryDelaysMs: readonly number[];

  constructor(options: {
    store: Pick<TimeSavedNotificationStore, 'listDueTotals' | 'markSent'>;
    notifications: NotificationService;
    logger: LoggerService;
    /** Waits before each retry of a failed send; its length is the retry count. */
    retryDelaysMs?: readonly number[];
  }) {
    this.store = options.store;
    this.notifications = options.notifications;
    this.logger = options.logger;
    this.retryDelaysMs = options.retryDelaysMs ?? DEFAULT_SEND_RETRY_DELAYS_MS;
  }

  async run(
    options: { now?: Date; signal?: AbortSignal } = {},
  ): Promise<TimeSavedNotificationRunResult> {
    // Periods are fixed once per run, so a run that crosses midnight still
    // works on one consistent set of periods.
    const now = options.now ?? new Date();
    const state: RunState = {
      result: { sent: 0, failed: 0, stoppedEarly: false },
      consecutiveFailures: 0,
      signal: options.signal,
    };

    try {
      for (const frequency of TIME_SAVED_FREQUENCIES) {
        await this.processFrequency(
          frequency,
          getSummaryPeriod(frequency, now),
          state,
        );
      }
    } catch (error) {
      state.result.stoppedEarly = true;
      if (!(error instanceof RunStopped)) {
        this.logger.error('Time-saved notification run failed', {
          error: errorMessage(error),
        });
      }
    }

    // Most hourly runs find nobody due, so only runs that did something are
    // logged at info level.
    const { sent, failed, stoppedEarly } = state.result;
    if (sent > 0 || failed > 0 || stoppedEarly) {
      this.logger.info('Time-saved notification run finished', {
        ...state.result,
      });
    } else {
      this.logger.debug('Time-saved notification run finished', {
        ...state.result,
      });
    }
    return state.result;
  }

  private async processFrequency(
    frequency: TimeSavedFrequency,
    period: SummaryPeriod,
    state: RunState,
  ): Promise<void> {
    this.throwIfAborted(state.signal);

    let users: UserTimeSavedTotal[];
    try {
      users = await this.store.listDueTotals({ frequency, period });
    } catch (error) {
      // Skip this frequency; its users stay due.
      this.logger.error('Failed to read time-saved totals', {
        frequency,
        error: errorMessage(error),
      });
      return;
    }

    for (const user of users) {
      this.throwIfAborted(state.signal);
      await this.sendSummary(frequency, period, user, state);
    }
  }

  private async sendSummary(
    frequency: TimeSavedFrequency,
    period: SummaryPeriod,
    user: UserTimeSavedTotal,
    state: RunState,
  ): Promise<void> {
    const payload = buildTimeSavedNotification({
      frequency,
      period,
      runs: user.runs,
      minutes: user.minutes,
    });
    if (!payload) {
      // The query already leaves out totals under one minute.
      return;
    }

    try {
      await this.sendWithRetries(
        { recipients: { type: 'entity', entityRef: user.userRef }, payload },
        { userRef: user.userRef, frequency },
        state.signal,
      );
    } catch (error) {
      if (error instanceof RunStopped) {
        throw error;
      }
      state.result.failed++;
      state.consecutiveFailures++;
      this.logger.warn('Failed to send time-saved notification', {
        userRef: user.userRef,
        frequency,
        error: errorMessage(error),
      });
      if (state.consecutiveFailures >= MAX_CONSECUTIVE_SEND_FAILURES) {
        this.logger.error(
          `Stopping the time-saved notification run after ${state.consecutiveFailures} failed sends in a row; the notifications service appears to be unavailable. Unsent summaries are retried on later runs while their period is still the latest finished one.`,
        );
        throw new RunStopped();
      }
      return;
    }

    state.consecutiveFailures = 0;
    state.result.sent++;

    try {
      await this.store.markSent({
        userRef: user.userRef,
        frequency,
        periodEnd: period.end,
        sentAt: new Date().toISOString(),
      });
    } catch (error) {
      // The user stays due, so a later run in the same period sends the same
      // scope again. That updates this notification instead of creating a
      // second one, but marks it as unread again.
      this.logger.error(
        'Sent a time-saved notification but failed to record it',
        { userRef: user.userRef, frequency, error: errorMessage(error) },
      );
    }
  }

  /**
   * Sends the notification, retrying once after each delay in
   * `retryDelaysMs`. Rejects with the last error when the retries run out,
   * or with `RunStopped` when the run is aborted during a wait.
   */
  private async sendWithRetries(
    options: NotificationSendOptions,
    logContext: { userRef: string; frequency: TimeSavedFrequency },
    signal?: AbortSignal,
  ): Promise<void> {
    for (let attempt = 0; ; attempt++) {
      try {
        await this.notifications.send(options);
        return;
      } catch (error) {
        const delayMs = this.retryDelaysMs[attempt];
        if (delayMs === undefined) {
          throw error;
        }
        this.logger.debug('Retrying time-saved notification send', {
          ...logContext,
          attempt: attempt + 1,
          delayMs,
          error: errorMessage(error),
        });
        await this.waitBeforeRetry(delayMs, signal);
      }
    }
  }

  private async waitBeforeRetry(
    delayMs: number,
    signal?: AbortSignal,
  ): Promise<void> {
    try {
      await sleep(delayMs, undefined, { signal });
    } catch {
      // The wait only rejects when the run is aborted, handled just below.
    }
    this.throwIfAborted(signal);
  }

  private throwIfAborted(signal?: AbortSignal): void {
    if (signal?.aborted) {
      this.logger.warn(
        'Time-saved notification run was aborted before every due user was processed',
      );
      throw new RunStopped();
    }
  }
}
