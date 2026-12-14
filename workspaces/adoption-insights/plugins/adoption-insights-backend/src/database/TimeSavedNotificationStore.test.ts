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

import { resolvePackagePath } from '@backstage/backend-plugin-api';
import { TestDatabases } from '@backstage/backend-test-utils';
import type { Knex } from 'knex';
import { createPartition } from './partition';
import { TimeSavedNotificationStore } from './TimeSavedNotificationStore';

// Postgres TestDatabases spin up a container, which can exceed the default 5s.
jest.setTimeout(60_000);

const DAY = {
  start: '2026-12-08T00:00:00.000Z',
  end: '2026-12-09T00:00:00.000Z',
};

const row = (fields: {
  userRef: string;
  at: string;
  value: string | null;
  pluginId?: string;
  action?: string;
  subject?: string;
}) => ({
  action: fields.action ?? 'create',
  subject: fields.subject ?? 'Task has been created',
  plugin_id: fields.pluginId ?? 'scaffolder',
  user_ref: fields.userRef,
  attributes: JSON.stringify({}),
  context: JSON.stringify({ entityRef: 'template:default/example' }),
  value: fields.value,
  created_at: fields.at,
});

const SEED = [
  // alice: two estimated runs and one run without an estimate.
  row({
    userRef: 'user:default/alice',
    at: '2026-12-08T09:00:00.000Z',
    value: '10',
  }),
  row({
    userRef: 'user:default/alice',
    at: '2026-12-08T15:00:00.000Z',
    value: '20',
  }),
  row({
    userRef: 'user:default/alice',
    at: '2026-12-08T16:00:00.000Z',
    value: null,
  }),
  // The end of the period is exclusive.
  row({
    userRef: 'user:default/alice',
    at: '2026-12-09T00:00:00.000Z',
    value: '100',
  }),
  // bob: the start of the period is inclusive, and 0.5 rounds to a minute.
  row({
    userRef: 'user:default/bob',
    at: '2026-12-08T00:00:00.000Z',
    value: '0.5',
  }),
  // carol: rounds to zero minutes.
  row({
    userRef: 'user:default/carol',
    at: '2026-12-08T12:00:00.000Z',
    value: '0.4',
  }),
  // dave: only events that are not Scaffolder task creations.
  row({
    userRef: 'user:default/dave',
    at: '2026-12-08T12:00:00.000Z',
    value: '50',
    action: 'click',
    subject: 'Create',
  }),
  row({
    userRef: 'user:default/dave',
    at: '2026-12-08T12:00:00.000Z',
    value: '50',
    pluginId: 'catalog',
  }),
  // erin: outside the period.
  row({
    userRef: 'user:default/erin',
    at: '2026-12-07T23:59:59.999Z',
    value: '50',
  }),
  // Not a user entity ref, so it cannot receive a notification.
  row({
    userRef: 'group:default/team',
    at: '2026-12-08T12:00:00.000Z',
    value: '50',
  }),
];

describe('TimeSavedNotificationStore', () => {
  const databases = TestDatabases.create({ ids: ['POSTGRES_15', 'SQLITE_3'] });

  describe.each(databases.eachSupportedId())('%s', databaseId => {
    let knex: Knex;
    let store: TimeSavedNotificationStore;

    beforeAll(async () => {
      knex = await databases.init(databaseId);
      await knex.migrate.latest({
        directory: resolvePackagePath(
          '@red-hat-developer-hub/backstage-plugin-adoption-insights-backend',
          'migrations',
        ),
      });
      if (knex.client.config.client === 'pg') {
        await createPartition(knex, 2026, 12);
      }
      await knex('events').insert(SEED);
      store = new TimeSavedNotificationStore(knex);
    });

    beforeEach(async () => {
      await knex('time_saved_notifications').delete();
    });

    it('returns per-user totals for the period, ordered by user', async () => {
      await expect(
        store.listDueTotals({ frequency: 'daily', period: DAY, limit: 100 }),
      ).resolves.toEqual([
        { userRef: 'user:default/alice', runs: 3, minutes: 30 },
        { userRef: 'user:default/bob', runs: 1, minutes: 0.5 },
      ]);
    });

    it('pages with afterUserRef and limit', async () => {
      const first = await store.listDueTotals({
        frequency: 'daily',
        period: DAY,
        limit: 1,
      });
      const second = await store.listDueTotals({
        frequency: 'daily',
        period: DAY,
        afterUserRef: first[0].userRef,
        limit: 1,
      });
      const third = await store.listDueTotals({
        frequency: 'daily',
        period: DAY,
        afterUserRef: second[0].userRef,
        limit: 1,
      });

      expect(first.map(u => u.userRef)).toEqual(['user:default/alice']);
      expect(second.map(u => u.userRef)).toEqual(['user:default/bob']);
      expect(third).toEqual([]);
    });

    it('leaves out users already sent this period for the same frequency only', async () => {
      await store.markSent({
        userRef: 'user:default/alice',
        frequency: 'daily',
        periodEnd: DAY.end,
        sentAt: '2026-12-09T01:00:00.000Z',
      });

      const daily = await store.listDueTotals({
        frequency: 'daily',
        period: DAY,
        limit: 100,
      });
      const weekly = await store.listDueTotals({
        frequency: 'weekly',
        period: DAY,
        limit: 100,
      });

      expect(daily.map(u => u.userRef)).toEqual(['user:default/bob']);
      expect(weekly.map(u => u.userRef)).toEqual([
        'user:default/alice',
        'user:default/bob',
      ]);
    });

    it('keeps users due when they were last sent an earlier period', async () => {
      await store.markSent({
        userRef: 'user:default/alice',
        frequency: 'daily',
        periodEnd: '2026-12-08T00:00:00.000Z',
        sentAt: '2026-12-08T01:00:00.000Z',
      });

      const daily = await store.listDueTotals({
        frequency: 'daily',
        period: DAY,
        limit: 100,
      });

      expect(daily.map(u => u.userRef)).toEqual([
        'user:default/alice',
        'user:default/bob',
      ]);
    });

    it('keeps one row per user and frequency', async () => {
      await store.markSent({
        userRef: 'user:default/alice',
        frequency: 'daily',
        periodEnd: '2026-12-08T00:00:00.000Z',
        sentAt: '2026-12-08T01:00:00.000Z',
      });
      await store.markSent({
        userRef: 'user:default/alice',
        frequency: 'daily',
        periodEnd: DAY.end,
        sentAt: '2026-12-09T01:00:00.000Z',
      });

      const [{ count }] = await knex('time_saved_notifications').count({
        count: '*',
      });
      expect(Number(count)).toBe(1);
      const daily = await store.listDueTotals({
        frequency: 'daily',
        period: DAY,
        limit: 100,
      });
      expect(daily.map(u => u.userRef)).toEqual(['user:default/bob']);
    });
  });
});
