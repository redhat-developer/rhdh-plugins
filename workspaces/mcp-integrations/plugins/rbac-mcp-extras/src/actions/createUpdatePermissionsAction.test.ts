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
import { createUpdatePermissionsAction } from './createUpdatePermissionsAction';
import { createMockServices, MockResponse, mockFetch } from './testUtils';

const POLICY_URL = '/policies/role/default/developers';

const allowDelete = {
  permission: 'catalog-entity',
  policy: 'delete',
  effect: 'allow',
};
const denyDelete = { ...allowDelete, effect: 'deny' };
const allowUpdate = { ...allowDelete, policy: 'update' };

describe('createUpdatePermissionsAction', () => {
  const credentials = mockCredentials.user('user:default/admin');

  function setup(routes: Record<string, MockResponse | Error>) {
    const actionsRegistry = actionsRegistryServiceMock();
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch(routes);
    createUpdatePermissionsAction({
      actionsRegistry,
      auth,
      discovery,
      fetchApi: fetchApi as any,
    });
    const invoke = (input: Record<string, unknown> = {}) =>
      actionsRegistry.invoke({
        id: 'test:update-permissions',
        input: {
          roleEntityRef: 'role:default/developers',
          oldPolicy: [allowDelete],
          newPolicy: [denyDelete],
          ...input,
        },
        credentials,
      });
    return { auth, fetchApi, invoke };
  }

  it('sends the old and new rules in one PUT on behalf of the caller', async () => {
    const { auth, fetchApi, invoke } = setup({ [POLICY_URL]: { status: 200 } });

    const result = await invoke();

    expect(result).toEqual({
      output: { roleEntityRef: 'role:default/developers', status: 200 },
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
    const [url, init] = fetchApi.mock.calls[0] as [string, any];
    expect(url).toBe(
      'http://backend.example.com/api/permission/policies/role/default/developers',
    );
    expect(init.method).toBe('PUT');
    expect(init.headers.Authorization).toBe('Bearer token-1');
    expect(JSON.parse(init.body)).toEqual({
      oldPolicy: [allowDelete],
      newPolicy: [denyDelete],
    });
    expect(auth.getPluginRequestToken).toHaveBeenCalledWith({
      onBehalfOf: credentials,
      targetPluginId: 'permission',
    });
  });

  it('passes a multi-rule update through unchanged', async () => {
    const { fetchApi, invoke } = setup({ [POLICY_URL]: { status: 200 } });

    await invoke({
      oldPolicy: [allowDelete],
      newPolicy: [denyDelete, allowUpdate],
    });

    expect(fetchApi).toHaveBeenCalledTimes(1);
    const [, init] = fetchApi.mock.calls[0] as [string, any];
    expect(JSON.parse(init.body)).toEqual({
      oldPolicy: [allowDelete],
      newPolicy: [denyDelete, allowUpdate],
    });
  });

  it('forwards only rule fields, e.g. when rules are copied from get-role', async () => {
    const { fetchApi, invoke } = setup({ [POLICY_URL]: { status: 200 } });

    await invoke({
      oldPolicy: [
        {
          ...allowDelete,
          entityReference: 'role:default/other',
          metadata: { source: 'rest' },
        },
      ],
      newPolicy: [
        {
          ...denyDelete,
          entityReference: 'role:default/other',
          metadata: { source: 'rest' },
        },
      ],
    });

    const [url, init] = fetchApi.mock.calls[0] as [string, any];
    expect(url).toContain(POLICY_URL);
    expect(JSON.parse(init.body)).toEqual({
      oldPolicy: [allowDelete],
      newPolicy: [denyDelete],
    });
  });

  it('acknowledges an update the backend found nothing to change for', async () => {
    const { invoke } = setup({ [POLICY_URL]: { status: 204 } });

    await expect(
      invoke({ oldPolicy: [allowDelete], newPolicy: [allowDelete] }),
    ).resolves.toEqual({
      output: { roleEntityRef: 'role:default/developers', status: 204 },
    });
  });

  it('reports an unsupported batch rejected by the backend without splitting it', async () => {
    const { fetchApi, invoke } = setup({
      [POLICY_URL]: {
        status: 400,
        body: {
          error: {
            message:
              "'oldPolicy' object has more permission policies compared to 'newPolicy' object",
          },
        },
      },
    });

    await expect(
      invoke({
        oldPolicy: [allowDelete, allowUpdate],
        newPolicy: [denyDelete],
      }),
    ).rejects.toMatchObject({
      name: 'InputError',
      message:
        "The RBAC backend rejected the request: 'oldPolicy' object has more permission policies compared to 'newPolicy' object",
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it.each([
    [{ status: 401 }, 'AuthenticationError'],
    [{ status: 403 }, 'NotAllowedError'],
    [{ status: 404 }, 'NotFoundError'],
    [{ status: 409 }, 'ConflictError'],
  ])(
    'reports a backend rejection (%#) without retrying',
    async (response, errorName) => {
      const { fetchApi, invoke } = setup({ [POLICY_URL]: response });

      await expect(invoke()).rejects.toMatchObject({ name: errorName });
      expect(fetchApi).toHaveBeenCalledTimes(1);
    },
  );

  it.each([[{ status: 503 }], [new Error('ECONNRESET')]])(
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
      '/policies/role/team-a/my%20role': { status: 200 },
    });

    await expect(
      invoke({ roleEntityRef: 'role:team-a/my role' }),
    ).resolves.toEqual({
      output: { roleEntityRef: 'role:team-a/my role', status: 200 },
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['an invalid role reference', { roleEntityRef: 'developers' }],
    ['an empty oldPolicy', { oldPolicy: [] }],
    ['an empty newPolicy', { newPolicy: [] }],
    ['an unknown action', { newPolicy: [{ ...denyDelete, policy: 'write' }] }],
    ['an unknown effect', { newPolicy: [{ ...denyDelete, effect: 'maybe' }] }],
    [
      'an empty permission',
      { oldPolicy: [{ ...allowDelete, permission: '' }] },
    ],
  ])('rejects %s before any request', async (_name, input) => {
    const { fetchApi, invoke } = setup({ [POLICY_URL]: { status: 200 } });

    await expect(invoke(input)).rejects.toMatchObject({ name: 'InputError' });
    expect(fetchApi).not.toHaveBeenCalled();
  });
});
