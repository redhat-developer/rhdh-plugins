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
import { stringifyEntityRef, type Entity } from '@backstage/catalog-model';
import catalogPlugin from '@backstage/plugin-catalog-backend';
import aiModelModule from '@backstage/plugin-catalog-backend-module-ai-model';
import incrementalModule, {
  incrementalIngestionProvidersExtensionPoint,
} from '@backstage/plugin-catalog-backend-module-incremental-ingestion';
import {
  catalogProcessingExtensionPoint,
  type EntityProvider,
  type EntityProviderMutation,
} from '@backstage/plugin-catalog-node';
import { AIAssetSourceRelationsProcessor } from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';
import modelModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-model-catalog';
import mcpModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-mcp-registry-provider';
import rhoaiMcpModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-rhoai-mcp-catalog-provider';
import skillsModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-skills-catalog-provider';
import aiModelServerModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-ai-model-server';
import aiResourceModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-ai-resource-extensions';
import ogxModule from '@red-hat-developer-hub/backstage-plugin-ogx-entity-provider';
import request from 'supertest';
import { aiSourceRelationsModule } from './aiSourceRelations';
import legacyBaseline from './__fixtures__/ai-provider-legacy-baseline.json';

// Instrument construction only; the real published processor performs every
// schema check and relation emission in the SQLite catalog fixtures below.
jest.mock(
  '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk',
  () => {
    const actual = jest.requireActual(
      '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk',
    );
    return {
      ...actual,
      AIAssetSourceRelationsProcessor: jest
        .fn()
        .mockImplementation(() => new actual.AIAssetSourceRelationsProcessor()),
    };
  },
);

type Database = Awaited<ReturnType<TestDatabases['init']>>;
const MODEL = 'ModelCatalogResourceEntityProvider:kserve-kubeflow-connector';
const MCP = 'mcp-registry-provider';
const RHOAI_MCP = 'rhoai-mcp-catalog-provider';
const SKILLS = 'SkillsCatalogProvider:shipping';
const NATIVE_OPTIONS = {
  burstInterval: { seconds: 5 },
  burstLength: { milliseconds: 1 },
  restLength: { milliseconds: 0 },
  backoff: [{ milliseconds: 0 }],
};
const originalFetch = global.fetch;
let empty = false;
let bridgeStatus = 200;
let mcpPages = false;
let mcpRequests: string[] = [];
let rhoaiFailure: 'auth' | 'unavailable' | 'transport' | undefined;

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function sourceFetch(input: string | URL | Request): Promise<Response> {
  const url = new URL(
    typeof input === 'string' || input instanceof URL ? input : input.url,
  );
  if (url.pathname.endsWith('/list'))
    return Promise.resolve(
      response({ uris: empty ? [] : ['demo'] }, bridgeStatus),
    );
  if (url.pathname.includes('/models/'))
    return Promise.resolve(
      response({
        modelServer: {
          name: 'Native Model',
          owner: 'team',
          lifecycle: 'production',
          API: {
            url: 'https://model.example.test',
            type: 'openapi',
            spec: '{}',
          },
        },
        models: [{ name: 'granite', owner: 'team', lifecycle: 'production' }],
      }),
    );
  if (url.pathname.endsWith('/servers')) {
    const cursor = url.searchParams.get('cursor') ?? 'first';
    mcpRequests.push(cursor);
    return Promise.resolve(
      response({
        servers: empty
          ? []
          : [
              {
                server: {
                  $schema: 'https://example.test/server.schema.json',
                  name:
                    cursor === 'first'
                      ? 'org.example/first'
                      : 'org.example/second',
                  version: 'v1.2.3',
                  description: 'MCP fixture',
                  remotes: [
                    {
                      type: 'streamable-http',
                      url: 'https://mcp.example.test',
                    },
                  ],
                },
              },
            ],
        metadata: {
          ...(mcpPages && cursor === 'first' ? { nextCursor: 'second' } : {}),
        },
      }),
    );
  }
  if (url.pathname.endsWith('/api/mcp_catalog/v1alpha1/mcp_servers')) {
    if (rhoaiFailure === 'transport') {
      return Promise.reject(
        new Error('certificate rejected by SECRET_INTERNAL_PROXY'),
      );
    }
    if (rhoaiFailure) {
      return Promise.resolve(
        new Response('SECRET_RHOAI_RESPONSE', {
          status: rhoaiFailure === 'auth' ? 401 : 503,
        }),
      );
    }
    return Promise.resolve(
      response({
        items: empty
          ? []
          : [
              {
                source_id: 'rhoai-catalog',
                name: 'rhoai-weather',
                version: '1.0.0',
                toolCount: 2,
                displayName: 'RHOAI Weather MCP',
                endpoints: {
                  http: 'https://rhoai-weather.example.test/mcp',
                },
              },
            ],
        nextPageToken: '',
        pageSize: 25,
        size: empty ? 0 : 1,
      }),
    );
  }
  if (url.pathname.endsWith('/skills/npx-main'))
    return Promise.resolve(
      response({
        schemaVersion: '1',
        source: { type: 'npx', id: 'npx-main' },
        status: 'ready',
        observedAt: empty ? '2026-12-12T01:00:00Z' : '2026-12-12T00:00:00Z',
        skills: empty
          ? []
          : [
              {
                key: 'reviewer',
                name: 'Reviewer',
                version: 'v1.2.3',
                sourceUri: 'https://skills.example.test/reviewer.md',
                digest: `sha256:${'a'.repeat(64)}`,
              },
            ],
        failedSkillKeys: [],
      }),
    );
  throw new Error(`Unexpected source request path ${url.pathname}`);
}

