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

import { LoggerService } from '@backstage/backend-plugin-api';
import { NotificationService } from '@backstage/plugin-notifications-node';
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
  /** Sends that failed. Those users are retried on the next run. */
  failed: number;
  /** True when the run stopped before every due user was processed. */
  stoppedEarly: boolean;
};

const DEFAULT_PAGE_SIZE = 100;

/**
 * After this many failed sends in a row, the notifications service is treated
 * as unavailable and the run stops, instead of logging one warning per user.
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
 * `run()` never rejects. Failures are logged, and users who were not sent a
 * summary stay due and are picked up by a later run.
 */
export class TimeSavedNotificationSender {
  private readonly store: Pick<
    TimeSavedNotificationStore,
    'listDueTotals' | 'markSent'
  >;
  private readonly notifications: NotificationService;
  private readonly logger: LoggerService;
  private readonly pageSize: number;

  constructor(options: {
    store: Pick<TimeSavedNotificationStore, 'listDueTotals' | 'markSent'>;
    notifications: NotificationService;
    logger: LoggerService;
    pageSize?: number;
  }) {
    this.store = options.store;
    this.notifications = options.notifications;
    this.logger = options.logger;
    this.pageSize = options.pageSize ?? DEFAULT_PAGE_SIZE;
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

    this.logger.info('Time-saved notification run finished', {
      ...state.result,
    });
    return state.result;
  }

  private async processFrequency(
    frequency: TimeSavedFrequency,
    period: SummaryPeriod,
    state: RunState,
  ): Promise<void> {
    let afterUserRef: string | undefined;

    for (;;) {
      this.throwIfAborted(state.signal);

      let page: UserTimeSavedTotal[];
      try {
        page = await this.store.listDueTotals({
          frequency,
          period,
          afterUserRef,
          limit: this.pageSize,
        });
      } catch (error) {
        // Skip this frequency; its users stay due for the next run.
        this.logger.error('Failed to read time-saved totals', {
          frequency,
          error: errorMessage(error),
        });
        return;
      }

      for (const user of page) {
        this.throwIfAborted(state.signal);
        await this.sendSummary(frequency, period, user, state);
      }

      if (page.length < this.pageSize) {
        return;
      }
      afterUserRef = page[page.length - 1].userRef;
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
      await this.notifications.send({
        recipients: { type: 'entity', entityRef: user.userRef },
        payload,
      });
    } catch (error) {
      state.result.failed++;
      state.consecutiveFailures++;
      this.logger.warn('Failed to send time-saved notification', {
        userRef: user.userRef,
        frequency,
        error: errorMessage(error),
      });
      if (state.consecutiveFailures >= MAX_CONSECUTIVE_SEND_FAILURES) {
        this.logger.error(
          `Stopping the time-saved notification run after ${state.consecutiveFailures} failed sends in a row; the notifications service appears to be unavailable. Remaining users stay due.`,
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
      // The user stays due. The next run sends the same scope, which updates
      // this notification instead of creating a second one.
      this.logger.error(
        'Sent a time-saved notification but failed to record it',
        { userRef: user.userRef, frequency, error: errorMessage(error) },
      );
    }
  }

  private throwIfAborted(signal?: AbortSignal): void {
    if (signal?.aborted) {
      this.logger.warn(
        'Time-saved notification run was aborted; remaining users stay due',
      );
      throw new RunStopped();
    }
  }
}
