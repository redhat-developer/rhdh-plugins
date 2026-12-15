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

import { Templates } from '../../types';
import { PopularContentItem } from '../popularContent';

export type TemplateCatalogMetadata = {
  title?: string;
  kind?: string;
};

export function canonicalTemplateEntityRef(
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
    const parsed = parseEntityRef(trimmed);
    if (parsed.kind.toLowerCase() !== 'template') {
      return undefined;
    }
    return stringifyEntityRef(parsed);
  } catch {
    return undefined;
  }
}

export function templateScaffolderPath(entityRef: string): string | undefined {
  const canonical = canonicalTemplateEntityRef(entityRef);
  if (!canonical) {
    return undefined;
  }
  const { namespace, name } = parseEntityRef(canonical);
  return `/create/templates/${namespace}/${name}`;
}

export function canonicalizeTemplateRefs(entityRefs: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const entityRef of entityRefs) {
    const canonical = canonicalTemplateEntityRef(entityRef);
    if (!canonical || seen.has(canonical)) {
      continue;
    }
    seen.add(canonical);
    result.push(canonical);
  }
  return result;
}

export function isTemplateAccessible(
  entityRef: string,
  metadataByRef: ReadonlyMap<string, TemplateCatalogMetadata>,
): boolean {
  const canonical = canonicalTemplateEntityRef(entityRef);
  if (!canonical) {
    return false;
  }
  const metadata = metadataByRef.get(canonical);
  if (!metadata) {
    return false;
  }
  if (metadata.kind && metadata.kind.toLowerCase() !== 'template') {
    return false;
  }
  return true;
}

/** `count` is clicks on the scaffolder wizard's final Create button. */
export function mapTemplatesToPopularContentItems(
  templates: Templates[],
): PopularContentItem[] {
  const items: PopularContentItem[] = [];
  for (const template of templates) {
    if (typeof template?.entityref !== 'string') {
      continue;
    }
    const id = canonicalTemplateEntityRef(template.entityref);
    const href = id ? templateScaffolderPath(id) : undefined;
    if (!id || !href) {
      continue;
    }
    const { name } = parseEntityRef(id);
    const count = Number(template.count);
    const trend = template.trend_percentage;
    items.push({
      id,
      title: name,
      subtitle: name,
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

function resolveTemplateTitle(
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

function resolveTemplateSubtitle(
  item: PopularContentItem,
  canonical: string,
): string {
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

export function applyTemplateCatalogAccess(
  items: PopularContentItem[],
  metadataByRef: ReadonlyMap<string, TemplateCatalogMetadata>,
): PopularContentItem[] {
  const visible: PopularContentItem[] = [];
  for (const item of items) {
    if (!isTemplateAccessible(item.id, metadataByRef)) {
      continue;
    }
    const canonical = canonicalTemplateEntityRef(item.id);
    if (!canonical) {
      continue;
    }
    const metadata = metadataByRef.get(canonical);
    const href = item.href?.trim() || templateScaffolderPath(canonical);
    visible.push({
      ...item,
      id: canonical,
      title: resolveTemplateTitle(item, canonical, metadata?.title?.trim()),
      subtitle: resolveTemplateSubtitle(item, canonical),
      href: href || undefined,
    });
  }
  return visible;
}
