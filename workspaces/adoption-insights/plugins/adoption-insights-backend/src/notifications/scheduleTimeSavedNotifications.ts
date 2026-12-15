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

import {
  LoggerService,
  RootConfigService,
  SchedulerService,
} from '@backstage/backend-plugin-api';
import { isTimeSavedNotificationsEnabled } from '../utils/config';
import { TimeSavedNotificationSender } from './TimeSavedNotificationSender';

export const TIME_SAVED_NOTIFICATIONS_TASK_ID =
  'adoption-insights-time-saved-notifications';

/**
 * Every hour, at 15 minutes past the hour in the backend's local time zone.
 *
 * Summary periods end at midnight UTC, but the scheduler reads cron in the
 * backend's local time zone. Running every hour makes the first run after
 * midnight UTC start within the hour in any time zone, including across
 * daylight saving changes. The other runs send nothing new, because users
 * already sent the latest period are not due, and they retry failed sends.
 * Local minute 15 is minute 15, 30, or 45 in UTC, so events from the end of a
 * period have time to be stored.
 */
export const TIME_SAVED_NOTIFICATIONS_CRON = '15 * * * *';

/**
 * Registers the hourly time-saved notification job when
 * `app.analytics.adoptionInsights.notifications.enabled` is true.
 *
 * The task uses the `global` scope, so the scheduler's database lock lets only
 * one backend instance run it at a time. It does not run at startup. Its
 * timeout stays below the hour between runs.
 */
export async function scheduleTimeSavedNotifications(options: {
  config: RootConfigService;
  scheduler: SchedulerService;
  logger: LoggerService;
  sender: Pick<TimeSavedNotificationSender, 'run'>;
}): Promise<void> {
  const { config, scheduler, logger, sender } = options;

  if (!isTimeSavedNotificationsEnabled(config)) {
    logger.info('Time-saved notifications are disabled');
    return;
  }

  await scheduler.scheduleTask({
    id: TIME_SAVED_NOTIFICATIONS_TASK_ID,
    frequency: { cron: TIME_SAVED_NOTIFICATIONS_CRON },
    timeout: { minutes: 30 },
    scope: 'global',
    fn: async signal => {
      try {
        await sender.run({ signal });
      } catch (error) {
        logger.error('Time-saved notification task failed', {
          error: error instanceof Error ? error.message : String(error),
        });
      }
    },
  });

  logger.info('Scheduled time-saved notifications', {
    taskId: TIME_SAVED_NOTIFICATIONS_TASK_ID,
    cron: TIME_SAVED_NOTIFICATIONS_CRON,
  });
}
