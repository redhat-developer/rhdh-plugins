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
import type {
  CacheService,
  HttpAuthService,
  LoggerService,
} from '@backstage/backend-plugin-api';
import type { Entity } from '@backstage/catalog-model';
import type { CatalogService } from '@backstage/plugin-catalog-node';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import type { PermissionEvaluator } from '@backstage/plugin-permission-common';
import express from 'express';
import request from 'supertest';

import type {
  LightwellIntegrationConfig,
  SecurityRemediationRuntimeConfig,
} from './config';
import { StaticTokenProvider } from './credentials';
import {
  LightwellApiError,
  LightwellApiClient,
  LightwellAuthError,
} from './providers/lightwell/LightwellApiClient';
import { LightwellRemediationProvider } from './providers/lightwell/LightwellRemediationProvider';
import { TpaSbomSource } from './sbomsource/tpa/TpaSbomSource';
import { TpaClient, TpaError } from './sbomsource/tpa/TpaClient';
import type {
  TpaAdvisory,
  TpaPackage,
  TpaSbom,
} from './sbomsource/tpa/tpaTypes';
import { createRouter } from './router';

const LOGBACK = 'pkg:maven/ch.qos.logback/logback-classic@1.2.11';
const LOGBACK_FIXED =
  'pkg:maven/ch.qos.logback/logback-classic@1.2.11.rhlw-00001';
const SBOM_ID = 'urn:uuid:demo';

const sboms: TpaSbom[] = [
  {
    id: SBOM_ID,
    document_id: '1',
    name: 'hello-world-app',
    ingested: '2026-10-23T09:00:00.000Z',
    number_of_packages: 2,
  },
];

const packages: TpaPackage[] = [
  {
    name: 'logback-classic',
    version: '1.2.11',
    group: 'ch.qos.logback',
    purl: [{ purl: LOGBACK }],
  },
  {
    name: 'commons-lang3',
    version: '3.12.0',
    group: 'org.apache.commons',
    purl: [{ purl: 'pkg:maven/org.apache.commons/commons-lang3@3.12.0' }],
  },
];

const advisories: TpaAdvisory[] = [
  {
    identifier: 'RHLW-2026-36bdda9f7ce1c5cb',
    status: [
      {
        identifier: 'CVE-2024-12798',
        status: 'Affected',
        scores: [{ severity: 'high' }],
        fixed_versions: ['1.2.11.rhlw-00001'],
        packages: [{ id: LOGBACK }],
      },
    ],
  },
];

const recommendations = {
  [LOGBACK]: [
    { package: LOGBACK, vulnerabilities: [] },
    { package: LOGBACK_FIXED, vulnerabilities: [] },
  ],
};

const integration: LightwellIntegrationConfig = {
  enabled: false,
  baseUrl: 'http://security-remediation.invalid',
  credentials: { type: 'none' },
  renovate: {
    preset: 'github>acme/renovate-config:java-manager#v9.9.9',
    registryUrl: 'http://registry.invalid/security-remediation',
  },
};

const config: SecurityRemediationRuntimeConfig = {
  tpa: {
    id: 'tpa',
    type: 'tpa',
    baseUrl: 'http://tpa.invalid',
    timeoutMs: 1_000,
    credentials: { type: 'none' },
  },
  integrations: { lightwell: integration },
  devspaces: {
    baseUrl: 'https://devspaces.example',
    editor: 'che-incubator/che-code/latest',
  },
};

interface Harness {
  tpa: TpaClient;
  createTpaClient: jest.Mock;
  lightwell: LightwellApiClient;
  cache: CacheService;
  catalog: CatalogService;
  httpAuth: HttpAuthService;
  set: jest.Mock;
  permissions?: { authorize: jest.Mock };
}

function createTpa(
  overrides: Partial<Record<keyof TpaClient, unknown>> = {},
): TpaClient {
  return {
    listSboms: jest.fn(async () => sboms),
    listAllSboms: jest.fn(async () => sboms),
    listSbomInventory: jest.fn(async () => ({
      items: sboms,
      truncated: false,
    })),
    getSbom: jest.fn(async (id: string) => {
      const found = sboms.find(item => item.id === id);
      if (!found) {
        throw new TpaError('The SBOM was not found in TPA', 404);
      }
      return found;
    }),
    getPackages: jest.fn(async () => packages),
    getAdvisories: jest.fn(async () => advisories),
    recommend: jest.fn(async () => recommendations),
    listAdvisories: jest.fn(async () => ({ total: 0, items: [] })),
    uploadSbom: jest.fn(async () => ({ id: SBOM_ID, document_id: '1' })),
    ...overrides,
  } as unknown as TpaClient;
}

