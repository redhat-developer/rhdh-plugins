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
  applyTemplateCatalogAccess,
  canonicalTemplateEntityRef,
  isTemplateAccessible,
  mapTemplatesToPopularContentItems,
  type TemplateCatalogMetadata,
} from './mapTemplates';
import { useTemplateCatalogAccess } from './useTemplateCatalogAccess';

export type TopTemplatesCardProps = {
  mode?: string;
  title?: string;
  displayCount?: number | string;
  limit?: number | string;
  items?: unknown;
  [key: string]: unknown;
};

export function TopTemplatesCard(props: Readonly<TopTemplatesCardProps>) {
  const { t } = useTranslation();
  const api = useApi(adoptionInsightsApiRef);

  const defaultTitle = t('homepage.topTemplates.title');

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
        id: canonicalTemplateEntityRef(item.id) ?? item.id,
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
      const response = await api.getTemplates({
        type: 'top_templates',
        start_date: options.start_date,
        end_date: options.end_date,
        timezone: options.timezone,
        limit: options.limit,
        grouping: options.grouping,
      });
      return mapTemplatesToPopularContentItems(response?.data ?? []);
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

  const catalog = useTemplateCatalogAccess(candidateRefs);

  const items = useMemo(
    () =>
      resolveVisibleTemplates({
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
      titleTooltip={t('homepage.topTemplates.trendTooltip')}
      items={items}
      loading={ranking.loading || catalog.loading}
      error={ranking.error ?? catalog.error}
      permissionDenied={ranking.permissionDenied}
      emptyMessage={t('homepage.topTemplates.empty')}
      emptyDescription={t('homepage.topTemplates.emptyDescription')}
      errorMessage={t('homepage.topTemplates.error')}
      errorDescription={t('homepage.topTemplates.errorDescription')}
      permissionDeniedMessage={t('homepage.topTemplates.permissionDenied')}
      visitsLabel={t('homepage.topTemplates.uses')}
      noChangeLabel={t('homepage.noChange')}
      showRank
    />
  );
}

/** Inaccessible pins are removed before mode resolution so they do not take a display slot. */
export function resolveVisibleTemplates(options: {
  config: PopularContentCardConfig;
  ranked: PopularContentItem[];
  metadataByRef: ReadonlyMap<string, TemplateCatalogMetadata>;
  catalogReady: boolean;
}): PopularContentItem[] {
  const { config, ranked, metadataByRef, catalogReady } = options;
  if (!catalogReady) {
    return [];
  }

  const accessibleRanked = ranked.filter(item =>
    isTemplateAccessible(item.id, metadataByRef),
  );
  const nextConfig =
    config.mode === 'auto' || !config.items
      ? config
      : {
          ...config,
          items: config.items.filter(item =>
            isTemplateAccessible(item.id, metadataByRef),
          ),
        };

  return applyTemplateCatalogAccess(
    resolvePopularContentItems({
      config: nextConfig,
      ranked: accessibleRanked,
    }),
    metadataByRef,
  );
}
