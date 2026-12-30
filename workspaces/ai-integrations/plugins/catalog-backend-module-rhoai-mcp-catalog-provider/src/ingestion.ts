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

import { readDurationFromConfig, type Config } from '@backstage/config';
import { InputError } from '@backstage/errors';
import type { IncrementalEntityProviderOptions } from '@backstage/plugin-catalog-backend-module-incremental-ingestion';

/** Native incremental-ingestion pacing and safety options. @public */
export type RhoaiMcpCatalogIngestionConfig =
  Partial<IncrementalEntityProviderOptions>;

export const RHOAI_MCP_CATALOG_INGESTION_DEFAULTS = {
  burstInterval: { seconds: 5 },
  burstLength: { minutes: 2 },
  restLength: { minutes: 30 },
} as const satisfies Pick<
  IncrementalEntityProviderOptions,
  'burstInterval' | 'burstLength' | 'restLength'
>;

export function readRhoaiMcpCatalogIngestionConfig(
  config: Config | undefined,
  path: string,
): RhoaiMcpCatalogIngestionConfig | undefined {
  if (!config) return undefined;
  const result: RhoaiMcpCatalogIngestionConfig = {};
  for (const field of ['burstInterval', 'burstLength', 'restLength'] as const) {
    if (config.has(field)) {
      result[field] = readDuration(config.getConfig(field), `${path}.${field}`);
    }
  }
  if (config.has('backoff')) {
    const values = config.getConfigArray('backoff');
    if (values.length === 0) throw new InputError(`${path}.backoff is empty`);
    result.backoff = values.map((value, index) =>
      readDuration(value, `${path}.backoff[${index}]`),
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
        `${path}.rejectRemovalsAbovePercentage must be nonnegative`,
      );
    }
    result.rejectRemovalsAbovePercentage = value;
  }
  return result;
}

export function resolveRhoaiMcpCatalogNativeOptions(
  config?: RhoaiMcpCatalogIngestionConfig,
): IncrementalEntityProviderOptions {
  return { ...RHOAI_MCP_CATALOG_INGESTION_DEFAULTS, ...config };
}

function readDuration(
  config: Config,
  path: string,
): IncrementalEntityProviderOptions['restLength'] {
  try {
    const value = readDurationFromConfig(config);
    if (
      Object.values(value).some(
        part => typeof part !== 'number' || !Number.isFinite(part) || part < 0,
      )
    ) {
      throw new Error('contains invalid values');
    }
    return value;
  } catch (error) {
    throw new InputError(`${path} is not a valid duration: ${String(error)}`);
  }
}
