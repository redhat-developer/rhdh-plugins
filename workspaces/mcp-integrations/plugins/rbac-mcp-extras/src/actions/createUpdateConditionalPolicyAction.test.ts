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
import { createUpdateConditionalPolicyAction } from './createUpdateConditionalPolicyAction';
import {
  createMockServices,
  developersConditions,
  MockResponse,
  mockFetch,
} from './testUtils';

const CONDITION_URL = '/roles/conditions/7';

const { id: _id, result: _result, ...existingPolicy } = developersConditions[0];

const updatedConditions = {
  allOf: [
    {
      rule: 'IS_ENTITY_OWNER',
      resourceType: 'catalog-entity',
      params: { claims: ['$ownerRefs'] },
    },
    {
      not: {
        rule: 'IS_ENTITY_KIND',
        resourceType: 'catalog-entity',
        params: { kinds: ['System'] },
      },
    },
  ],
};

describe('createUpdateConditionalPolicyAction', () => {
  const credentials = mockCredentials.user('user:default/admin');

  function setup(routes: Record<string, MockResponse | Error>) {
    const actionsRegistry = actionsRegistryServiceMock();
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch(routes);
    createUpdateConditionalPolicyAction({
      actionsRegistry,
      auth,
      discovery,
      fetchApi: fetchApi as any,
    });
    const invoke = (input: Record<string, unknown> = {}) =>
      actionsRegistry.invoke({
        id: 'test:update-conditional-policy',
        input: {
          ...existingPolicy,
          id: 7,
          conditions: updatedConditions,
          ...input,
        },
        credentials,
      });
    return { auth, fetchApi, invoke };
  }

  it('replaces the policy by ID in one PUT on behalf of the caller', async () => {
    const { auth, fetchApi, invoke } = setup({
      [CONDITION_URL]: { status: 200 },
    });

    const result = await invoke();

    expect(result).toEqual({ output: { id: 7, status: 200 } });
    expect(fetchApi).toHaveBeenCalledTimes(1);
    const [url, init] = fetchApi.mock.calls[0] as [string, any];
    expect(url).toBe(
      'http://backend.example.com/api/permission/roles/conditions/7',
    );
    expect(init.method).toBe('PUT');
    expect(init.headers).toEqual({
      Authorization: 'Bearer token-1',
      'Content-Type': 'application/json',
    });
    // The ID is only sent in the path, and the policy stays conditional.
    expect(JSON.parse(init.body)).toEqual({
      ...existingPolicy,
      conditions: updatedConditions,
      result: 'CONDITIONAL',
    });
    expect(auth.getPluginRequestToken).toHaveBeenCalledWith({
      onBehalfOf: credentials,
      targetPluginId: 'permission',
    });
  });

  it('looks up the existing policy independently of its replacement', async () => {
    const selectorUrl =
      '/roles/conditions?roleEntityRef=role%3Adefault%2Fdevelopers&pluginId=catalog&resourceType=catalog-entity&actions=update';
    const { fetchApi, invoke } = setup({
      [selectorUrl]: { status: 200, body: developersConditions },
      [CONDITION_URL]: { status: 200 },
    });

    await expect(
      invoke({
        id: undefined,
        selector: {
          roleEntityRef: 'role:default/developers',
          pluginId: 'catalog',
          resourceType: 'catalog-entity',
          action: 'update',
        },
        permissionMapping: ['delete'],
      }),
    ).resolves.toEqual({ output: { id: 7, status: 200 } });

    expect(fetchApi).toHaveBeenCalledTimes(2);
    expect(fetchApi).toHaveBeenNthCalledWith(
      1,
      `http://backend.example.com/api/permission${selectorUrl}`,
      expect.objectContaining({ method: 'GET' }),
    );
    const [url, init] = fetchApi.mock.calls[1] as [string, any];
    expect(url).toBe(
      `http://backend.example.com/api/permission${CONDITION_URL}`,
    );
    expect(init.method).toBe('PUT');
    expect(JSON.parse(init.body)).toEqual({
      ...existingPolicy,
      permissionMapping: ['delete'],
      conditions: updatedConditions,
      result: 'CONDITIONAL',
    });
  });

  it('accepts a policy copied from get-role with edited fields', async () => {
    const { fetchApi, invoke } = setup({ [CONDITION_URL]: { status: 200 } });

    const permissionMapping = [
      { name: 'catalog.entity.delete', action: 'delete' },
    ];
    await invoke({ ...developersConditions[0], permissionMapping });

    const [, init] = fetchApi.mock.calls[0] as [string, any];
    expect(JSON.parse(init.body)).toEqual({
      ...existingPolicy,
      permissionMapping,
      result: 'CONDITIONAL',
    });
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
    const { fetchApi, invoke } = setup({
      [CONDITION_URL]: {
        status: 403,
        body: {
          error: {
            message:
              'Unable to edit condition: the caller is not allowed to update role:default/developers',
          },
        },
      },
    });

    await expect(invoke()).rejects.toMatchObject({
      name: 'NotAllowedError',
      message:
        'The caller is not permitted to perform this RBAC operation: Unable to edit condition: the caller is not allowed to update role:default/developers',
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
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
    ['a missing ID', { id: undefined }],
    ['a non-integer ID', { id: 7.5 }],
    ['a non-positive ID', { id: 0 }],
    ['a string ID', { id: '7' }],
    ['an invalid role reference', { roleEntityRef: 'developers' }],
    ['an empty permission mapping', { permissionMapping: [] }],
    ['empty conditions', { conditions: {} }],
    ['a not with an array', { conditions: { not: [] } }],
  ])('rejects %s before any request', async (_name, input) => {
    const { fetchApi, invoke } = setup({ [CONDITION_URL]: { status: 200 } });

    await expect(invoke(input)).rejects.toMatchObject({ name: 'InputError' });
    expect(fetchApi).not.toHaveBeenCalled();
  });
});
