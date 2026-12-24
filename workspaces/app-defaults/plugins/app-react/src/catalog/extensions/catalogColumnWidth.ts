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

import { z } from 'zod';

const WIDTH_PERCENT_PATTERN = /^(\d+(?:\.\d+)?)%$/;

/**
 * True when `value` is a table-width percentage in `(0, 100]`.
 *
 * @public
 */
export function isCatalogColumnWidthPercent(value: string): boolean {
  const match = WIDTH_PERCENT_PATTERN.exec(value);
  if (!match) {
    return false;
  }
  const percent = Number(match[1]);
  return percent > 0 && percent <= 100;
}

/**
 * Zod schema for catalog column `width`: a percentage string (`"20%"`) or a
 * number treated as that same percentage (`20` → `20%`). Pixel values are not
 * supported (material-table `table-layout: auto` ignores them).
 *
 * Not part of the public package API — import via the blueprint/fields
 * config surfaces, or use {@link isCatalogColumnWidthPercent} /
 * {@link normalizeCatalogColumnWidth}.
 */
export const catalogColumnWidthSchema = z.union([
  z.string().refine(isCatalogColumnWidthPercent, {
    message:
      'width must be a percentage between 0 exclusive and 100 inclusive, e.g. "20%"',
  }),
  z
    .number()
    .gt(0)
    .lte(100)
    .describe('Percentage of table width (e.g. 20 means 20%)'),
]);

/**
 * Normalizes a validated width to a CSS percentage string for Material Table.
 *
 * @public
 */
export function normalizeCatalogColumnWidth(width: string | number): string {
  return typeof width === 'number' ? `${width}%` : width;
}
