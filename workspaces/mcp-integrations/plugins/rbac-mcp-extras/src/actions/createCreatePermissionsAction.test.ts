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
import { createCreatePermissionsAction } from './createCreatePermissionsAction';
import { createMockServices, MockResponse, mockFetch } from './testUtils';

const POLICIES_URL = '/policies';

const readRule = {
  entityReference: 'role:default/developers',
  permission: 'catalog-entity',
  policy: 'read',
  effect: 'allow',
};

const createRule = {
  entityReference: 'role:default/developers',
  permission: 'catalog.entity.create',
  policy: 'create',
  effect: 'deny',
};

describe('createCreatePermissionsAction', () => {
  const credentials = mockCredentials.user('user:default/admin');

  function setup(response: MockResponse | Error) {
    const actionsRegistry = actionsRegistryServiceMock();
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch({ [POLICIES_URL]: response });
    createCreatePermissionsAction({
      actionsRegistry,
      auth,
      discovery,
      fetchApi: fetchApi as any,
    });
    const invoke = (
      permissions: Array<Record<string, string | Record<string, string>>> = [
        readRule,
        createRule,
      ],
    ) =>
      actionsRegistry.invoke({
        id: 'test:create-permissions',
        input: { permissions },
        credentials,
      });
    return { auth, fetchApi, invoke };
  }

  it('adds the rules in one POST on behalf of the caller and acknowledges them', async () => {
    const { auth, fetchApi, invoke } = setup({ status: 201 });

    const result = await invoke();

    expect(result).toEqual({
      output: { roleEntityRefs: ['role:default/developers'], status: 201 },
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
    const [url, init] = fetchApi.mock.calls[0] as [string, any];
    expect(url).toBe('http://backend.example.com/api/permission/policies');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({
      Authorization: 'Bearer token-1',
      'Content-Type': 'application/json',
    });
    expect(JSON.parse(init.body)).toEqual([readRule, createRule]);
    expect(auth.getPluginRequestToken).toHaveBeenCalledWith({
      onBehalfOf: credentials,
      targetPluginId: 'permission',
    });
  });

  it('submits rules for several roles as a single batch', async () => {
    const opsRule = { ...readRule, entityReference: 'role:default/ops' };
    const { fetchApi, invoke } = setup({ status: 201 });

    const result = await invoke([readRule, opsRule, createRule]);

    expect(result.output).toEqual({
      roleEntityRefs: ['role:default/developers', 'role:default/ops'],
      status: 201,
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
    const [, init] = fetchApi.mock.calls[0] as [string, any];
    expect(JSON.parse(init.body)).toEqual([readRule, opsRule, createRule]);
  });

  it('forwards only rule fields, e.g. when rules are copied from get-role', async () => {
    const { fetchApi, invoke } = setup({ status: 201 });

    await invoke([{ ...readRule, metadata: { source: 'rest' } }]);

    const [, init] = fetchApi.mock.calls[0] as [string, any];
    expect(JSON.parse(init.body)).toEqual([readRule]);
  });

  it.each([
    [
      { status: 400, body: { error: { message: 'Invalid policy' } } },
      'InputError',
    ],
    [{ status: 401 }, 'AuthenticationError'],
    [{ status: 403 }, 'NotAllowedError'],
    [{ status: 404 }, 'NotFoundError'],
  ])(
    'reports a backend rejection (%#) without retrying',
    async (response, errorName) => {
      const { fetchApi, invoke } = setup(response);

      await expect(invoke()).rejects.toMatchObject({ name: errorName });
      expect(fetchApi).toHaveBeenCalledTimes(1);
    },
  );

  it('reports a rule for a role managed outside the REST API as a denial', async () => {
    const { invoke } = setup({
      status: 403,
      body: {
        error: {
          message:
            "Unable to add policy role:default/csv-admins,catalog-entity,read,allow: source does not match originating role role:default/csv-admins, consider making changes to the 'CSV-FILE'",
        },
      },
    });

    await expect(invoke()).rejects.toMatchObject({
      name: 'NotAllowedError',
      message:
        "The caller is not permitted to perform this RBAC operation: Unable to add policy role:default/csv-admins,catalog-entity,read,allow: source does not match originating role role:default/csv-admins, consider making changes to the 'CSV-FILE'",
    });
  });

  it('reports duplicate or already stored rules as a conflict', async () => {
    const { fetchApi, invoke } = setup({
      status: 409,
      body: {
        error: {
          message:
            "Policy 'role:default/developers, catalog-entity, read, allow' has been already stored",
        },
      },
    });

    await expect(invoke([readRule, readRule])).rejects.toMatchObject({
      name: 'ConflictError',
      message:
        "The RBAC backend reported a conflict: Policy 'role:default/developers, catalog-entity, read, allow' has been already stored",
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it.each([
    [{ status: 500 }],
    [{ status: 201, bodyError: new Error('socket hang up') }],
    [new Error('ECONNRESET')],
  ])(
    'reports an unknown outcome without retrying or reading back (%#)',
    async response => {
      const { fetchApi, invoke } = setup(response);

      await expect(invoke()).rejects.toMatchObject({
        name: 'ServiceUnavailableError',
        message: expect.stringContaining('may already have taken effect'),
      });
      expect(fetchApi).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    ['an empty rule list', []],
    [
      'a non-role entity reference',
      [{ ...readRule, entityReference: 'user:default/alice' }],
    ],
    ['an unknown action', [{ ...readRule, policy: 'write' }]],
    ['an unknown effect', [{ ...readRule, effect: 'maybe' }]],
    ['an empty permission', [{ ...readRule, permission: '' }]],
  ])('rejects %s before any request', async (_name, permissions) => {
    const { fetchApi, invoke } = setup({ status: 201 });

    await expect(invoke(permissions)).rejects.toMatchObject({
      name: 'InputError',
    });
    expect(fetchApi).not.toHaveBeenCalled();
  });
});
