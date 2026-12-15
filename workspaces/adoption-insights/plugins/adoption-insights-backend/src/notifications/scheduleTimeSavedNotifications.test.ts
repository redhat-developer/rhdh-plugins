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

import { SchedulerService } from '@backstage/backend-plugin-api';
import { mockServices } from '@backstage/backend-test-utils';
import {
  scheduleTimeSavedNotifications,
  TIME_SAVED_NOTIFICATIONS_CRON,
  TIME_SAVED_NOTIFICATIONS_TASK_ID,
} from './scheduleTimeSavedNotifications';

const configWith = (enabled?: boolean) =>
  mockServices.rootConfig({
    data:
      enabled === undefined
        ? {}
        : {
            app: {
              analytics: { adoptionInsights: { notifications: { enabled } } },
            },
          },
  });

describe('scheduleTimeSavedNotifications', () => {
  const logger = mockServices.logger.mock();
  let scheduler: jest.Mocked<Pick<SchedulerService, 'scheduleTask'>>;
  let sender: { run: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();
    scheduler = { scheduleTask: jest.fn().mockResolvedValue(undefined) };
    sender = {
      run: jest
        .fn()
        .mockResolvedValue({ sent: 0, failed: 0, stoppedEarly: false }),
    };
  });

  const schedule = (enabled?: boolean) =>
    scheduleTimeSavedNotifications({
      config: configWith(enabled),
      scheduler: scheduler as unknown as SchedulerService,
      logger,
      sender,
    });

  it.each([undefined, false])(
    'does not schedule the job when enabled is %s',
    async enabled => {
      await schedule(enabled);

      expect(scheduler.scheduleTask).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(
        'Time-saved notifications are disabled',
      );
    },
  );

  it('schedules an hourly global task when enabled', async () => {
    await schedule(true);

    expect(scheduler.scheduleTask).toHaveBeenCalledTimes(1);
    expect(scheduler.scheduleTask).toHaveBeenCalledWith(
      expect.objectContaining({
        id: TIME_SAVED_NOTIFICATIONS_TASK_ID,
        frequency: { cron: TIME_SAVED_NOTIFICATIONS_CRON },
        timeout: { minutes: 30 },
        scope: 'global',
      }),
    );
    expect(TIME_SAVED_NOTIFICATIONS_CRON).toBe('15 * * * *');
  });

  it('runs the sender with the task abort signal', async () => {
    await schedule(true);
    const { fn } = scheduler.scheduleTask.mock.calls[0][0];
    const signal = new AbortController().signal;

    await fn(signal);

    expect(sender.run).toHaveBeenCalledWith({ signal });
  });

  it('logs instead of rejecting when the sender throws', async () => {
    sender.run.mockRejectedValue(new Error('boom'));
    await schedule(true);
    const { fn } = scheduler.scheduleTask.mock.calls[0][0];

    await expect(fn(new AbortController().signal)).resolves.toBeUndefined();
    expect(logger.error).toHaveBeenCalledWith(
      'Time-saved notification task failed',
      { error: 'boom' },
    );
  });
});
