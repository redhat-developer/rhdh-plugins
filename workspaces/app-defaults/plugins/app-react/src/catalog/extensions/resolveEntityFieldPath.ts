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

/**
 * Resolves a dotted / bracket field path against a catalog entity.
 *
 * Supports paths such as:
 * - `metadata.description`
 * - `spec.type`
 * - `metadata.annotations['example.com/security-tier']`
 * - `metadata.annotations.foo`
 *
 * Arrays are joined with `", "`. Missing values return `undefined`.
 *
 * @public
 */
export function resolveEntityFieldPath(
  entity: Entity,
  path: string,
): string | undefined {
  const tokens = tokenizeFieldPath(path);
  if (tokens.length === 0) {
    return undefined;
  }

  let current: unknown = entity;
  for (const token of tokens) {
    if (
      current === null ||
      current === undefined ||
      typeof current !== 'object'
    ) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[token];
  }

  if (current === null || current === undefined) {
    return undefined;
  }
  if (Array.isArray(current)) {
    return current.map(String).join(', ');
  }
  if (typeof current === 'object') {
    return undefined;
  }
  return String(current);
}

/**
 * @internal
 */
export function tokenizeFieldPath(path: string): string[] {
  const tokens: string[] = [];
  const re = /([^.\[\]]+)|\[\s*(?:'([^']*)'|"([^"]*)"|([^\]]+))\s*\]/g;
  let match = re.exec(path);
  while (match !== null) {
    const token = match[1] ?? match[2] ?? match[3] ?? match[4];
    if (token !== undefined && token.length > 0) {
      tokens.push(token);
    }
    match = re.exec(path);
  }
  return tokens;
}
