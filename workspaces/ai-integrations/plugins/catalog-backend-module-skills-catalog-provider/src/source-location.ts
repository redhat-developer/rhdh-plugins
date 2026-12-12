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

import { createHash } from 'node:crypto';
import {
  ANNOTATION_LOCATION,
  ANNOTATION_ORIGIN_LOCATION,
  stringifyEntityRef,
  type Entity,
} from '@backstage/catalog-model';
import {
  AI_SOURCE_REF_ANNOTATION,
  validateSourceLocation,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';
import type {
  SkillsCatalogProviderConfig,
  SourceConsumerConfig,
} from './types';

/** One passive provenance root per configured logical source. */
export function buildSkillsSourceLocation(
  config: Pick<SkillsCatalogProviderConfig, 'id' | 'namespace'>,
  source: SourceConsumerConfig,
): Entity {
  const hash = createHash('sha256')
    .update(
      JSON.stringify(['skills', config.id, source.sourceType, source.sourceId]),
    )
    .digest('hex')
    .slice(0, 40);
  const location: Entity = {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Location',
    metadata: { name: `ai-source-${hash}`, namespace: config.namespace },
    spec: {},
  };
  location.metadata.annotations = {
    [ANNOTATION_LOCATION]: `SkillsCatalogProvider:${config.id}:${location.metadata.name}`,
    [ANNOTATION_ORIGIN_LOCATION]: `SkillsCatalogProvider:${config.id}:${location.metadata.name}`,
    [AI_SOURCE_REF_ANNOTATION]: stringifyEntityRef(location),
  };
  validateSourceLocation(location);
  return location;
}
