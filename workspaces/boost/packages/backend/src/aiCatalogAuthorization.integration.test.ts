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

/**
 * RHIDP-17451 / RHIDP-17116 L2 — AI Catalog authorization via host Catalog.
 *
 * Eng closed RHIDP-18697/18698 as pre-existing Catalog authorization. This
 * suite verifies the Boost AI Catalog consumer path: list, direct access, and
 * conditional policies over one shared AI entity set with RBAC enabled.
 */

import path from 'path';

import type { ExtendedHttpServer } from '@backstage/backend-defaults/rootHttpRouter';
import {
  mockCredentials,
  mockServices,
  startTestBackend,
} from '@backstage/backend-test-utils';
import type { Entity } from '@backstage/catalog-model';
import {
  AuthorizeResult,
  type AuthorizePermissionRequest,
  type DefinitivePolicyDecision,
  type PolicyDecision,
  type QueryPermissionRequest,
} from '@backstage/plugin-permission-common';
import catalogPlugin from '@backstage/plugin-catalog-backend';
import catalogModuleAiModel from '@backstage/plugin-catalog-backend-module-ai-model';
import authPlugin from '@backstage/plugin-auth-backend';
import authModuleGuestProvider from '@backstage/plugin-auth-backend-module-guest-provider';
import catalogModuleCatalogBackendModuleAiResourceExtensions from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-ai-resource-extensions';

import request from 'supertest';

const FIXTURE_PATH = path.join(
  __dirname,
  '__fixtures__',
  'ai-catalog-rbac-entities.yaml',
);

const BROAD_READER = 'user:default/broad-reader';
const DENIED_USER = 'user:default/denied';
const SKILL_READER = 'user:default/skill-reader';
const OGX_READER = 'user:default/ogx-reader';
const MANAGEMENT_ONLY = 'user:default/management-only';

const AI_ENTITY_NAMES = [
  'qe-rbac-skill-ogx',
  'qe-rbac-agent-ogx',
  'qe-rbac-skill-github',
] as const;

const BASE_CONFIG = {
  app: { baseUrl: 'http://localhost:3000' },
  backend: {
    baseUrl: 'http://localhost:7007',
    database: {
      client: 'better-sqlite3',
      connection: ':memory:',
    },
  },
  auth: {
    providers: {
      guest: {},
    },
  },
  permission: {
    enabled: true,
  },
  catalog: {
    processingInterval: { seconds: 1 },
    rules: [{ allow: ['AiResource', 'Location'] }],
    locations: [
      {
        type: 'file',
        target: FIXTURE_PATH,
      },
    ],
  },
};

type PermissionProbe = {
  name: string;
  userEntityRef?: string;
};

function userEntityRefFromCredentials(
  credentials: unknown,
): string | undefined {
  if (
    credentials &&
    typeof credentials === 'object' &&
    'principal' in credentials
  ) {
    const principal = (
      credentials as { principal?: { userEntityRef?: string } }
    ).principal;
    return principal?.userEntityRef;
  }
  return undefined;
}

function definitiveDecisionForUser(
  userEntityRef: string | undefined,
): DefinitivePolicyDecision {
  if (userEntityRef === BROAD_READER) {
    return { result: AuthorizeResult.ALLOW };
  }
  return { result: AuthorizeResult.DENY };
}

function conditionalDecisionForUser(
  userEntityRef: string | undefined,
): PolicyDecision {
  switch (userEntityRef) {
    case BROAD_READER:
      return { result: AuthorizeResult.ALLOW };
    case SKILL_READER:
      return {
        result: AuthorizeResult.CONDITIONAL,
        pluginId: 'catalog',
        resourceType: 'catalog-entity',
        conditions: {
          rule: 'HAS_ANNOTATION',
          resourceType: 'catalog-entity',
          params: {
            annotation: 'rhdh.io/ai-asset-category',
            value: 'skill',
          },
        },
      };
    case OGX_READER:
      return {
        result: AuthorizeResult.CONDITIONAL,
        pluginId: 'catalog',
        resourceType: 'catalog-entity',
        conditions: {
          rule: 'HAS_ANNOTATION',
          resourceType: 'catalog-entity',
          params: {
            annotation: 'rhdh.io/ai-asset-source',
            value: 'ogx',
          },
        },
      };
    case DENIED_USER:
    case MANAGEMENT_ONLY:
    default:
      return { result: AuthorizeResult.DENY };
  }
}

