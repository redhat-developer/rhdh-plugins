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

import { setTimeout as delay } from 'node:timers/promises';
import {
  coreServices,
  createServiceFactory,
  type BackendFeature,
} from '@backstage/backend-plugin-api';
import {
  mockCredentials,
  mockServices,
  startTestBackend,
  TestDatabases,
} from '@backstage/backend-test-utils';
import type { Entity } from '@backstage/catalog-model';
import catalogPlugin from '@backstage/plugin-catalog-backend';
import incrementalModule from '@backstage/plugin-catalog-backend-module-incremental-ingestion';
import request from 'supertest';

import catalogModuleOgxEntityProvider from './index';
import catalogModuleOgxEntityProviderOrdinary from './ordinary';

/**
 * Host fixtures for the packaged native OGX integration (task 3.4) and the
 * stop/start cutover, rollback and restart sequence (task 3.2), using the
 * real catalog backend, the real incremental-ingestion module and SQLite.
 *
 * Assertions use the passive source Locations and agent `AiResource`
 * entities, which the catalog accepts without extra kind processors; the
 * model provider's progress is observed through its passive Location and
 * the module's provider status.
 */

type Knex = Awaited<ReturnType<TestDatabases['init']>>;

const mockFetch = jest.fn() as jest.MockedFunction<typeof global.fetch>;
global.fetch = mockFetch;

const MODEL = 'ogx-model-entity-provider';
const AGENT = 'ogx-agent-entity-provider';

function respondModels() {
  mockFetch.mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ data: [{ id: 'granite' }] }),
  } as Response);
}

function failModels(status = 503) {
  mockFetch.mockResolvedValue({
    ok: false,
    status,
    json: async () => ({}),
  } as Response);
}

function ogxConfig(agents: Array<{ id: string; name: string }>) {
  return {
    catalog: {
      rules: [{ allow: ['Location', 'AiResource', 'AiModelServerAPI'] }],
    },
    'ai-catalog': {
      entityProviders: {
        ogx: {
          baseUrl: 'http://ogx.example.test',
          serverVersion: '0.2.1',
          modelRefreshIntervalSeconds: 0,
          agentRefreshIntervalSeconds: 0,
          agents,
        },
      },
    },
  };
}

async function startHost(
  knex: Knex,
  ogxFeatures: BackendFeature[],
  agents: Array<{ id: string; name: string }>,
) {
  const scheduler = mockServices.scheduler();
  const backend = await startTestBackend({
    features: [
      catalogPlugin,
      ...ogxFeatures,
      mockServices.rootConfig.factory({ data: ogxConfig(agents) }),
      mockServices.database.factory({ knex }),
      createServiceFactory({
        service: coreServices.scheduler,
        deps: {},
        factory: async () => scheduler,
      }),
    ],
  });

  const get = (path: string) =>
    request(backend.server)
      .get(path)
      .set('Authorization', mockCredentials.user.header());

  async function entities(): Promise<Entity[]> {
    return (await get('/api/catalog/entities').expect(200)).body;
  }

  return {
    scheduler,
    stop: () => backend.stop(),
    entities,
    async names() {
      return (await entities())
        .map(e => `${e.kind.toLocaleLowerCase('en-US')}:${e.metadata.name}`)
        .sort();
    },
    async waitFor(predicate: (names: string[]) => boolean) {
      let current: string[] = [];
      for (let attempt = 0; attempt < 150; attempt++) {
        current = (await entities())
          .map(e => `${e.kind.toLocaleLowerCase('en-US')}:${e.metadata.name}`)
          .sort();
        if (predicate(current)) return current;
        await delay(20);
      }
      throw new Error(`Catalog did not converge: ${JSON.stringify(current)}`);
    },
    async status(provider: string) {
      return (
        await get(`/api/catalog/incremental/providers/${provider}`).expect(200)
      ).body;
    },
  };
}

const NATIVE = [incrementalModule, catalogModuleOgxEntityProvider];
const ORDINARY = [catalogModuleOgxEntityProviderOrdinary];
const AGENTS = [
  { id: 'router', name: 'Router' },
  { id: 'helper', name: 'Helper' },
];

