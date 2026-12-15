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

import { parseEntityRef, stringifyEntityRef } from '@backstage/catalog-model';

import { CatalogEntities } from '../../types';
import { PopularContentItem } from '../popularContent';

export type CatalogEntityMetadata = {
  title?: string;
  kind?: string;
};

const KIND_ACRONYMS = new Set(['api']);

export function formatCatalogKind(kind: string): string {
  const lower = kind.trim().toLocaleLowerCase('en-US');
  if (!lower) {
    return '';
  }
  if (KIND_ACRONYMS.has(lower)) {
    return lower.toLocaleUpperCase('en-US');
  }
  return lower.charAt(0).toLocaleUpperCase('en-US') + lower.slice(1);
}

export function catalogEntitySubtitle(kind: string, namespace: string): string {
  return `${formatCatalogKind(kind)} · ${namespace}`;
}

export function canonicalCatalogEntityRef(
  entityRef: string,
): string | undefined {
  if (typeof entityRef !== 'string') {
    return undefined;
  }
  const trimmed = entityRef.trim();
  if (!trimmed) {
    return undefined;
  }
  try {
    return stringifyEntityRef(parseEntityRef(trimmed));
  } catch {
    return undefined;
  }
}

export function catalogEntityPath(entityRef: string): string | undefined {
  const canonical = canonicalCatalogEntityRef(entityRef);
  if (!canonical) {
    return undefined;
  }
  const { kind, namespace, name } = parseEntityRef(canonical);
  if (!kind || !namespace || !name) {
    return undefined;
  }
  return `/catalog/${encodeURIComponent(namespace)}/${encodeURIComponent(
    kind,
  )}/${encodeURIComponent(name)}`;
}

export function canonicalizeCatalogEntityRefs(entityRefs: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const entityRef of entityRefs) {
    const canonical = canonicalCatalogEntityRef(entityRef);
    if (!canonical || seen.has(canonical)) {
      continue;
    }
    seen.add(canonical);
    result.push(canonical);
  }
  return result;
}

export function catalogEntityRefFromRow(
  entity: Pick<CatalogEntities, 'kind' | 'namespace' | 'name'>,
): string | undefined {
  const kind = entity.kind?.trim();
  const name = entity.name?.trim();
  if (!kind || !name) {
    return undefined;
  }
  const namespace = entity.namespace?.trim() || 'default';
  return canonicalCatalogEntityRef(`${kind}:${namespace}/${name}`);
}

export function isCatalogEntityAccessible(
  entityRef: string,
  metadataByRef: ReadonlyMap<string, CatalogEntityMetadata>,
): boolean {
  const canonical = canonicalCatalogEntityRef(entityRef);
  if (!canonical) {
    return false;
  }
  const metadata = metadataByRef.get(canonical);
  if (!metadata) {
    return false;
  }
  if (
    metadata.kind &&
    metadata.kind.toLocaleLowerCase('en-US') !==
      parseEntityRef(canonical).kind.toLocaleLowerCase('en-US')
  ) {
    return false;
  }
  return true;
}

/** `count` is catalog page navigations. */
export function mapCatalogEntitiesToPopularContentItems(
  entities: CatalogEntities[],
): PopularContentItem[] {
  const items: PopularContentItem[] = [];
  for (const entity of entities) {
    const id = catalogEntityRefFromRow(entity);
    const href = id ? catalogEntityPath(id) : undefined;
    if (!id || !href) {
      continue;
    }
    const { kind, namespace, name } = parseEntityRef(id);
    const count = Number(entity.count);
    const trend = entity.trend_percentage;
    items.push({
      id,
      title: name,
      subtitle: catalogEntitySubtitle(kind, namespace),
      href,
      visitCount: Number.isFinite(count) ? count : undefined,
      trendPercentage:
        trend === null || trend === undefined || trend === ''
          ? undefined
          : trend,
    });
  }
  return items;
}

function resolveCatalogEntityTitle(
  item: PopularContentItem,
  canonical: string,
  catalogTitle: string | undefined,
): string {
  const { name } = parseEntityRef(canonical);
  const current = item.title?.trim();
  const isPlaceholder =
    !current ||
    current === name ||
    current === canonical ||
    current === item.id;
  if (!isPlaceholder && current) {
    return current;
  }
  return catalogTitle || name;
}

function resolveCatalogEntitySubtitle(
  item: PopularContentItem,
  canonical: string,
  catalogKind: string | undefined,
): string {
  const { kind, namespace } = parseEntityRef(canonical);
  const generated = catalogEntitySubtitle(catalogKind || kind, namespace);
  const current = item.subtitle?.trim();
  if (
    current &&
    current !== generated &&
    current !== canonical &&
    current !== item.id
  ) {
    return current;
  }
  return generated;
}

export function applyCatalogEntityAccess(
  items: PopularContentItem[],
  metadataByRef: ReadonlyMap<string, CatalogEntityMetadata>,
): PopularContentItem[] {
  const visible: PopularContentItem[] = [];
  for (const item of items) {
    if (!isCatalogEntityAccessible(item.id, metadataByRef)) {
      continue;
    }
    const canonical = canonicalCatalogEntityRef(item.id);
    if (!canonical) {
      continue;
    }
    const metadata = metadataByRef.get(canonical);
    const href = item.href?.trim() || catalogEntityPath(canonical);
    visible.push({
      ...item,
      id: canonical,
      title: resolveCatalogEntityTitle(
        item,
        canonical,
        metadata?.title?.trim(),
      ),
      subtitle: resolveCatalogEntitySubtitle(item, canonical, metadata?.kind),
      href: href || undefined,
    });
  }
  return visible;
}
