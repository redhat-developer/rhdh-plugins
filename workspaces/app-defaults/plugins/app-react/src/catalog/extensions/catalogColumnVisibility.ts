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
import type { EntityListContextProps } from '@backstage/plugin-catalog-react';

import type { CatalogColumnEntityFilter } from './catalogColumnTypes';

/**
 * Effective entity kind for Catalog index column visibility, matching upstream
 * `CatalogTable.defaultColumnsFunc` (`entities[0].kind` then `filters.kind`).
 *
 * @public
 */
export function getCatalogTableEffectiveKind(
  context: EntityListContextProps,
): string | undefined {
  return (
    context.entities[0]?.kind?.toLocaleLowerCase('en-US') ??
    context.filters.kind?.value
  );
}

/**
 * Whether a column with an optional `kind` / `filter` should appear for the
 * current Catalog index context.
 *
 * When the list is filtered to a kind (or rows are loaded) that cannot match
 * the column filter, the whole column is omitted — same idea as builtin
 * kind-aware columns. On an unfiltered / empty list the column stays visible
 * and per-cell filtering still applies.
 *
 * @public
 */
export function isCatalogColumnVisibleInContext(
  context: EntityListContextProps,
  entityFilter: CatalogColumnEntityFilter,
): boolean {
  if (!entityFilter) {
    return true;
  }

  const entities = context.entities ?? [];
  if (entities.length > 0) {
    return entities.some(entity =>
      entityMatchesCatalogColumnFilter(entity, entityFilter),
    );
  }

  const effectiveKind = getCatalogTableEffectiveKind(context);
  if (!effectiveKind) {
    return true;
  }

  return entityMatchesCatalogColumnFilter(
    {
      apiVersion: 'backstage.io/v1alpha1',
      kind: effectiveKind,
      metadata: { name: '' },
    },
    entityFilter,
  );
}

/**
 * Returns whether `entity` matches a catalog column `kind` string or predicate.
 *
 * @public
 */
export function entityMatchesCatalogColumnFilter(
  entity: Entity,
  entityFilter: NonNullable<CatalogColumnEntityFilter>,
): boolean {
  if (typeof entityFilter === 'string') {
    return (
      entity.kind.toLocaleLowerCase('en-US') ===
      entityFilter.toLocaleLowerCase('en-US')
    );
  }
  return entityFilter(entity);
}
