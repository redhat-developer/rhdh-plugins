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
import { createDeleteConditionalPolicyAction } from './createDeleteConditionalPolicyAction';
import {
  createMockServices,
  developersConditions,
  MockResponse,
  mockFetch,
} from './testUtils';

const CONDITION_URL = '/roles/conditions/7';
const SELECTOR_URL =
  '/roles/conditions?roleEntityRef=role%3Adefault%2Fdevelopers&pluginId=catalog&resourceType=catalog-entity&actions=delete';
const selector = {
  roleEntityRef: 'role:default/developers',
  pluginId: 'catalog',
  resourceType: 'catalog-entity',
  action: 'delete',
};
const [policy] = developersConditions;

describe('createDeleteConditionalPolicyAction', () => {
  const credentials = mockCredentials.user('user:default/admin');

  function setup(routes: Record<string, MockResponse | Error>) {
    const actionsRegistry = actionsRegistryServiceMock();
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch(routes);
    createDeleteConditionalPolicyAction({
      actionsRegistry,
      auth,
      discovery,
      fetchApi: fetchApi as any,
    });
    const invoke = (
      input: Parameters<typeof actionsRegistry.invoke>[0]['input'] = { id: 7 },
    ) =>
      actionsRegistry.invoke({
        id: 'test:delete-conditional-policy',
        input,
        credentials,
      });
    return { auth, fetchApi, invoke };
  }

  it('deletes the policy by ID in one DELETE on behalf of the caller', async () => {
    const { auth, fetchApi, invoke } = setup({
      [CONDITION_URL]: { status: 204 },
    });

    const result = await invoke();

    expect(result).toEqual({ output: { id: 7, status: 204 } });
    expect(fetchApi).toHaveBeenCalledTimes(1);
    const [url, init] = fetchApi.mock.calls[0] as [string, any];
    expect(url).toBe(
      'http://backend.example.com/api/permission/roles/conditions/7',
    );
    expect(init.method).toBe('DELETE');
    expect(init.headers).toEqual({ Authorization: 'Bearer token-1' });
    expect(init.body).toBeUndefined();
    expect(auth.getPluginRequestToken).toHaveBeenCalledWith({
      onBehalfOf: credentials,
      targetPluginId: 'permission',
    });
  });

  it('deletes only the policy that matches the selector', async () => {
    const { auth, fetchApi, invoke } = setup({
      [SELECTOR_URL]: {
        status: 200,
        body: [
          { ...policy, id: 8, roleEntityRef: 'role:default/other' },
          { ...policy, id: 9, pluginId: 'other-plugin' },
          { ...policy, id: 10, resourceType: 'other-resource' },
          { ...policy, id: 11, permissionMapping: ['update'] },
          {
            ...policy,
            permissionMapping: [
              { name: 'catalog.entity.delete', action: 'delete' },
            ],
          },
        ],
      },
      [CONDITION_URL]: { status: 204 },
    });

    await expect(invoke({ selector })).resolves.toEqual({
      output: { id: 7, status: 204 },
    });
    expect(fetchApi).toHaveBeenCalledTimes(2);
    expect(fetchApi).toHaveBeenNthCalledWith(
      1,
      `http://backend.example.com/api/permission${SELECTOR_URL}`,
      expect.objectContaining({ method: 'GET' }),
    );
    expect(fetchApi).toHaveBeenNthCalledWith(
      2,
      `http://backend.example.com/api/permission${CONDITION_URL}`,
      expect.objectContaining({ method: 'DELETE' }),
    );
    expect(auth.getPluginRequestToken.mock.calls).toEqual([
      [{ onBehalfOf: credentials, targetPluginId: 'permission' }],
      [{ onBehalfOf: credentials, targetPluginId: 'permission' }],
    ]);
  });

  it('uses the permission name to distinguish policies with the same action', async () => {
    const { invoke } = setup({
      [SELECTOR_URL]: {
        status: 200,
        body: [
          {
            ...policy,
            permissionMapping: [
              { name: 'catalog.entity.delete', action: 'delete' },
            ],
          },
          {
            ...policy,
            id: 8,
            permissionMapping: [
              { name: 'catalog.location.delete', action: 'delete' },
            ],
          },
          { ...policy, id: 9 },
        ],
      },
      [CONDITION_URL]: { status: 204 },
    });

    await expect(
      invoke({
        selector: { ...selector, permissionName: 'catalog.entity.delete' },
      }),
    ).resolves.toEqual({ output: { id: 7, status: 204 } });
  });

  it.each([
    ['no visible match', { status: 200, body: [] }, 'NotFoundError'],
    [
      'multiple matches',
      { status: 200, body: [policy, { ...policy, id: 8 }] },
      'ConflictError',
    ],
    [
      'an invalid ID',
      { status: 200, body: [{ ...policy, id: 0 }] },
      'ServiceUnavailableError',
    ],
    ['a denied lookup', { status: 403 }, 'NotAllowedError'],
  ])('does not write after %s', async (_name, response, name) => {
    const { fetchApi, invoke } = setup({ [SELECTOR_URL]: response });

    await expect(invoke({ selector })).rejects.toMatchObject({ name });
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it('reports a missing or hidden policy ID as not found', async () => {
    const { fetchApi, invoke } = setup({
      '/roles/conditions/404': {
        status: 404,
        body: { error: { message: 'A condition with id 404 was not found' } },
      },
    });

    await expect(invoke({ id: 404 })).rejects.toMatchObject({
      name: 'NotFoundError',
      message:
        'The requested RBAC resource was not found or is not visible to the caller.',
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it('reports a denial for the caller or the target role with the backend message', async () => {
    const { invoke } = setup({
      [CONDITION_URL]: {
        status: 403,
        body: {
          error: { message: 'Only credential principal with type user' },
        },
      },
    });

    await expect(invoke()).rejects.toMatchObject({
      name: 'NotAllowedError',
      message:
        'The caller is not permitted to perform this RBAC operation: Only credential principal with type user',
    });
  });

  it.each([
    [{ status: 400 }, 'InputError'],
    [{ status: 401 }, 'AuthenticationError'],
    [{ status: 409 }, 'ConflictError'],
  ])(
    'reports a backend rejection (%#) without retrying',
    async (response, errorName) => {
      const { fetchApi, invoke } = setup({ [CONDITION_URL]: response });

      await expect(invoke()).rejects.toMatchObject({ name: errorName });
      expect(fetchApi).toHaveBeenCalledTimes(1);
    },
  );

  it.each([[{ status: 500 }], [new Error('ECONNRESET')]])(
    'reports an unknown outcome without retrying or reading back (%#)',
    async response => {
      const { fetchApi, invoke } = setup({ [CONDITION_URL]: response });

      await expect(invoke()).rejects.toMatchObject({
        name: 'ServiceUnavailableError',
        message: expect.stringContaining('may already have taken effect'),
      });
      expect(fetchApi).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    ['a missing ID and selector', {}],
    ['an ID and selector together', { id: 7, selector }],
    [
      'a selector with an invalid action',
      { selector: { ...selector, action: 'allow' } },
    ],
    ['a non-integer ID', { id: 1.5 }],
    ['a negative ID', { id: -1 }],
    ['a string ID', { id: '7' }],
  ])('rejects %s before any request', async (_name, input) => {
    const { fetchApi, invoke } = setup({ [CONDITION_URL]: { status: 204 } });

    await expect(invoke(input)).rejects.toMatchObject({ name: 'InputError' });
    expect(fetchApi).not.toHaveBeenCalled();
  });
});
