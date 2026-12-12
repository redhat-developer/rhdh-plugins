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
import { createBackendModule } from '@backstage/backend-plugin-api';
import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import { incrementalIngestionProvidersExtensionPoint } from '@backstage/plugin-catalog-backend-module-incremental-ingestion';

import { catalogModuleModelCatalogResourceEntityProvider } from './module';

function startWith(modelCatalog: object) {
  const addProvider = jest.fn();
  const backend = startTestBackend({
    extensionPoints: [
      [incrementalIngestionProvidersExtensionPoint, { addProvider }],
    ],
    features: [
      catalogModuleModelCatalogResourceEntityProvider,
      mockServices.rootConfig.factory({
        data: { catalog: { providers: { modelCatalog } } },
      }),
      // Satisfies the catalog plugin id the module attaches to.
      createBackendModule({
        pluginId: 'catalog',
        moduleId: 'test-noop',
        register: reg => reg.registerInit({ deps: {}, init: async () => {} }),
      }),
    ],
  });
  return { backend, addProvider };
}

describe('catalogModuleModelCatalogResourceEntityProvider', () => {
  it('registers each instance natively with its effective options', async () => {
    const { backend, addProvider } = startWith({
      a: {},
      b: {
        ingestion: {
          burstLength: { minutes: 1 },
          restLength: { minutes: 10 },
          backoff: [{ seconds: 10 }],
          rejectEmptySourceCollections: true,
          rejectRemovalsAbovePercentage: 25,
        },
      },
    });
    await backend;

    expect(addProvider).toHaveBeenCalledTimes(2);
    const [[first], [second]] = addProvider.mock.calls;
    expect(first.provider.getProviderName()).toBe(
      'ModelCatalogResourceEntityProvider:a',
    );
    expect(first.options).toEqual({
      burstInterval: { seconds: 5 },
      burstLength: { minutes: 2 },
      restLength: { seconds: 30 },
    });
    expect(second.provider.getProviderName()).toBe(
      'ModelCatalogResourceEntityProvider:b',
    );
    expect(second.options).toEqual({
      burstInterval: { seconds: 5 },
      burstLength: { minutes: 1 },
      restLength: { minutes: 10 },
      backoff: [{ seconds: 10 }],
      rejectEmptySourceCollections: true,
      rejectRemovalsAbovePercentage: 25,
    });
  });

  it('fails startup before registering anything for invalid settings', async () => {
    const { backend, addProvider } = startWith({
      a: {},
      b: { ingestion: { backoff: [] } },
    });
    await expect(backend).rejects.toThrow(/backoff must not be empty/);
    expect(addProvider).not.toHaveBeenCalled();
  });
});
