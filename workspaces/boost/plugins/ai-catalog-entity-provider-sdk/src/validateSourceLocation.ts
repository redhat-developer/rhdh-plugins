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

import { stringifyEntityRef, type Entity } from '@backstage/catalog-model';
import { AI_SOURCE_REF_ANNOTATION } from './annotations';
import { describeEntity } from './entityDiagnostics';

/** @internal */
const ACTIVE_READER_FIELDS = ['type', 'target', 'targets'] as const;

/**
 * Returns `true` when the entity is a `Location` carrying the
 * `rhdh.io/ai-source-ref` passive source marker.
 *
 * @internal
 */
export function isPassiveSourceLocationCandidate(entity: Entity): boolean {
  return (
    typeof entity?.kind === 'string' &&
    entity.kind.toLocaleLowerCase('en-US') === 'location' &&
    entity.metadata?.annotations?.[AI_SOURCE_REF_ANNOTATION] !== undefined
  );
}

/**
 * Validate a passive AI source `Location` entity.
 *
 * A passive source Location represents one configured logical source of AI
 * assets. Its `rhdh.io/ai-source-ref` annotation must equal its own canonical
 * entity reference (`location:<namespace>/<name>`), and its `spec` must be an
 * object without the active reader fields `type`, `target` or `targets`, so
 * the catalog never reads a discovery target from it.
 *
 * This is separate from AI asset validation: no AI asset category or version
 * annotation is required on the Location. Do not pass source Locations to
 * {@link validateAIAssetEntity} or {@link validateAIAssetMetadata}.
 *
 * @param entity - The Location entity to validate.
 * @throws Error if the entity is not a Location, the source reference is
 *   missing or differs from the canonical reference, or `spec` is not a
 *   passive object.
 * @public
 */
export function validateSourceLocation(entity: Entity): void {
  const context = describeEntity(entity);

  if (
    typeof entity?.kind !== 'string' ||
    entity.kind.toLocaleLowerCase('en-US') !== 'location'
  ) {
    throw new Error(
      `Invalid passive source Location${context}: kind must be Location`,
    );
  }
  if (typeof entity.metadata?.name !== 'string' || !entity.metadata.name) {
    throw new Error(
      `Invalid passive source Location${context}: metadata.name is required`,
    );
  }

  const sourceRef = entity.metadata.annotations?.[AI_SOURCE_REF_ANNOTATION];
  if (typeof sourceRef !== 'string' || sourceRef.trim() === '') {
    throw new Error(
      `Invalid or missing ${AI_SOURCE_REF_ANNOTATION} annotation${context}`,
    );
  }

  const canonicalRef = stringifyEntityRef(entity);
  if (sourceRef !== canonicalRef) {
    throw new Error(
      `Mismatched ${AI_SOURCE_REF_ANNOTATION} annotation${context}: ` +
        `it must equal the Location's canonical entity reference '${canonicalRef}'`,
    );
  }

  const spec: unknown = entity.spec;
  if (typeof spec !== 'object' || spec === null || Array.isArray(spec)) {
    throw new Error(
      `Invalid passive source Location${context}: spec must be an object`,
    );
  }
  for (const field of ACTIVE_READER_FIELDS) {
    if (field in spec) {
      throw new Error(
        `Invalid passive source Location${context}: spec.${field} is an ` +
          'active reader field and is not allowed on passive source Locations',
      );
    }
  }
}
