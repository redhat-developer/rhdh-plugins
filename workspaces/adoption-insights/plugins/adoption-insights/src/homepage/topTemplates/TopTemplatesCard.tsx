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
  applyTemplateCatalogAccess,
  canonicalTemplateEntityRef,
  canonicalizeTemplateRefs,
  isTemplateAccessible,
  mapTemplatesToPopularContentItems,
  type TemplateCatalogMetadata,
} from './mapTemplates';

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

  const config = useMemo(
    () =>
      withCanonicalPopularContentIds(
        resolvePopularContentConfig(props, { title: defaultTitle }),
        canonicalTemplateEntityRef,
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

  const catalog = useCatalogMetadataAccess(
    popularContentCandidateRefs(config, ranking.items),
    canonicalizeTemplateRefs,
    catalogTitleAndKind,
    'Failed to load template catalog metadata',
  );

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
  return resolveAccessiblePopularContent({
    ...options,
    isAccessible: isTemplateAccessible,
    applyAccess: applyTemplateCatalogAccess,
  });
}
