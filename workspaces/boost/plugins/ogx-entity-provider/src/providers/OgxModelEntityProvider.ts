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

import type { LoggerService } from '@backstage/backend-plugin-api';
import type { DeferredEntity } from '@backstage/plugin-catalog-node';
import type {
  AIAssetIncrementalEntityProvider,
  EntityIteratorResult,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';

import type { OgxEntityProviderConfig } from '../types';
import { buildModelPage, OGX_MODEL_PROVIDER_NAME } from './ogxEntities';
import { OgxModelSource } from './OgxModelSource';

/**
 * Burst context of the OGX model provider: the complete single page built
 * by `around()` from one successful `/v1/models` read.
 *
 * @internal
 */
export interface OgxModelBurstContext {
  page: DeferredEntity[];
}

/**
 * Native incremental OGX model provider.
 *
 * Registered through `incrementalIngestionProvidersExtensionPoint`; the
 * Backstage incremental-ingestion module owns scheduling, burst pacing,
 * backoff, marks, page mutations and the completed-scan sweep.
 *
 * `around()` performs one nonpaged GET to `<baseUrl>/v1/models` and builds
 * the complete page: the passive source Location
 * `location:default/ai-source-ogx-models` and the aggregate
 * `AiModelServerAPI` entity `ogx-model-server` (a valid empty list keeps the
 * aggregate with an empty `spec.models.available`). `next()` returns that
 * page with `done: true` and no cursor.
 *
 * A failed read (network error, non-2xx such as 429/5xx, or a body that is
 * not a model list) throws from `around()` before any page is produced, so
 * the module records the failure and applies its own backoff. No completed
 * page — not even a Location-only page — and therefore no removal is
 * submitted for a failed read, and the provider performs no retry.
 *
 * @internal
 */
export class OgxModelEntityProvider implements AIAssetIncrementalEntityProvider<
  never,
  OgxModelBurstContext
> {
  private readonly config: OgxEntityProviderConfig;
  private readonly logger: LoggerService;
  private readonly source: OgxModelSource;

  constructor(options: {
    config: OgxEntityProviderConfig;
    logger: LoggerService;
  }) {
    this.config = options.config;
    // Backstage renders `plugin` as the console prefix; this is a log label,
    // not a change to the Catalog module or entity-provider identity.
    this.logger = options.logger.child({
      plugin: 'ogx-model-connector',
      target: OGX_MODEL_PROVIDER_NAME,
    });
    this.source = new OgxModelSource({
      config: this.config,
      logger: this.logger,
    });
  }

  getProviderName(): string {
    return OGX_MODEL_PROVIDER_NAME;
  }

  async around(
    burst: (context: OgxModelBurstContext) => Promise<void>,
  ): Promise<void> {
    this.logger.info(
      `Reading OGX model list from ${this.config.baseUrl} for native ingestion`,
    );
    // Throws on a failed read; Backstage records it and backs off.
    const models = await this.source.readModels();
    const page = buildModelPage(this.config, models, this.logger);
    this.logger.info(
      `Built OGX model page with ${models.length} models (${page.length} entities)`,
    );
    await burst({ page });
  }

  async next(
    context: OgxModelBurstContext,
  ): Promise<EntityIteratorResult<never>> {
    return { done: true, entities: context.page };
  }
}
