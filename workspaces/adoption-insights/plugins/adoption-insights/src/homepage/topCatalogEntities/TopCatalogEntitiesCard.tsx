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
  PopularContentCardConfig,
  PopularContentItem,
  PopularContentListCard,
  resolvePopularContentConfig,
  resolvePopularContentItems,
  shouldFetchAdoptionInsights,
  useAdoptionInsightsRanking,
} from '../popularContent';
import {
  applyCatalogEntityAccess,
  canonicalCatalogEntityRef,
  isCatalogEntityAccessible,
  mapCatalogEntitiesToPopularContentItems,
  type CatalogEntityMetadata,
} from './mapCatalogEntities';
import { useCatalogEntityAccess } from './useCatalogEntityAccess';

export type TopCatalogEntitiesCardProps = {
  mode?: string;
  title?: string;
  displayCount?: number | string;
  limit?: number | string;
  items?: unknown;
  [key: string]: unknown;
};

export function TopCatalogEntitiesCard(props: TopCatalogEntitiesCardProps) {
  const { t } = useTranslation();
  const api = useApi(adoptionInsightsApiRef);

  const defaultTitle = t('homepage.topCatalogEntities.title');

  const config = useMemo(() => {
    const resolved = resolvePopularContentConfig(props, {
      title: defaultTitle,
    });
    if (!resolved.items?.length) {
      return resolved;
    }
    return {
      ...resolved,
      items: resolved.items.map(item => ({
        ...item,
        id: canonicalCatalogEntityRef(item.id) ?? item.id,
      })),
    };
  }, [props, defaultTitle]);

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

  const candidateRefs = useMemo(() => {
    const rankedIds = ranking.items.map(item => item.id);
    if (config.mode === 'auto') {
      return rankedIds;
    }
    return [...(config.items?.map(item => item.id) ?? []), ...rankedIds];
  }, [config.mode, config.items, ranking.items]);

  const catalog = useCatalogEntityAccess(candidateRefs);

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
  const { config, ranked, metadataByRef, catalogReady } = options;
  if (!catalogReady) {
    return [];
  }

  const accessibleRanked = ranked.filter(item =>
    isCatalogEntityAccessible(item.id, metadataByRef),
  );
  const nextConfig =
    config.mode === 'auto' || !config.items
      ? config
      : {
          ...config,
          items: config.items.filter(item =>
            isCatalogEntityAccessible(item.id, metadataByRef),
          ),
        };

  return applyCatalogEntityAccess(
    resolvePopularContentItems({
      config: nextConfig,
      ranked: accessibleRanked,
    }),
    metadataByRef,
  );
}