function config() {
  return {
    catalog: {
      rules: [{ allow: ['Location', 'API', 'AiResource', 'AiModelServerAPI'] }],
      providers: {
        modelCatalog: {
          'kserve-kubeflow-connector': { ingestion: NATIVE_OPTIONS },
        },
        mcpRegistry: {
          mcpRegistry: {
            baseUrl: 'https://registry.example.test',
            ingestion: NATIVE_OPTIONS,
          },
        },
        rhoaiMcpCatalog: {
          default: {
            baseUrl: 'https://rhoai.example.test',
            token: 'TEST_RHOAI_TOKEN',
            ingestion: NATIVE_OPTIONS,
          },
        },
        skillsCatalogProvider: {
          shipping: {
            sources: [
              {
                connectorPluginId: 'npx-skill-connector',
                sourceId: 'npx-main',
                sourceType: 'npx',
              },
            ],
            defaultOwner: 'team',
            defaultLifecycle: 'production',
            ingestion: NATIVE_OPTIONS,
          },
        },
      },
    },
    'ai-catalog': {
      entityProviders: {
        ogx: { baseUrl: 'https://ogx.example.test', agents: [] },
      },
    },
  };
}

const AI_FEATURES = [modelModule, mcpModule, skillsModule];

function withManagement(entity: Entity, provider: string): Entity {
  const provenance = `${provider}:${entity.metadata.name}`;
  return {
    ...entity,
    metadata: {
      ...entity.metadata,
      annotations: {
        'backstage.io/managed-by-location': provenance,
        'backstage.io/managed-by-origin-location': provenance,
        ...entity.metadata.annotations,
      },
    },
  };
}

/** Test-only native page source; no scheduler or classic fallback is shipped. */
function pageFixture(name: string, read: () => Entity[]) {
  return createBackendModule({
    pluginId: 'catalog',
    moduleId: `fixture-${name.replace(/[^a-z0-9]/gi, '-')}`,
    register(env) {
      env.registerInit({
        deps: { incremental: incrementalIngestionProvidersExtensionPoint },
        async init({ incremental }) {
          incremental.addProvider({
            provider: {
              getProviderName: () => name,
              around: burst => burst({}),
              next: async () => ({
                done: true,
                entities: read().map(entity => ({
                  entity: withManagement(entity, name),
                  locationKey: name,
                })),
              }),
            },
            options: NATIVE_OPTIONS,
          });
        },
      });
    },
  });
}

