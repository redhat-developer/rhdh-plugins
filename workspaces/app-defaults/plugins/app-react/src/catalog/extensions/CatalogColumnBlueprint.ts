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
import type { TableColumn } from '@backstage/core-components';
import {
  type FilterPredicate,
  createZodV4FilterPredicateSchema,
  filterPredicateToFilterFunction,
  parseFilterPredicate,
} from '@backstage/filter-predicates';
import { createExtensionBlueprint } from '@backstage/frontend-plugin-api';
import type { EntityListContextProps } from '@backstage/plugin-catalog-react';
import type { CatalogTableRow } from '@backstage/plugin-catalog';
import { z } from 'zod';

import { applyColumnDisplayOptions } from './applyColumnDisplayOptions';
import { catalogColumnDataRef } from './catalogColumnDataRef';
import type { CatalogColumnDisplayOptions } from './catalogColumnTypes';
import { catalogColumnWidthSchema } from './catalogColumnWidth';
import {
  entityMatchesCatalogColumnFilter,
  isCatalogColumnVisibleInContext,
} from './catalogColumnVisibility';
import { createFieldPathColumn } from './createFieldPathColumn';

const displayConfigSchema = {
  title: z.string().optional(),
  width: catalogColumnWidthSchema.optional(),
  sortable: z.boolean().optional(),
  lineClamp: z.number().int().positive().optional(),
  wrap: z.boolean().optional(),
  defaultValue: z.string().optional(),
  field: z.string().optional(),
  kind: z.string().optional(),
  filter: z.union([z.string(), createZodV4FilterPredicateSchema()]).optional(),
};

/**
 * Context-aware factory for a single catalog table column.
 *
 * @public
 */
export type ColumnFactory = (
  context: EntityListContextProps,
) => TableColumn<CatalogTableRow> | undefined;

/**
 * Alias of ColumnFactory.
 *
 * @public
 */
export type CatalogColumnFactory = ColumnFactory;

/**
 * Blueprint for plugins and app-defaults to contribute Catalog index table
 * columns.
 *
 * Extensions attach to `page:catalog` `columns`. Deployers enable, disable, and
 * reorder them via `app.extensions` (list order = column order). Display
 * options (`title`, `width`, `sortable`, `lineClamp`, `wrap`, `kind` /
 * `filter`) can be overridden in extension config without changing plugin
 * code.
 *
 * Provide either:
 * - `column` / `columnFactory` for a full table column, or
 * - `field` (+ `title`) for a field-path / annotation column.
 *
 * @example
 * ```ts
 * import { CatalogColumnBlueprint } from '@red-hat-developer-hub/backstage-plugin-app-react';
 * import { CatalogTable } from '@backstage/plugin-catalog';
 *
 * export const nameColumn = CatalogColumnBlueprint.make({
 *   name: 'name',
 *   params: {
 *     column: CatalogTable.columns.createNameColumn(),
 *   },
 * });
 * ```
 *
 * @example Field-path column
 * ```ts
 * export const securityTier = CatalogColumnBlueprint.make({
 *   name: 'security-tier',
 *   params: {
 *     title: 'Security Tier',
 *     field: "metadata.annotations['example.com/security-tier']",
 *   },
 * });
 * ```
 *
 * @public
 */
export const CatalogColumnBlueprint = createExtensionBlueprint({
  kind: 'catalog-column',
  attachTo: { id: 'page:catalog', input: 'columns' },
  output: [catalogColumnDataRef],
  dataRefs: {
    column: catalogColumnDataRef,
  },
  configSchema: displayConfigSchema,
  *factory(
    params: {
      /** Stable id; defaults to the extension name / node id. */
      id?: string;
      title?: string;
      field?: string;
      defaultValue?: string;
      width?: string | number;
      sortable?: boolean;
      lineClamp?: number;
      wrap?: boolean;
      /** Shorthand kind filter (case-insensitive). */
      kind?: string;
      filter?: string | FilterPredicate | ((entity: Entity) => boolean);
      /** Static column definition. */
      column?: TableColumn<CatalogTableRow>;
      /** Context-aware column factory (kind filters, etc.). */
      columnFactory?: ColumnFactory;
    },
    { node, config },
  ) {
    const id = params.id ?? node.spec.id;
    const display = mergeDisplayOptions(params, config);
    const entityFilter = resolveEntityFilter(params, config, node.spec.id);

    yield catalogColumnDataRef({
      id,
      getColumns(context) {
        const column = resolveColumn(
          id,
          params,
          display,
          entityFilter,
          context,
        );
        return column ? [column] : [];
      },
    });
  },
});

