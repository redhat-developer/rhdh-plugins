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
import { BackstageCredentials } from '@backstage/backend-plugin-api';
import { mockCredentials } from '@backstage/backend-test-utils';
import { actionsRegistryServiceMock } from '@backstage/backend-test-utils/alpha';
import { createCreateRoleAction } from './createCreateRoleAction';
import { createMockServices, MockResponse, mockFetch } from './testUtils';

const validInput = {
  name: 'role:default/developers',
  memberReferences: ['group:default/dev-team', 'user:default/alice'],
  metadata: {
    description: 'Developer access',
    owner: 'group:default/platform',
  },
};

describe('createCreateRoleAction', () => {
  const credentials: BackstageCredentials =
    mockCredentials.user('user:default/admin');

  function setup(response: MockResponse | Error) {
    const actionsRegistry = actionsRegistryServiceMock();
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch({ '/roles': response });
    createCreateRoleAction({
      actionsRegistry,
      auth,
      discovery,
      fetchApi: fetchApi as any,
    });
    const invoke = (input: unknown = validInput, caller = credentials) =>
      actionsRegistry.invoke({
        id: 'test:create-role',
        input: input as any,
        credentials: caller,
      });
    return { auth, fetchApi, invoke };
  }

  it('creates the role with one POST and returns the acknowledgement', async () => {
    const { fetchApi, invoke } = setup({ status: 201 });

    const result = await invoke();

    expect(result).toEqual({
      output: { roleEntityRef: 'role:default/developers', status: 201 },
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
    expect(fetchApi).toHaveBeenCalledWith(
      'http://backend.example.com/api/permission/roles',
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token-1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(validInput),
      },
    );
  });

  it('creates a role without metadata', async () => {
    const { fetchApi, invoke } = setup({ status: 201 });

    await invoke({
      name: 'role:default/viewers',
      memberReferences: ['user:default/bob'],
    });

    const init = fetchApi.mock.calls[0][1] as { body: string };
    expect(JSON.parse(init.body)).toEqual({
      name: 'role:default/viewers',
      memberReferences: ['user:default/bob'],
    });
  });

  it('calls the backend on behalf of the caller', async () => {
    const { auth, invoke } = setup({ status: 201 });

    await invoke();

    expect(auth.getPluginRequestToken).toHaveBeenCalledTimes(1);
    expect(auth.getPluginRequestToken).toHaveBeenCalledWith({
      onBehalfOf: credentials,
      targetPluginId: 'permission',
    });
  });

  it('does not forward metadata fields that the backend sets itself', async () => {
    const { fetchApi, invoke } = setup({ status: 201 });

    await invoke({
      ...validInput,
      metadata: { ...validInput.metadata, source: 'configuration' },
    });

    const init = fetchApi.mock.calls[0][1] as { body: string };
    expect(JSON.parse(init.body).metadata).toEqual(validInput.metadata);
  });

  it.each([
    ['a non-role name', { ...validInput, name: 'group:default/developers' }],
    ['a short role name', { ...validInput, name: 'developers' }],
    ['no members', { ...validInput, memberReferences: [] }],
    [
      'a member of an unsupported kind',
      { ...validInput, memberReferences: ['component:default/x'] },
    ],
    [
      'an owner of an unsupported kind',
      { ...validInput, metadata: { owner: 'role:default/admins' } },
    ],
  ])('rejects %s before calling the backend', async (_, input) => {
    const { fetchApi, invoke } = setup({ status: 201 });

    await expect(invoke(input)).rejects.toMatchObject({ name: 'InputError' });
    expect(fetchApi).not.toHaveBeenCalled();
  });

  it('reports a duplicate role as a conflict', async () => {
    const { fetchApi, invoke } = setup({
      status: 409,
      body: { error: { name: 'ConflictError', message: '' } },
    });

    await expect(invoke()).rejects.toMatchObject({ name: 'ConflictError' });
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it('reports backend validation failures with their details', async () => {
    const { invoke } = setup({
      status: 400,
      body: {
        error: {
          name: 'InputError',
          message:
            "Invalid role definition. Cause: 'name' field must not be empty",
        },
      },
    });

    await expect(invoke()).rejects.toMatchObject({
      name: 'InputError',
      message: expect.stringContaining('Invalid role definition'),
    });
  });

  it('preserves the backend rejection of a role managed by another source', async () => {
    const { invoke } = setup({
      status: 403,
      body: {
        error: {
          name: 'NotAllowedError',
          message: 'Unable to add role: source does not match originating role',
        },
      },
    });

    await expect(invoke()).rejects.toMatchObject({
      name: 'NotAllowedError',
      message: expect.stringContaining(
        'Unable to add role: source does not match originating role',
      ),
    });
  });

  it('preserves the backend restriction of writes to user principals', async () => {
    const { auth, invoke } = setup({
      status: 403,
      body: {
        error: {
          name: 'NotAllowedError',
          message:
            "Only credential principal with type 'user' permitted to modify permissions",
        },
      },
    });
    const service = mockCredentials.service('plugin:catalog');

    await expect(invoke(validInput, service)).rejects.toMatchObject({
      name: 'NotAllowedError',
      message: expect.stringContaining(
        "Only credential principal with type 'user' permitted to modify permissions",
      ),
    });
    expect(auth.getPluginRequestToken).toHaveBeenCalledWith({
      onBehalfOf: service,
      targetPluginId: 'permission',
    });
    expect(auth.getOwnServiceCredentials).not.toHaveBeenCalled();
  });

  it('reports an unknown outcome without retrying when the response is lost', async () => {
    const { fetchApi, invoke } = setup(new Error('socket hang up'));

    await expect(invoke()).rejects.toMatchObject({
      name: 'ServiceUnavailableError',
      message: expect.stringContaining('may already have taken effect'),
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });
});
