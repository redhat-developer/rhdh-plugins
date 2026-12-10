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

import { useCallback, useMemo } from 'react';

import { useApi } from '@backstage/core-plugin-api';

import { adoptionInsightsApiRef } from '../../api';
import { useTranslation } from '../../hooks/useTranslation';
import {
  catalogTitleAndKind,
  PopularContentCardConfig,
  PopularContentItem,
  PopularContentListCard,
  popularContentCandidateRefs,
  resolveAccessiblePopularContent,
  resolvePopularContentConfig,
  shouldFetchAdoptionInsights,
  useAdoptionInsightsRanking,
  useCatalogMetadataAccess,
  withCanonicalPopularContentIds,
} from '../popularContent';
import {
  applyCatalogEntityAccess,
  canonicalCatalogEntityRef,
  canonicalizeCatalogEntityRefs,
  isCatalogEntityAccessible,
  mapCatalogEntitiesToPopularContentItems,
  type CatalogEntityMetadata,
} from './mapCatalogEntities';

export type TopCatalogEntitiesCardProps = {
  mode?: string;
  title?: string;
  displayCount?: number | string;
  limit?: number | string;
  items?: unknown;
  [key: string]: unknown;
};

export function TopCatalogEntitiesCard(
  props: Readonly<TopCatalogEntitiesCardProps>,
) {
  const { t } = useTranslation();
  const api = useApi(adoptionInsightsApiRef);

  const defaultTitle = t('homepage.topCatalogEntities.title');

  const config = useMemo(
    () =>
      withCanonicalPopularContentIds(
        resolvePopularContentConfig(props, { title: defaultTitle }),
        canonicalCatalogEntityRef,
      ),
    [props, defaultTitle],
  );

  const fetchRanking = useCallback(
    async (options: {
      limit: number;
      start_date: string;
      end_date: string;
      timezone: string;
      grouping: string;
    }) => {
      const response = await api.getCatalogEntities({
        type: 'top_catalog_entities',
        start_date: options.start_date,
        end_date: options.end_date,
        timezone: options.timezone,
        limit: options.limit,
        grouping: options.grouping,
      });
      return mapCatalogEntitiesToPopularContentItems(response?.data ?? []);
    },
    [api],
  );

  const ranking = useAdoptionInsightsRanking({
    limit: config.displayCount,
    enabled: shouldFetchAdoptionInsights(config.mode),
    fetchRanking,
  });

  const catalog = useCatalogMetadataAccess(
    popularContentCandidateRefs(config, ranking.items),
    canonicalizeCatalogEntityRefs,
    catalogTitleAndKind,
    'Failed to load catalog entity metadata',
  );

  const items = useMemo(
    () =>
      resolveVisibleCatalogEntities({
        config,
        ranked: ranking.items,
        metadataByRef: catalog.metadataByRef,
        catalogReady: !catalog.loading && !catalog.error,
      }),
    [
      config,
      ranking.items,
      catalog.metadataByRef,
      catalog.loading,
      catalog.error,
    ],
  );

  return (
    <PopularContentListCard
      title={config.title ?? defaultTitle}
      titleTooltip={t('homepage.topCatalogEntities.trendTooltip')}
      items={items}
      loading={ranking.loading || catalog.loading}
      error={ranking.error ?? catalog.error}
      permissionDenied={ranking.permissionDenied}
      emptyMessage={t('homepage.topCatalogEntities.empty')}
      emptyDescription={t('homepage.topCatalogEntities.emptyDescription')}
      errorMessage={t('homepage.topCatalogEntities.error')}
      errorDescription={t('homepage.topCatalogEntities.errorDescription')}
      permissionDeniedMessage={t(
        'homepage.topCatalogEntities.permissionDenied',
      )}
      visitsLabel={t('homepage.topCatalogEntities.views')}
      noChangeLabel={t('homepage.noChange')}
      showRank
    />
  );
}

/** Inaccessible pins are removed before mode resolution so they do not take a display slot. */
export function resolveVisibleCatalogEntities(options: {
  config: PopularContentCardConfig;
  ranked: PopularContentItem[];
  metadataByRef: ReadonlyMap<string, CatalogEntityMetadata>;
  catalogReady: boolean;
}): PopularContentItem[] {
  return resolveAccessiblePopularContent({
    ...options,
    isAccessible: isCatalogEntityAccessible,
    applyAccess: applyCatalogEntityAccess,
  });
}
