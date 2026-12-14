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
import type { SchedulerServiceTaskScheduleDefinition } from '@backstage/backend-plugin-api';
import type { IncrementalEntityProviderOptions } from '@backstage/plugin-catalog-backend-module-incremental-ingestion';

/**
 * Backend-only native ingestion overrides for one model-catalog provider
 * instance (`catalog.providers.modelCatalog.<id>.ingestion`). Every field is
 * an upstream `IncrementalEntityProviderOptions` field; absent fields keep the
 * adapter or upstream defaults.
 *
 * @public
 */
export type ModelCatalogIngestionConfig =
  Partial<IncrementalEntityProviderOptions>;

/**
 * ModelCatalogConfig defines the configuration for the ModelCatalog provider
 *
 * @public
 */
export type ModelCatalogConfig = {
  id: string;
  /**
   * Legacy scheduler definition. Deprecated: only a duration-based
   * `frequency` is honored, as the native `restLength` when
   * `ingestion.restLength` is absent.
   */
  schedule?: SchedulerServiceTaskScheduleDefinition;
  /** Native incremental-ingestion overrides (design D18). */
  ingestion?: ModelCatalogIngestionConfig;
};
