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

import type { RootConfigService } from '@backstage/backend-plugin-api';
import { readDurationFromConfig, type Config } from '@backstage/config';
import { safeGetOptionalString } from '@red-hat-developer-hub/backstage-plugin-ai-catalog-connector-utils';

import type {
  OgxAgentConfig,
  OgxEntityProviderConfig,
  OgxIngestionConfig,
} from './types';

/** Default rest interval for the model provider (60 seconds). */
export const DEFAULT_MODEL_REFRESH_SECONDS = 60;

/** Default rest interval for the agent provider (5 minutes). */
export const DEFAULT_AGENT_REFRESH_SECONDS = 300;

/**
 * Read OGX entity provider configuration from app-config.yaml.
 *
 * `serverVersion` is the raw configured model-server version, or `undefined`
 * when absent or blank. No fallback token is substituted here; the SDK's
 * `buildVersionAnnotations` derives `0.0.0-unknown`/`unknown` for absence.
 *
 * @internal Exported for testing only.
 */
export function readOgxEntityProviderConfig(
  config: RootConfigService,
): OgxEntityProviderConfig {
  const epConfig = config.getOptionalConfig('ai-catalog.entityProviders.ogx');

  if (epConfig) {
    return {
      baseUrl: epConfig.getString('baseUrl'),
      apiKey: safeGetOptionalString(epConfig, 'apiKey'),
      serverVersion: safeGetOptionalString(epConfig, 'serverVersion'),
      modelRefreshIntervalSeconds: readRestSeconds(
        epConfig,
        'modelRefreshIntervalSeconds',
      ),
      agentRefreshIntervalSeconds: readRestSeconds(
        epConfig,
        'agentRefreshIntervalSeconds',
      ),
      modelIngestion: readIngestionOptions(epConfig, 'modelIngestion'),
      agentIngestion: readIngestionOptions(epConfig, 'agentIngestion'),
      defaultAgent: safeGetOptionalString(epConfig, 'defaultAgent'),
      maxAgentTurns: epConfig.getOptionalNumber('maxAgentTurns'),
      agents: readAgentConfigs(epConfig),
      caData: safeGetOptionalString(epConfig, 'caData'),
      skipTLSVerify: epConfig.getOptionalBoolean('skipTLSVerify'),
    };
  }

  // Default to localhost
  return {
    baseUrl: 'http://localhost:8321',
  };
}

function readRestSeconds(config: Config, key: string): number | undefined {
  const value = config.getOptionalNumber(key);
  if (value !== undefined && (!Number.isFinite(value) || value < 0)) {
    throw new Error(
      `${key} must be finite and nonnegative (0 disables the rest period)`,
    );
  }
  return value;
}

function readIngestionOptions(
  parent: Config,
  key: string,
): OgxIngestionConfig | undefined {
  const config = parent.getOptionalConfig(key);
  if (!config) return undefined;
  const duration = (root: Config, field?: string) => {
    const value = readDurationFromConfig(field ? root.getConfig(field) : root);
    if (Object.values(value).some(n => !Number.isFinite(n) || n < 0)) {
      throw new Error(
        `${key}.${field ?? 'backoff'} must contain finite nonnegative durations`,
      );
    }
    return value;
  };
  const burstInterval = config.has('burstInterval')
    ? duration(config, 'burstInterval')
    : undefined;
  const burstLength = config.has('burstLength')
    ? duration(config, 'burstLength')
    : undefined;
  if (burstLength && !Object.values(burstLength).some(n => n > 0)) {
    throw new Error(`${key}.burstLength must be greater than zero`);
  }
  const backoff = config
    .getOptionalConfigArray('backoff')
    ?.map(entry => duration(entry));
  if (backoff?.length === 0)
    throw new Error(`${key}.backoff must not be empty`);
  const rejectRemovalsAbovePercentage = config.getOptionalNumber(
    'rejectRemovalsAbovePercentage',
  );
  if (
    rejectRemovalsAbovePercentage !== undefined &&
    (!Number.isFinite(rejectRemovalsAbovePercentage) ||
      rejectRemovalsAbovePercentage < 0)
  ) {
    throw new Error(
      `${key}.rejectRemovalsAbovePercentage must be finite and nonnegative (0 disables the guard)`,
    );
  }
  return {
    ...(burstInterval !== undefined && { burstInterval }),
    ...(burstLength !== undefined && { burstLength }),
    ...(backoff !== undefined && { backoff }),
    ...(rejectRemovalsAbovePercentage !== undefined && {
      rejectRemovalsAbovePercentage,
    }),
    ...(config.has('rejectEmptySourceCollections') && {
      rejectEmptySourceCollections: config.getBoolean(
        'rejectEmptySourceCollections',
      ),
    }),
  };
}

/**
 * Read agent configurations from a config block.
 */
function readAgentConfigs(parentConfig: Config): OgxAgentConfig[] | undefined {
  const agentConfigs = parentConfig.getOptionalConfigArray('agents');
  if (!agentConfigs) {
    return undefined;
  }

  return agentConfigs.map(agentConfig => ({
    id: agentConfig.getString('id'),
    name: agentConfig.getString('name'),
    version: safeGetOptionalString(agentConfig, 'version'),
    description: safeGetOptionalString(agentConfig, 'description'),
    instructions: safeGetOptionalString(agentConfig, 'instructions'),
    model: safeGetOptionalString(agentConfig, 'model'),
    tools: agentConfig.getOptionalStringArray('tools'),
    handoffs: agentConfig.getOptionalStringArray('handoffs'),
    handoffDescription: safeGetOptionalString(
      agentConfig,
      'handoffDescription',
    ),
    enableRAG: agentConfig.has('enableRAG')
      ? String(agentConfig.getOptional('enableRAG')) === 'true'
      : undefined,
    createdBy: safeGetOptionalString(agentConfig, 'createdBy'),
    lifecycleStage: safeGetOptionalString(agentConfig, 'lifecycleStage') as
      | 'draft'
      | 'pending'
      | 'published'
      | 'archived'
      | undefined,
  }));
}
