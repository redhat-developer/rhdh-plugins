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
import { createListRolesAction } from './createListRolesAction';
import {
  createMockServices,
  csvRole,
  developersRole,
  migratedRole,
  MockResponse,
  mockFetch,
} from './testUtils';

describe('createListRolesAction', () => {
  const credentials = mockCredentials.user('user:default/alice');

  function setup(response: MockResponse) {
    const actionsRegistry = actionsRegistryServiceMock();
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch({ '/roles': response });
    createListRolesAction({
      actionsRegistry,
      auth,
      discovery,
      fetchApi: fetchApi as any,
    });
    const invoke = () =>
      actionsRegistry.invoke({
        id: 'test:list-roles',
        input: {},
        credentials,
      });
    return { auth, fetchApi, invoke };
  }

  it('returns visible roles with their source metadata', async () => {
    const { invoke } = setup({
      status: 200,
      body: [{ ...developersRole, internal: 'x' }, csvRole],
    });

    const result = await invoke();

    expect(result).toEqual({ output: { roles: [developersRole, csvRole] } });
  });

  it('accepts roles whose metadata the backend returns as null', async () => {
    const { invoke } = setup({
      status: 200,
      body: [developersRole, migratedRole],
    });

    const result = await invoke();

    expect(result).toEqual({
      output: { roles: [developersRole, migratedRole] },
    });
  });

  it('returns an empty list as a successful result', async () => {
    const { invoke } = setup({ status: 200, body: [] });

    await expect(invoke()).resolves.toEqual({ output: { roles: [] } });
  });

  it('calls the role list endpoint on behalf of the caller', async () => {
    const { auth, fetchApi, invoke } = setup({ status: 200, body: [] });

    await invoke();

    expect(auth.getPluginRequestToken).toHaveBeenCalledWith({
      onBehalfOf: credentials,
      targetPluginId: 'permission',
    });
    expect(fetchApi).toHaveBeenCalledWith(
      'http://backend.example.com/api/permission/roles',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('reports a denial as a permission error rather than an empty list', async () => {
    const { invoke } = setup({
      status: 403,
      body: { error: { name: 'NotAllowedError', message: '' } },
    });

    await expect(invoke()).rejects.toMatchObject({ name: 'NotAllowedError' });
  });

  it('rejects responses that do not match the role contract', async () => {
    const { invoke } = setup({ status: 200, body: { roles: [] } });

    await expect(invoke()).rejects.toMatchObject({
      name: 'ServiceUnavailableError',
      message: 'The RBAC backend returned an unexpected response.',
    });
  });
});
