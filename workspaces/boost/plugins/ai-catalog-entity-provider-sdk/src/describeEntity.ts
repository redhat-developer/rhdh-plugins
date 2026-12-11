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
import { escapeDiagnosticValue } from './escapeDiagnosticValue';

/**
 * Describe the identity of an entity for validation diagnostics, using only
 * its kind, namespace, name and `spec.type`. Missing fields are omitted, no
 * reference is fabricated and no other entity content is included.
 *
 * @internal
 */
export function describeEntity(entity: Entity): string {
  const kind = typeof entity?.kind === 'string' ? entity.kind : undefined;
  const name =
    typeof entity?.metadata?.name === 'string'
      ? entity.metadata.name
      : undefined;
  const namespace =
    entity?.metadata?.namespace === undefined
      ? 'default'
      : entity.metadata.namespace;
  const specType =
    typeof entity?.spec?.type === 'string' ? entity.spec.type : undefined;

  const parts: string[] = [];
  if (kind && name && typeof namespace === 'string' && namespace) {
    parts.push(
      `entityRef '${escapeDiagnosticValue(
        `${kind.toLocaleLowerCase('en-US')}:${namespace.toLocaleLowerCase(
          'en-US',
        )}/${name.toLocaleLowerCase('en-US')}`,
      )}'`,
    );
  }
  if (kind) {
    parts.push(`kind '${escapeDiagnosticValue(kind)}'`);
  }
  if (specType) {
    parts.push(`spec.type '${escapeDiagnosticValue(specType)}'`);
  }
  return parts.length > 0 ? ` (${parts.join(', ')})` : '';
}
