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

import { Techdocs } from '../../types';
import { PopularContentItem } from '../popularContent';

/** Synthetic id for the TechDocs index / root page (empty namespace/kind/name). */
export const TECHDOCS_ROOT_ID = 'techdocs:root';

export type TechDocsCatalogMetadata = {
  title?: string;
  kind?: string;
};

export function isTechDocsRootId(id: string): boolean {
  return id === TECHDOCS_ROOT_ID;
}

export function canonicalTechDocsEntityRef(
  entityRef: string,
): string | undefined {
  if (typeof entityRef !== 'string') {
    return undefined;
  }
  const trimmed = entityRef.trim();
  if (!trimmed) {
    return undefined;
  }
  if (isTechDocsRootId(trimmed)) {
    return TECHDOCS_ROOT_ID;
  }
  try {
    return stringifyEntityRef(parseEntityRef(trimmed));
  } catch {
    return undefined;
  }
}

export function techDocsPath(entityRef: string): string | undefined {
  const canonical = canonicalTechDocsEntityRef(entityRef);
  if (!canonical) {
    return undefined;
  }
  if (isTechDocsRootId(canonical)) {
    return '/docs';
  }
  const { kind, namespace, name } = parseEntityRef(canonical);
  return `/docs/${encodeURIComponent(namespace)}/${encodeURIComponent(
    kind,
  )}/${encodeURIComponent(name)}`;
}

export function canonicalizeTechDocsRefs(entityRefs: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const entityRef of entityRefs) {
    const canonical = canonicalTechDocsEntityRef(entityRef);
    if (!canonical || seen.has(canonical)) {
      continue;
    }
    seen.add(canonical);
    result.push(canonical);
  }
  return result;
}

/** Catalog entity refs only — the TechDocs root is never looked up in the catalog. */
export function catalogEntityRefsForTechDocs(entityRefs: string[]): string[] {
  return canonicalizeTechDocsRefs(entityRefs).filter(
    ref => !isTechDocsRootId(ref),
  );
}

export function isTechDocsAccessible(
  entityRef: string,
  metadataByRef: ReadonlyMap<string, TechDocsCatalogMetadata>,
): boolean {
  const canonical = canonicalTechDocsEntityRef(entityRef);
  if (!canonical) {
    return false;
  }
  if (isTechDocsRootId(canonical)) {
    return true;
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

function techDocsIdentity(techdoc: Techdocs): string | undefined {
  const name = typeof techdoc?.name === 'string' ? techdoc.name.trim() : '';
  const kind = typeof techdoc.kind === 'string' ? techdoc.kind.trim() : '';
  const namespace =
    typeof techdoc.namespace === 'string' ? techdoc.namespace.trim() : '';
  if (!name && !kind && !namespace) {
    return TECHDOCS_ROOT_ID;
  }
  if (!name || !kind) {
    return undefined;
  }
  try {
    return stringifyEntityRef({
      kind,
      namespace: namespace || 'default',
      name,
    });
  } catch {
    return undefined;
  }
}

function resolveMappedTitle(techdoc: Techdocs, id: string): string {
  const siteName =
    typeof techdoc.site_name === 'string' ? techdoc.site_name.trim() : '';
  if (siteName) {
    return siteName;
  }
  if (isTechDocsRootId(id)) {
    return 'docs';
  }
  const { name } = parseEntityRef(id);
  return name;
}

function resolveMappedSubtitle(id: string): string | undefined {
  if (isTechDocsRootId(id)) {
    return undefined;
  }
  const { name } = parseEntityRef(id);
  return name;
}

/** `count` is TechDocs page views in the selected date range. */
export function mapTechDocsToPopularContentItems(
  techdocs: Techdocs[],
): PopularContentItem[] {
  const items: PopularContentItem[] = [];
  for (const techdoc of techdocs) {
    const id = techDocsIdentity(techdoc);
    const href = id ? techDocsPath(id) : undefined;
    if (!id || !href) {
      continue;
    }
    const count = Number(techdoc.count);
    const trend = techdoc.trend_percentage;
    items.push({
      id,
      title: resolveMappedTitle(techdoc, id),
      subtitle: resolveMappedSubtitle(id),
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

function resolveTechDocsTitle(
  item: PopularContentItem,
  canonical: string,
  catalogTitle: string | undefined,
): string {
  if (isTechDocsRootId(canonical)) {
    const current = item.title?.trim();
    return current || 'docs';
  }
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

function resolveTechDocsSubtitle(
  item: PopularContentItem,
  canonical: string,
): string | undefined {
  if (isTechDocsRootId(canonical)) {
    return item.subtitle?.trim() || undefined;
  }
  const { name } = parseEntityRef(canonical);
  const current = item.subtitle?.trim();
  if (
    current &&
    current !== name &&
    current !== canonical &&
    current !== item.id
  ) {
    return current;
  }
  return name;
}

export function applyTechDocsCatalogAccess(
  items: PopularContentItem[],
  metadataByRef: ReadonlyMap<string, TechDocsCatalogMetadata>,
): PopularContentItem[] {
  const visible: PopularContentItem[] = [];
  for (const item of items) {
    if (!isTechDocsAccessible(item.id, metadataByRef)) {
      continue;
    }
    const canonical = canonicalTechDocsEntityRef(item.id);
    if (!canonical) {
      continue;
    }
    const metadata = metadataByRef.get(canonical);
    const href = item.href?.trim() || techDocsPath(canonical);
    visible.push({
      ...item,
      id: canonical,
      title: resolveTechDocsTitle(item, canonical, metadata?.title?.trim()),
      subtitle: resolveTechDocsSubtitle(item, canonical),
      href: href || undefined,
    });
  }
  return visible;
}
