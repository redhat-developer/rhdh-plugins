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
import { AuthService, DiscoveryService } from '@backstage/backend-plugin-api';

/*
 * Test helpers and response fixtures for the RBAC backend REST API. The
 * fixture shapes follow the read routes of
 * `@backstage-community/plugin-rbac-backend` 8.2.1.
 */

export const RBAC_BASE_URL = 'http://backend.example.com/api/permission';

export type MockResponse = {
  status: number;
  body?: unknown;
  rawBody?: string;
  /** Makes reading the body fail after the headers arrived. */
  bodyError?: Error;
};

export function createMockServices() {
  const discovery = {
    getBaseUrl: jest.fn().mockResolvedValue(RBAC_BASE_URL),
    getExternalBaseUrl: jest.fn(),
  };
  let tokenCount = 0;
  const auth = {
    getPluginRequestToken: jest.fn().mockImplementation(async () => {
      tokenCount += 1;
      return { token: `token-${tokenCount}` };
    }),
    getOwnServiceCredentials: jest.fn(),
  };
  return {
    discovery: discovery as unknown as DiscoveryService & typeof discovery,
    auth: auth as unknown as AuthService & typeof auth,
  };
}

/**
 * Creates a fetch mock that responds per request URL (relative to
 * {@link RBAC_BASE_URL}). Unknown URLs fail the test.
 */
export function mockFetch(routes: Record<string, MockResponse | Error>) {
  return jest.fn(async (url: string, _init?: unknown) => {
    const relative = url.startsWith(RBAC_BASE_URL)
      ? url.slice(RBAC_BASE_URL.length)
      : url;
    const route = routes[relative];
    if (!route) {
      throw new Error(`Unexpected request to ${url}`);
    }
    if (route instanceof Error) {
      throw route;
    }
    const text =
      route.rawBody ??
      (route.body === undefined ? '' : JSON.stringify(route.body));
    return {
      ok: route.status >= 200 && route.status < 300,
      status: route.status,
      statusText: '',
      text: async () => {
        if (route.bodyError) {
          throw route.bodyError;
        }
        return text;
      },
    };
  });
}

export const developersRole = {
  memberReferences: ['group:default/dev-team', 'user:default/alice'],
  name: 'role:default/developers',
  metadata: {
    source: 'rest',
    description: 'Developer access',
    author: 'user:default/admin',
    modifiedBy: 'user:default/admin',
    owner: 'group:default/platform',
    createdAt: '2026-01-01T00:00:00.000Z',
    lastModified: '2026-01-02T00:00:00.000Z',
  },
};

export const csvRole = {
  memberReferences: ['user:default/bob'],
  name: 'role:default/csv-admins',
  metadata: { source: 'csv-file' },
};

/** A migrated role, for which the RBAC backend returns unset metadata as `null`. */
export const migratedRole = {
  memberReferences: ['group:default/ops'],
  name: 'role:default/migrated',
  metadata: {
    source: 'rest',
    description: null,
    author: null,
    modifiedBy: null,
    owner: null,
    createdAt: null,
    lastModified: null,
  },
};

export const developersPolicies = [
  {
    entityReference: 'role:default/developers',
    permission: 'catalog-entity',
    policy: 'read',
    effect: 'allow',
    metadata: { source: 'rest' },
  },
  {
    entityReference: 'role:default/developers',
    permission: 'catalog.entity.create',
    policy: 'create',
    effect: 'deny',
    metadata: { source: 'rest' },
  },
];

export const developersConditions = [
  {
    id: 7,
    result: 'CONDITIONAL',
    roleEntityRef: 'role:default/developers',
    pluginId: 'catalog',
    resourceType: 'catalog-entity',
    permissionMapping: ['update', 'delete'],
    conditions: {
      anyOf: [
        {
          rule: 'IS_ENTITY_OWNER',
          resourceType: 'catalog-entity',
          params: { claims: ['$ownerRefs'] },
        },
        {
          rule: 'IS_ENTITY_KIND',
          resourceType: 'catalog-entity',
          params: { kinds: ['Component'] },
        },
      ],
    },
  },
];

export const pluginPolicies = [
  {
    pluginId: 'catalog',
    policies: [
      {
        name: 'catalog.entity.read',
        policy: 'read',
        resourceType: 'catalog-entity',
      },
      { name: 'catalog.entity.create', policy: 'create' },
    ],
  },
  {
    pluginId: 'scaffolder',
    policies: [
      {
        name: 'scaffolder.template.parameter.read',
        policy: 'read',
        resourceType: 'scaffolder-template',
      },
    ],
  },
];

export const pluginConditionRules = [
  {
    pluginId: 'catalog',
    rules: [
      {
        name: 'HAS_LABEL',
        description: 'Allow entities with the specified label',
        resourceType: 'catalog-entity',
        paramsSchema: {
          $schema: 'http://json-schema.org/draft-07/schema#',
          type: 'object',
          properties: {
            label: { type: 'string', description: 'Name of the label' },
          },
          required: ['label'],
          additionalProperties: false,
        },
      },
    ],
  },
];
