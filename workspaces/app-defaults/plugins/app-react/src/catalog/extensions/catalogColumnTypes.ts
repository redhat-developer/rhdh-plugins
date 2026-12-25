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
import type { EntityListContextProps } from '@backstage/plugin-catalog-react';
import type {
  CatalogTableColumnsFunc,
  CatalogTableRow,
} from '@backstage/plugin-catalog';

/**
 * Display options for a catalog table column. PE can override these via
 * `app.extensions` config on a `catalog-column` extension.
 *
 * @public
 */
export type CatalogColumnDisplayOptions = {
  title?: string;
  /**
   * Column width as a percentage of the table only.
   * Prefer `"20%"`; a bare number (`20`) means the same percentage.
   * Pixel values are not supported.
   */
  width?: string | number;
  sortable?: boolean;
  /** Max lines before ellipsis. Ignored when `wrap` is true. */
  lineClamp?: number;
  /** Allow text to wrap instead of truncating to a fixed number of lines. */
  wrap?: boolean;
  defaultValue?: string;
};

/**
 * A contribution to the Catalog index table columns input.
 *
 * `getColumns` may return zero or more columns (e.g. kind-filtered builtins, or
 * the multi-column `catalog-column:catalog/fields` extension).
 *
 * @public
 */
export type CatalogColumnContribution = {
  id: string;
  getColumns: (
    context: EntityListContextProps,
  ) => TableColumn<CatalogTableRow>[];
};

/**
 * Resolves whether an entity matches an optional kind string or predicate.
 *
 * @public
 */
export type CatalogColumnEntityFilter =
  | string
  | ((entity: Entity) => boolean)
  | undefined;

/**
 * Builds a CatalogTableColumnsFunc from ordered column contributions.
 *
 * @public
 */
export function buildCatalogTableColumnsFunc(
  contributions: CatalogColumnContribution[],
): CatalogTableColumnsFunc {
  return context =>
    contributions.flatMap(contribution => contribution.getColumns(context));
}
