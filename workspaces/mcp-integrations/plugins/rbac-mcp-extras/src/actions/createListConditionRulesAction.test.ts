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
import { createListConditionRulesAction } from './createListConditionRulesAction';
import {
  createMockServices,
  MockResponse,
  mockFetch,
  pluginConditionRules,
} from './testUtils';

describe('createListConditionRulesAction', () => {
  const credentials = mockCredentials.user('user:default/alice');

  function setup(response: MockResponse) {
    const actionsRegistry = actionsRegistryServiceMock();
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch({ '/plugins/condition-rules': response });
    createListConditionRulesAction({
      actionsRegistry,
      auth,
      discovery,
      fetchApi: fetchApi as any,
    });
    const invoke = () =>
      actionsRegistry.invoke({
        id: 'test:list-condition-rules',
        input: {},
        credentials,
      });
    return { auth, fetchApi, invoke };
  }

  it('returns rule schemas with their plugin and resource association', async () => {
    const { auth, fetchApi, invoke } = setup({
      status: 200,
      body: pluginConditionRules,
    });

    await expect(invoke()).resolves.toEqual({
      output: { plugins: pluginConditionRules },
    });
    expect(auth.getPluginRequestToken).toHaveBeenCalledWith({
      onBehalfOf: credentials,
      targetPluginId: 'permission',
    });
    expect(fetchApi).toHaveBeenCalledWith(
      'http://backend.example.com/api/permission/plugins/condition-rules',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('returns empty discovery results as a successful result', async () => {
    const { invoke } = setup({ status: 200, body: [] });

    await expect(invoke()).resolves.toEqual({ output: { plugins: [] } });
  });

  it('reports a denial as a permission error', async () => {
    const { invoke } = setup({ status: 403 });

    await expect(invoke()).rejects.toMatchObject({ name: 'NotAllowedError' });
  });

  it('reports an unavailable backend', async () => {
    const { invoke } = setup({ status: 503 });

    await expect(invoke()).rejects.toMatchObject({
      name: 'ServiceUnavailableError',
    });
  });
});
