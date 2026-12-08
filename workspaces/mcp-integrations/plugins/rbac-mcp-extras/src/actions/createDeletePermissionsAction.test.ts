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
import { createDeletePermissionsAction } from './createDeletePermissionsAction';
import { createMockServices, MockResponse, mockFetch } from './testUtils';

const POLICY_URL = '/policies/role/default/developers';

const allowRead = {
  permission: 'catalog-entity',
  policy: 'read',
  effect: 'allow',
};
const denyCreate = {
  permission: 'catalog.entity.create',
  policy: 'create',
  effect: 'deny',
};

describe('createDeletePermissionsAction', () => {
  const credentials = mockCredentials.user('user:default/admin');

  function setup(routes: Record<string, MockResponse | Error>) {
    const actionsRegistry = actionsRegistryServiceMock();
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch(routes);
    createDeletePermissionsAction({
      actionsRegistry,
      auth,
      discovery,
      fetchApi: fetchApi as any,
    });
    const invoke = (input: Record<string, unknown> = {}) =>
      actionsRegistry.invoke({
        id: 'test:delete-permissions',
        input: {
          roleEntityRef: 'role:default/developers',
          permissions: [allowRead],
          ...input,
        },
        credentials,
      });
    return { auth, fetchApi, invoke };
  }

  it('removes only the selected rules in one DELETE on behalf of the caller', async () => {
    const { auth, fetchApi, invoke } = setup({ [POLICY_URL]: { status: 204 } });

    const result = await invoke();

    expect(result).toEqual({
      output: { roleEntityRef: 'role:default/developers', status: 204 },
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
    const [url, init] = fetchApi.mock.calls[0] as [string, any];
    expect(url).toBe(
      'http://backend.example.com/api/permission/policies/role/default/developers',
    );
    expect(init.method).toBe('DELETE');
    expect(init.headers.Authorization).toBe('Bearer token-1');
    // Exactly the selected rule, so the role's other rules are kept.
    expect(JSON.parse(init.body)).toEqual([allowRead]);
    expect(auth.getPluginRequestToken).toHaveBeenCalledWith({
      onBehalfOf: credentials,
      targetPluginId: 'permission',
    });
  });

  it('removes several rules as a single batch', async () => {
    const { fetchApi, invoke } = setup({ [POLICY_URL]: { status: 204 } });

    await invoke({ permissions: [allowRead, denyCreate] });

    expect(fetchApi).toHaveBeenCalledTimes(1);
    const [, init] = fetchApi.mock.calls[0] as [string, any];
    expect(JSON.parse(init.body)).toEqual([allowRead, denyCreate]);
  });

  it('forwards only rule fields, e.g. when rules are copied from get-role', async () => {
    const { fetchApi, invoke } = setup({ [POLICY_URL]: { status: 204 } });

    await invoke({
      permissions: [
        {
          ...allowRead,
          entityReference: 'role:default/other',
          metadata: { source: 'rest' },
        },
      ],
    });

    const [url, init] = fetchApi.mock.calls[0] as [string, any];
    expect(url).toContain(POLICY_URL);
    expect(JSON.parse(init.body)).toEqual([allowRead]);
  });

  it('reports a missing rule without removing anything else', async () => {
    const { fetchApi, invoke } = setup({
      [POLICY_URL]: {
        status: 404,
        body: { error: { message: 'Policy not found' } },
      },
    });

    await expect(invoke()).rejects.toMatchObject({
      name: 'NotFoundError',
      message:
        'The requested RBAC resource was not found or is not visible to the caller.',
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it.each([
    [{ status: 400 }, 'InputError'],
    [{ status: 401 }, 'AuthenticationError'],
    [{ status: 403 }, 'NotAllowedError'],
    [{ status: 409 }, 'ConflictError'],
  ])(
    'reports a backend rejection (%#) without retrying',
    async (response, errorName) => {
      const { fetchApi, invoke } = setup({ [POLICY_URL]: response });

      await expect(invoke()).rejects.toMatchObject({ name: errorName });
      expect(fetchApi).toHaveBeenCalledTimes(1);
    },
  );

  it.each([[{ status: 500 }], [new Error('ECONNRESET')]])(
    'reports an unknown outcome without retrying or reading back (%#)',
    async response => {
      const { fetchApi, invoke } = setup({ [POLICY_URL]: response });

      await expect(invoke()).rejects.toMatchObject({
        name: 'ServiceUnavailableError',
        message: expect.stringContaining('may already have taken effect'),
      });
      expect(fetchApi).toHaveBeenCalledTimes(1);
    },
  );

  it('encodes the role reference in the request path', async () => {
    const { fetchApi, invoke } = setup({
      '/policies/role/team-a/my%20role': { status: 204 },
    });

    await expect(
      invoke({ roleEntityRef: 'role:team-a/my role' }),
    ).resolves.toEqual({
      output: { roleEntityRef: 'role:team-a/my role', status: 204 },
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['an invalid role reference', { roleEntityRef: 'role:default/a/b' }],
    ['an empty rule list', { permissions: [] }],
    ['an unknown action', { permissions: [{ ...allowRead, policy: 'write' }] }],
    ['an unknown effect', { permissions: [{ ...allowRead, effect: 'maybe' }] }],
    [
      'an empty permission',
      { permissions: [{ ...allowRead, permission: '' }] },
    ],
  ])('rejects %s before any request', async (_name, input) => {
    const { fetchApi, invoke } = setup({ [POLICY_URL]: { status: 204 } });

    await expect(invoke(input)).rejects.toMatchObject({ name: 'InputError' });
    expect(fetchApi).not.toHaveBeenCalled();
  });
});
