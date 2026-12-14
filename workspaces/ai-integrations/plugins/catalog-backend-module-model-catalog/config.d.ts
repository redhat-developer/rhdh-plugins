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
 * Backstage native incremental-ingestion options for one model-catalog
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
   * `schedule.frequency` when present, otherwise 30 seconds.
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
      modelCatalog?: {
        [key: string]: {
          system?: string;
          owner?: string;
          /**
           * Deprecated legacy schedule. Only a duration-based `frequency` is
           * honored, as the native `restLength` when `ingestion.restLength`
           * is absent; a cron/manual frequency then fails startup.
           */
          schedule?: SchedulerServiceTaskScheduleDefinitionConfig;
          /**
           * Native ingestion options. Reserved key: never read as a cluster.
           * @visibility backend
           */
          ingestion?: NativeIngestionConfig;
          [clusterKey: string]:
            | {
                /** @visibility backend */
                name?: string;
                /** @visibility backend */
                url?: string;
                /** @visibility secret */
                serviceAccountToken?: string;
                /** @visibility backend */
                skipTLSVerify?: boolean;
                /** @visibility secret */
                caData?: string;
                /** @visibility backend */
                kubernetesPluginRef?: string;
                /** @visibility backend */
                'kubeflow-model-catalog-url'?: string;
                /** @visibility backend */
                'default-owner'?: string;
                /** @visibility backend */
                'default-lifecycle'?: string;
              }
            | string
            | SchedulerServiceTaskScheduleDefinitionConfig
            | NativeIngestionConfig
            | undefined;
        };
      };
    };
  };
}
