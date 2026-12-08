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
import { createDeleteRoleAction } from './createDeleteRoleAction';
import { createMockServices, MockResponse, mockFetch } from './testUtils';

const ROLE_URL = '/roles/role/default/developers';

describe('createDeleteRoleAction', () => {
  const credentials: BackstageCredentials =
    mockCredentials.user('user:default/admin');

  function setup(routes: Record<string, MockResponse | Error>) {
    const actionsRegistry = actionsRegistryServiceMock();
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch(routes);
    createDeleteRoleAction({
      actionsRegistry,
      auth,
      discovery,
      fetchApi: fetchApi as any,
    });
    const invoke = (
      roleEntityRef = 'role:default/developers',
      caller = credentials,
    ) =>
      actionsRegistry.invoke({
        id: 'test:delete-role',
        input: { roleEntityRef },
        credentials: caller,
      });
    return { auth, fetchApi, invoke };
  }

  it('deletes the whole role with one DELETE and returns the acknowledgement', async () => {
    const { fetchApi, invoke } = setup({ [ROLE_URL]: { status: 204 } });

    const result = await invoke();

    expect(result).toEqual({
      output: { roleEntityRef: 'role:default/developers', status: 204 },
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
    // No memberReferences query, which would delete a single member only.
    expect(fetchApi).toHaveBeenCalledWith(
      `http://backend.example.com/api/permission${ROLE_URL}`,
      {
        method: 'DELETE',
        headers: { Authorization: 'Bearer token-1' },
      },
    );
  });

  it('calls the backend on behalf of the caller', async () => {
    const { auth, invoke } = setup({ [ROLE_URL]: { status: 204 } });

    await invoke();

    expect(auth.getPluginRequestToken).toHaveBeenCalledTimes(1);
    expect(auth.getPluginRequestToken).toHaveBeenCalledWith({
      onBehalfOf: credentials,
      targetPluginId: 'permission',
    });
  });

  it('encodes the role reference in the request path', async () => {
    const { fetchApi, invoke } = setup({
      '/roles/role/my-ns/team.a': { status: 204 },
    });

    await invoke('role:my-ns/team.a');

    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it('rejects an invalid role reference before calling the backend', async () => {
    const { fetchApi, invoke } = setup({ [ROLE_URL]: { status: 204 } });

    await expect(invoke('user:default/alice')).rejects.toMatchObject({
      name: 'InputError',
    });
    expect(fetchApi).not.toHaveBeenCalled();
  });

  it.each([
    [
      'a configuration-managed role',
      "Unable to delete role: source does not match originating role role:default/developers, consider making changes to the 'CONFIGURATION'",
    ],
    ['a missing or restricted role', ''],
  ])('preserves the backend rejection of %s', async (_, message) => {
    const { fetchApi, invoke } = setup({
      [ROLE_URL]: {
        status: 403,
        body: { error: { name: 'NotAllowedError', message } },
      },
    });

    await expect(invoke()).rejects.toMatchObject({
      name: 'NotAllowedError',
      message: expect.stringContaining(message),
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it('keeps a not-found response as not found', async () => {
    const { invoke } = setup({
      [ROLE_URL]: {
        status: 404,
        body: { error: { name: 'NotFoundError', message: '' } },
      },
    });

    await expect(invoke()).rejects.toMatchObject({ name: 'NotFoundError' });
  });

  it('preserves the backend restriction of writes to user principals', async () => {
    const { auth, invoke } = setup({
      [ROLE_URL]: {
        status: 403,
        body: { error: { name: 'NotAllowedError', message: '' } },
      },
    });
    const service = mockCredentials.service('plugin:catalog');

    await expect(
      invoke('role:default/developers', service),
    ).rejects.toMatchObject({ name: 'NotAllowedError' });
    expect(auth.getPluginRequestToken).toHaveBeenCalledWith({
      onBehalfOf: service,
      targetPluginId: 'permission',
    });
    expect(auth.getOwnServiceCredentials).not.toHaveBeenCalled();
  });

  it('reports an unknown outcome without retrying when the response is lost', async () => {
    const { fetchApi, invoke } = setup({
      [ROLE_URL]: new Error('socket hang up'),
    });

    await expect(invoke()).rejects.toMatchObject({
      name: 'ServiceUnavailableError',
      message: expect.stringContaining('may already have taken effect'),
    });
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });
});
