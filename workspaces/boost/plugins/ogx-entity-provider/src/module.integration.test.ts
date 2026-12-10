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
import type {
  SchedulerServiceTaskRunner,
  SchedulerServiceTaskScheduleDefinition,
} from '@backstage/backend-plugin-api';
import {
  incrementalIngestionProvidersExtensionPoint,
  type IncrementalEntityProvider,
  type IncrementalEntityProviderOptions,
} from '@backstage/plugin-catalog-backend-module-incremental-ingestion';
import {
  type EntityProvider,
  catalogProcessingExtensionPoint,
} from '@backstage/plugin-catalog-node';
import type { JsonObject } from '@backstage/types';

import { catalogModuleOgxEntityProvider } from './module';
import catalogModuleOgxEntityProviderOrdinary from './ordinary';
import { OgxAgentEntityProvider } from './providers/OgxAgentEntityProvider';
import { OgxModelEntityProvider } from './providers/OgxModelEntityProvider';
import {
  OgxAgentOrdinaryEntityProvider,
  OgxModelOrdinaryEntityProvider,
} from './ordinary/OgxOrdinaryEntityProviders';

const BASE_APP_CONFIG: JsonObject = {
  app: { baseUrl: 'http://localhost:3000' },
  backend: { baseUrl: 'http://localhost:7007' },
};

function aiCatalogOgxConfig(overrides?: {
  modelRefreshIntervalSeconds?: number;
  agentRefreshIntervalSeconds?: number;
  emptyCaData?: boolean;
}): JsonObject {
  return {
    ...BASE_APP_CONFIG,
    'ai-catalog': {
      entityProviders: {
        ogx: {
          baseUrl: 'https://ogx.example.com',
          apiKey: 'example-key',
          serverVersion: '0.2.1',
          caData: overrides?.emptyCaData
            ? ''
            : '-----BEGIN CERTIFICATE-----\nTEST\n-----END CERTIFICATE-----',
          skipTLSVerify: false,
          modelRefreshIntervalSeconds:
            overrides?.modelRefreshIntervalSeconds ?? 120,
          agentRefreshIntervalSeconds:
            overrides?.agentRefreshIntervalSeconds ?? 600,
          defaultAgent: 'router',
          agents: [
            {
              id: 'router',
              name: 'Router',
              model: 'granite-8b',
              instructions: 'Route the request',
            },
          ],
        },
      },
    },
  };
}

function legacyBoostOgxConfig(): JsonObject {
  return {
    ...BASE_APP_CONFIG,
    boost: {
      entityProviders: {
        ogx: {
          baseUrl: 'https://legacy-entity-provider.example.com',
          agents: [{ id: 'legacy', name: 'Legacy' }],
        },
      },
    },
  };
}

function recordingScheduler() {
  const schedules: SchedulerServiceTaskScheduleDefinition[] = [];
  const scheduler = mockServices.scheduler.mock({
    createScheduledTaskRunner(
      schedule: SchedulerServiceTaskScheduleDefinition,
    ): SchedulerServiceTaskRunner {
      schedules.push(schedule);
      return { run: jest.fn() };
    },
  });
  return { schedules, scheduler };
}

async function startNativeModule(configData: JsonObject) {
  const registrations: Array<{
    provider: IncrementalEntityProvider<unknown, unknown>;
    options: IncrementalEntityProviderOptions;
  }> = [];
  const { schedules, scheduler } = recordingScheduler();

  // Only the incremental extension point is provided: the native module does
  // not depend on catalogProcessingExtensionPoint, so it cannot register an
  // ordinary EntityProvider (startTestBackend rejects unused extension points).
  await startTestBackend({
    extensionPoints: [
      [
        incrementalIngestionProvidersExtensionPoint,
        { addProvider: (entry: any) => registrations.push(entry) },
      ],
    ],
    features: [
      catalogModuleOgxEntityProvider,
      mockServices.rootLogger.factory(),
      mockServices.rootConfig.factory({ data: configData }),
      scheduler.factory,
    ],
  });

  return { registrations, schedules, scheduler };
}

