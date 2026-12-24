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

import { OverflowTooltip } from '@backstage/core-components';
import type { TableColumn } from '@backstage/core-components';
import type { CatalogTableRow } from '@backstage/plugin-catalog';
import Typography from '@mui/material/Typography';

import type { CatalogColumnDisplayOptions } from './catalogColumnTypes';
import { normalizeCatalogColumnWidth } from './catalogColumnWidth';

/**
 * Applies PE display options (`title`, `width`, `sortable`, `lineClamp`,
 * `wrap`) onto a catalog table column.
 *
 * @public
 */
export function applyColumnDisplayOptions(
  column: TableColumn<CatalogTableRow>,
  options: CatalogColumnDisplayOptions,
): TableColumn<CatalogTableRow> {
  const next: TableColumn<CatalogTableRow> = { ...column };

  if (options.title !== undefined) {
    next.title = options.title;
  }
  if (options.width !== undefined) {
    next.width = normalizeCatalogColumnWidth(options.width);
  }
  if (options.sortable !== undefined) {
    next.sorting = options.sortable;
  }

  if (
    options.wrap ||
    (options.lineClamp !== undefined && options.lineClamp > 0)
  ) {
    next.render = row => {
      const text = extractCellText(column, row);
      if (text === undefined || text === '') {
        return null;
      }
      if (options.wrap) {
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
          line={options.lineClamp}
          placement="bottom-start"
        />
      );
    };
  }

  return next;
}

function extractCellText(
  column: TableColumn<CatalogTableRow>,
  row: CatalogTableRow,
): string | undefined {
  if (typeof column.render === 'function') {
    // Prefer field path when present so we can re-wrap built-in text columns.
  }
  if (column.field) {
    const value = getNested(row, String(column.field));
    if (value === null || value === undefined) {
      return undefined;
    }
    if (Array.isArray(value)) {
      return value.map(String).join(', ');
    }
    if (typeof value === 'object') {
      return undefined;
    }
    return String(value);
  }
  return undefined;
}

function getNested(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc === null || acc === undefined || typeof acc !== 'object') {
      return undefined;
    }
    return (acc as Record<string, unknown>)[key];
  }, obj);
}
