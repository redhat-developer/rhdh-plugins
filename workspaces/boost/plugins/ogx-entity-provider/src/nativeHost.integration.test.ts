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
  createBackendModule,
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
import aiModelModule from '@backstage/plugin-catalog-backend-module-ai-model';
import incrementalModule, {
  incrementalIngestionProvidersExtensionPoint,
} from '@backstage/plugin-catalog-backend-module-incremental-ingestion';
import aiModelServerModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-ai-model-server';
import aiResourceAgentModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-ai-resource-agent';
import aiResourceExtensionsModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-ai-resource-extensions';
import {
  catalogProcessingExtensionPoint,
  type EntityProviderConnection,
} from '@backstage/plugin-catalog-node';
import request from 'supertest';

import catalogModuleOgxEntityProvider from './index';
import legacyBaseline from './__fixtures__/ogx-legacy-baseline.json';
import { ogxNativeProviderOptions } from './module';
import { readOgxEntityProviderConfig } from './config';
import {
  OgxModelEntityProvider,
  type OgxModelBurstContext,
} from './providers/OgxModelEntityProvider';

/**
 * Real catalog/SQLite fixtures for native OGX startup, legacy identity cutover,
 * failed-read recovery and normal native restart (tasks 3.2, 3.4).
 * Kind modules match the Boost development host. A static old-release snapshot
 * seeds the cutover baseline; no classic provider implementation is shipped.
 */

type Knex = Awaited<ReturnType<TestDatabases['init']>>;

const mockFetch = jest.fn() as jest.MockedFunction<typeof global.fetch>;
global.fetch = mockFetch;

const MODEL = 'ogx-model-entity-provider';
const AGENT = 'ogx-agent-entity-provider';

