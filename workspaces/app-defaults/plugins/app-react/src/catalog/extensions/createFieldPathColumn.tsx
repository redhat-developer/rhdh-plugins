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
import { OverflowTooltip } from '@backstage/core-components';
import type { TableColumn } from '@backstage/core-components';
import type { CatalogTableRow } from '@backstage/plugin-catalog';
import Typography from '@mui/material/Typography';

import { applyColumnDisplayOptions } from './applyColumnDisplayOptions';
import type { CatalogColumnDisplayOptions } from './catalogColumnTypes';
import { resolveEntityFieldPath } from './resolveEntityFieldPath';

/**
 * Options for {@link createFieldPathColumn}.
 *
 * @public
 */
export type CreateFieldPathColumnOptions = CatalogColumnDisplayOptions & {
  /** Stable column id (also used as the Material Table field key). */
  id: string;
  /** Entity JSON path, e.g. `metadata.annotations['example.com/tier']`. */
  field: string;
  /**
   * Optional entity filter. When provided, non-matching rows render empty.
   * Use a kind string (case-insensitive) or a predicate.
   */
  entityFilter?: string | ((entity: Entity) => boolean);
};

/**
 * Creates a catalog table column that reads a value from an entity field path.
 *
 * @public
 */
export function createFieldPathColumn(
  options: CreateFieldPathColumnOptions,
): TableColumn<CatalogTableRow> {
  const {
    id,
    field,
    title = id,
    defaultValue,
    entityFilter,
    ...display
  } = options;

  const matches = (entity: Entity): boolean => {
    if (!entityFilter) {
      return true;
    }
    if (typeof entityFilter === 'string') {
      return (
        entity.kind.toLocaleLowerCase('en-US') ===
        entityFilter.toLocaleLowerCase('en-US')
      );
    }
    return entityFilter(entity);
  };

  const base: TableColumn<CatalogTableRow> = {
    title,
    field: `rhdh.field.${id}`,
    sorting: display.sortable ?? true,
    customSort(row1, row2) {
      const a = cellValue(row1.entity) ?? '';
      const b = cellValue(row2.entity) ?? '';
      return a.localeCompare(b);
    },
    render: ({ entity }) => {
      const text = cellValue(entity);
      if (text === undefined || text === '') {
        return null;
      }
      if (display.wrap) {
        return (
          <Typography
            component="div"
            variant="inherit"
            style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}
          >
            {text}
          </Typography>
        );
      }
      return (
        <OverflowTooltip
          text={text}
          line={display.lineClamp ?? 1}
          placement="bottom-start"
        />
      );
    },
  };

  function cellValue(entity: Entity): string | undefined {
    if (!matches(entity)) {
      return undefined;
    }
    return resolveEntityFieldPath(entity, field) ?? defaultValue;
  }

  // wrap/lineClamp already applied in render; still apply title/width/sortable
  const { wrap: _w, lineClamp: _l, ...restDisplay } = display;
  return applyColumnDisplayOptions(base, {
    ...restDisplay,
    title,
  });
}
