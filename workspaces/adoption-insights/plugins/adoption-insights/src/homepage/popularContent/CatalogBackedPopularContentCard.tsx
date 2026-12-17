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

import { Entity } from '@backstage/catalog-model';

import { catalogTitleAndKind } from './catalogBackedPopularContent';
import { PopularContentItem } from './types';
import { PopularContentListCard } from './PopularContentListCard';
import {
  CatalogBackedPopularContentCardProps,
  useCatalogBackedPopularContentCard,
} from './useCatalogBackedPopularContentCard';
import { AdoptionInsightsRankingFetcher } from './useAdoptionInsightsRanking';

export type CatalogBackedPopularContentCardLabels = {
  titleTooltip: string;
  emptyMessage: string;
  emptyDescription: string;
  errorMessage: string;
  errorDescription: string;
  permissionDeniedMessage: string;
  visitsLabel: string;
  noChangeLabel: string;
};

export type CatalogBackedPopularContentCardShellProps<TMetadata> = {
  props: CatalogBackedPopularContentCardProps;
  defaultTitle: string;
  labels: CatalogBackedPopularContentCardLabels;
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

/** Shared shell for catalog-backed homepage ranking cards. */
export function CatalogBackedPopularContentCard<TMetadata>({
  props,
  defaultTitle,
  labels,
  canonicalizeId,
  canonicalizeRefs,
  fetchRanking,
  isAccessible,
  applyAccess,
  catalogErrorMessage,
  toMetadata = catalogTitleAndKind as (entity: Entity) => TMetadata,
}: Readonly<CatalogBackedPopularContentCardShellProps<TMetadata>>) {
  const { config, items, ranking, catalog } =
    useCatalogBackedPopularContentCard<TMetadata>({
      props,
      defaultTitle,
      canonicalizeId,
      canonicalizeRefs,
      fetchRanking,
      isAccessible,
      applyAccess,
      catalogErrorMessage,
      toMetadata,
    });

  return (
    <PopularContentListCard
      title={config.title ?? defaultTitle}
      titleTooltip={labels.titleTooltip}
      items={items}
      loading={ranking.loading || catalog.loading}
      error={ranking.error ?? catalog.error}
      permissionDenied={ranking.permissionDenied}
      emptyMessage={labels.emptyMessage}
      emptyDescription={labels.emptyDescription}
      errorMessage={labels.errorMessage}
      errorDescription={labels.errorDescription}
      permissionDeniedMessage={labels.permissionDeniedMessage}
      visitsLabel={labels.visitsLabel}
      noChangeLabel={labels.noChangeLabel}
      showRank
    />
  );
}
