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
  mockServices,
  startTestBackend,
  TestDatabases,
} from '@backstage/backend-test-utils';
import {
  createServiceFactory,
  SchedulerServiceTaskScheduleDefinition,
  SchedulerServiceTaskInvocationDefinition,
} from '@backstage/backend-plugin-api';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import { notificationService } from '@backstage/plugin-notifications-node';
import { adoptionInsightsPlugin } from './plugin';
import { TIME_SAVED_NOTIFICATIONS_TASK_ID } from './notifications/scheduleTimeSavedNotifications';
import request from 'supertest';

// TEMPLATE NOTE:
// Plugin tests are integration tests for your plugin, ensuring that all pieces
// work together end-to-end. You can still mock injected backend services
// however, just like anyone who installs your plugin might replace the
// services with their own implementations.
describe('plugin', () => {
  const timezone = new Intl.DateTimeFormat().resolvedOptions().timeZone;

  // eslint-disable-next-line jest/expect-expect
  it('should throw Bad request when query params are not passed', async () => {
    const { server } = await startTestBackend({
      features: [
        adoptionInsightsPlugin,
        catalogServiceMock.factory({ entities: [] }),
      ],
    });

    await request(server)
      .get(`/api/adoption-insights/events?timezone=${timezone}`)
      .expect(400, {
        message: 'Invalid query',
        errors: {
          start_date: [
            'start_date is required. Use YYYY-MM-DD (e.g., 2025-03-02)',
          ],
          end_date: ['end_date is required. Use YYYY-MM-DD (e.g., 2025-03-02)'],
          type: [
            'Invalid type. Allowed values: total_users,active_users,time_saved,top_plugins,top_templates,top_techdocs,top_searches,top_catalog_entities',
          ],
        },
      });
  });

  // eslint-disable-next-line jest/expect-expect
  it('should return the data for valid query', async () => {
    const BASE_CONFIG = {
      app: {
        baseUrl: 'https://my-backstage-app.example.com',
      },
      backend: {
        baseUrl: 'http://localhost:7007',
        database: {
          client: 'better-sqlite3',
          connection: ':memory:',
        },
      },
    };
    const { server } = await startTestBackend({
      features: [
        adoptionInsightsPlugin,
        catalogServiceMock.factory({ entities: [] }),
        mockServices.rootConfig.factory({
          data: { ...BASE_CONFIG },
        }),
      ],
    });
    await request(server)
      .get(
        `/api/adoption-insights/events?type=active_users&start_date=1990-03-02&end_date=1990-03-04&timezone=${timezone}`,
      )
      .expect(200, { grouping: 'daily', data: [] });
  });
});

describe('time-saved notifications', () => {
  type ScheduledTask = SchedulerServiceTaskScheduleDefinition &
    SchedulerServiceTaskInvocationDefinition;

  const databases = TestDatabases.create({ ids: ['SQLITE_3'] });

  const startWithNotifications = async (options: {
    enabled: boolean;
    send: jest.Mock;
    scheduleTask?: jest.Mock;
  }) => {
    const knex = await databases.init('SQLITE_3');
    const scheduleTask =
      options.scheduleTask ?? jest.fn().mockResolvedValue(undefined);
    const { server } = await startTestBackend({
      features: [
        adoptionInsightsPlugin,
        catalogServiceMock.factory({ entities: [] }),
        mockServices.database.factory({ knex }),
        mockServices.scheduler.mock({ scheduleTask }).factory,
        mockServices.rootConfig.factory({
          data: {
            app: {
              analytics: {
                adoptionInsights: {
                  notifications: { enabled: options.enabled },
                },
              },
            },
          },
        }),
        createServiceFactory({
          service: notificationService,
          deps: {},
          factory: () => ({ send: options.send }),
        }),
      ],
    });
    return { server, knex, scheduleTask };
  };

  const scheduledTask = (scheduleTask: jest.Mock): ScheduledTask | undefined =>
    scheduleTask.mock.calls
      .map(([task]) => task as ScheduledTask)
      .find(task => task.id === TIME_SAVED_NOTIFICATIONS_TASK_ID);

  it('does not schedule the job by default', async () => {
    const { server, scheduleTask } = await startWithNotifications({
      enabled: false,
      send: jest.fn(),
    });

    expect(scheduledTask(scheduleTask)).toBeUndefined();
    await request(server).get('/api/adoption-insights/health').expect(200);
  });

  it('sends a summary for yesterday and records it when enabled', async () => {
    const send = jest.fn().mockResolvedValue(undefined);
    const { knex, scheduleTask } = await startWithNotifications({
      enabled: true,
      send,
    });
    // Always inside the previous UTC day.
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await knex('events').insert({
      action: 'create',
      subject: 'Task has been created',
      plugin_id: 'scaffolder',
      user_ref: 'user:default/alice',
      attributes: JSON.stringify({}),
      context: JSON.stringify({ entityRef: 'template:default/example' }),
      value: '45',
      created_at: yesterday.toISOString(),
    });
    // Formatted independently of the code under test, e.g. "8 December 2026".
    const day = new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(yesterday);

    const task = scheduledTask(scheduleTask);
    expect(task).toMatchObject({ scope: 'global' });
    await task!.fn(new AbortController().signal);

    expect(send).toHaveBeenCalledWith({
      recipients: { type: 'entity', entityRef: 'user:default/alice' },
      payload: expect.objectContaining({
        topic: 'daily-time-saved-summary',
        description: `You completed 1 self-service action on ${day}, saving an estimated 45 minutes of time.`,
      }),
    });
    const rows = await knex('time_saved_notifications').where({
      user_ref: 'user:default/alice',
      frequency: 'daily',
    });
    expect(rows).toHaveLength(1);
  });

  it('keeps serving requests when the notifications service is down', async () => {
    // Abort on the first failure, as the scheduler's timeout would, so the
    // test does not wait out the retry backoff.
    const controller = new AbortController();
    const send = jest.fn().mockImplementation(async () => {
      controller.abort();
      throw new Error('unavailable');
    });
    const { server, knex, scheduleTask } = await startWithNotifications({
      enabled: true,
      send,
    });
    await knex('events').insert({
      action: 'create',
      subject: 'Task has been created',
      plugin_id: 'scaffolder',
      user_ref: 'user:default/alice',
      attributes: JSON.stringify({}),
      context: JSON.stringify({}),
      value: '45',
      created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    });

    await expect(
      scheduledTask(scheduleTask)!.fn(controller.signal),
    ).resolves.toBeUndefined();

    expect(send).toHaveBeenCalled();
    expect(await knex('time_saved_notifications')).toEqual([]);
    await request(server).get('/api/adoption-insights/health').expect(200);
  });

  it('starts even when scheduling the job fails', async () => {
    const scheduleTask = jest.fn().mockRejectedValue(new Error('no scheduler'));
    const { server } = await startWithNotifications({
      enabled: true,
      send: jest.fn(),
      scheduleTask,
    });

    // The plugin tried to schedule the job, and serves requests anyway.
    expect(scheduledTask(scheduleTask)).toBeDefined();
    const response = await request(server).get('/api/adoption-insights/health');
    expect(response.status).toBe(200);
  });
});