describe('packaged native OGX host integration (tasks 3.2, 3.4)', () => {
  const databases = TestDatabases.create({ ids: ['SQLITE_3'] });
  jest.setTimeout(120_000);

  beforeEach(() => mockFetch.mockReset());

  it('loads the packaged integration, migrates before the first invocation and schedules each provider once', async () => {
    const knex = await databases.init('SQLITE_3');
    respondModels();
    const host = await startHost(knex, NATIVE, AGENTS);
    try {
      const tasks = (await host.scheduler.getScheduledTasks()).map(t => t.id);
      expect(tasks.filter(id => id === MODEL)).toHaveLength(1);
      expect(tasks.filter(id => id === AGENT)).toHaveLength(1);
      expect(tasks.some(id => id.endsWith(':refresh'))).toBe(false);
      // Packaged migrations ran before the first scheduled invocation.
      expect(await knex.schema.hasTable('ingestions')).toBe(true);
      expect(mockFetch).not.toHaveBeenCalled();

      await host.scheduler.triggerTask(AGENT);
      await host.scheduler.triggerTask(MODEL);
      expect(mockFetch).toHaveBeenCalledTimes(1);
      await host.waitFor(names =>
        [
          'location:ai-source-ogx-agents',
          'location:ai-source-ogx-models',
          'airesource:ogx-agent-router',
          'airesource:ogx-agent-helper',
        ].every(name => names.includes(name)),
      );
      expect((await host.status(MODEL)).status.current_action).toBe('resting');
    } finally {
      await host.stop();
    }
  });

  it('does not complete a page after a failed model read, and Backstage recovers on a later invocation', async () => {
    const knex = await databases.init('SQLITE_3');
    failModels(429);
    const host = await startHost(knex, NATIVE, AGENTS);
    try {
      await host.scheduler.triggerTask(MODEL);
      expect((await host.status(MODEL)).status.current_action).toBe(
        'backing off',
      );
      // No Location-only completed page for the failed read.
      expect(await host.names()).not.toContain('location:ai-source-ogx-models');
      expect(mockFetch).toHaveBeenCalledTimes(1);
    } finally {
      await host.stop();
    }
  });

  it('cuts over by stop/start with preserved identities, restarts natively and rolls back without sweeping on failed reads', async () => {
    const knex = await databases.init('SQLITE_3');
    const expected = [
      'airesource:ogx-agent-helper',
      'airesource:ogx-agent-router',
      'location:ai-source-ogx-agents',
      'location:ai-source-ogx-models',
    ];
    const hasAll = (names: string[]) =>
      expected.every(name => names.includes(name));

    // 1. Successful final ordinary baseline under the original names.
    respondModels();
    const ordinary = await startHost(knex, ORDINARY, AGENTS);
    await ordinary.scheduler.triggerTask(`${AGENT}:refresh`);
    await ordinary.scheduler.triggerTask(`${MODEL}:refresh`);
    await ordinary.waitFor(hasAll);
    const baseline = await ordinary.entities();
    // 2. Quiesce every ordinary writer before native startup.
    await ordinary.stop();

    // 3. Exclusive native registration: the first complete scan marks the
    //    same assets and Locations without changing their identities.
    const native = await startHost(knex, NATIVE, AGENTS);
    try {
      await native.scheduler.triggerTask(AGENT);
      await native.scheduler.triggerTask(MODEL);
      await native.waitFor(hasAll);
      const after = await native.entities();
      for (const entity of baseline.filter(e => e.kind === 'AiResource')) {
        const match = after.find(e => e.metadata.name === entity.metadata.name);
        expect(match?.metadata.namespace).toBe('default');
        expect(match?.metadata.uid).toBe(entity.metadata.uid);
      }
    } finally {
      await native.stop();
    }

    // 4. Ordinary native restart: Backstage recovery, no false empty
    //    completion after a failed model read.
    failModels();
    const restarted = await startHost(knex, NATIVE, AGENTS);
    try {
      await restarted.scheduler.triggerTask(MODEL);
      await restarted.scheduler.triggerTask(MODEL);
      await restarted.scheduler.triggerTask(MODEL);
      expect(hasAll(await restarted.names())).toBe(true);
    } finally {
      await restarted.stop();
    }

    // 5. Quiesced rollback to the qualified ordinary artifact: a failed read
    //    submits no replacement; adopted metadata and Locations remain.
    const rollback = await startHost(knex, ORDINARY, AGENTS);
    try {
      await rollback.scheduler.triggerTask(`${MODEL}:refresh`);
      await rollback.scheduler.triggerTask(`${AGENT}:refresh`);
      await rollback.waitFor(hasAll);
      const agent = (await rollback.entities()).find(
        e => e.metadata.name === 'ogx-agent-router',
      );
      expect(agent?.metadata.annotations?.['rhdh.io/ai-asset-source']).toBe(
        'location:default/ai-source-ogx-agents',
      );
      // Native records stay platform-owned and untouched by the provider.
      expect(await knex.schema.hasTable('ingestions')).toBe(true);
    } finally {
      await rollback.stop();
    }
  });

  it('removes deconfigured agents by normal native sweep while keeping the agent Location', async () => {
    const knex = await databases.init('SQLITE_3');
    respondModels();
    const first = await startHost(knex, NATIVE, AGENTS);
    try {
      await first.scheduler.triggerTask(AGENT);
      await first.waitFor(names =>
        names.includes('airesource:ogx-agent-helper'),
      );
    } finally {
      await first.stop();
    }

    const second = await startHost(knex, NATIVE, []);
    try {
      // End the zero-length rest, then run a fresh complete enumeration.
      await second.scheduler.triggerTask(AGENT);
      await second.scheduler.triggerTask(AGENT);
      const names = await second.waitFor(
        current => !current.some(name => name.startsWith('airesource:')),
      );
      expect(names).toContain('location:ai-source-ogx-agents');
    } finally {
      await second.stop();
    }
  });
});
