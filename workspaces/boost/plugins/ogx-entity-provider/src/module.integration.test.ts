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
import { catalogProcessingExtensionPoint } from '@backstage/plugin-catalog-node';
import type { JsonObject } from '@backstage/types';

import { catalogModuleOgxEntityProvider } from './module';
import { OgxAgentEntityProvider } from './providers/OgxAgentEntityProvider';
import { OgxModelEntityProvider } from './providers/OgxModelEntityProvider';

const BASE_APP_CONFIG: JsonObject = {
  app: { baseUrl: 'http://localhost:3000' },
  backend: { baseUrl: 'http://localhost:7007' },
};

function aiCatalogOgxConfig(overrides?: {
  modelRefreshIntervalSeconds?: number;
  agentRefreshIntervalSeconds?: number;
  emptyCaData?: boolean;
  modelIngestion?: JsonObject;
  agentIngestion?: JsonObject;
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
          ...(overrides?.modelIngestion && {
            modelIngestion: overrides.modelIngestion,
          }),
          ...(overrides?.agentIngestion && {
            agentIngestion: overrides.agentIngestion,
          }),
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

  const addProcessor = jest.fn();
  const addEntityProvider = jest.fn();
  // Catalog processing is used only for relations, never a second provider.
  await startTestBackend({
    extensionPoints: [
      [catalogProcessingExtensionPoint, { addProcessor, addEntityProvider }],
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

  return {
    registrations,
    schedules,
    scheduler,
    addProcessor,
    addEntityProvider,
  };
}

describe('catalogModuleOgxEntityProvider native registration (tasks 1.1, 2.1, 3.1)', () => {
  jest.setTimeout(60_000);

  it('registers both providers exclusively through incremental ingestion with mapped options', async () => {
    const {
      registrations,
      schedules,
      scheduler,
      addProcessor,
      addEntityProvider,
    } = await startNativeModule(aiCatalogOgxConfig());

    expect(registrations).toHaveLength(2);
    expect(addProcessor).toHaveBeenCalledTimes(1);
    expect(addProcessor.mock.calls[0][0].getProcessorName()).toBe(
      'AIAssetSourceRelationsProcessor',
    );
    expect(addEntityProvider).not.toHaveBeenCalled();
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

  it('passes independent YAML burst, backoff and removal options to native registration', async () => {
    const { registrations } = await startNativeModule(
      aiCatalogOgxConfig({
        modelIngestion: {
          burstInterval: { seconds: 10 },
          burstLength: { minutes: 1 },
          backoff: [{ seconds: 5 }, { seconds: 20 }],
          rejectEmptySourceCollections: true,
          rejectRemovalsAbovePercentage: 150,
        },
        agentIngestion: {
          burstInterval: { seconds: 8 },
          burstLength: { minutes: 3 },
          backoff: [{ minutes: 1 }],
          rejectEmptySourceCollections: false,
          rejectRemovalsAbovePercentage: 0,
        },
      }),
    );
    expect(registrations.map(r => r.options)).toEqual([
      {
        burstInterval: { seconds: 10 },
        burstLength: { minutes: 1 },
        restLength: { seconds: 120 },
        backoff: [{ seconds: 5 }, { seconds: 20 }],
        rejectEmptySourceCollections: true,
        rejectRemovalsAbovePercentage: 150,
      },
      {
        burstInterval: { seconds: 8 },
        burstLength: { minutes: 3 },
        restLength: { seconds: 600 },
        backoff: [{ minutes: 1 }],
        rejectEmptySourceCollections: false,
        rejectRemovalsAbovePercentage: 0,
      },
    ]);
  });

  it('does not throw when caData is an empty string from env substitution like ${VAR:-}', async () => {
    const { registrations } = await startNativeModule(
      aiCatalogOgxConfig({ emptyCaData: true }),
    );
    expect(registrations).toHaveLength(2);
  });

  it('keeps omitted native options and the other provider at their current defaults', async () => {
    const { registrations } = await startNativeModule(
      aiCatalogOgxConfig({
        modelIngestion: { burstLength: { seconds: 30 } },
      }),
    );
    expect(registrations.map(r => r.options)).toEqual([
      {
        burstInterval: { seconds: 5 },
        burstLength: { seconds: 30 },
        restLength: { seconds: 120 },
      },
      {
        burstInterval: { seconds: 5 },
        burstLength: { minutes: 4 },
        restLength: { seconds: 600 },
      },
    ]);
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
