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

import type { Entity } from '@backstage/catalog-model';
import type { CatalogProcessor } from '@backstage/plugin-catalog-node';
import { describeEntity } from './describeEntity';
import {
  isPassiveSourceLocationCandidate,
  validateSourceLocation,
} from './validateSourceLocation';
import {
  AI_ASSET_CATEGORY_ANNOTATION,
  AI_ASSET_VERSION_ANNOTATION,
  AI_ASSET_SOURCE_ANNOTATION,
  AI_ASSET_CATEGORIES,
  AIAssetCategorySchema,
} from './annotations';

/**
 * Prefix shared by all AI asset annotations. Used to detect whether
 * an entity is an AI asset that should be validated.
 *
 * @internal
 */
const AI_ASSET_ANNOTATION_PREFIX = 'rhdh.io/ai-asset-';

/**
 * Returns `true` if the entity carries any `rhdh.io/ai-asset-*` annotation.
 *
 * @internal
 */
function hasAnyAIAssetAnnotation(entity: Entity): boolean {
  const annotations = entity.metadata?.annotations;
  if (!annotations) {
    return false;
  }
  return Object.keys(annotations).some(key =>
    key.startsWith(AI_ASSET_ANNOTATION_PREFIX),
  );
}

/**
 * A Backstage CatalogProcessor that validates AI asset entities.
 *
 * Passive source `Location` entities carrying `rhdh.io/ai-source-ref` are
 * routed to {@link validateSourceLocation} instead of AI asset validation;
 * no AI asset annotation is required on them. Ordinary Locations without the
 * marker are not intercepted.
 *
 * Otherwise the validator only activates for entities that carry at least one
 * `rhdh.io/ai-asset-*` annotation. Entities without any AI asset
 * annotations pass through unmodified.
 *
 * When activated, the validator rejects entities with:
 * - Missing or invalid `rhdh.io/ai-asset-category`
 * - Missing `rhdh.io/ai-asset-version`
 * - Missing `rhdh.io/ai-asset-source`
 *
 * These are the retained legacy asset checks: the processor does not apply
 * the stricter target rules of {@link validateAIAssetMetadata}, so mixed
 * legacy/target catalogs keep validating. It processes one entity per call;
 * an error rejects only that entity, and the kind's standard processor still
 * validates the entity kind.
 *
 * @public
 */
export class AIAssetValidator implements CatalogProcessor {
  /**
   * Return the processor name used in catalog diagnostics.
   *
   * @public
   */
  getProcessorName(): string {
    return 'AIAssetValidator';
  }

  /**
   * Validate required annotations on entities carrying AI asset metadata.
   *
   * @returns Always false after successful annotation validation so another
   * processor remains responsible for validating the entity kind.
   * @throws Error if a required AI asset annotation is missing or invalid,
   *   or a Location marked with `rhdh.io/ai-source-ref` fails
   *   {@link validateSourceLocation} validation. Unmarked Locations are ignored.
   * @public
   */
  async validateEntityKind(entity: Entity): Promise<boolean> {
    // Passive source Locations use dedicated source-record validation and
    // never AI asset validation. Return false so the standard Location
    // kind validation still runs.
    if (isPassiveSourceLocationCandidate(entity)) {
      validateSourceLocation(entity);
      return false;
    }

    // Only intercept entities carrying AI asset annotations.
    // Return false for non-AI-asset entities so the next processor
    // in the chain handles kind validation.
    if (!hasAnyAIAssetAnnotation(entity)) {
      return false;
    }

    const context = describeEntity(entity);
    const annotations = entity.metadata?.annotations ?? {};

    // Validate category — must be present and an allowed value
    const category = annotations[AI_ASSET_CATEGORY_ANNOTATION];
    if (!category) {
      throw new Error(
        `Invalid or missing ${AI_ASSET_CATEGORY_ANNOTATION} annotation. ` +
          `Allowed values: ${AI_ASSET_CATEGORIES.join(', ')}${context}`,
      );
    }
    const parsed = AIAssetCategorySchema.safeParse(category);
    if (!parsed.success) {
      throw new Error(
        `Invalid ${AI_ASSET_CATEGORY_ANNOTATION} value. ` +
          `Allowed: ${AI_ASSET_CATEGORIES.join(', ')}${context}`,
      );
    }

    // Validate version — must be present
    const version = annotations[AI_ASSET_VERSION_ANNOTATION];
    if (!version) {
      throw new Error(
        `Invalid or missing ${AI_ASSET_VERSION_ANNOTATION} annotation${context}`,
      );
    }

    // Validate source — must be present
    const source = annotations[AI_ASSET_SOURCE_ANNOTATION];
    if (!source) {
      throw new Error(
        `Invalid or missing ${AI_ASSET_SOURCE_ANNOTATION} annotation${context}`,
      );
    }

    // All AI asset annotations are valid. Return false so the
    // standard kind validator still validates the entity kind —
    // we only validate annotation content, not the kind itself.
    return false;
  }
}
