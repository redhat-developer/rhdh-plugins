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

import {
  coreExtensionData,
  createExtensionInput,
  PageBlueprint,
  SubPageBlueprint,
} from '@backstage/frontend-plugin-api';
import { RiSparkling2Fill } from '@remixicon/react';
import { SidebarItemBlueprint } from '@red-hat-developer-hub/backstage-plugin-app-react';
import { createContext } from 'react';
import { z } from 'zod';

import {
  filterDefinitionDataRef,
  type FilterDefinition,
} from '../blueprints/AiCatalogFilterBlueprint';
import { AiCatalogTabs } from '../pages/AiCatalogTabs';
import { chatRouteRef, resourcesRouteRef, rootRouteRef } from '../routes';
import { aiCatalogTranslationRef } from '../translations/ref';

const AiCatalogIcon = () => <RiSparkling2Fill size="1em" />;
const CatalogFiltersContext = createContext<FilterDefinition[]>([]);
const catalogTabs = { id: 'page:ai-catalog/ai-catalog', input: 'pages' };

export const aiCatalogResources = SubPageBlueprint.make({
  name: 'resources',
  attachTo: catalogTabs,
  params: {
    path: 'resources',
    routeRef: resourcesRouteRef,
    title: aiCatalogTranslationRef('chat.resourcesTab'),
    loader: async () => {
      const { AiCatalogPage } = await import('../pages/AiCatalogPage');
      return (
        <CatalogFiltersContext.Consumer>
          {filters => <AiCatalogPage filters={filters} showHeader={false} />}
        </CatalogFiltersContext.Consumer>
      );
    },
  },
});

export const aiCatalogChat = SubPageBlueprint.makeWithOverrides({
  name: 'chat',
  attachTo: catalogTabs,
  disabled: true,
  configSchema: { simulateResponses: z.boolean().default(false) },
  factory(originalFactory, { config }) {
    return originalFactory({
      path: 'chat',
      routeRef: chatRouteRef,
      title: aiCatalogTranslationRef('chat.title'),
      loader: async () => {
        const [{ AgentChatPage }] = await Promise.all([
          import('../pages/AgentChatPage'),
          import('@patternfly/react-core/dist/styles/base-no-reset.css'),
          import('@patternfly/chatbot/dist/css/main.css'),
        ]);
        return <AgentChatPage simulateResponses={config.simulateResponses} />;
      },
    });
  },
});

export const aiCatalogPage = PageBlueprint.makeWithOverrides({
  name: 'ai-catalog',
  inputs: {
    filters: createExtensionInput([filterDefinitionDataRef]),
  },
  factory(originalFactory, { inputs }) {
    const filterDefs = inputs.filters
      .map(f => f.get(filterDefinitionDataRef))
      .sort((a, b) => a.priority - b.priority);

    const registeredParams = new Set<string>();
    for (const def of filterDefs) {
      if (registeredParams.has(def.urlParam)) {
        throw new Error(
          `Duplicate filter urlParam '${def.urlParam}'. Each filter must use a unique URL parameter.`,
        );
      }
      registeredParams.add(def.urlParam);
    }

    const page = {
      path: '/ai-catalog',
      noHeader: true,
      routeRef: rootRouteRef,
      title: aiCatalogTranslationRef('catalog.page.title'),
      icon: <AiCatalogIcon />,
    };
    const hasChat = inputs.pages.some(
      child => child.get(coreExtensionData.routeRef) === chatRouteRef,
    );
    if (!hasChat) {
      return originalFactory({
        ...page,
        loader: () =>
          import('../pages/AiCatalogPage').then(m => (
            <m.AiCatalogPage filters={filterDefs} />
          )),
      });
    }

    // Explicitly enabled extensions can precede default extensions in the app
    // tree. Keep AI Resources first so the root URL opens the browse tab.
    const isResources = (child: (typeof inputs.pages)[number]) =>
      child.get(coreExtensionData.routeRef) === resourcesRouteRef;
    const nativePage = originalFactory(page, {
      inputs: {
        pages: [
          ...inputs.pages.filter(isResources),
          ...inputs.pages.filter(child => !isResources(child)),
        ],
      },
    });
    return [
      ...Array.from(nativePage).filter(
        output => output.id !== coreExtensionData.reactElement.id,
      ),
      coreExtensionData.reactElement(
        <CatalogFiltersContext.Provider value={filterDefs}>
          <AiCatalogTabs icon={page.icon}>
            {nativePage.get(coreExtensionData.reactElement)}
          </AiCatalogTabs>
        </CatalogFiltersContext.Provider>,
      ),
    ];
  },
});

export const aiCatalogSidebarItem = SidebarItemBlueprint.make({
  name: 'ai-catalog',
  params: {
    title: 'AI Catalog',
    icon: AiCatalogIcon,
    to: '/ai-catalog',
  },
});