function createCatalog(entities: Entity[] = []): CatalogService {
  return {
    queryEntities: jest.fn(async () => ({
      items: entities,
      totalItems: entities.length,
      pageInfo: {},
    })),
    getEntityByRef: jest.fn(async (entityRef: string) => {
      const [, rest] = entityRef.split(':');
      const [, name] = (rest ?? '').split('/');
      return entities.find(entity => entity.metadata.name === name);
    }),
  } as unknown as CatalogService;
}

function createSecurityRemediation(enabled: boolean, getFacts?: jest.Mock) {
  return {
    isEnabled: enabled,
    getFacts: getFacts ?? jest.fn(async () => ({})),
  } as unknown as LightwellApiClient;
}

async function createRouterHarness(
  options: {
    tpa?: TpaClient;
    lightwell?: LightwellApiClient;
    cachedSummary?: unknown;
    entities?: Entity[];
    permissions?: { authorize: jest.Mock };
  } = {},
): Promise<{ app: express.Express; harness: Harness }> {
  const store = new Map<string, unknown>();
  if (options.cachedSummary) {
    store.set(
      `security-remediation:summary:user:default/guest:component:default/hello-world-app:${SBOM_ID}`,
      options.cachedSummary,
    );
  }
  const set = jest.fn(async (key: string, value: unknown) => {
    store.set(key, value);
  });
  const cache = {
    get: jest.fn(async (key: string) => store.get(key)),
    set,
    delete: jest.fn(async () => {}),
  } as unknown as CacheService;

  const httpAuth = {
    credentials: jest.fn(async () => ({
      principal: { type: 'user', userEntityRef: 'user:default/guest' },
    })),
  } as unknown as HttpAuthService;

  const logger = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
    child: jest.fn(),
  } as unknown as LoggerService;

  const harness: Harness = {
    tpa: options.tpa ?? createTpa(),
    createTpaClient: jest.fn(),
    lightwell: options.lightwell ?? createSecurityRemediation(false),
    cache,
    // Summary and binding both check component access, so the default fixture
    // includes the entity its tests use. Pass `entities: []` to test the miss.
    catalog: createCatalog(
      options.entities ?? [
        {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Component',
          metadata: { name: 'hello-world-app', tags: ['java'] },
          spec: { type: 'service', lifecycle: 'production', owner: 'guests' },
        } as Entity,
      ],
    ),
    httpAuth,
    set,
  };
  harness.createTpaClient.mockImplementation(() => harness.tpa);

  const source = new TpaSbomSource({
    config: config.tpa,
    tokens: new StaticTokenProvider(undefined),
    createTpaClient: harness.createTpaClient,
  });
  const provider = new LightwellRemediationProvider({
    id: 'lightwell',
    config: {
      ...integration,
      enabled: Boolean(harness.lightwell.isEnabled),
    },
    logger,
    tokens: new StaticTokenProvider('lightwell-service-token'),
    createClient: () => harness.lightwell,
  });

  const permissions = options.permissions ?? {
    authorize: jest.fn(async () => [{ result: AuthorizeResult.ALLOW }]),
  };
  harness.permissions = permissions;

  const app = express();
  app.use(
    await createRouter({
      logger,
      httpAuth: harness.httpAuth,
      cache,
      catalog: harness.catalog,
      config,
      source,
      providers: [provider],
      permissions: permissions as unknown as PermissionEvaluator,
    }),
  );

  return { app, harness };
}

