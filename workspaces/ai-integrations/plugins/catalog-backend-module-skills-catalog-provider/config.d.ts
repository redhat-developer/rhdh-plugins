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

import type { SchedulerServiceTaskScheduleDefinitionConfig } from '@backstage/backend-plugin-api';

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
 * Backstage native incremental-ingestion options for one skills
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
   * Positive burst time budget. Default: 9 minutes.
   * @visibility backend
   */
  burstLength?: NativeDuration;
  /**
   * Rest after a completed scan. Default: a legacy duration-based
   * `schedule.frequency` when present, otherwise 10 minutes.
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

export interface Config {
  catalog?: {
    providers?: {
      /**
       * Common skills catalog entity provider configuration.
       *
       * Each keyed entry defines an independent provider instance that
       * polls one or more connector sources and produces `AiResource`
       * entities with `spec.type: skill`.
       */
      skillsCatalogProvider?: {
        [instanceId: string]: {
          /**
           * Configured connector sources. Each source is polled
           * independently; a failure in one does not affect others.
           * @visibility backend
           */
          sources: Array<{
            /**
             * Backstage plugin ID of the connector (e.g.,
             * `skill-image-connector`). Resolved through Backstage
             * discovery to obtain the connector's base URL.
             * @visibility backend
             */
            connectorPluginId: string;
            /**
             * Source identifier passed to `GET /skills/:sourceId`.
             * Must be unique within this provider instance for the
             * same `(source.type, source.id)` tuple.
             * @visibility backend
             */
            sourceId: string;
            /**
             * Expected source type: `oci` or `npx`. The provider
             * rejects snapshots whose `source.type` does not match.
             * @visibility backend
             */
            sourceType: string;
          }>;
          /**
           * Catalog namespace for all entities produced by this
           * provider instance. Defaults to `default`.
           * @visibility backend
           */
          namespace?: string;
          /**
           * Default catalog owner applied when the skill record
           * lacks an `owner` hint or the hint is invalid. Required.
           * @visibility backend
           */
          defaultOwner: string;
          /**
           * Default catalog lifecycle applied when the skill record
           * lacks a `lifecycle` hint or the hint is invalid. Required.
           * @visibility backend
           */
          defaultLifecycle: string;
          /**
           * Deprecated legacy schedule. Duration frequency maps to native
           * restLength; other settings are superseded. Cron/manual frequency
           * requires an explicit ingestion.restLength.
           * @visibility backend
           */
          schedule?: SchedulerServiceTaskScheduleDefinitionConfig;
          /** Native ingestion controls shared by NPX/OCI sources. @visibility backend */
          ingestion?: NativeIngestionConfig;
        };
      };
    };
  };
}