async function startHost(
  db: Database,
  features: BackendFeature[],
  withOgx = false,
  options: {
    orphanProviderStrategy?: 'keep';
    deconfigured?: boolean;
    withoutRhoai?: boolean;
  } = {},
) {
  const scheduler = mockServices.scheduler();
  const rootConfig = config();
  const { rhoaiMcpCatalog: _rhoai, ...providersWithoutRhoai } =
    rootConfig.catalog.providers;
  let selectedProviders = rootConfig.catalog.providers;
  if (options.deconfigured) {
    selectedProviders = {} as typeof selectedProviders;
  } else if (options.withoutRhoai) {
    selectedProviders = providersWithoutRhoai as typeof selectedProviders;
  }
  const backend = await startTestBackend({
    features: [
      catalogPlugin,
      aiModelModule,
      aiModelServerModule,
      aiResourceModule,
      incrementalModule,
      ...features,
      withOgx ? ogxModule : aiSourceRelationsModule,
      mockServices.rootConfig.factory({
        data: {
          ...rootConfig,
          catalog: {
            ...rootConfig.catalog,
            ...(options.orphanProviderStrategy
              ? { orphanProviderStrategy: options.orphanProviderStrategy }
              : {}),
            providers: selectedProviders,
          },
        },
      }),
      mockServices.database.factory({ knex: db }),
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
  async function waitFor(predicate: (current: Entity[]) => boolean) {
    let current: Entity[] = [];
    for (let i = 0; i < 200; i++) {
      current = await entities();
      if (predicate(current)) return current;
      await delay(20);
    }
    const failures = await db('refresh_state').select('entity_ref', 'errors');
    throw new Error(
      `Catalog did not converge: ${JSON.stringify(
        current,
      )}; processing=${JSON.stringify(failures)}`,
    );
  }
  async function status(provider: string) {
    const result = await get(`/api/catalog/incremental/providers/${provider}`);
    // A newly registered provider has no ingestion record until its first task.
    if (result.status === 404) return { status: {} };
    expect(result.status).toBe(200);
    return result.body;
  }
  async function invoke(provider: string) {
    const result = await status(provider);
    if (result.status.next_action_at) {
      const clock = jest
        .spyOn(Date, 'now')
        .mockReturnValue(Date.parse(result.status.next_action_at) + 1);
      try {
        await scheduler.triggerTask(provider);
      } finally {
        clock.mockRestore();
      }
    } else await scheduler.triggerTask(provider);
  }
  async function scan(provider: string) {
    for (let i = 0; i < 10; i++) {
      await invoke(provider);
      if ((await status(provider)).status.current_action === 'resting') return;
    }
    throw new Error(`Native scan did not complete for ${provider}`);
  }
  return { backend, scheduler, entities, waitFor, status, invoke, scan };
}

// Static final old-release output, not a fallback implementation. Identity
// fixtures use the accepted pre-adoption mapping recipes at fc396553c2.
const baselineFeature = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'ai-legacy-baseline-fixture',
  register(env) {
    env.registerInit({
      deps: { catalog: catalogProcessingExtensionPoint },
      async init({ catalog }) {
        for (const [name, entities] of Object.entries(legacyBaseline)) {
          const locationKey =
            name === SKILLS
              ? 'skills-catalog-provider:shipping:npx:npx-main'
              : name;
          catalog.addEntityProvider({
            getProviderName: () => name,
            async connect(connection) {
              await connection.applyMutation({
                type: 'full',
                entities: entities.map(entity => ({
                  entity: withManagement(entity, name),
                  locationKey,
                })),
              });
            },
          });
        }
      },
    });
  },
});

function connected(entities: Entity[], kinds: string[]) {
  return kinds.every(kind =>
    entities.some(asset => {
      if (asset.kind !== kind) return false;
      const source = asset.metadata.annotations?.['rhdh.io/ai-asset-source'];
      return (
        source &&
        asset.relations?.some(
          r => r.type === 'sourcedFrom' && r.targetRef === source,
        ) &&
        entities.some(
          location =>
            stringifyEntityRef(location) === source &&
            location.relations?.some(
              r =>
                r.type === 'sourceOf' &&
                r.targetRef === stringifyEntityRef(asset),
            ),
        )
      );
    }),
  );
}

describe('ai-integrations native development host', () => {
  const databases = TestDatabases.create({ ids: ['SQLITE_3'] });
  jest.setTimeout(120_000);
  beforeEach(() => {
    empty = false;
    bridgeStatus = 200;
    mcpPages = false;
    mcpRequests = [];
    rhoaiFailure = undefined;
    global.fetch = jest.fn(sourceFetch);
    jest.mocked(AIAssetSourceRelationsProcessor).mockClear();
  });
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it.each([
    {
      label: 'one AI provider',
      features: [modelModule],
      providers: [MODEL],
      kinds: ['AiModelServerAPI'],
      withOgx: false,
    },
    {
      label: 'all AI providers',
      features: AI_FEATURES,
      providers: [MODEL, SKILLS, MCP],
      kinds: ['AiModelServerAPI', 'AiResource', 'API'],
      withOgx: false,
    },
    {
      label: 'one AI provider with OGX',
      features: [modelModule],
      providers: [MODEL],
      kinds: ['AiModelServerAPI'],
      withOgx: true,
    },
    {
      label: 'all AI providers with OGX',
      features: AI_FEATURES,
      providers: [MODEL, SKILLS, MCP],
      kinds: ['AiModelServerAPI', 'AiResource', 'API'],
      withOgx: true,
    },
  ])(
    'starts $label with one source processor and persisted bidirectional source navigation',
    async ({ features, providers, kinds, withOgx }) => {
      const db = await databases.init('SQLITE_3');
      const host = await startHost(db, features, withOgx);
      try {
        expect(AIAssetSourceRelationsProcessor).toHaveBeenCalledTimes(1);
        expect(await db.schema.hasTable('ingestions')).toBe(true);
        const tasks = (await host.scheduler.getScheduledTasks()).map(t => t.id);
        for (const provider of providers)
          expect(tasks.filter(id => id === provider)).toHaveLength(1);
        expect(
          tasks.some(
            id =>
              id.endsWith(':refresh') ||
              id.startsWith('skills-catalog-provider-'),
          ),
        ).toBe(false);
        expect(global.fetch).not.toHaveBeenCalled();
        for (const provider of providers) await host.scan(provider);
        const current = await host.waitFor(e => connected(e, kinds));
        for (const asset of current.filter(e => kinds.includes(e.kind))) {
          expect(
            asset.metadata.annotations?.['rhdh.io/ai-asset-version-scheme'],
          ).toBeDefined();
        }
        const sources = current.filter(e => e.kind === 'Location');
        expect(sources).toHaveLength(providers.length);
        for (const source of sources) expect(source.spec).toEqual({});
      } finally {
        await host.backend.stop();
      }
    },
  );

  it('preserves the final legacy identities through quiescent cutover and a native host restart', async () => {
    const db = await databases.init('SQLITE_3');
    const old = await startHost(db, [baselineFeature]);
    let before: Entity[];
    try {
      before = await old.waitFor(e => e.length === 3);
    } finally {
      await old.backend.stop();
    }
    const native = await startHost(db, AI_FEATURES);
    let after: Entity[];
    try {
      for (const provider of [MODEL, SKILLS, MCP]) await native.scan(provider);
      after = await native.waitFor(e =>
        connected(e, ['AiModelServerAPI', 'AiResource', 'API']),
      );
      for (const previous of before!) {
        expect(
          after.find(
            e => stringifyEntityRef(e) === stringifyEntityRef(previous),
          )?.metadata.uid,
        ).toBe(previous.metadata.uid);
      }
    } finally {
      await native.backend.stop();
    }
    const restarted = await startHost(db, AI_FEATURES);
    try {
      for (const provider of [MODEL, SKILLS, MCP])
        await restarted.scan(provider);
      const current = await restarted.waitFor(e =>
        connected(e, ['AiModelServerAPI', 'AiResource', 'API']),
      );
      expect(current.map(stringifyEntityRef).sort()).toEqual(
        after!.map(stringifyEntityRef).sort(),
      );
    } finally {
      await restarted.backend.stop();
    }
  });

  it('does not transfer catalog ownership when a provider is renamed', async () => {
    const db = await databases.init('SQLITE_3');
    const asset: Entity = {
      ...legacyBaseline[MCP][0],
      metadata: {
        ...legacyBaseline[MCP][0].metadata,
        description: 'original owner',
      },
    };
    const first = await startHost(db, [
      pageFixture('old-ownership', () => [asset]),
    ]);
    let original: Entity;
    try {
      await first.scan('old-ownership');
      original = (
        await first.waitFor(e => e.some(item => item.kind === 'API'))
      )[0];
    } finally {
      await first.backend.stop();
    }
    const changed: Entity = {
      ...asset,
      metadata: { ...asset.metadata, description: 'renamed owner attempt' },
    };
    const renamed = await startHost(
      db,
      [pageFixture('renamed-ownership', () => [changed])],
      false,
      { orphanProviderStrategy: 'keep' },
    );
    try {
      await renamed.invoke('renamed-ownership');
      const current = await renamed.entities();
      const stored = current.find(
        e => stringifyEntityRef(e) === stringifyEntityRef(original!),
      );
      expect(stored?.metadata.uid).toBe(original!.metadata.uid);
      expect(stored?.metadata.description).toBe('original owner');
      // Catalog ownership is separate from provenance. This reads catalog
      // ownership evidence; it does not inspect or edit native ingestion state.
      const owners = await db('refresh_state_references')
        .where('target_entity_ref', stringifyEntityRef(asset))
        .select('source_key');
      expect(owners).toEqual([{ source_key: 'old-ownership' }]);
    } finally {
      await renamed.backend.stop();
    }
  });

  it('keeps failed bridge observations incomplete and recovers using the next Backstage attempt', async () => {
    const host = await startHost(await databases.init('SQLITE_3'), [
      modelModule,
    ]);
    try {
      bridgeStatus = 503;
      await host.invoke(MODEL);
      expect((await host.status(MODEL)).status.current_action).toBe(
        'backing off',
      );
      expect(await host.entities()).toHaveLength(0);
      bridgeStatus = 200;
      await host.scan(MODEL);
      await host.waitFor(e => connected(e, ['AiModelServerAPI']));
    } finally {
      await host.backend.stop();
    }
  });

  it('retains RHOAI last-known-good data through isolated failures and recovers alongside other providers', async () => {
    const db = await databases.init('SQLITE_3');
    const features = [modelModule, mcpModule, rhoaiMcpModule];
    const host = await startHost(db, features);
    try {
      for (const provider of [MODEL, MCP, RHOAI_MCP]) await host.scan(provider);
      const initial = await host.waitFor(
        entities =>
          connected(entities, ['AiModelServerAPI']) &&
          entities.filter(entity => entity.kind === 'API').length === 2,
      );
      const rhoaiEntity = initial.find(
        entity =>
          entity.metadata.annotations?.['rhoai.redhat.com/mcp-source-id'] ===
          'rhoai-catalog',
      );
      expect(rhoaiEntity).toBeDefined();
      expect(initial.filter(entity => entity.kind === 'Location')).toHaveLength(
        3,
      );

      for (const failure of ['auth', 'unavailable', 'transport'] as const) {
        rhoaiFailure = failure;
        let state = await host.status(RHOAI_MCP);
        for (let attempt = 0; attempt < 3; attempt++) {
          await host.invoke(RHOAI_MCP);
          state = await host.status(RHOAI_MCP);
          if (state.status.current_action === 'backing off') break;
        }
        expect(state.status.current_action).toBe('backing off');
        expect(JSON.stringify(state)).not.toMatch(
          /TEST_RHOAI_TOKEN|SECRET_RHOAI_RESPONSE|SECRET_INTERNAL_PROXY/,
        );
        expect(
          (await host.entities()).some(
            entity =>
              stringifyEntityRef(entity) === stringifyEntityRef(rhoaiEntity!),
          ),
        ).toBe(true);
        expect(await host.entities()).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ kind: 'AiModelServerAPI' }),
          ]),
        );
      }

      rhoaiFailure = undefined;
      await host.scan(RHOAI_MCP);
      expect((await host.status(RHOAI_MCP)).status.current_action).toBe(
        'resting',
      );
      expect(
        (await host.entities()).some(
          entity =>
            stringifyEntityRef(entity) === stringifyEntityRef(rhoaiEntity!),
        ),
      ).toBe(true);
    } finally {
      await host.backend.stop();
    }

    const withoutRhoai = await startHost(db, features, false, {
      withoutRhoai: true,
    });
    try {
      for (const provider of [MODEL, MCP]) await withoutRhoai.scan(provider);
      const current = await withoutRhoai.waitFor(
        entities =>
          connected(entities, ['AiModelServerAPI', 'API']) &&
          !entities.some(
            entity =>
              entity.metadata.annotations?.['rhoai.redhat.com/mcp-source-id'],
          ),
      );
      expect(current.filter(entity => entity.kind === 'Location')).toHaveLength(
        2,
      );
      expect(
        (await withoutRhoai.scheduler.getScheduledTasks()).map(task => task.id),
      ).not.toContain(RHOAI_MCP);
    } finally {
      await withoutRhoai.backend.stop();
    }
  });

  it('replaces both source directions on asset updates and cleans reverse links on asset removal', async () => {
    const db = await databases.init('SQLITE_3');
    let view: Entity[] = [];
    const name = 'source-navigation-fixture';
    const locations = ['source-a', 'source-b'].map(sourceName => ({
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Location',
      metadata: {
        name: sourceName,
        annotations: {
          'rhdh.io/ai-source-ref': `location:default/${sourceName}`,
        },
      },
      spec: {},
    }));
    const asset = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'API',
      metadata: {
        name: 'source-navigation-asset',
        annotations: {
          'rhdh.io/ai-asset-category': 'mcp-server',
          'rhdh.io/ai-asset-source': 'location:default/source-a',
          'rhdh.io/ai-asset-version': '1.2.3',
          'rhdh.io/ai-asset-version-scheme': 'semver',
        },
      },
      spec: {
        type: 'mcp-server',
        owner: 'team',
        lifecycle: 'production',
        remotes: [{ type: 'streamable-http', url: 'https://mcp.example.test' }],
      },
    };
    view = [...locations, asset];
    const host = await startHost(db, [pageFixture(name, () => view)]);
    try {
      await host.scan(name);
      await host.waitFor(e => connected(e, ['API']));
      asset.metadata.annotations['rhdh.io/ai-asset-source'] =
        'location:default/source-b';
      await host.scan(name);
      await host.waitFor(e => {
        const a = e.find(item => item.metadata.name === 'source-a');
        const b = e.find(item => item.metadata.name === 'source-b');
        return (
          connected(e, ['API']) &&
          b?.relations?.some(r => r.type === 'sourceOf') === true &&
          !a?.relations?.some(r => r.type === 'sourceOf')
        );
      });
      view = locations;
      await host.scan(name);
      const remaining = await host.waitFor(
        e =>
          e.length === 2 &&
          e.every(
            item =>
              item.kind === 'Location' &&
              !item.relations?.some(r => r.type === 'sourceOf'),
          ),
      );
      expect(
        remaining.every(e => !e.relations?.some(r => r.type === 'sourceOf')),
      ).toBe(true);
    } finally {
      await host.backend.stop();
    }
  });

  it('repairs a marked-but-undelivered MCP page through the public fresh-scan operation', async () => {
    mcpPages = true;
    const scheduler = mockServices.scheduler();
    const wrapped: EntityProvider[] = [];
    const delivered: EntityProviderMutation[] = [];
    let failDelivery = true;
    const backend = await startTestBackend({
      extensionPoints: [
        [
          catalogProcessingExtensionPoint,
          {
            addEntityProvider: (
              ...providers: Array<EntityProvider | EntityProvider[]>
            ) => wrapped.push(...providers.flat()),
          },
        ],
      ],
      features: [
        incrementalModule,
        mcpModule,
        mockServices.rootConfig.factory({ data: config() }),
        mockServices.database.factory({
          knex: await databases.init('SQLITE_3'),
        }),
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
    const status = async () =>
      (await get(`/api/catalog/incremental/providers/${MCP}`).expect(200)).body;
    try {
      expect(wrapped).toHaveLength(1);
      await wrapped[0].connect({
        applyMutation: async mutation => {
          if (failDelivery) {
            failDelivery = false;
            throw new Error('Simulated catalog page delivery failure');
          }
          delivered.push(mutation);
        },
        refresh: async () => {},
      });
      await scheduler.triggerTask(MCP);
      expect(delivered).toHaveLength(0);
      expect((await status()).status.current_action).toBe('backing off');
      const marks = (
        await get(`/api/catalog/incremental/providers/${MCP}/marks`).expect(200)
      ).body;
      expect(marks.records).toHaveLength(1);
      expect(mcpRequests).toEqual(['first']);
      await request(backend.server)
        .post(`/api/catalog/incremental/providers/${MCP}/start`)
        .set('Authorization', mockCredentials.user.header())
        .expect(200);
      for (let i = 0; i < 10; i++) {
        const result = await status();
        const clock = jest
          .spyOn(Date, 'now')
          .mockReturnValue(Date.parse(result.status.next_action_at) + 1);
        try {
          await scheduler.triggerTask(MCP);
        } finally {
          clock.mockRestore();
        }
        if (
          (await status()).status.current_action === 'resting' &&
          delivered.length > 0
        )
          break;
      }
      const emitted = delivered.flatMap(mutation =>
        mutation.type === 'delta' ? mutation.added : mutation.entities,
      );
      expect(emitted.filter(item => item.entity.kind === 'API')).toHaveLength(
        2,
      );
      expect(mcpRequests.filter(cursor => cursor === 'first')).toHaveLength(2);
      expect(mcpRequests).toContain('second');
    } finally {
      await backend.stop();
    }
  });

  it('removes provider-owned assets and passive source Locations after all three provider configurations are removed', async () => {
    const db = await databases.init('SQLITE_3');
    const configured = await startHost(db, AI_FEATURES);
    try {
      for (const provider of [MODEL, SKILLS, MCP])
        await configured.scan(provider);
      const current = await configured.waitFor(e =>
        connected(e, ['AiModelServerAPI', 'AiResource', 'API']),
      );
      expect(current.filter(e => e.kind === 'Location')).toHaveLength(3);
    } finally {
      await configured.backend.stop();
    }
    const removed = await startHost(db, AI_FEATURES, false, {
      deconfigured: true,
    });
    try {
      expect(await removed.waitFor(e => e.length === 0)).toEqual([]);
      const tasks = (await removed.scheduler.getScheduledTasks()).map(
        task => task.id,
      );
      for (const provider of [MODEL, SKILLS, MCP])
        expect(tasks).not.toContain(provider);
    } finally {
      await removed.backend.stop();
    }
  });

  it('removes ready-empty assets through native sweep while retaining all configured sources', async () => {
    const host = await startHost(await databases.init('SQLITE_3'), AI_FEATURES);
    try {
      for (const provider of [MODEL, SKILLS, MCP]) await host.scan(provider);
      await host.waitFor(e =>
        connected(e, ['AiModelServerAPI', 'AiResource', 'API']),
      );
      empty = true;
      for (const provider of [MODEL, SKILLS, MCP]) await host.scan(provider);
      const current = await host.waitFor(
        e =>
          e.length === 3 &&
          e.every(
            item =>
              item.kind === 'Location' &&
              !item.relations?.some(r => r.type === 'sourceOf'),
          ),
      );
      for (const source of current)
        expect(source.relations?.some(r => r.type === 'sourceOf')).not.toBe(
          true,
        );
    } finally {
      await host.backend.stop();
    }
  });
});
