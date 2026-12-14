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

import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import { incrementalIngestionProvidersExtensionPoint } from '@backstage/plugin-catalog-backend-module-incremental-ingestion';
import { catalogModuleMcpRegistryProvider } from './module';

function startWith(instance: object) {
  const addProvider = jest.fn();
  const backend = startTestBackend({
    extensionPoints: [
      [incrementalIngestionProvidersExtensionPoint, { addProvider }],
    ],
    features: [
      catalogModuleMcpRegistryProvider,
      mockServices.rootConfig.factory({
        data: {
          catalog: {
            providers: {
              mcpRegistry: {
                mcpRegistry: {
                  baseUrl: 'https://registry.example.com',
                  ...instance,
                },
              },
            },
          },
        },
      }),
    ],
  });
  return { backend, addProvider };
}

describe('MCP native module registration', () => {
  it('registers defaults and preserves omission of optional upstream settings', async () => {
    const { backend, addProvider } = startWith({});
    const host = await backend;
    try {
      expect(addProvider).toHaveBeenCalledTimes(1);
      const registration = addProvider.mock.calls[0][0];
      expect(registration.provider.getProviderName()).toBe(
        'mcp-registry-provider',
      );
      expect(registration.options).toEqual({
        burstInterval: { seconds: 5 },
        burstLength: { minutes: 2 },
        restLength: { minutes: 30 },
      });
    } finally {
      await host.stop();
    }
  });
  it('forwards all six independently configured native fields to addProvider', async () => {
    const ingestion = {
      burstInterval: { seconds: 17 },
      burstLength: { minutes: 4 },
      restLength: { minutes: 7 },
      backoff: [{ seconds: 23 }],
      rejectEmptySourceCollections: true,
      rejectRemovalsAbovePercentage: 175,
    };
    const { backend, addProvider } = startWith({ ingestion });
    const host = await backend;
    try {
      expect(addProvider).toHaveBeenCalledTimes(1);
      expect(addProvider.mock.calls[0][0].options).toEqual(ingestion);
    } finally {
      await host.stop();
    }
  });
  it.each([
    { ingestion: { backoff: [] } },
    { ingestion: { burstLength: { seconds: 0 } } },
    {
      schedule: { frequency: { cron: '*/5 * * * *' }, timeout: { minutes: 3 } },
    },
  ])(
    'rejects invalid startup without provider registration: %j',
    async instance => {
      const { backend, addProvider } = startWith(instance);
      await expect(backend).rejects.toThrow();
      expect(addProvider).not.toHaveBeenCalled();
    },
  );
  it('forwards supported legacy duration migration while explicit native rest wins', async () => {
    const { backend, addProvider } = startWith({
      schedule: { frequency: { minutes: 3 }, timeout: { minutes: 9 } },
      ingestion: { restLength: { minutes: 7 } },
    });
    const host = await backend;
    try {
      expect(addProvider.mock.calls[0][0].options.restLength).toEqual({
        minutes: 7,
      });
    } finally {
      await host.stop();
    }
  });
});
