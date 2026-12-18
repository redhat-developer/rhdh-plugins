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
import { errorLogFields } from '../utils/errors';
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
 * Sends to this many users at a time. Each send is an HTTP call to the
 * notifications backend, so a large run spends most of its time waiting on
 * them. A few at a time shortens it by about that factor without flooding the
 * notifications backend.
 */
export const DEFAULT_SEND_CONCURRENCY = 5;

/**
 * After this many users whose send still failed after every retry, with no
 * successful send in between, the notifications service is treated as
 * unavailable and the run stops, instead of logging one warning per user.
 */
export const MAX_CONSECUTIVE_SEND_FAILURES = 3;

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

type RunState = {
  result: TimeSavedNotificationRunResult;
  consecutiveFailures: number;
  /**
   * Set when the run stops early, after too many failed sends or an abort.
   * No worker starts another send and no further frequency is processed.
   */
  stopped: boolean;
  signal?: AbortSignal;
};

/** How one send ended, after any retries. */
type SendOutcome =
  | { status: 'sent' }
  | { status: 'failed'; error: unknown }
  | { status: 'aborted' };

/**
 * Sends every user with estimated time saved in the latest finished daily,
 * weekly, and monthly period one in-app notification per period. The
 * notifications backend drops the ones a user has turned off in their
 * notification settings.
 *
 * Frequencies are processed one after another, and within a frequency up to
 * `concurrency` users are sent to at a time.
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
  private readonly concurrency: number;

  constructor(options: {
    store: Pick<TimeSavedNotificationStore, 'listDueTotals' | 'markSent'>;
    notifications: NotificationService;
    logger: LoggerService;
    /** Waits before each retry of a failed send; its length is the retry count. */
    retryDelaysMs?: readonly number[];
    /** Users sent to at a time. */
    concurrency?: number;
  }) {
    this.store = options.store;
    this.notifications = options.notifications;
    this.logger = options.logger;
    this.retryDelaysMs = options.retryDelaysMs ?? DEFAULT_SEND_RETRY_DELAYS_MS;
    this.concurrency = Math.max(
      1,
      options.concurrency ?? DEFAULT_SEND_CONCURRENCY,
    );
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
      stopped: false,
      signal: options.signal,
    };

    try {
      for (const frequency of TIME_SAVED_FREQUENCIES) {
        if (state.stopped) {
          break;
        }
        await this.processFrequency(
          frequency,
          getSummaryPeriod(frequency, now),
          state,
        );
      }
    } catch (error) {
      // Only an unexpected error gets here; failed sends and aborts stop the
      // run through `state.stopped`.
      state.stopped = true;
      this.logger.error(
        'Time-saved notification run failed',
        errorLogFields(error),
      );
    }
    state.result.stoppedEarly = state.stopped;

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
    if (this.stopIfAborted(state)) {
      return;
    }

    let users: UserTimeSavedTotal[];
    try {
      users = await this.store.listDueTotals({ frequency, period });
    } catch (error) {
      // Skip this frequency; its users stay due.
      this.logger.error('Failed to read time-saved totals', {
        frequency,
        ...errorLogFields(error),
      });
      return;
    }

    // Each worker takes the next due user until none are left or the run
    // stops. Sends already in flight when the run stops still finish and are
    // counted.
    let next = 0;
    const sendToRemainingUsers = async () => {
      try {
        while (!state.stopped && next < users.length) {
          if (this.stopIfAborted(state)) {
            return;
          }
          await this.sendSummary(frequency, period, users[next++], state);
        }
      } catch (error) {
        // An unexpected error stops the other workers too.
        state.stopped = true;
        throw error;
      }
    };
    const workers = Array.from(
      { length: Math.min(this.concurrency, users.length) },
      sendToRemainingUsers,
    );

    // Wait for every worker, so no send is still running when `run()` returns.
    const results = await Promise.allSettled(workers);
    const rejected = results.find(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );
    if (rejected) {
      throw rejected.reason;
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

    const outcome = await this.sendWithRetries(
      { recipients: { type: 'entity', entityRef: user.userRef }, payload },
      { userRef: user.userRef, frequency },
      state,
    );
    if (outcome.status === 'aborted') {
      // Not sent and not a failure; the user stays due.
      return;
    }
    if (outcome.status === 'failed') {
      state.result.failed++;
      state.consecutiveFailures++;
      this.logger.warn('Failed to send time-saved notification', {
        userRef: user.userRef,
        frequency,
        error: errorMessage(outcome.error),
      });
      if (
        state.consecutiveFailures >= MAX_CONSECUTIVE_SEND_FAILURES &&
        !state.stopped
      ) {
        state.stopped = true;
        this.logger.error(
          `Stopping the time-saved notification run after ${state.consecutiveFailures} failed sends in a row; the notifications service appears to be unavailable. Unsent summaries are retried on later runs while their period is still the latest finished one.`,
        );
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
        { userRef: user.userRef, frequency, ...errorLogFields(error) },
      );
    }
  }

  /**
   * Sends the notification, retrying once after each delay in
   * `retryDelaysMs`. Returns `failed` with the last error when the retries
   * run out, or `aborted` when the run is aborted during a wait.
   */
  private async sendWithRetries(
    options: NotificationSendOptions,
    logContext: { userRef: string; frequency: TimeSavedFrequency },
    state: RunState,
  ): Promise<SendOutcome> {
    for (let attempt = 0; ; attempt++) {
      try {
        await this.notifications.send(options);
        return { status: 'sent' };
      } catch (error) {
        const delayMs = this.retryDelaysMs[attempt];
        if (delayMs === undefined) {
          return { status: 'failed', error };
        }
        this.logger.debug('Retrying time-saved notification send', {
          ...logContext,
          attempt: attempt + 1,
          delayMs,
          error: errorMessage(error),
        });
        await this.waitBeforeRetry(delayMs, state.signal);
        if (this.stopIfAborted(state)) {
          return { status: 'aborted' };
        }
      }
    }
  }

  /** Waits before a retry, or less when the run is aborted. */
  private async waitBeforeRetry(
    delayMs: number,
    signal?: AbortSignal,
  ): Promise<void> {
    try {
      await sleep(delayMs, undefined, { signal });
    } catch {
      // Rejects only when aborted, which the caller checks next.
    }
  }

  /**
   * Stops the run when its task was aborted, logging that once. Returns true
   * when the run is aborted.
   */
  private stopIfAborted(state: RunState): boolean {
    if (!state.signal?.aborted) {
      return false;
    }
    if (!state.stopped) {
      state.stopped = true;
      this.logger.warn(
        'Time-saved notification run was aborted before every due user was processed',
      );
    }
    return true;
  }
}