async function waitForEntities(
  server: ExtendedHttpServer,
  filter: string,
  minCount: number,
  authHeader: string,
  timeoutMs = 90_000,
): Promise<Entity[]> {
  const start = Date.now();
  let lastStatus = 0;
  let lastBody: unknown;

  while (Date.now() - start < timeoutMs) {
    const response = await request(server)
      .get(`/api/catalog/entities?filter=${encodeURIComponent(filter)}`)
      .set('Authorization', authHeader);

    lastStatus = response.status;
    lastBody = response.body;

    if (response.status === 200 && Array.isArray(response.body)) {
      if (response.body.length >= minCount) {
        return response.body as Entity[];
      }
    }

    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  throw new Error(
    `Timed out waiting for at least ${minCount} entities with filter "${filter}" (last status ${lastStatus}, body ${JSON.stringify(
      lastBody,
    )})`,
  );
}

describe('AI Catalog authorization via Catalog (RHIDP-17451)', () => {
  jest.setTimeout(120_000);

  let server: ExtendedHttpServer;
  const permissionProbes: PermissionProbe[] = [];

  beforeAll(async () => {
    const backend = await startTestBackend({
      features: [
        catalogPlugin,
        catalogModuleCatalogBackendModuleAiResourceExtensions,
        catalogModuleAiModel,
        authPlugin,
        authModuleGuestProvider,
        mockServices.rootConfig.factory({ data: BASE_CONFIG }),
        mockServices.rootLogger.factory(),
        mockServices.auth.factory(),
        mockServices.httpAuth.factory({
          defaultCredentials: mockCredentials.user(BROAD_READER),
        }),
        mockServices.permissions.mock({
          authorize: async (
            requests: AuthorizePermissionRequest[],
            options,
          ) => {
            const userEntityRef = userEntityRefFromCredentials(
              options?.credentials,
            );
            return requests.map(req => {
              permissionProbes.push({
                name: req.permission.name,
                userEntityRef,
              });
              return definitiveDecisionForUser(userEntityRef);
            });
          },
          authorizeConditional: async (
            requests: QueryPermissionRequest[],
            options,
          ) => {
            const userEntityRef = userEntityRefFromCredentials(
              options?.credentials,
            );
            return requests.map(req => {
              permissionProbes.push({
                name: req.permission.name,
                userEntityRef,
              });
              return conditionalDecisionForUser(userEntityRef);
            });
          },
        }).factory,
      ],
    });
    server = backend.server;

    await waitForEntities(
      server,
      'kind=airesource',
      AI_ENTITY_NAMES.length,
      mockCredentials.user.header(BROAD_READER),
    );
  }, 120_000);

  beforeEach(() => {
    permissionProbes.length = 0;
  });

  it('allows a granted reader to list AI entities and read stored details', async () => {
    const response = await request(server)
      .get('/api/catalog/entities?filter=kind=airesource')
      .set('Authorization', mockCredentials.user.header(BROAD_READER));

    expect(response.status).toBe(200);
    const names = (response.body as Entity[])
      .map(entity => entity.metadata.name)
      .sort();
    expect(names).toEqual([...AI_ENTITY_NAMES].sort());

    const skill = (response.body as Entity[]).find(
      entity => entity.metadata.name === 'qe-rbac-skill-ogx',
    );
    expect(skill?.metadata.description).toContain('RBAC allow/deny');
    expect(skill?.metadata.annotations?.['rhdh.io/ai-asset-category']).toBe(
      'skill',
    );
    expect(skill?.spec).toMatchObject({
      type: 'skill',
      owner: 'group:default/team-a',
      usage: {
        instructions: 'Use this skill for RBAC validation',
        configuration: 'endpoint=https://skills.example.com/ogx',
      },
    });

    expect(
      permissionProbes.some(probe => probe.name === 'catalog.entity.read'),
    ).toBe(true);
    expect(
      permissionProbes.every(
        probe =>
          probe.name === 'catalog.entity.read' ||
          // Catalog may also evaluate related resource permissions during the request
          probe.name.startsWith('catalog.'),
      ),
    ).toBe(true);
    expect(
      permissionProbes.every(
        probe =>
          probe.name !== 'ai-catalog.admin' &&
          probe.name !== 'ai-catalog.manage' &&
          probe.name !== 'ai-catalog.asset.access.usage-docs',
      ),
    ).toBe(true);
  });

  it('hides denied AI entities from list and direct access', async () => {
    const listResponse = await request(server)
      .get('/api/catalog/entities?filter=kind=airesource')
      .set('Authorization', mockCredentials.user.header(DENIED_USER));

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual([]);

    const directResponse = await request(server)
      .get('/api/catalog/entities/by-name/airesource/default/qe-rbac-skill-ogx')
      .set('Authorization', mockCredentials.user.header(DENIED_USER));

    expect(directResponse.status).toBe(404);
  });

  it('does not let a management-only principal bypass catalog.entity.read', async () => {
    const listResponse = await request(server)
      .get('/api/catalog/entities?filter=kind=airesource')
      .set('Authorization', mockCredentials.user.header(MANAGEMENT_ONLY));

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toEqual([]);

    const directResponse = await request(server)
      .get('/api/catalog/entities/by-name/airesource/default/qe-rbac-agent-ogx')
      .set('Authorization', mockCredentials.user.header(MANAGEMENT_ONLY));

    expect(directResponse.status).toBe(404);
    expect(
      permissionProbes.filter(probe => probe.userEntityRef === MANAGEMENT_ONLY),
    ).not.toHaveLength(0);
    expect(
      permissionProbes
        .filter(probe => probe.userEntityRef === MANAGEMENT_ONLY)
        .every(probe => probe.name === 'catalog.entity.read'),
    ).toBe(true);
  });

  it('scopes category conditions so skill readers do not see agents', async () => {
    const response = await request(server)
      .get('/api/catalog/entities?filter=kind=airesource')
      .set('Authorization', mockCredentials.user.header(SKILL_READER));

    expect(response.status).toBe(200);
    const names = (response.body as Entity[])
      .map(entity => entity.metadata.name)
      .sort();
    expect(names).toEqual(['qe-rbac-skill-github', 'qe-rbac-skill-ogx']);
    expect(names).not.toContain('qe-rbac-agent-ogx');
  });

  it('returns different authorized views over one shared entity set by source', async () => {
    const skillView = await request(server)
      .get('/api/catalog/entities?filter=kind=airesource')
      .set('Authorization', mockCredentials.user.header(SKILL_READER));
    const ogxView = await request(server)
      .get('/api/catalog/entities?filter=kind=airesource')
      .set('Authorization', mockCredentials.user.header(OGX_READER));

    expect(skillView.status).toBe(200);
    expect(ogxView.status).toBe(200);

    const skillNames = (skillView.body as Entity[])
      .map(entity => entity.metadata.name)
      .sort();
    const ogxNames = (ogxView.body as Entity[])
      .map(entity => entity.metadata.name)
      .sort();

    expect(skillNames).toEqual(['qe-rbac-skill-github', 'qe-rbac-skill-ogx']);
    expect(ogxNames).toEqual(['qe-rbac-agent-ogx', 'qe-rbac-skill-ogx']);
    expect(skillNames).not.toEqual(ogxNames);
  });

  it('evaluates direct entity access with the entity catalog.entity.read decision', async () => {
    const allowed = await request(server)
      .get('/api/catalog/entities/by-name/airesource/default/qe-rbac-skill-ogx')
      .set('Authorization', mockCredentials.user.header(SKILL_READER));
    const deniedAgent = await request(server)
      .get('/api/catalog/entities/by-name/airesource/default/qe-rbac-agent-ogx')
      .set('Authorization', mockCredentials.user.header(SKILL_READER));

    expect(allowed.status).toBe(200);
    expect(allowed.body.metadata.name).toBe('qe-rbac-skill-ogx');
    expect(
      allowed.body.metadata.annotations?.['rhdh.io/ai-asset-version'],
    ).toBe('1.0.0');
    expect(deniedAgent.status).toBe(404);
  });
});
