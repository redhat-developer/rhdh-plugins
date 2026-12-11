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

import { useMemo } from 'react';

import { Entity } from '@backstage/catalog-model';

import {
  catalogTitleAndKind,
  CatalogAccessMetadata,
  CatalogMetadataAccessResult,
  popularContentCandidateRefs,
  resolveAccessiblePopularContent,
  useCatalogMetadataAccess,
  withCanonicalPopularContentIds,
} from './catalogBackedPopularContent';
import {
  resolvePopularContentConfig,
  shouldFetchAdoptionInsights,
} from './resolvePopularContentConfig';
import { PopularContentCardConfig, PopularContentItem } from './types';
import {
  AdoptionInsightsRankingFetcher,
  useAdoptionInsightsRanking,
  UseAdoptionInsightsRankingResult,
} from './useAdoptionInsightsRanking';

export type CatalogBackedPopularContentCardProps = {
  mode?: string;
  title?: string;
  displayCount?: number | string;
  limit?: number | string;
  items?: unknown;
  [key: string]: unknown;
};

export type UseCatalogBackedPopularContentCardOptions<TMetadata> = {
  props: CatalogBackedPopularContentCardProps;
  defaultTitle: string;
  canonicalizeId: (id: string) => string | undefined;
  canonicalizeRefs: (refs: string[]) => string[];
  fetchRanking: AdoptionInsightsRankingFetcher;
  isAccessible: (
    id: string,
    metadataByRef: ReadonlyMap<string, TMetadata>,
  ) => boolean;
  applyAccess: (
    items: PopularContentItem[],
    metadataByRef: ReadonlyMap<string, TMetadata>,
  ) => PopularContentItem[];
  catalogErrorMessage: string;
  toMetadata?: (entity: Entity) => TMetadata;
};

export type UseCatalogBackedPopularContentCardResult<TMetadata> = {
  config: PopularContentCardConfig;
  items: PopularContentItem[];
  ranking: UseAdoptionInsightsRankingResult;
  catalog: CatalogMetadataAccessResult<TMetadata>;
};

/**
 * Shared wiring for homepage cards whose rows are catalog entities
 * (templates, catalog entities, TechDocs).
 */
export function useCatalogBackedPopularContentCard<
  TMetadata = CatalogAccessMetadata,
>({
  props,
  defaultTitle,
  canonicalizeId,
  canonicalizeRefs,
  fetchRanking,
  isAccessible,
  applyAccess,
  catalogErrorMessage,
  toMetadata = catalogTitleAndKind as (entity: Entity) => TMetadata,
}: UseCatalogBackedPopularContentCardOptions<TMetadata>): UseCatalogBackedPopularContentCardResult<TMetadata> {
  const config = useMemo(
    () =>
      withCanonicalPopularContentIds(
        resolvePopularContentConfig(props, { title: defaultTitle }),
        canonicalizeId,
      ),
    [props, defaultTitle, canonicalizeId],
  );

  const ranking = useAdoptionInsightsRanking({
    limit: config.displayCount,
    enabled: shouldFetchAdoptionInsights(config.mode),
    fetchRanking,
  });

  const catalog = useCatalogMetadataAccess(
    popularContentCandidateRefs(config, ranking.items),
    canonicalizeRefs,
    toMetadata,
    catalogErrorMessage,
  );

  const items = useMemo(
    () =>
      resolveAccessiblePopularContent({
        config,
        ranked: ranking.items,
        metadataByRef: catalog.metadataByRef,
        catalogReady: !catalog.loading && !catalog.error,
        isAccessible,
        applyAccess,
      }),
    [
      config,
      ranking.items,
      catalog.metadataByRef,
      catalog.loading,
      catalog.error,
      isAccessible,
      applyAccess,
    ],
  );

  return { config, items, ranking, catalog };
}