function respondModels(id = 'granite') {
  mockFetch.mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ data: [{ id }] }),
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
  options: { orphanProviderStrategy?: 'keep' } = {},
) {
  const scheduler = mockServices.scheduler();
  const backend = await startTestBackend({
    features: [
      catalogPlugin,
      aiModelModule,
      aiModelServerModule,
      aiResourceAgentModule,
      aiResourceExtensionsModule,
      ...ogxFeatures,
      mockServices.rootConfig.factory({
        data: {
          ...ogxConfig(agents),
          catalog: {
            ...ogxConfig(agents).catalog,
            ...options,
          },
        },
      }),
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

  async function waitForEntities(predicate: (current: Entity[]) => boolean) {
    let current: Entity[] = [];
    for (let attempt = 0; attempt < 150; attempt++) {
      current = await entities();
      if (predicate(current)) return current;
      await delay(20);
    }
    throw new Error(`Catalog did not converge: ${JSON.stringify(current)}`);
  }

  return {
    scheduler,
    stop: () => backend.stop(),
    entities,
    waitForEntities,
    async names() {
      return (await entities())
        .map(e => `${e.kind.toLocaleLowerCase('en-US')}:${e.metadata.name}`)
        .sort();
    },
    async waitFor(predicate: (names: string[]) => boolean) {
      const names = (current: Entity[]) =>
        current
          .map(e => `${e.kind.toLocaleLowerCase('en-US')}:${e.metadata.name}`)
          .sort();
      return names(await waitForEntities(current => predicate(names(current))));
    },
    async status(provider: string) {
      return (
        await get(`/api/catalog/incremental/providers/${provider}`).expect(200)
      ).body;
    },
  };
}

const NATIVE = [incrementalModule, catalogModuleOgxEntityProvider];

// A catalog-connection probe, not a source adapter or deployment alternative.
// It holds the same provider-owned buckets while the test replays deltas.
function mutationProbe() {
  const connections: Record<string, EntityProviderConnection> = {};
  const feature = createBackendModule({
    pluginId: 'catalog',
    moduleId: 'ogx-mutation-replay-fixture',
    register(reg) {
      reg.registerInit({
        deps: { catalog: catalogProcessingExtensionPoint },
        async init({ catalog }) {
          for (const provider of [MODEL, AGENT]) {
            catalog.addEntityProvider({
              getProviderName: () => provider,
              async connect(connection) {
                connections[provider] = connection;
              },
            });
          }
        },
      });
    },
  });
  return { feature, connections };
}

const RENAMED_MODEL = 'renamed-ogx-model-entity-provider';

// Deliberately unsupported ownership change, confined to this fixture.
// Exercise the real adapter/page and native engine with a different ownership
// identity; retain old roots to expose conflicts rather than startup pruning.
class RenamedModelFixture extends OgxModelEntityProvider {
  getProviderName() {
    return RENAMED_MODEL;
  }

  async next(context: OgxModelBurstContext) {
    const page = await super.next(context);
    return {
      ...page,
      entities: (page.entities ?? []).map(entry => ({
        ...entry,
        locationKey: RENAMED_MODEL,
      })),
    };
  }
}

const RENAMED_NATIVE = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'ogx-renamed-ownership-fixture',
  register(reg) {
    reg.registerInit({
      deps: {
        incremental: incrementalIngestionProvidersExtensionPoint,
        config: coreServices.rootConfig,
        logger: coreServices.logger,
      },
      async init({ incremental, config, logger }) {
        const providerConfig = readOgxEntityProviderConfig(config);
        incremental.addProvider({
          provider: new RenamedModelFixture({ config: providerConfig, logger }),
          options: ogxNativeProviderOptions(providerConfig).model,
        });
      },
    });
  },
});
// Test-only catalog snapshot seeder, without a scheduler or source adapter.
const LEGACY_BASELINE = [
  createBackendModule({
    pluginId: 'catalog',
    moduleId: 'ogx-legacy-baseline-fixture',
    register(reg) {
      reg.registerInit({
        deps: { catalog: catalogProcessingExtensionPoint },
        async init({ catalog }) {
          for (const provider of [MODEL, AGENT]) {
            catalog.addEntityProvider({
              getProviderName: () => provider,
              async connect(connection) {
                await connection.applyMutation({
                  type: 'full',
                  entities: legacyBaseline
                    .filter(record => record.provider === provider)
                    .map(record => ({
                      entity: record.entity as Entity,
                      locationKey: provider,
                    })),
                });
              },
            });
          }
        },
      });
    },
  }),
];

async function advancePastNativeWait(
  host: Awaited<ReturnType<typeof startHost>>,
  provider: string,
) {
  const { status } = await host.status(provider);
  const clock = jest
    .spyOn(Date, 'now')
    .mockReturnValue(Date.parse(status.next_action_at) + 1);
  try {
    await host.scheduler.triggerTask(provider);
  } finally {
    clock.mockRestore();
  }
}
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
          'aimodelserverapi:ogx-model-server',
        ].every(name => names.includes(name)),
      );
      expect(
        (await host.entities()).find(e => e.kind === 'AiModelServerAPI')?.spec
          ?.models,
      ).toEqual({ discoverable: true, available: ['granite'] });
      const connected = await host.waitForEntities(
        current =>
          (current
            .find(e => e.metadata.name === 'ai-source-ogx-agents')
            ?.relations?.filter(r => r.type === 'sourceOf').length ?? 0) ===
            2 &&
          (current
            .find(e => e.metadata.name === 'ai-source-ogx-models')
            ?.relations?.some(r => r.type === 'sourceOf') ??
            false),
      );
      for (const [name, source] of [
        ['ogx-agent-router', 'ai-source-ogx-agents'],
        ['ogx-agent-helper', 'ai-source-ogx-agents'],
        ['ogx-model-server', 'ai-source-ogx-models'],
      ]) {
        const asset = connected.find(e => e.metadata.name === name)!;
        expect(asset.relations).toContainEqual({
          type: 'sourcedFrom',
          targetRef: `location:default/${source}`,
        });
        expect(
          connected.find(e => e.metadata.name === source)?.relations,
        ).toContainEqual({
          type: 'sourceOf',
          targetRef: `${asset.kind.toLowerCase()}:default/${name}`,
        });
      }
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
      respondModels('recovered-model');
      await advancePastNativeWait(host, MODEL);
      await host.scheduler.triggerTask(MODEL);
      await host.waitFor(names =>
        names.includes('aimodelserverapi:ogx-model-server'),
      );
      expect(
        (await host.entities()).find(e => e.kind === 'AiModelServerAPI')?.spec
          ?.models,
      ).toEqual({ discoverable: true, available: ['recovered-model'] });
      expect((await host.status(MODEL)).status.current_action).toBe('resting');
    } finally {
      await host.stop();
    }
  });

  it('preserves model and agent identities during stop/start cutover and native restart recovery', async () => {
    const knex = await databases.init('SQLITE_3');
    const legacyNames = [
      'airesource:ogx-agent-helper',
      'airesource:ogx-agent-router',
      'aimodelserverapi:ogx-model-server',
    ];
    const expected = [
      ...legacyNames,
      'location:ai-source-ogx-agents',
      'location:ai-source-ogx-models',
    ];
    const hasAll = (names: string[]) =>
      expected.every(name => names.includes(name));

    const baselineHost = await startHost(knex, LEGACY_BASELINE, AGENTS);
    let baseline: Entity[];
    try {
      await baselineHost.waitFor(names =>
        legacyNames.every(name => names.includes(name)),
      );
      baseline = await baselineHost.entities();
    } finally {
      await baselineHost.stop();
    }

    respondModels();
    const native = await startHost(knex, NATIVE, AGENTS);
    try {
      await native.scheduler.triggerTask(AGENT);
      await native.scheduler.triggerTask(MODEL);
      await native.waitFor(hasAll);
      const after = await native.entities();
      for (const entity of baseline) {
        const match = after.find(
          e =>
            e.kind === entity.kind && e.metadata.name === entity.metadata.name,
        );
        expect(match?.metadata.namespace).toBe('default');
        expect(match?.metadata.uid).toBe(entity.metadata.uid);
        expect(match?.metadata.annotations?.['rhdh.io/ai-asset-source']).toBe(
          entity.kind === 'AiModelServerAPI'
            ? 'location:default/ai-source-ogx-models'
            : 'location:default/ai-source-ogx-agents',
        );
      }
    } finally {
      await native.stop();
    }

    failModels();
    const restarted = await startHost(knex, NATIVE, AGENTS);
    try {
      await advancePastNativeWait(restarted, MODEL);
      await restarted.scheduler.triggerTask(MODEL);
      expect((await restarted.status(MODEL)).status.current_action).toBe(
        'backing off',
      );
      expect(hasAll(await restarted.names())).toBe(true);
      expect(
        (await restarted.entities()).find(e => e.kind === 'AiModelServerAPI')
          ?.spec?.models,
      ).toEqual({ discoverable: true, available: ['granite'] });

      respondModels('after-restart');
      await advancePastNativeWait(restarted, MODEL);
      await restarted.scheduler.triggerTask(MODEL);
      // Wait for the changed entity payload, not merely its pre-existing name.
      for (let attempt = 0; attempt < 150; attempt++) {
        const model = (await restarted.entities()).find(
          e => e.kind === 'AiModelServerAPI',
        );
        if (JSON.stringify(model?.spec?.models).includes('after-restart'))
          break;
        await delay(20);
      }
      const after = await restarted.entities();
      const model = after.find(e => e.kind === 'AiModelServerAPI');
      expect(model?.spec?.models).toEqual({
        discoverable: true,
        available: ['after-restart'],
      });
      expect(model?.metadata.uid).toBe(
        baseline.find(e => e.kind === 'AiModelServerAPI')?.metadata.uid,
      );
      expect((await restarted.status(MODEL)).status.current_action).toBe(
        'resting',
      );
    } finally {
      await restarted.stop();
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

  it('removes both providers assets and passive Locations when the OGX module is deconfigured', async () => {
    const knex = await databases.init('SQLITE_3');
    respondModels();
    const first = await startHost(knex, NATIVE, AGENTS);
    try {
      await first.scheduler.triggerTask(MODEL);
      await first.scheduler.triggerTask(AGENT);
      expect(await first.waitFor(names => names.length === 5)).toEqual([
        'aimodelserverapi:ogx-model-server',
        'airesource:ogx-agent-helper',
        'airesource:ogx-agent-router',
        'location:ai-source-ogx-agents',
        'location:ai-source-ogx-models',
      ]);
    } finally {
      await first.stop();
    }

    // Default orphanProviderStrategy deletes roots whose provider no longer
    // registers. Leaving the native module installed is not another OGX scan.
    const second = await startHost(knex, [incrementalModule], AGENTS);
    try {
      expect(await second.waitFor(names => names.length === 0)).toEqual([]);
      const taskIds = (await second.scheduler.getScheduledTasks()).map(
        t => t.id,
      );
      expect(taskIds).not.toContain(MODEL);
      expect(taskIds).not.toContain(AGENT);
    } finally {
      await second.stop();
    }
  });

  it('replays native OGX upserts and owned removals without duplicating or pruning surviving entities', async () => {
    const knex = await databases.init('SQLITE_3');
    respondModels();
    const first = await startHost(knex, NATIVE, AGENTS);
    let baseline: Entity[];
    try {
      await first.scheduler.triggerTask(MODEL);
      await first.scheduler.triggerTask(AGENT);
      await first.waitFor(names => names.length === 5);
      baseline = await first.entities();
    } finally {
      await first.stop();
    }

    const probe = mutationProbe();
    const replay = await startHost(knex, [probe.feature], AGENTS);
    try {
      // Obtain an actual native adapter page, with a changed source payload.
      respondModels('replayed-model');
      const provider = new OgxModelEntityProvider({
        config: ogxConfig(AGENTS)['ai-catalog'].entityProviders.ogx,
        logger: mockServices.logger.mock(),
      });
      await provider.around(async context => {
        const page = await provider.next(context);
        for (let attempt = 0; attempt < 2; attempt++) {
          await probe.connections[MODEL].applyMutation({
            type: 'delta',
            added: page.entities ?? [],
            removed: [],
          });
          // Processing is asynchronous; observe the changed payload before
          // replaying, rather than accepting the already-present entity name.
          await replay.waitForEntities(current => {
            const models = current.find(e => e.kind === 'AiModelServerAPI')
              ?.spec?.models as { available?: string[] } | undefined;
            return models?.available?.[0] === 'replayed-model';
          });
        }
      });
      for (let attempt = 0; attempt < 2; attempt++) {
        await probe.connections[AGENT].applyMutation({
          type: 'delta',
          added: [],
          removed: [
            {
              entityRef: 'airesource:default/ogx-agent-helper',
              locationKey: AGENT,
            },
          ],
        });
        await replay.waitFor(
          names => !names.includes('airesource:ogx-agent-helper'),
        );
      }
      await replay.waitFor(names => names.length === 4);
      const after = await replay.entities();
      expect(after.map(e => e.metadata.name).sort()).toEqual([
        'ai-source-ogx-agents',
        'ai-source-ogx-models',
        'ogx-agent-router',
        'ogx-model-server',
      ]);
      const model = after.find(e => e.kind === 'AiModelServerAPI');
      expect(model?.spec?.models).toEqual({
        discoverable: true,
        available: ['replayed-model'],
      });
      for (const entity of after) {
        expect(entity.metadata.uid).toBe(
          baseline.find(
            e =>
              e.kind === entity.kind &&
              e.metadata.name === entity.metadata.name,
          )?.metadata.uid,
        );
      }
    } finally {
      await replay.stop();
    }
  });

  it('does not transfer retained OGX ownership to a renamed native provider', async () => {
    const knex = await databases.init('SQLITE_3');
    respondModels();
    const first = await startHost(knex, NATIVE, AGENTS);
    let baseline: Entity[];
    try {
      await first.scheduler.triggerTask(MODEL);
      await first.scheduler.triggerTask(AGENT);
      await first.waitFor(names => names.length === 5);
      baseline = await first.entities();
    } finally {
      await first.stop();
    }

    respondModels('renamed-provider-attempt');
    const renamed = await startHost(
      knex,
      [incrementalModule, RENAMED_NATIVE],
      AGENTS,
      { orphanProviderStrategy: 'keep' },
    );
    try {
      await renamed.scheduler.triggerTask(RENAMED_MODEL);
      expect((await renamed.status(RENAMED_MODEL)).status.current_action).toBe(
        'resting',
      );
      const after = await renamed.entities();
      expect(after).toHaveLength(5);
      expect(
        after.find(e => e.kind === 'AiModelServerAPI')?.spec?.models,
      ).toEqual({
        discoverable: true,
        available: ['granite'],
      });
      for (const entity of baseline) {
        expect(
          after.find(
            e =>
              e.kind === entity.kind &&
              e.metadata.name === entity.metadata.name,
          )?.metadata.uid,
        ).toBe(entity.metadata.uid);
      }
      // Check mutation ownership, separately from informational provenance.
      const owners = await knex('refresh_state_references')
        .where('target_entity_ref', 'aimodelserverapi:default/ogx-model-server')
        .select('source_key');
      expect(owners).toEqual([{ source_key: MODEL }]);
    } finally {
      await renamed.stop();
    }
  });
});