describe('security-remediation router', () => {
  it('forbids reading a cached summary without the read permission', async () => {
    const permissions = {
      authorize: jest.fn(async () => [{ result: AuthorizeResult.DENY }]),
    };
    const { app, harness } = await createRouterHarness({
      cachedSummary: { packages: [] },
      permissions,
    });

    await request(app)
      .get(
        `/summary?entityRef=component:default/hello-world-app&sbomId=${SBOM_ID}`,
      )
      .expect(403);

    expect(permissions.authorize).toHaveBeenCalled();
    expect(harness.tpa.getSbom).not.toHaveBeenCalled();
  });

  it('does not serve a cached summary for an entity the caller cannot see', async () => {
    const { app } = await createRouterHarness({
      cachedSummary: { packages: [] },
      entities: [],
    });

    await request(app)
      .get(
        `/summary?entityRef=component:default/hello-world-app&sbomId=${SBOM_ID}`,
      )
      .expect(404);
  });

  it('forbids uploading an SBOM without the upload permission', async () => {
    const permissions = {
      authorize: jest.fn(async () => [{ result: AuthorizeResult.DENY }]),
    };
    const { app } = await createRouterHarness({ permissions });

    await request(app)
      .post('/sbom')
      .send({ bomFormat: 'CycloneDX', components: [] })
      .expect(403);
  });

  it('answers health without authentication', async () => {
    const { app } = await createRouterHarness();

    const response = await request(app).get('/health').expect(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('scopes the SBOM list cache to the authenticated user', async () => {
    const { app, harness } = await createRouterHarness();
    let user = 'user:default/alice';
    (harness.httpAuth.credentials as jest.Mock).mockImplementation(
      async () => ({
        principal: { type: 'user', userEntityRef: user },
      }),
    );

    await request(app).get('/sboms').expect(200);
    user = 'user:default/bob';
    await request(app).get('/sboms').expect(200);

    expect(harness.set.mock.calls.map(([key]) => key)).toEqual([
      'security-remediation:sboms:user:default/alice::20',
      'security-remediation:sboms:user:default/bob::20',
    ]);
  });

  it('reports catalog coverage and orphan SBOMs', async () => {
    const { app } = await createRouterHarness({ entities: [] });

    const response = await request(app).get('/coverage').expect(200);
    expect(response.body.totals.components).toBe(0);
    expect(response.body.rows).toEqual([]);
    expect(response.body.totals.orphanSboms).toBe(1);
    expect(response.body.inventory).toEqual({
      sbomEntries: 1,
      truncated: false,
    });
    expect(response.body.sources).toEqual([
      { id: 'tpa', type: 'tpa', status: 'available' },
    ]);
  });

  it('reports source freshness', async () => {
    const tpa = createTpa({
      listAdvisories: jest.fn(async (options: { limit: number }) => {
        if (options.limit === 1) {
          return {
            total: 233,
            items: [
              {
                identifier: 'RHLW-last',
                title: 'Last advisory',
                ingested: '2026-10-31T04:29:45Z',
              },
            ],
          };
        }
        if (options.limit === 0) {
          return { total: 2, items: [] };
        }
        return {
          items: [
            {
              identifier: 'RHLW-latest',
              title: 'Latest advisory',
              ingested: '2026-10-31T04:29:45Z',
              published: '2026-10-30T00:00:00Z',
            },
          ],
        };
      }),
    });
    const { app } = await createRouterHarness({ tpa });

    const response = await request(app).get('/coverage').expect(200);

    expect(response.body.sourceSummary).toEqual({
      lastSbom: {
        id: SBOM_ID,
        name: 'hello-world-app',
        ingestedAt: '2026-10-23T09:00:00.000Z',
      },
      advisories: {
        total: 233,
        recent: 2,
        lastIngested: {
          identifier: 'RHLW-last',
          title: 'Last advisory',
          ingestedAt: '2026-10-31T04:29:45Z',
        },
        latestPublished: [
          {
            identifier: 'RHLW-latest',
            title: 'Latest advisory',
            publishedAt: '2026-10-30T00:00:00Z',
          },
        ],
      },
    });
  });

  it('scopes cached coverage to the authenticated user', async () => {
    const { app, harness } = await createRouterHarness();
    const alice = {
      principal: { type: 'user', userEntityRef: 'user:default/alice' },
    };
    const bob = {
      principal: { type: 'user', userEntityRef: 'user:default/bob' },
    };
    (harness.httpAuth.credentials as jest.Mock)
      .mockResolvedValueOnce(alice)
      .mockResolvedValueOnce(bob)
      .mockResolvedValueOnce(alice);
    (harness.catalog.queryEntities as jest.Mock).mockImplementation(
      async (_query, { credentials }) => ({
        items: [
          {
            apiVersion: 'backstage.io/v1alpha1',
            kind: 'Component',
            metadata: {
              name: credentials.principal.userEntityRef.endsWith('alice')
                ? 'alice-app'
                : 'bob-app',
            },
          },
        ],
        pageInfo: {},
      }),
    );

    const aliceResponse = await request(app).get('/coverage').expect(200);
    const bobResponse = await request(app).get('/coverage').expect(200);
    const cachedAliceResponse = await request(app).get('/coverage').expect(200);

    expect(aliceResponse.body.rows[0].name).toBe('alice-app');
    expect(bobResponse.body.rows[0].name).toBe('bob-app');
    expect(cachedAliceResponse.body.rows[0].name).toBe('alice-app');
    expect(harness.catalog.queryEntities).toHaveBeenCalledTimes(2);
    expect(harness.set.mock.calls.map(([key]) => key)).toEqual([
      'security-remediation:coverage:user:default/alice',
      'security-remediation:coverage:user:default/bob',
    ]);
  });

  it('lists catalog components when no integration can be queried', async () => {
    const tpa = createTpa({
      listSbomInventory: jest.fn(async () => {
        throw new TpaError('connect ECONNREFUSED');
      }),
    });
    const entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: { name: 'hello-world-app', tags: ['java'] },
      spec: { type: 'service', lifecycle: 'production', owner: 'guests' },
    } as Entity;
    const { app, harness } = await createRouterHarness({
      tpa,
      entities: [entity],
    });

    const response = await request(app).get('/coverage').expect(200);

    expect(harness.set).not.toHaveBeenCalled();
    expect(response.body.totals.components).toBe(1);
    expect(response.body.totals.byEcosystem).toEqual({ maven: 1 });
    expect(response.body.rows[0]).toMatchObject({
      name: 'hello-world-app',
      ecosystem: 'maven',
      state: 'not-connected',
      reason: 'The SBOM source could not be queried; coverage is unknown',
    });
    expect(response.body.sources).toEqual([
      {
        id: 'tpa',
        type: 'tpa',
        status: 'unavailable',
        error: 'connect ECONNREFUSED',
      },
    ]);
  });

  it('marks coverage incomplete when the TPA inventory is truncated', async () => {
    const tpa = createTpa({
      listSbomInventory: jest.fn(async () => ({
        items: sboms,
        truncated: true,
      })),
    });
    const { app } = await createRouterHarness({ tpa });

    const response = await request(app).get('/coverage').expect(200);

    expect(response.body.inventory).toEqual({
      sbomEntries: 1,
      truncated: true,
    });
  });

  it('resolves the newest SBOM for one entity', async () => {
    const entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: { name: 'hello-world-app', tags: ['java'] },
      spec: { type: 'service', lifecycle: 'production', owner: 'guests' },
    } as Entity;
    const tpa = createTpa({
      listSbomInventory: jest.fn(async () => ({
        items: [
          sboms[0],
          {
            ...sboms[0],
            id: 'urn:uuid:newer',
            document_id: 'urn:uuid:newer',
            ingested: '2026-10-24T09:45:55.000Z',
          },
        ],
        truncated: false,
      })),
    });
    const { app } = await createRouterHarness({ tpa, entities: [entity] });

    const response = await request(app)
      .get('/binding?entityRef=component:default/hello-world-app')
      .expect(200);

    expect(response.body).toMatchObject({
      name: 'hello-world-app',
      state: 'unbound',
      binding: 'sbom-name',
      sbomId: 'urn:uuid:newer',
      sbomCount: 2,
    });
    expect(response.body.devspacesUrl).toBeUndefined();
  });

  it('reports an incomplete SBOM inventory on the entity binding', async () => {
    const entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: { name: 'hello-world-app', tags: ['java'] },
      spec: { type: 'service', lifecycle: 'production', owner: 'guests' },
    } as Entity;
    const tpa = createTpa({
      listSbomInventory: jest.fn(async () => ({ items: [], truncated: true })),
    });
    const { app } = await createRouterHarness({ tpa, entities: [entity] });

    const response = await request(app)
      .get('/binding?entityRef=component:default/hello-world-app')
      .expect(200);

    expect(response.body).toMatchObject({
      state: 'not-connected',
      inventoryTruncated: true,
    });
  });

  it('adds a Dev Spaces URL when the component has a repository', async () => {
    const entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: {
        name: 'hello-world-app',
        tags: ['java'],
        annotations: {
          'backstage.io/source-location':
            'url:https://github.com/acme/app/tree/main/my-app',
          'security-remediation.io/devspaces-devfile': 'my-app/devfile.yaml',
        },
      },
      spec: { type: 'service', lifecycle: 'production', owner: 'guests' },
    } as Entity;
    const { app } = await createRouterHarness({ entities: [entity] });

    const response = await request(app)
      .get('/binding?entityRef=component:default/hello-world-app')
      .expect(200);

    expect(response.body.repositoryUrl).toBe('https://github.com/acme/app');
    expect(response.body.devspacesUrl).toBe(
      'https://devspaces.example#https://github.com/acme/app?che-editor=che-incubator%2Fche-code%2Flatest&devfilePath=my-app%2Fdevfile.yaml',
    );
  });

  it('returns 404 when the entity is not in the catalog', async () => {
    const { app } = await createRouterHarness();

    const response = await request(app)
      .get('/binding?entityRef=component:default/missing')
      .expect(404);

    expect(response.body.error.code).toBe('ENTITY_NOT_FOUND');
  });

  it('maps SBOMs for the picker', async () => {
    const { app } = await createRouterHarness();

    const response = await request(app).get('/sboms?limit=5').expect(200);
    expect(response.body.items).toEqual([
      {
        id: SBOM_ID,
        documentId: '1',
        name: 'hello-world-app',
        ingestedAt: '2026-10-23T09:00:00.000Z',
        packageCount: 2,
      },
    ]);
  });

  it('aggregates a summary and only recommends affected purls', async () => {
    const tpa = createTpa();
    const { app } = await createRouterHarness({ tpa });

    const response = await request(app)
      .get(
        `/summary?entityRef=component:default/hello-world-app&sbomId=${SBOM_ID}`,
      )
      .expect(200);

    expect(response.body.sbom).toMatchObject({ id: SBOM_ID, packageCount: 2 });
    expect(response.body.findings).toHaveLength(1);
    expect(
      response.body.packages.find(
        (pkg: { purl: string }) => pkg.purl === LOGBACK,
      ),
    ).toMatchObject({
      verdict: 'remediated-available',
      recommendedVersion: '1.2.11.rhlw-00001',
    });
    expect(response.body.remediation).toEqual({ enabled: false });
    expect(response.body.renovate).toEqual({
      preset: 'github>acme/renovate-config:java-manager#v9.9.9',
      registryUrl: 'http://registry.invalid/security-remediation',
    });
    expect(tpa.recommend).toHaveBeenCalledWith([LOGBACK]);
  });

  it('serves findings when TPA recommendations are disabled', async () => {
    const tpa = createTpa({
      recommend: jest.fn(async () => {
        throw new TpaError(
          'TPA responded 503: {"status":503,"code":"FEATURE_UNCONFIGURED"}',
          503,
        );
      }),
    });
    const { app } = await createRouterHarness({ tpa });

    const response = await request(app)
      .get(
        `/summary?entityRef=component:default/hello-world-app&sbomId=${SBOM_ID}`,
      )
      .expect(200);

    expect(response.body.findings).toHaveLength(1);
    expect(
      response.body.packages.find(
        (pkg: { purl: string }) => pkg.purl === LOGBACK,
      ),
    ).toMatchObject({ verdict: 'no-remediated-build' });
  });

  it('returns 404 when the SBOM is unknown to TPA', async () => {
    const tpa = createTpa({
      getSbom: jest.fn(async () => {
        throw new TpaError('The SBOM was not found in TPA', 404);
      }),
    });
    const { app } = await createRouterHarness({ tpa });

    const response = await request(app)
      .get(
        `/summary?entityRef=component:default/hello-world-app&sbomId=${SBOM_ID}`,
      )
      .expect(404);

    expect(response.body.error.code).toBe('SBOM_NOT_FOUND');
  });

  it('returns 502 when TPA cannot be reached', async () => {
    const tpa = createTpa({
      getPackages: jest.fn(async () => {
        throw new TpaError(
          'connect ECONNREFUSED',
          undefined,
          'TPA_UNAVAILABLE',
        );
      }),
    });
    const { app } = await createRouterHarness({ tpa });

    const response = await request(app)
      .get(
        `/summary?entityRef=component:default/hello-world-app&sbomId=${SBOM_ID}`,
      )
      .expect(502);

    expect(response.body.error.code).toBe('SOURCE_UNAVAILABLE');
  });

  it('validates the summary query', async () => {
    const { app } = await createRouterHarness();

    const response = await request(app).get('/summary').expect(400);

    expect(response.body).toEqual({
      error: {
        code: 'ENTITY_REF_REQUIRED',
        message: 'entityRef is required',
      },
    });
  });

  it('serves a cached summary without calling TPA', async () => {
    const cached = {
      entityRef: 'component:default/hello-world-app',
      sbom: { id: SBOM_ID, packageCount: 0 },
      signals: {},
      findings: [],
      packages: [],
      remediation: { enabled: false },
    };
    const tpa = createTpa();
    const { app } = await createRouterHarness({ tpa, cachedSummary: cached });

    const response = await request(app)
      .get(
        `/summary?entityRef=component:default/hello-world-app&sbomId=${SBOM_ID}`,
      )
      .expect(200);

    expect(response.body).toEqual(cached);
    expect(tpa.getSbom).not.toHaveBeenCalled();
  });

  it('enriches packages through the Lightwell API when configured', async () => {
    const getFacts = jest.fn(async () => ({
      'pkg:maven/ch.qos.logback/logback-classic': {
        securityLevel: 'remediated',
        repository: 'https://repo.redhat.com/lightwell',
      },
    }));
    const { app } = await createRouterHarness({
      lightwell: createSecurityRemediation(true, getFacts),
    });

    const response = await request(app)
      .get(
        `/summary?entityRef=component:default/hello-world-app&sbomId=${SBOM_ID}`,
      )
      .expect(200);

    expect(getFacts).toHaveBeenCalledWith([
      {
        basePurl: 'pkg:maven/ch.qos.logback/logback-classic',
        version: '1.2.11',
      },
    ]);
    expect(response.body.remediation).toEqual({
      enabled: true,
      provider: 'lightwell',
    });
    expect(response.body.packages[0].remediation).toMatchObject({
      securityLevel: 'remediated',
    });
  });

  it('degrades to TPA data when the Lightwell token expired', async () => {
    const { app } = await createRouterHarness({
      lightwell: createSecurityRemediation(
        true,
        jest.fn(async () => {
          throw new LightwellAuthError('expired');
        }),
      ),
    });

    const response = await request(app)
      .get(
        `/summary?entityRef=component:default/hello-world-app&sbomId=${SBOM_ID}`,
      )
      .expect(200);

    expect(response.body.remediation).toEqual({
      enabled: true,
      provider: 'lightwell',
      error: 'auth-expired',
    });
    expect(
      response.body.packages.find(
        (pkg: { purl: string }) => pkg.purl === LOGBACK,
      ).recommendedVersion,
    ).toBe('1.2.11.rhlw-00001');
  });

  it('marks enrichment unavailable for other Lightwell failures', async () => {
    const { app } = await createRouterHarness({
      lightwell: createSecurityRemediation(
        true,
        jest.fn(async () => {
          throw new LightwellApiError('upstream 503');
        }),
      ),
    });

    const response = await request(app)
      .get(
        `/summary?entityRef=component:default/hello-world-app&sbomId=${SBOM_ID}`,
      )
      .expect(200);

    expect(response.body.remediation).toEqual({
      enabled: true,
      provider: 'lightwell',
      error: 'unavailable',
    });
  });

  it('rejects a non-object SBOM upload', async () => {
    const tpa = createTpa();
    const { app } = await createRouterHarness({ tpa });

    const response = await request(app)
      .post('/sbom')
      .set('Content-Type', 'application/json')
      .send('[]')
      .expect(400);

    expect(response.body.error.code).toBe('INVALID_SBOM');
    expect(tpa.uploadSbom).not.toHaveBeenCalled();
  });

  it('forwards a valid SBOM upload to TPA', async () => {
    const { app } = await createRouterHarness();

    const response = await request(app)
      .post('/sbom')
      .set('Content-Type', 'application/json')
      .send({ bomFormat: 'CycloneDX', components: [] })
      .expect(201);

    expect(response.body).toEqual({ id: SBOM_ID, documentId: '1' });
  });

  it('reports a TPA rejection as 400', async () => {
    const tpa = createTpa({
      uploadSbom: jest.fn(async () => {
        throw new TpaError('invalid document', 422);
      }),
    });
    const { app } = await createRouterHarness({ tpa });

    const response = await request(app)
      .post('/sbom')
      .set('Content-Type', 'application/json')
      .send({ bomFormat: 'CycloneDX' })
      .expect(400);

    expect(response.body.error.code).toBe('SBOM_REJECTED');
  });
});
