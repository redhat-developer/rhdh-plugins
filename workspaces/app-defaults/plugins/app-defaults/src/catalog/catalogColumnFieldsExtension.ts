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
  createZodV4FilterPredicateSchema,
  filterPredicateToFilterFunction,
  parseFilterPredicate,
} from '@backstage/filter-predicates';
import { createExtension } from '@backstage/frontend-plugin-api';
import {
  catalogColumnDataRef,
  createFieldPathColumn,
  isCatalogColumnVisibleInContext,
  isCatalogColumnWidthPercent,
} from '@red-hat-developer-hub/backstage-plugin-app-react';
import type { Entity } from '@backstage/catalog-model';
import { z } from 'zod';

const fieldColumnWidthSchema = z.union([
  z.string().refine(isCatalogColumnWidthPercent, {
    message:
      'width must be a percentage between 0 exclusive and 100 inclusive, e.g. "20%"',
  }),
  z.number().gt(0).lte(100),
]);

const fieldColumnSchema = z.object({
  name: z.string(),
  title: z.string(),
  field: z.string(),
  width: fieldColumnWidthSchema.optional(),
  sortable: z.boolean().optional(),
  defaultValue: z.string().optional(),
  kind: z.string().optional(),
  filter: z.union([z.string(), createZodV4FilterPredicateSchema()]).optional(),
  lineClamp: z.number().int().positive().optional(),
  wrap: z.boolean().optional(),
});

/**
 * PE-friendly multi column contributor. Configure annotation / field-path
 * columns in YAML without writing a frontend module:
 *
 * ```yaml
 * app:
 *   extensions:
 *     - catalog-column:catalog/fields:
 *         config:
 *           columns:
 *             - name: security-tier
 *               title: Security Tier
 *               field: "metadata.annotations['example.com/security-tier']"
 *               width: 20%
 *               sortable: true
 *               lineClamp: 2
 * ```
 *
 * Extension ID: `catalog-column:catalog/fields`. Disabled until PE adds
 * `columns` config (empty array yields no columns).
 *
 * @public
 */
export const catalogColumnFieldsExtension = createExtension({
  kind: 'catalog-column',
  name: 'fields',
  attachTo: { id: 'page:catalog', input: 'columns' },
  configSchema: {
    columns: z.array(fieldColumnSchema).default([]),
  },
  output: [catalogColumnDataRef],
  factory({ config }) {
    return [
      catalogColumnDataRef({
        id: 'catalog-column:catalog/fields',
        getColumns(context) {
          return config.columns.flatMap(column => {
            const entityFilter = resolveFieldEntityFilter(column);
            if (
              entityFilter &&
              !isCatalogColumnVisibleInContext(context, entityFilter)
            ) {
              return [];
            }
            return [
              createFieldPathColumn({
                id: column.name,
                title: column.title,
                field: column.field,
                width: column.width,
                sortable: column.sortable,
                defaultValue: column.defaultValue,
                lineClamp: column.lineClamp,
                wrap: column.wrap,
                entityFilter,
              }),
            ];
          });
        },
      }),
    ];
  },
});

function resolveFieldEntityFilter(column: {
  kind?: string;
  filter?: string | object;
}): string | ((entity: Entity) => boolean) | undefined {
  if (typeof column.filter === 'string') {
    try {
      return filterPredicateToFilterFunction(
        parseFilterPredicate(column.filter),
      );
    } catch {
      return column.filter;
    }
  }
  if (column.filter) {
    return filterPredicateToFilterFunction(
      column.filter as Parameters<typeof filterPredicateToFilterFunction>[0],
    );
  }
  if (column.kind) {
    const kind = column.kind.toLocaleLowerCase('en-US');
    return (entity: Entity) => entity.kind.toLocaleLowerCase('en-US') === kind;
  }
  return undefined;
}
