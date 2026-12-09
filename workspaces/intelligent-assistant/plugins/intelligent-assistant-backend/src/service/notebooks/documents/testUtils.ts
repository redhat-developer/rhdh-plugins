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

import { Knex } from 'knex';

import { NOTEBOOK_DOCUMENTS_TABLE } from './documentStore';

type Row = Record<string, any>;

/**
 * Minimal in-memory Knex double covering exactly the query shapes used by
 * DocumentStore. Test-only helper shared by the store, service, and router
 * test suites — not wired into runtime code.
 */
export function createMockDocumentDb(initialRows: Row[] = []): {
  db: Knex;
  rows: Row[];
} {
  const rows: Row[] = initialRows.map(row => ({ ...row }));

  const uniqueViolation = () => {
    const err = new Error(
      'duplicate key value violates unique constraint "ia_notebook_documents_session_id_title_unique"',
    ) as Error & { code: string };
    err.code = '23505';
    return err;
  };

  type Comparison = { column: string; op: string; value: any };

  const compare = (row: Row, { column, op, value }: Comparison): boolean => {
    const actual =
      row[column] instanceof Date
        ? row[column].getTime()
        : new Date(row[column] as any).getTime();
    const expected =
      value instanceof Date ? value.getTime() : new Date(value).getTime();
    if (Number.isNaN(actual) || Number.isNaN(expected)) {
      return row[column] === value;
    }
    return op === '<' ? actual < expected : actual > expected;
  };

  const filter = (
    wheres: Row,
    whereIn?: { column: string; values: any[] },
    comparisons: Comparison[] = [],
  ): Row[] =>
    rows.filter(
      row =>
        Object.entries(wheres).every(([key, value]) => row[key] === value) &&
        (!whereIn || whereIn.values.includes(row[whereIn.column])) &&
        comparisons.every(comparison => compare(row, comparison)),
    );

  const pick = (row: Row, columns?: string[]): Row =>
    columns
      ? columns.reduce((acc, col) => ({ ...acc, [col]: row[col] }), {})
      : { ...row };

  const makeBuilder = (
    wheres: Row = {},
    whereIn?: { column: string; values: any[] },
    comparisons: Comparison[] = [],
  ) => {
    const matched = () => filter(wheres, whereIn, comparisons);
    return {
      where: (conditionOrColumn: Row | string, op?: string, value?: any) =>
        typeof conditionOrColumn === 'string'
          ? makeBuilder(
              wheres,
              whereIn,
              comparisons.concat({
                column: conditionOrColumn,
                op: op!,
                value,
              }),
            )
          : makeBuilder(
              { ...wheres, ...conditionOrColumn },
              whereIn,
              comparisons,
            ),
      whereIn: (column: string, values: any[]) =>
        makeBuilder(wheres, { column, values }, comparisons),
      insert: async (row: Row) => {
        if (
          rows.some(
            r => r.session_id === row.session_id && r.title === row.title,
          )
        ) {
          throw uniqueViolation();
        }
        rows.push({ ...row });
        return [row.id];
      },
      update: async (patch: Row) => {
        const affected = matched();
        // Enforce the (session_id, title) unique constraint like Postgres would
        if ('title' in patch) {
          const sessionId = wheres.session_id ?? affected[0]?.session_id;
          const collides = rows.some(
            row =>
              !affected.includes(row) &&
              row.session_id === sessionId &&
              row.title === patch.title,
          );
          if (collides) {
            throw uniqueViolation();
          }
        }
        affected.forEach(row => Object.assign(row, patch));
        return affected.length;
      },
      del: async () => {
        const affected = matched();
        affected.forEach(row => rows.splice(rows.indexOf(row), 1));
        return affected.length;
      },
      first: async () => {
        const affected = matched();
        return affected.length ? { ...affected[0] } : undefined;
      },
      select: (columns?: string[]) => ({
        orderBy: async (_column: string, direction: string = 'asc') => {
          const sorted = [...matched()].sort((a, b) =>
            String(a.created_at).localeCompare(String(b.created_at)),
          );
          const ordered = direction === 'desc' ? sorted.reverse() : sorted;
          return ordered.map(row => pick(row, columns));
        },
      }),
      count: async () => [{ cnt: matched().length }],
    };
  };

  const db = ((table: string) => {
    if (table !== NOTEBOOK_DOCUMENTS_TABLE) {
      throw new Error(`Unexpected table queried by DocumentStore: ${table}`);
    }
    return makeBuilder();
  }) as unknown as Knex;

  return { db, rows };
}
