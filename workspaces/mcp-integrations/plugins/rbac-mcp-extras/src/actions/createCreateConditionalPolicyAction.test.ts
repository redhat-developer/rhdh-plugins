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
import { createCreateConditionalPolicyAction } from './createCreateConditionalPolicyAction';
import { createMockServices, MockResponse, mockFetch } from './testUtils';

const CONDITIONS_URL = '/roles/conditions';

const ownerCondition = {
  rule: 'IS_ENTITY_OWNER',
  resourceType: 'catalog-entity',
  params: { claims: ['group:default/dev-team'] },
};
const kindCondition = {
  rule: 'IS_ENTITY_KIND',
  resourceType: 'catalog-entity',
  params: { kinds: ['Component'] },
};

const policy = {
  roleEntityRef: 'role:default/developers',
  pluginId: 'catalog',
  resourceType: 'catalog-entity',
  permissionMapping: ['update', 'delete'],
  conditions: ownerCondition,
};

describe('createCreateConditionalPolicyAction', () => {
  const credentials = mockCredentials.user('user:default/admin');

  function setup(response: MockResponse | Error) {
    const actionsRegistry = actionsRegistryServiceMock();
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch({ [CONDITIONS_URL]: response });
    createCreateConditionalPolicyAction({
      actionsRegistry,
      auth,
      discovery,
      fetchApi: fetchApi as any,
    });
    const invoke = (input: Record<string, unknown> = {}) =>
      actionsRegistry.invoke({
        id: 'test:create-conditional-policy',
        input: { ...policy, ...input },
        credentials,
      });
    return { actionsRegistry, auth, fetchApi, invoke };
  }

  it('creates the policy in one POST on behalf of the caller and returns its ID', async () => {
    const { auth, fetchApi, invoke } = setup({ status: 201, body: { id: 12 } });

    const result = await invoke();

    expect(result).toEqual({
      output: { id: 12, roleEntityRef: 'role:default/developers', status: 201 },
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
    const [url, init] = fetchApi.mock.calls[0] as [string, any];
    expect(url).toBe(
      'http://backend.example.com/api/permission/roles/conditions',
    );
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({
      Authorization: 'Bearer token-1',
      'Content-Type': 'application/json',
    });
    expect(JSON.parse(init.body)).toEqual({ ...policy, result: 'CONDITIONAL' });
    expect(auth.getPluginRequestToken).toHaveBeenCalledWith({
      onBehalfOf: credentials,
      targetPluginId: 'permission',
    });
  });

  it('sends nested allOf, anyOf and not conditions as they are', async () => {
    const conditions = {
      allOf: [
        { anyOf: [ownerCondition, { not: kindCondition }] },
        { not: { allOf: [kindCondition] } },
        { rule: 'IS_ORPHAN', resourceType: 'catalog-entity' },
      ],
    };
    const { fetchApi, invoke } = setup({ status: 201, body: { id: 13 } });

    await expect(invoke({ conditions })).resolves.toMatchObject({
      output: { id: 13 },
    });
    const [, init] = fetchApi.mock.calls[0] as [string, any];
    expect(JSON.parse(init.body).conditions).toEqual(conditions);
  });

  it('forwards only policy fields, e.g. when a policy is copied from get-role', async () => {
    const { fetchApi, invoke } = setup({ status: 201, body: { id: 14 } });

    await invoke({ id: 7, result: 'ALLOW' });

    const [, init] = fetchApi.mock.calls[0] as [string, any];
    expect(JSON.parse(init.body)).toEqual({ ...policy, result: 'CONDITIONAL' });
  });

  // The inspected RHDH 2.1.0 RBAC backend checks the condition structure at
  // save time but does not check rule names or parameters against the rules
  // exposed by the plugins. The action passes the backend's result through
  // rather than adding its own rule validation.
  it('passes through a policy with an unknown rule that the backend accepts', async () => {
    const { fetchApi, invoke } = setup({ status: 201, body: { id: 15 } });

    const result = await invoke({
      conditions: {
        rule: 'NOT_A_RULE',
        resourceType: 'catalog-entity',
        params: { unexpected: true },
      },
    });

    expect(result.output).toEqual({
      id: 15,
      roleEntityRef: 'role:default/developers',
      status: 201,
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it('reports a backend validation failure without any other write', async () => {
    const { fetchApi, invoke } = setup({
      status: 400,
      body: {
        error: {
          message: "'conditions' must contain a valid condition or criteria",
        },
      },
    });

    await expect(invoke()).rejects.toMatchObject({
      name: 'InputError',
      message:
        "The RBAC backend rejected the request: 'conditions' must contain a valid condition or criteria",
    });
    // Only the conditional-policy request; no unconditional rule is written.
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it('reports a caller denial with the backend message', async () => {
    const { invoke } = setup({
      status: 403,
      body: { error: { message: 'Only credential principal with type user' } },
    });

    await expect(invoke()).rejects.toMatchObject({
      name: 'NotAllowedError',
      message:
        'The caller is not permitted to perform this RBAC operation: Only credential principal with type user',
    });
  });

  it.each([
    [{ status: 401 }, 'AuthenticationError'],
    [{ status: 404 }, 'NotFoundError'],
    [{ status: 409 }, 'ConflictError'],
  ])(
    'reports a backend rejection (%#) without retrying',
    async (response, errorName) => {
      const { fetchApi, invoke } = setup(response);

      await expect(invoke()).rejects.toMatchObject({ name: errorName });
      expect(fetchApi).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    [{ status: 500 }],
    [{ status: 201, bodyError: new Error('socket hang up') }],
    [{ status: 201 }],
    [{ status: 201, body: { id: 'twelve' } }],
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
    ['an invalid role reference', { roleEntityRef: 'user:default/alice' }],
    ['an empty plugin ID', { pluginId: '' }],
    ['an empty resource type', { resourceType: '' }],
    ['an empty permission mapping', { permissionMapping: [] }],
    ['an unknown action', { permissionMapping: ['write'] }],
    ['missing conditions', { conditions: undefined }],
    ['empty conditions', { conditions: {} }],
    [
      'a condition without a rule',
      { conditions: { resourceType: 'catalog-entity' } },
    ],
    ['an empty allOf', { conditions: { allOf: [] } }],
    [
      'an anyOf that is not an array',
      { conditions: { anyOf: ownerCondition } },
    ],
    ['a not with an array', { conditions: { not: [ownerCondition] } }],
    [
      'a node mixing a rule and a criteria',
      { conditions: { ...ownerCondition, anyOf: [kindCondition] } },
    ],
    [
      'an invalid nested condition',
      { conditions: { anyOf: [ownerCondition, { not: { rule: '' } }] } },
    ],
  ])('rejects %s before any request', async (_name, input) => {
    const { fetchApi, invoke } = setup({ status: 201, body: { id: 1 } });

    await expect(invoke(input)).rejects.toMatchObject({ name: 'InputError' });
    expect(fetchApi).not.toHaveBeenCalled();
  });

  it('publishes conditions as an object without recursive references', async () => {
    const { actionsRegistry } = setup({ status: 201, body: { id: 1 } });

    const { actions } = await actionsRegistry.list();
    const input = actions[0].schema.input as any;

    expect(input.required).toEqual([
      'roleEntityRef',
      'pluginId',
      'resourceType',
      'permissionMapping',
      'conditions',
    ]);
    expect(input.properties.conditions.type).toBe('object');
    expect(JSON.stringify(input)).not.toContain('$ref');
  });
});
