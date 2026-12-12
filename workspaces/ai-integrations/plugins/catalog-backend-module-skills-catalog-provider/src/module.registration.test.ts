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

import { createBackendPlugin } from '@backstage/backend-plugin-api';
import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import {
  incrementalIngestionProvidersExtensionPoint,
  type IncrementalEntityProviderOptions,
} from '@backstage/plugin-catalog-backend-module-incremental-ingestion';
import skillsModule from './index';

function instance(id: string, overrides: object = {}) {
  return {
    sources: [
      {
        connectorPluginId: 'npx-skill-connector',
        sourceType: 'npx',
        sourceId: id,
      },
    ],
    defaultOwner: 'team-skills',
    defaultLifecycle: 'production',
    ...overrides,
  };
}

async function initialize(
  configs: object,
  registered: Array<{
    name: string;
    options: IncrementalEntityProviderOptions;
  }>,
) {
  const catalog = createBackendPlugin({
    pluginId: 'catalog',
    register(registration) {
      registration.registerExtensionPoint(
        incrementalIngestionProvidersExtensionPoint,
        {
          addProvider({ provider, options }) {
            registered.push({ name: provider.getProviderName(), options });
          },
        },
      );
      registration.registerInit({ deps: {}, async init() {} });
    },
  });
  return startTestBackend({
    features: [
      catalog,
      skillsModule,
      mockServices.rootConfig.factory({
        data: { catalog: { providers: { skillsCatalogProvider: configs } } },
      }),
    ],
  });
}

describe('Skills module native option registration', () => {
  it('registers adapter defaults and forwards independent six-field overrides from actual startup config', async () => {
    const registered: Array<{
      name: string;
      options: IncrementalEntityProviderOptions;
    }> = [];
    const custom = {
      burstInterval: { seconds: 12 },
      burstLength: { minutes: 4 },
      restLength: { minutes: 17 },
      backoff: [{ seconds: 30 }, { minutes: 2 }],
      rejectEmptySourceCollections: true,
      rejectRemovalsAbovePercentage: 150,
    };
    const backend = await initialize(
      {
        defaults: instance('a'),
        customized: instance('b', { ingestion: custom }),
      },
      registered,
    );
    try {
      expect(registered).toEqual([
        {
          name: 'SkillsCatalogProvider:defaults',
          options: {
            burstInterval: { seconds: 5 },
            burstLength: { minutes: 9 },
            restLength: { minutes: 10 },
          },
        },
        { name: 'SkillsCatalogProvider:customized', options: custom },
      ]);
    } finally {
      await backend.stop();
    }
  });

  it('maps legacy duration frequency and gives explicit native rest length precedence at registration', async () => {
    const registered: Array<{
      name: string;
      options: IncrementalEntityProviderOptions;
    }> = [];
    const schedule = { frequency: { minutes: 7 }, timeout: { minutes: 10 } };
    const backend = await initialize(
      {
        legacy: instance('a', { schedule }),
        native: instance('b', {
          schedule,
          ingestion: { restLength: { seconds: 42 } },
        }),
      },
      registered,
    );
    try {
      expect(registered.map(entry => entry.options.restLength)).toEqual([
        { minutes: 7 },
        { seconds: 42 },
      ]);
    } finally {
      await backend.stop();
    }
  });

  it.each([
    { ingestion: { burstLength: { seconds: 0 } } },
    { ingestion: { backoff: [] } },
    { ingestion: { rejectRemovalsAbovePercentage: -1 } },
    {
      schedule: {
        frequency: { cron: '*/5 * * * *' },
        timeout: { minutes: 10 },
      },
    },
  ])(
    'rejects invalid later-instance configuration before registering any provider: %p',
    async bad => {
      const registered: Array<{
        name: string;
        options: IncrementalEntityProviderOptions;
      }> = [];
      await expect(
        initialize(
          { valid: instance('a'), invalid: instance('b', bad) },
          registered,
        ),
      ).rejects.toThrow();
      expect(registered).toEqual([]);
    },
  );
});
