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
import { SchedulerServiceTaskScheduleDefinitionConfig } from '@backstage/backend-plugin-api';

interface NativeDuration {
  years?: number;
  months?: number;
  weeks?: number;
  days?: number;
  hours?: number;
  minutes?: number;
  seconds?: number;
  milliseconds?: number;
}

/**
 * Backstage native incremental-ingestion options for one MCP-registry
 * provider instance (design D18).
 */
interface NativeIngestionConfig {
  /**
   * Time between bursts. Default: 5 seconds; Backstage enforces a minimum of
   * 5 seconds.
   * @visibility backend
   */
  burstInterval?: NativeDuration;
  /**
   * Positive burst time budget. Default: 2 minutes.
   * @visibility backend
   */
  burstLength?: NativeDuration;
  /**
   * Rest after a completed scan. Default: a legacy duration-based
   * `schedule.frequency` when present, otherwise 30 minutes.
   * @visibility backend
   */
  restLength?: NativeDuration;
  /**
   * Nonempty Backstage-owned error backoff sequence. Default (upstream
   * module): 1 minute, 5 minutes, 30 minutes, 3 hours.
   * @visibility backend
   */
  backoff?: NativeDuration[];
  /**
   * Reject a completed scan that has no entities. Default: false.
   * @visibility backend
   */
  rejectEmptySourceCollections?: boolean;
  /**
   * Reject a completed scan that would remove more than this percentage of
   * the enumerated entities. Default: unset; unset or 0 disables the guard.
   * @visibility backend
   */
  rejectRemovalsAbovePercentage?: number;
}

/** Per-registry instance options under `catalog.providers.mcpRegistry.<id>`. */
interface McpRegistryInstanceConfig {
  /** @visibility backend */
  baseUrl: string;
  /** @visibility backend */
  baseName?: string;
  /** @visibility backend */
  apiVersion?: string;
  /** @visibility backend */
  defaultOwner?: string;
  /** @visibility backend */
  defaultLifecycle?: string;
  /**
   * @deprecated Ignored by native ingestion; use burst budgets.
   * @visibility backend
   */
  pageLimit?: number;
  /** @visibility backend */
  pageSize?: number;
  /**
   * @deprecated Ignored; native scans reach natural exhaustion.
   * @visibility backend
   */
  maxEntries?: number;
  /**
   * When true, only ingest servers that declare at least one native
   * remote. Package-only / placeholder-remote servers are skipped.
   *
   * @visibility backend
   */
  remotesOnly?: boolean;
  /**
   * When true, list requests include `?version=latest` so the registry
   * returns only the latest version of each server.
   *
   * @visibility backend
   */
  latestVersion?: boolean;
  /** @visibility backend */
  hostAllowList?: string[];
  /** @visibility backend */
  schedule?: SchedulerServiceTaskScheduleDefinitionConfig;
  /** Backstage native ingestion options. @visibility backend */
  ingestion?: NativeIngestionConfig;
}

export interface Config {
  catalog?: {
    providers?: {
      /**
       * Map of MCP Registry provider instances. This implementation only
       * reads the reserved `mcpRegistry` instance id; additional keys are
       * ignored with a warning until multi-registry support lands.
       */
      mcpRegistry?: {
        mcpRegistry?: McpRegistryInstanceConfig;
      };
    };
  };
}
