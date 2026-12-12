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

/**
 * @packageDocumentation
 *
 * Orchestrator plugin for the Backstage new frontend system (NFS).
 * Provides the plugin instance, pages, entity content, and translation module.
 */

import { discoveryApiRef, identityApiRef } from '@backstage/core-plugin-api';
import {
  ApiBlueprint,
  createApiFactory,
  createFrontendModule,
  createFrontendPlugin,
  PageBlueprint,
  type OverridableExtensionDefinition,
  type TranslationRefTuple,
} from '@backstage/frontend-plugin-api';
import { TranslationBlueprint } from '@backstage/plugin-app-react';
import { EntityContentBlueprint } from '@backstage/plugin-catalog-react/alpha';

import { unstable_ClassNameGenerator as ClassNameGenerator } from '@mui/material/className';

import { SidebarItemBlueprint } from '@red-hat-developer-hub/backstage-plugin-app-react';

import { orchestratorApiRef, OrchestratorClient } from './api';
import OrchestratorIcon from './components/OrchestratorIcon';
import {
  entityInstanceRouteRef,
  entityWorkflowRouteRef,
  executeWorkflowRouteRef,
  orchestratorRootRouteRef,
  workflowBuilderRouteRef,
  workflowInstanceRouteRef,
  workflowRouteRef,
  workflowRunsRouteRef,
} from './routes';
import { orchestratorTranslations } from './translations';
import { orchestratorTranslationRef } from './translations/ref';

ClassNameGenerator.configure(componentName => {
  return componentName.startsWith('v5-')
    ? componentName
    : `v5-${componentName}`;
});

/**
 * Orchestrator page extension for the new frontend system.
 * @public
 */
export const orchestratorPage = PageBlueprint.make({
  params: {
    path: '/orchestrator',
    routeRef: orchestratorRootRouteRef,
    // `orchestratorMessages` is not declared `as const`, so the tuple's option
    // type widens to `unknown`; `page.title` takes no interpolation options.
    title: orchestratorTranslationRef(
      'page.title',
    ) as TranslationRefTuple<undefined>,
    icon: <OrchestratorIcon />,
    noHeader: true,
    loader: () => import('./components/Router').then(m => <m.Router />),
  },
});

/**
 * Orchestrator page extension for the new frontend system.
 *
 * The cast keeps the emitted declaration portable while
 * `@red-hat-developer-hub/backstage-plugin-app-react` still ships a nested
 * `@backstage/frontend-plugin-api` 0.18 copy. Drop it once app-react releases
 * with `@backstage/frontend-plugin-api` 1.0 (see rhdh-plugins#5781).
 * @public
 */
export const orchestratorSidebarItem = SidebarItemBlueprint.make({
  params: {
    title: 'Orchestrator',
    to: '/orchestrator',
    group: 'admin',
    requiresRoute: true,
  },
}) as OverridableExtensionDefinition;

/**
 * Orchestrator API extension for the new frontend system.
 * @public
 */
export const orchestratorApi = ApiBlueprint.make({
  params: defineParams =>
    defineParams(
      createApiFactory({
        api: orchestratorApiRef,
        deps: {
          discoveryApi: discoveryApiRef,
          identityApi: identityApiRef,
        },
        factory: ({ discoveryApi, identityApi }) =>
          new OrchestratorClient({
            discoveryApi,
            identityApi,
          }),
      }),
    ),
});

/**
 * @param entity - The entity to check if it has the orchestrator.io/workflows annotation
 * @returns True if the entity has the orchestrator.io/workflows annotation
 */
const isOrchestratorCatalogTabAvailable = (entity: {
  metadata?: { annotations?: Record<string, string> };
}) => Boolean(entity.metadata?.annotations?.['orchestrator.io/workflows']);

/**
 * Workflows entity content extension for the catalog.
 * @public
 */
export const orchestratorEntityContent = EntityContentBlueprint.make({
  name: 'workflows',
  params: {
    path: '/workflows',
    // See the cast note on `orchestratorPage`.
    title: orchestratorTranslationRef(
      'page.tabs.workflows',
    ) as TranslationRefTuple<undefined>,
    filter: isOrchestratorCatalogTabAvailable,
    loader: () =>
      import('./components/catalogComponents/CatalogTab').then(m => (
        <m.OrchestratorCatalogTab />
      )),
  },
});

const orchestratorTranslation = TranslationBlueprint.make({
  name: 'orchestrator-translations',
  params: {
    resource: orchestratorTranslations,
  },
});

/**
 * The Orchestrator plugin for the new frontend system.
 * @public
 */
export default createFrontendPlugin({
  pluginId: 'orchestrator',
  extensions: [
    orchestratorPage,
    orchestratorSidebarItem,
    orchestratorApi,
    orchestratorEntityContent,
  ],
  routes: {
    root: orchestratorRootRouteRef,
    workflow: workflowRouteRef,
    workflowRuns: workflowRunsRouteRef,
    workflowInstance: workflowInstanceRouteRef,
    executeWorkflow: executeWorkflowRouteRef,
    workflowBuilder: workflowBuilderRouteRef,
    entityWorkflow: entityWorkflowRouteRef,
    entityInstance: entityInstanceRouteRef,
  },
  info: {
    packageJson: () => import('../package.json'),
  },
});

/**
 * A frontend module that registers Orchestrator translations.
 * Must be installed separately in the app's features since TranslationBlueprint
 * is restricted to the app plugin (pluginId: 'app').
 * @public
 */
export const orchestratorTranslationsModule = createFrontendModule({
  pluginId: 'app',
  extensions: [orchestratorTranslation],
});

export { orchestratorTemplateCardModule } from './templateCard';

export {
  orchestratorTranslationRef,
  orchestratorTranslations,
} from './translations';
