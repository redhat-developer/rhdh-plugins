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

import { Fragment } from 'react';
import {
  coreExtensionData,
  createExtensionDataRef,
  createExtensionInput,
} from '@backstage/frontend-plugin-api';
import catalogPlugin, {
  CatalogIndexPage,
} from '@backstage/plugin-catalog/alpha';
import type { CatalogExportSettings } from '@backstage/plugin-catalog';
import {
  buildCatalogTableColumnsFunc,
  catalogColumnDataRef,
} from '@red-hat-developer-hub/backstage-plugin-app-react';

import { CustomCatalogPage } from './CustomCatalogPage';
import { entityDependenciesCatalogCardAttachments } from './entityDependenciesCardAttachments';
import { entityOverviewCatalogCardDefaults } from './entityOverviewCatalogCardDefaults';
import { entityPageLayoutExtensions } from './entityPageLayoutExtensions';
import { entityPageTabExtensions } from './entityPageTabExtensions';
import { mergeCatalogExportSettings } from './mergeCatalogExportSettings';

/**
 * Matches upstream `catalog.export-customization` data ref id so the page
 * override can read `exportConfig` inputs (the ref itself is not exported).
 */
const catalogExportConfigDataRef = createExtensionDataRef<
  Partial<CatalogExportSettings>
>().with({
  id: 'catalog.export-customization',
});

/**
 * Override of the Backstage catalog plugin that adds an empty state
 * when no catalog entities are available, RHDH overview layout (with plugin
 * `alerts` on that layout), NFS Dependencies tab, legacy System Diagram
 * entity tab, and a `columns` input on `page:catalog` for table column
 * customization via catalog column contributions from app-react.
 *
 * @public
 */
export const catalogPluginOverride = catalogPlugin.withOverrides({
  extensions: [
    ...entityOverviewCatalogCardDefaults,
    ...entityDependenciesCatalogCardAttachments,
    ...entityPageLayoutExtensions,
    ...entityPageTabExtensions,
    catalogPlugin.getExtension('page:catalog').override({
      inputs: {
        columns: createExtensionInput([catalogColumnDataRef]),
      },
      factory(originalFactory, { inputs, config }) {
        const original = originalFactory();

        const filters = inputs.filters.map(filter =>
          filter.get(coreExtensionData.reactElement),
        );

        const contributions = inputs.columns.map(column =>
          column.get(catalogColumnDataRef),
        );

        const exportSettings = mergeCatalogExportSettings(
          config.exportSettings,
          inputs.exportConfig.map(
            input =>
              input.get(catalogExportConfigDataRef) as
                | Partial<CatalogExportSettings>
                | undefined,
          ),
        );

        const columns =
          contributions.length > 0
            ? buildCatalogTableColumnsFunc(contributions)
            : undefined;

        return [
          ...original,
          coreExtensionData.reactElement(
            <CustomCatalogPage>
              <CatalogIndexPage
                filters={<Fragment>{filters}</Fragment>}
                pagination={config.pagination}
                exportSettings={exportSettings}
                columns={columns}
              />
            </CustomCatalogPage>,
          ),
        ];
      },
    }),
  ],
});
