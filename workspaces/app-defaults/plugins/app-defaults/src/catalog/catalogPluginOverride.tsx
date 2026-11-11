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

import { coreExtensionData } from '@backstage/frontend-plugin-api';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import { CustomCatalogPage } from './CustomCatalogPage';
import { entityDependenciesCatalogCardAttachments } from './entityDependenciesCardAttachments';
import { entityOverviewCatalogCardDefaults } from './entityOverviewCatalogCardDefaults';
import { entityPageLayoutExtensions } from './entityPageLayoutExtensions';
import { entityPageTabExtensions } from './entityPageTabExtensions';
import { entityOverviewContentExtension } from './entityOverviewContentExtension';
import { entityOverviewLayoutExtension } from './entityOverviewLayoutExtension';

/**
 * Override of the Backstage catalog plugin that adds an empty state
 * when no catalog entities are available, RHDH overview layout with plugin
 * `alerts` input, NFS Dependencies tab, and legacy System Diagram entity tab.
 *
 * @public
 */
export const catalogPluginOverride = catalogPlugin.withOverrides({
  extensions: [
    ...entityOverviewCatalogCardDefaults,
    ...entityDependenciesCatalogCardAttachments,
    ...entityPageLayoutExtensions,
    ...entityPageTabExtensions,
    entityOverviewContentExtension,
    entityOverviewLayoutExtension,
    catalogPlugin.getExtension('page:catalog').override({
      factory(originalFactory) {
        const original = originalFactory();
        const originalElement = original.get(coreExtensionData.reactElement);
        return [
          ...original,
          coreExtensionData.reactElement(
            <CustomCatalogPage>{originalElement}</CustomCatalogPage>,
          ),
        ];
      },
    }),
  ],
});
