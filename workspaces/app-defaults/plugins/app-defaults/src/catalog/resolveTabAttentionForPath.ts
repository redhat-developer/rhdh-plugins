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
  mergeEntityAlertSeverity,
  type EntityAlertType,
} from '@red-hat-developer-hub/backstage-plugin-app-react';

const normalizeRoutePath = (path: string) => {
  const trimmed = path.trim().replace(/\/\*$/, '');
  if (!trimmed) {
    return '';
  }
  if (trimmed === '/') {
    return '/';
  }
  const withoutTrailing = trimmed.replace(/\/$/, '');
  return withoutTrailing.startsWith('/')
    ? withoutTrailing
    : `/${withoutTrailing}`;
};

const pathnameOf = (href: string) =>
  normalizeRoutePath(href.split(/[?#]/)[0] ?? '');

/**
 * Looks up a tab attention severity by catalog tab id or href path.
 *
 * Catalog tabs use `id` equal to the entity-content `path` (for example
 * `/scorecard`) and `href` either as that path or the full entity URL.
 *
 * @internal
 */
export function resolveTabAttentionForPath(
  attentions: Map<string, EntityAlertType> | undefined,
  tab: { id: string; href: string },
): EntityAlertType | undefined {
  if (!attentions || attentions.size === 0) {
    return undefined;
  }

  const id = normalizeRoutePath(tab.id);
  if (id && attentions.has(id)) {
    return attentions.get(id);
  }

  const hrefPath = pathnameOf(tab.href);
  if (hrefPath && attentions.has(hrefPath)) {
    return attentions.get(hrefPath);
  }

  for (const [routePath, severity] of attentions) {
    const normalized = normalizeRoutePath(routePath);
    if (!normalized || normalized === '/') {
      continue;
    }
    // `normalized` always starts with `/`, so this is a slash-bounded suffix
    // (`/catalog/.../scorecard` matches `/scorecard`, not `/card`).
    if (hrefPath === normalized || hrefPath.endsWith(normalized)) {
      return severity;
    }
  }

  return undefined;
}

/**
 * Highest severity among a header tab group's child items.
 *
 * @internal
 */
export function resolveGroupTabAttention(
  attentions: Map<string, EntityAlertType> | undefined,
  items: Array<{ id: string; href: string }>,
): EntityAlertType | undefined {
  let merged: EntityAlertType | undefined;
  for (const item of items) {
    const next = resolveTabAttentionForPath(attentions, item);
    if (next) {
      merged = mergeEntityAlertSeverity(merged, next);
    }
  }
  return merged;
}