describe('catalogModuleOgxEntityProvider native registration (tasks 1.1, 2.1, 3.1)', () => {
  jest.setTimeout(60_000);

  it('registers both providers exclusively through incremental ingestion with mapped options', async () => {
    const { registrations, schedules, scheduler } =
      await startNativeModule(aiCatalogOgxConfig());

    expect(registrations).toHaveLength(2);
    expect(registrations[0].provider).toBeInstanceOf(OgxModelEntityProvider);
    expect(registrations[1].provider).toBeInstanceOf(OgxAgentEntityProvider);
    expect(registrations.map(r => r.provider.getProviderName())).toEqual([
      'ogx-model-entity-provider',
      'ogx-agent-entity-provider',
    ]);
    expect(registrations[0].options).toEqual({
      burstInterval: { seconds: 5 },
      burstLength: { minutes: 2 },
      restLength: { seconds: 120 },
    });
    expect(registrations[1].options).toEqual({
      burstInterval: { seconds: 5 },
      burstLength: { minutes: 4 },
      restLength: { seconds: 600 },
    });

    // No legacy scheduler task or retry loop on the native path.
    expect(schedules).toHaveLength(0);
    expect(scheduler.scheduleTask).not.toHaveBeenCalled();
  });

  it('ignores legacy boost.* namespaces and uses the default rest lengths', async () => {
    const { registrations } = await startNativeModule(legacyBoostOgxConfig());

    expect(registrations.map(r => r.options.restLength)).toEqual([
      { seconds: 60 },
      { seconds: 300 },
    ]);
  });

  it('does not throw when caData is an empty string from env substitution like ${VAR:-}', async () => {
    const { registrations } = await startNativeModule(
      aiCatalogOgxConfig({ emptyCaData: true }),
    );
    expect(registrations).toHaveLength(2);
  });

  it('fails startup when the incremental-ingestion module is not installed', async () => {
    await expect(
      startTestBackend({
        features: [
          catalogModuleOgxEntityProvider,
          mockServices.rootConfig.factory({ data: aiCatalogOgxConfig() }),
        ],
      }),
    ).rejects.toThrow(/catalog\.incrementalIngestionProvider\.providers/);
  });
});

describe('catalogModuleOgxEntityProviderOrdinary rollback module (task 1.9)', () => {
  jest.setTimeout(60_000);

  it('registers ordinary providers with the original names and refresh schedules', async () => {
    const providers: EntityProvider[] = [];
    const { schedules, scheduler } = recordingScheduler();

    await startTestBackend({
      extensionPoints: [
        [
          catalogProcessingExtensionPoint,
          {
            addProcessor: jest.fn(),
            addEntityProvider: (...args: EntityProvider[]) => {
              providers.push(...args);
            },
          },
        ],
      ],
      features: [
        catalogModuleOgxEntityProviderOrdinary,
        mockServices.rootLogger.factory(),
        mockServices.rootConfig.factory({ data: aiCatalogOgxConfig() }),
        scheduler.factory,
      ],
    });

    expect(providers).toHaveLength(2);
    expect(providers[0]).toBeInstanceOf(OgxModelOrdinaryEntityProvider);
    expect(providers[1]).toBeInstanceOf(OgxAgentOrdinaryEntityProvider);
    expect(providers.map(p => p.getProviderName())).toEqual([
      'ogx-model-entity-provider',
      'ogx-agent-entity-provider',
    ]);
    expect(schedules).toEqual([
      { frequency: { seconds: 120 }, timeout: { minutes: 3 } },
      { frequency: { seconds: 600 }, timeout: { minutes: 5 } },
    ]);
  });

  it('cannot be installed alongside the native module', async () => {
    const { scheduler } = recordingScheduler();
    await expect(
      startTestBackend({
        extensionPoints: [
          [incrementalIngestionProvidersExtensionPoint, { addProvider() {} }],
          [
            catalogProcessingExtensionPoint,
            { addProcessor: jest.fn(), addEntityProvider: jest.fn() },
          ],
        ],
        features: [
          catalogModuleOgxEntityProvider,
          catalogModuleOgxEntityProviderOrdinary,
          mockServices.rootConfig.factory({ data: aiCatalogOgxConfig() }),
          scheduler.factory,
        ],
      }),
    ).rejects.toThrow(/ogx-entity-provider/);
  });
});
