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

import type { ComponentType, ReactElement } from 'react';

import type { ExtensionDefinition } from '@backstage/frontend-plugin-api';

import { HomePageWidgetBlueprint } from '@backstage/plugin-home-react/alpha';
import type { RendererProps } from '@backstage/plugin-home-react';

import type { TopCatalogEntitiesCardProps } from '../homepage/topCatalogEntities/TopCatalogEntitiesCard';
import type { TopPluginsCardProps } from '../homepage/topPlugins/TopPluginsCard';
import type { TopTechDocsCardProps } from '../homepage/topTechDocs/TopTechDocsCard';
import type { TopTemplatesCardProps } from '../homepage/topTemplates/TopTemplatesCard';
import { adoptionInsightsAccess } from '../permissions/adoptionInsightsAccess';

const defaultCardLayout = {
  width: {
    minColumns: 3,
    maxColumns: 12,
    defaultColumns: 4,
  },
  height: {
    minRows: 4,
    maxRows: 12,
    defaultRows: 5,
  },
} as const;

/** Forwards homepage `widgetLayout` / layout props into a Popular Content card. */
function ConfigurablePopularContentRenderer({
  Content,
  ...rest
}: RendererProps) {
  return <Content {...rest} />;
}

function lazyTopPluginsWidget(
  factory: (
    TopPluginsCard: ComponentType<TopPluginsCardProps>,
  ) => (props?: TopPluginsCardProps) => ReactElement,
) {
  return async () => {
    const { TopPluginsCard } = await import(
      '../homepage/topPlugins/TopPluginsCard'
    );
    return { Content: factory(TopPluginsCard) };
  };
}

/** @internal Forces declaration emit to reference workspace frontend-plugin-api (TS2742). */
export type __EnsureFrontendPluginApiType = ExtensionDefinition;

export const topPluginsCardWidget = HomePageWidgetBlueprint.make({
  name: 'top-plugins-card',
  attachTo: { id: 'page:homepage', input: 'widgets' },
  if: adoptionInsightsAccess,
  params: {
    name: 'TopPluginsCard',
    title: 'Top Plugins',
    description:
      'Org-wide most-used plugins and extensions from Adoption Insights. Supports auto, hybrid, and curated modes.',
    layout: defaultCardLayout,
    componentProps: {
      Renderer: ConfigurablePopularContentRenderer,
    },
    components: lazyTopPluginsWidget(TopPluginsCard => props => (
      <TopPluginsCard {...props} />
    )),
  },
});

function lazyTopTemplatesWidget(
  factory: (
    TopTemplatesCard: ComponentType<TopTemplatesCardProps>,
  ) => (props?: TopTemplatesCardProps) => ReactElement,
) {
  return async () => {
    const { TopTemplatesCard } = await import(
      '../homepage/topTemplates/TopTemplatesCard'
    );
    return { Content: factory(TopTemplatesCard) };
  };
}

export const topTemplatesCardWidget = HomePageWidgetBlueprint.make({
  name: 'top-templates-card',
  attachTo: { id: 'page:homepage', input: 'widgets' },
  if: adoptionInsightsAccess,
  params: {
    name: 'TopTemplatesCard',
    title: 'Top templates',
    description:
      'Org-wide most-used software templates from Adoption Insights. Supports auto, hybrid, and curated modes.',
    layout: defaultCardLayout,
    componentProps: {
      Renderer: ConfigurablePopularContentRenderer,
    },
    components: lazyTopTemplatesWidget(TopTemplatesCard => props => (
      <TopTemplatesCard {...props} />
    )),
  },
});

function lazyTopCatalogEntitiesWidget(
  factory: (
    TopCatalogEntitiesCard: ComponentType<TopCatalogEntitiesCardProps>,
  ) => (props?: TopCatalogEntitiesCardProps) => ReactElement,
) {
  return async () => {
    const { TopCatalogEntitiesCard } = await import(
      '../homepage/topCatalogEntities/TopCatalogEntitiesCard'
    );
    return { Content: factory(TopCatalogEntitiesCard) };
  };
}

export const topCatalogEntitiesCardWidget = HomePageWidgetBlueprint.make({
  name: 'top-catalog-entities-card',
  attachTo: { id: 'page:homepage', input: 'widgets' },
  if: adoptionInsightsAccess,
  params: {
    name: 'TopCatalogEntitiesCard',
    title: 'Top catalog entities',
    description:
      'Org-wide most-viewed catalog entities from Adoption Insights. Supports auto, hybrid, and curated modes.',
    layout: defaultCardLayout,
    componentProps: {
      Renderer: ConfigurablePopularContentRenderer,
    },
    components: lazyTopCatalogEntitiesWidget(
      TopCatalogEntitiesCard => props => <TopCatalogEntitiesCard {...props} />,
    ),
  },
});

function lazyTopTechDocsWidget(
  factory: (
    TopTechDocsCard: ComponentType<TopTechDocsCardProps>,
  ) => (props?: TopTechDocsCardProps) => ReactElement,
) {
  return async () => {
    const { TopTechDocsCard } = await import(
      '../homepage/topTechDocs/TopTechDocsCard'
    );
    return { Content: factory(TopTechDocsCard) };
  };
}

export const topTechDocsCardWidget = HomePageWidgetBlueprint.make({
  name: 'top-techdocs-card',
  attachTo: { id: 'page:homepage', input: 'widgets' },
  if: adoptionInsightsAccess,
  params: {
    name: 'TopTechDocsCard',
    title: 'Top TechDocs',
    description:
      'Org-wide most-viewed TechDocs from Adoption Insights. Supports auto, hybrid, and curated modes.',
    layout: defaultCardLayout,
    componentProps: {
      Renderer: ConfigurablePopularContentRenderer,
    },
    components: lazyTopTechDocsWidget(TopTechDocsCard => props => (
      <TopTechDocsCard {...props} />
    )),
  },
});