function mergeDisplayOptions(
  params: CatalogColumnDisplayOptions & { field?: string },
  config: Partial<CatalogColumnDisplayOptions & { field?: string }>,
): CatalogColumnDisplayOptions & { field?: string } {
  return {
    title: config.title ?? params.title,
    width: config.width ?? params.width,
    sortable: config.sortable ?? params.sortable,
    lineClamp: config.lineClamp ?? params.lineClamp,
    wrap: config.wrap ?? params.wrap,
    defaultValue: config.defaultValue ?? params.defaultValue,
    field: config.field ?? params.field,
  };
}

function resolveEntityFilter(
  params: {
    kind?: string;
    filter?: string | FilterPredicate | ((entity: Entity) => boolean);
  },
  config: {
    kind?: string;
    filter?: string | FilterPredicate;
  },
  extensionId: string,
): string | ((entity: Entity) => boolean) | undefined {
  if (typeof config.filter === 'string') {
    // eslint-disable-next-line no-console -- matches upstream entity filter deprecation
    console.warn(
      `DEPRECATION WARNING: Using a string-based filter in the configuration for '${extensionId}' is deprecated. Use an entity predicate object instead.`,
    );
    return stringFilterToFunction(config.filter);
  }
  if (config.filter) {
    return filterPredicateToFilterFunction(config.filter);
  }
  if (config.kind) {
    return kindFilter(config.kind);
  }
  if (typeof params.filter === 'function') {
    return params.filter;
  }
  if (typeof params.filter === 'string') {
    // eslint-disable-next-line no-console -- matches upstream entity filter deprecation
    console.warn(
      `DEPRECATION WARNING: Using a string as the default filter for '${extensionId}' is deprecated. Use an entity predicate object instead.`,
    );
    return stringFilterToFunction(params.filter);
  }
  if (params.filter) {
    return filterPredicateToFilterFunction(params.filter);
  }
  if (params.kind) {
    return kindFilter(params.kind);
  }
  return undefined;
}

function kindFilter(kind: string): (entity: Entity) => boolean {
  const normalized = kind.toLocaleLowerCase('en-US');
  return (entity: Entity) =>
    entity.kind.toLocaleLowerCase('en-US') === normalized;
}

function stringFilterToFunction(value: string): (entity: Entity) => boolean {
  try {
    return filterPredicateToFilterFunction(parseFilterPredicate(value));
  } catch {
    return kindFilter(value);
  }
}

function resolveColumn(
  id: string,
  params: {
    column?: TableColumn<CatalogTableRow>;
    columnFactory?: ColumnFactory;
    field?: string;
  },
  display: CatalogColumnDisplayOptions & { field?: string },
  entityFilter: string | ((entity: Entity) => boolean) | undefined,
  context: EntityListContextProps,
): TableColumn<CatalogTableRow> | undefined {
  if (entityFilter && !isCatalogColumnVisibleInContext(context, entityFilter)) {
    return undefined;
  }

  const field = display.field ?? params.field;

  if (field) {
    return createFieldPathColumn({
      id,
      field,
      ...display,
      entityFilter,
    });
  }

  let column =
    params.columnFactory?.(context) ??
    (params.column ? { ...params.column } : undefined);
  if (!column) {
    return undefined;
  }

  column = applyColumnDisplayOptions(column, display);

  if (entityFilter) {
    column = withEntityFilter(column, entityFilter);
  }
  return column;
}

function withEntityFilter(
  column: TableColumn<CatalogTableRow>,
  entityFilter: string | ((entity: Entity) => boolean),
): TableColumn<CatalogTableRow> {
  const previousRender = column.render;
  return {
    ...column,
    render: (row, ...rest) => {
      if (!entityMatchesCatalogColumnFilter(row.entity, entityFilter)) {
        return null;
      }
      if (previousRender) {
        return previousRender(row, ...rest);
      }
      return undefined;
    },
  };
}
