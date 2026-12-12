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

import type {
  LoggerService,
  SchedulerServiceTaskScheduleDefinition,
} from '@backstage/backend-plugin-api';
import { readDurationFromConfig, type Config } from '@backstage/config';
import { InputError } from '@backstage/errors';
import type { IncrementalEntityProviderOptions } from '@backstage/plugin-catalog-backend-module-incremental-ingestion';

import type { McpRegistryProviderConfig } from './config';

/** Native per-registry options; omitted fields retain upstream defaults. @public */
export type McpRegistryIngestionConfig =
  Partial<IncrementalEntityProviderOptions>;

type HumanDuration = IncrementalEntityProviderOptions['restLength'];

/**
 * Adapter defaults for MCP-registry native ingestion (design D18).
 *
 * `restLength` keeps the former 30-minute polling interval; `burstLength`
 * plus the upstream module's one-minute margin matches the former 3-minute
 * scheduler timeout. Omitted `backoff`, `rejectEmptySourceCollections` and
 * `rejectRemovalsAbovePercentage` keep the upstream module defaults.
 *
 * @public
 */
export const MCP_REGISTRY_INGESTION_DEFAULTS = {
  burstInterval: { seconds: 5 },
  burstLength: { minutes: 2 },
  restLength: { minutes: 30 },
} as const satisfies Pick<
  IncrementalEntityProviderOptions,
  'burstInterval' | 'burstLength' | 'restLength'
>;

function assertDuration(value: HumanDuration, path: string): HumanDuration {
  if (
    Object.values(value).some(
      n => typeof n !== 'number' || !Number.isFinite(n) || n < 0,
    )
  ) {
    throw new InputError(`${path} must contain finite nonnegative durations`);
  }
  return value;
}

function readDuration(config: Config, path: string): HumanDuration {
  try {
    return assertDuration(readDurationFromConfig(config), path);
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError(
      `${path} is not a valid duration: ${(error as Error).message}`,
    );
  }
}

/**
 * Reads and validates the backend-only `ingestion` block of one
 * MCP-registry provider instance. Absent fields are omitted rather than
 * returned as `undefined`, so they never override defaults.
 *
 * @public
 */
export function readMcpRegistryIngestionConfig(
  config: Config | undefined,
  path: string,
): McpRegistryIngestionConfig | undefined {
  if (!config) return undefined;
  const result: McpRegistryIngestionConfig = {};
  for (const field of ['burstInterval', 'burstLength', 'restLength'] as const) {
    if (config.has(field)) {
      result[field] = readDuration(config.getConfig(field), `${path}.${field}`);
    }
  }
  if (
    result.burstLength &&
    !Object.values(result.burstLength).some(n => n > 0)
  ) {
    throw new InputError(`${path}.burstLength must be greater than zero`);
  }
  if (config.has('backoff')) {
    const entries = config.getConfigArray('backoff');
    if (entries.length === 0) {
      throw new InputError(`${path}.backoff must not be empty`);
    }
    result.backoff = entries.map((entry, i) =>
      readDuration(entry, `${path}.backoff[${i}]`),
    );
  }
  if (config.has('rejectEmptySourceCollections')) {
    result.rejectEmptySourceCollections = config.getBoolean(
      'rejectEmptySourceCollections',
    );
  }
  if (config.has('rejectRemovalsAbovePercentage')) {
    const value = config.getNumber('rejectRemovalsAbovePercentage');
    if (!Number.isFinite(value) || value < 0) {
      throw new InputError(
        `${path}.rejectRemovalsAbovePercentage must be finite and nonnegative (0 disables the guard)`,
      );
    }
    result.rejectRemovalsAbovePercentage = value;
  }
  return result;
}

function legacyRestLength(
  id: string,
  schedule: SchedulerServiceTaskScheduleDefinition,
): HumanDuration {
  const frequency = schedule.frequency as unknown;
  if (
    frequency &&
    typeof frequency === 'object' &&
    !('cron' in frequency) &&
    !('trigger' in frequency)
  ) {
    return assertDuration(
      frequency as HumanDuration,
      `catalog.providers.mcpRegistry.${id}.schedule.frequency`,
    );
  }
  throw new InputError(
    `catalog.providers.mcpRegistry.${id}.schedule.frequency is a cron or manual schedule, ` +
      `which native ingestion cannot use. Set catalog.providers.mcpRegistry.${id}.ingestion.restLength ` +
      `to a duration and remove the legacy schedule block.`,
  );
}

/**
 * Resolves the effective native ingestion options for one MCP-registry
 * provider instance (design D18): explicit `ingestion` fields win, then a
 * duration-based legacy `schedule.frequency` maps to `restLength`, then the
 * adapter defaults apply. A cron/manual legacy frequency without an explicit
 * `ingestion.restLength` fails startup.
 *
 * @public
 */
export function resolveMcpRegistryNativeOptions(
  config: McpRegistryProviderConfig,
  logger?: LoggerService,
): IncrementalEntityProviderOptions {
  const ingestion = config.ingestion ?? {};
  let restLength: HumanDuration = MCP_REGISTRY_INGESTION_DEFAULTS.restLength;
  if (config.schedule) {
    logger?.warn(
      `catalog.providers.mcpRegistry.mcpRegistry.schedule is deprecated; ` +
        `use catalog.providers.mcpRegistry.mcpRegistry.ingestion instead. ` +
        `Its timeout, initialDelay and scope settings are ignored by native ingestion.`,
    );
    if (!ingestion.restLength) {
      restLength = legacyRestLength('mcpRegistry', config.schedule);
    }
  }
  return {
    burstInterval: MCP_REGISTRY_INGESTION_DEFAULTS.burstInterval,
    burstLength: MCP_REGISTRY_INGESTION_DEFAULTS.burstLength,
    restLength,
    ...ingestion,
  };
}
