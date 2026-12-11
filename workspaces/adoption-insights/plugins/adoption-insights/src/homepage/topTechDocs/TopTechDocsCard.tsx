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

import { useCallback } from 'react';

import { useApi } from '@backstage/core-plugin-api';

import { adoptionInsightsApiRef } from '../../api';
import { useTranslation } from '../../hooks/useTranslation';
import {
  CatalogBackedPopularContentCard,
  CatalogBackedPopularContentCardProps,
  PopularContentCardConfig,
  PopularContentItem,
  resolveAccessiblePopularContent,
} from '../popularContent';
import {
  applyTechDocsCatalogAccess,
  canonicalTechDocsEntityRef,
  catalogEntityRefsForTechDocs,
  isTechDocsAccessible,
  mapTechDocsToPopularContentItems,
  type TechDocsCatalogMetadata,
} from './mapTechDocs';

export type TopTechDocsCardProps = CatalogBackedPopularContentCardProps;

export function TopTechDocsCard(props: Readonly<TopTechDocsCardProps>) {
  const { t } = useTranslation();
  const api = useApi(adoptionInsightsApiRef);

  const fetchRanking = useCallback(
    async (options: {
      limit: number;
      start_date: string;
      end_date: string;
      timezone: string;
      grouping: string;
    }) =>
      mapTechDocsToPopularContentItems(
        (
          await api.getTechdocs({
            type: 'top_techdocs',
            start_date: options.start_date,
            end_date: options.end_date,
            timezone: options.timezone,
            limit: options.limit,
            grouping: options.grouping,
          })
        )?.data ?? [],
      ),
    [api],
  );

  return (
    <CatalogBackedPopularContentCard<TechDocsCatalogMetadata>
      props={props}
      defaultTitle={t('homepage.topTechDocs.title')}
      canonicalizeId={canonicalTechDocsEntityRef}
      canonicalizeRefs={catalogEntityRefsForTechDocs}
      fetchRanking={fetchRanking}
      isAccessible={isTechDocsAccessible}
      applyAccess={applyTechDocsCatalogAccess}
      catalogErrorMessage="Failed to load TechDocs catalog metadata"
      labels={{
        titleTooltip: t('homepage.topTechDocs.trendTooltip'),
        emptyMessage: t('homepage.topTechDocs.empty'),
        emptyDescription: t('homepage.topTechDocs.emptyDescription'),
        errorMessage: t('homepage.topTechDocs.error'),
        errorDescription: t('homepage.topTechDocs.errorDescription'),
        permissionDeniedMessage: t('homepage.topTechDocs.permissionDenied'),
        visitsLabel: t('homepage.topTechDocs.views'),
        noChangeLabel: t('homepage.noChange'),
      }}
    />
  );
}

/** Inaccessible pins are removed before mode resolution so they do not take a display slot. */
export function resolveVisibleTechDocs(options: {
  config: PopularContentCardConfig;
  ranked: PopularContentItem[];
  metadataByRef: ReadonlyMap<string, TechDocsCatalogMetadata>;
  catalogReady: boolean;
}): PopularContentItem[] {
  return resolveAccessiblePopularContent({
    ...options,
    isAccessible: isTechDocsAccessible,
    applyAccess: applyTechDocsCatalogAccess,
  });
}
