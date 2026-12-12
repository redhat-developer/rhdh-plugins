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

import {
  getCompoundEntityRef,
  parseEntityRef,
  type Entity,
} from '@backstage/catalog-model';
import type {
  CatalogProcessor,
  CatalogProcessorEmit,
  LocationSpec,
} from '@backstage/plugin-catalog-node';
import {
  RELATION_SOURCED_FROM,
  RELATION_SOURCE_OF,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-common';
import {
  AI_ASSET_CATEGORY_ANNOTATION,
  AI_ASSET_SOURCE_ANNOTATION,
  AIAssetCategorySchema,
} from './annotations';
import { isCanonicalLocationRef } from './validateAIAssetMetadata';

/**
 * Materializes AI source annotations as navigable catalog relations.
 *
 * Register once per catalog host. Emits both directions from the asset's
 * processing result, so Backstage removes stale edges on reprocessing or
 * asset deletion without a source-side inventory query. Legacy connector
 * labels, unannotated entities and Locations are ignored. This processor
 * neither validates version metadata nor changes mutation ownership, discovery
 * targets or refresh/delete behavior. A referenced Location may arrive later;
 * providers remain responsible for emitting a matching passive source record.
 *
 * @public
 */
export class AIAssetSourceRelationsProcessor implements CatalogProcessor {
  /** @public */
  getProcessorName(): string {
    return 'AIAssetSourceRelationsProcessor';
  }

  /** Emit source provenance relations and return the entity unchanged. @public */
  async postProcessEntity(
    entity: Entity,
    _location: LocationSpec,
    emit: CatalogProcessorEmit,
  ): Promise<Entity> {
    const annotations = entity.metadata.annotations ?? {};
    const source = annotations[AI_ASSET_SOURCE_ANNOTATION];
    if (
      entity.kind.toLocaleLowerCase('en-US') !== 'location' &&
      AIAssetCategorySchema.safeParse(annotations[AI_ASSET_CATEGORY_ANNOTATION])
        .success &&
      source &&
      isCanonicalLocationRef(source)
    ) {
      const asset = getCompoundEntityRef(entity);
      const location = parseEntityRef(source);
      // Keep catalog-node type-only: its runtime barrel initializes backend
      // service references. These public processor results need no runtime factory.
      emit({
        type: 'relation',
        relation: {
          source: asset,
          type: RELATION_SOURCED_FROM,
          target: location,
        },
      });
      emit({
        type: 'relation',
        relation: {
          source: location,
          type: RELATION_SOURCE_OF,
          target: asset,
        },
      });
    }
    return entity;
  }
}
