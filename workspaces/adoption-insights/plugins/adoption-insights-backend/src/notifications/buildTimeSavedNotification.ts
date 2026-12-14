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

import { NotificationSendOptions } from '@backstage/plugin-notifications-node';
import { SummaryPeriod, TimeSavedFrequency } from '../types/notification';
import { formatEstimatedTimeSaved } from './formatTimeSaved';

/**
 * Notification topic of each summary frequency. Users turn the topics on or
 * off in the built-in notification settings, and administrators reference
 * them in `notifications.defaultSettings` and email filters, so treat these
 * IDs as public behavior. The settings page derives its labels from them, for
 * example "Daily time saved summary".
 */
export const TIME_SAVED_TOPICS: Record<TimeSavedFrequency, string> = {
  daily: 'daily-time-saved-summary',
  weekly: 'weekly-time-saved-summary',
  monthly: 'monthly-time-saved-summary',
};

type TimeSavedNotificationPayload = NotificationSendOptions['payload'];

const WORDING: Record<TimeSavedFrequency, { title: string; period: string }> = {
  daily: { title: 'Your daily time-saved summary', period: 'yesterday' },
  weekly: { title: 'Your weekly time-saved summary', period: 'last week' },
  monthly: { title: 'Your monthly time-saved summary', period: 'last month' },
};

/**
 * Builds the notification scope for one summary period. The notifications
 * backend updates an existing notification with the same scope and origin
 * instead of creating a new one, so sending again for the same period updates
 * the notification the user already has.
 */
export function buildSummaryScope(
  frequency: TimeSavedFrequency,
  period: SummaryPeriod,
): string {
  return `adoption-insights:time-saved:${frequency}:${period.start.slice(
    0,
    10,
  )}`;
}

/**
 * Builds the in-app notification for one user's summary period, or returns
 * `undefined` when the estimated time saved rounds to less than one minute.
 */
export function buildTimeSavedNotification(options: {
  frequency: TimeSavedFrequency;
  period: SummaryPeriod;
  runs: number;
  minutes: number;
}): TimeSavedNotificationPayload | undefined {
  const { frequency, period, runs, minutes } = options;
  const duration = formatEstimatedTimeSaved(minutes);
  if (duration === undefined) {
    return undefined;
  }

  const { title, period: periodWord } = WORDING[frequency];
  const actions = `${runs} self-service action${runs === 1 ? '' : 's'}`;

  return {
    title,
    description: `You completed ${actions} ${periodWord}, saving an estimated ${duration} of time.`,
    severity: 'low',
    topic: TIME_SAVED_TOPICS[frequency],
    scope: buildSummaryScope(frequency, period),
    metadata: {
      frequency,
      periodStart: period.start,
      periodEnd: period.end,
      runs,
      minutes: Math.round(minutes),
    },
  };
}
