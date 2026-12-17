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
import { mockCredentials } from '@backstage/backend-test-utils';
import { actionsRegistryServiceMock } from '@backstage/backend-test-utils/alpha';
import { createGetRoleAction } from './createGetRoleAction';
import { NOT_FOUND_OR_NOT_VISIBLE } from './rbacRequest';
import {
  createMockServices,
  developersConditions,
  developersPolicies,
  developersRole,
  migratedRole,
  MockResponse,
  mockFetch,
} from './testUtils';

const ROLE_URL = '/roles/role/default/developers';
const POLICIES_URL = '/policies?entityRef=role%3Adefault%2Fdevelopers';
const CONDITIONS_URL =
  '/roles/conditions?roleEntityRef=role%3Adefault%2Fdevelopers';

describe('createGetRoleAction', () => {
  const credentials = mockCredentials.user('user:default/alice');

  function setup(routes: Record<string, MockResponse | Error>) {
    const actionsRegistry = actionsRegistryServiceMock();
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch(routes);
    createGetRoleAction({
      actionsRegistry,
      auth,
      discovery,
      fetchApi: fetchApi as any,
    });
    const invoke = (roleEntityRef = 'role:default/developers') =>
      actionsRegistry.invoke({
        id: 'test:get-role',
        input: { roleEntityRef },
        credentials,
      });
    return { auth, fetchApi, invoke };
  }

  const allRoutes = {
    [ROLE_URL]: { status: 200, body: [developersRole] },
    [POLICIES_URL]: { status: 200, body: developersPolicies },
    [CONDITIONS_URL]: { status: 200, body: developersConditions },
  };

  it('returns membership, permission rules and conditional policies with IDs', async () => {
    const { invoke } = setup(allRoutes);

    const result = await invoke();

    expect(result).toEqual({
      output: {
        role: developersRole,
        permissions: developersPolicies,
        conditionalPolicies: developersConditions,
      },
    });
  });

  it('forwards the caller identity on every constituent read', async () => {
    const { auth, fetchApi, invoke } = setup(allRoutes);

    await invoke();

    expect(fetchApi).toHaveBeenCalledTimes(3);
    expect(auth.getPluginRequestToken).toHaveBeenCalledTimes(3);
    for (const call of auth.getPluginRequestToken.mock.calls) {
      expect(call[0]).toEqual({
        onBehalfOf: credentials,
        targetPluginId: 'permission',
      });
    }
  });

  it('returns empty assignments for a visible role without rules or conditions', async () => {
    const { fetchApi, invoke } = setup({
      [ROLE_URL]: { status: 200, body: [developersRole] },
      [POLICIES_URL]: { status: 200, body: [] },
      [CONDITIONS_URL]: { status: 200, body: [] },
    });

    const result = await invoke();

    expect(result).toEqual({
      output: {
        role: developersRole,
        permissions: [],
        conditionalPolicies: [],
      },
    });
    // The ambiguous role-specific policies endpoint is never used.
    expect(fetchApi).not.toHaveBeenCalledWith(
      expect.stringContaining('/policies/role/'),
      expect.anything(),
    );
  });

  it('accepts a role whose metadata the backend returns as null', async () => {
    const migratedRef = encodeURIComponent('role:default/migrated');
    const { invoke } = setup({
      '/roles/role/default/migrated': { status: 200, body: [migratedRole] },
      [`/policies?entityRef=${migratedRef}`]: { status: 200, body: [] },
      [`/roles/conditions?roleEntityRef=${migratedRef}`]: {
        status: 200,
        body: [],
      },
    });

    await expect(invoke('role:default/migrated')).resolves.toEqual({
      output: {
        role: migratedRole,
        permissions: [],
        conditionalPolicies: [],
      },
    });
  });

  it('fails without leaking data when the role is hidden or missing', async () => {
    const { fetchApi, invoke } = setup({
      [ROLE_URL]: { status: 404, body: { error: { name: 'NotFoundError' } } },
      [POLICIES_URL]: { status: 200, body: developersPolicies },
      [CONDITIONS_URL]: { status: 200, body: developersConditions },
    });

    await expect(invoke()).rejects.toMatchObject({
      name: 'NotFoundError',
      message:
        'The requested RBAC resource was not found or is not visible to the caller.',
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it('fails when the role response does not contain the requested role', async () => {
    const { invoke } = setup({
      ...allRoutes,
      [ROLE_URL]: {
        status: 200,
        body: [{ ...developersRole, name: 'role:default/other' }],
      },
    });

    await expect(invoke()).rejects.toMatchObject({
      name: 'NotFoundError',
      message: NOT_FOUND_OR_NOT_VISIBLE,
    });
  });

  it.each([
    ['role', ROLE_URL, { status: 403 }, 'NotAllowedError'],
    ['policies', POLICIES_URL, { status: 403 }, 'NotAllowedError'],
    ['policies', POLICIES_URL, { status: 500 }, 'ServiceUnavailableError'],
    ['conditions', CONDITIONS_URL, { status: 403 }, 'NotAllowedError'],
    [
      'conditions',
      CONDITIONS_URL,
      new Error('ECONNRESET'),
      'ServiceUnavailableError',
    ],
    [
      'conditions',
      CONDITIONS_URL,
      { status: 200, body: [{ id: 'not-a-number' }] },
      'ServiceUnavailableError',
    ],
  ])(
    'fails the whole action when the %s read fails (%#)',
    async (_name, url, response, errorName) => {
      const { invoke } = setup({ ...allRoutes, [url]: response });

      await expect(invoke()).rejects.toMatchObject({ name: errorName });
    },
  );

  it('only returns assignments that belong to the requested role', async () => {
    const { invoke } = setup({
      ...allRoutes,
      [POLICIES_URL]: {
        status: 200,
        body: [
          ...developersPolicies,
          { ...developersPolicies[0], entityReference: 'role:default/other' },
        ],
      },
      [CONDITIONS_URL]: {
        status: 200,
        body: [
          ...developersConditions,
          {
            ...developersConditions[0],
            id: 8,
            roleEntityRef: 'role:default/other',
          },
        ],
      },
    });

    const result = await invoke();

    expect(result.output).toMatchObject({
      permissions: developersPolicies,
      conditionalPolicies: developersConditions,
    });
  });

  it('encodes the role reference in request paths and queries', async () => {
    const { fetchApi, invoke } = setup({
      '/roles/role/team-a/my%20role': {
        status: 200,
        body: [{ name: 'role:team-a/my role', memberReferences: [] }],
      },
      '/policies?entityRef=role%3Ateam-a%2Fmy+role': {
        status: 200,
        body: [],
      },
      '/roles/conditions?roleEntityRef=role%3Ateam-a%2Fmy+role': {
        status: 200,
        body: [],
      },
    });

    await expect(invoke('role:team-a/my role')).resolves.toEqual({
      output: {
        role: { name: 'role:team-a/my role', memberReferences: [] },
        permissions: [],
        conditionalPolicies: [],
      },
    });
    expect(fetchApi).toHaveBeenCalledTimes(3);
  });

  it.each([
    'developers',
    'user:default/alice',
    'role:developers',
    'role:default/a/b',
  ])('rejects the invalid role reference %s before any request', async ref => {
    const { fetchApi, invoke } = setup(allRoutes);

    await expect(invoke(ref)).rejects.toMatchObject({ name: 'InputError' });
    expect(fetchApi).not.toHaveBeenCalled();
  });
});
