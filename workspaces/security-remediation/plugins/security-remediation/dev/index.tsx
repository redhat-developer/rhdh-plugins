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
import { createDevApp } from '@backstage/frontend-dev-utils';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import homePlugin from '@backstage/plugin-home/alpha';

import plugin from '../src';
import { createMockCatalogApi } from './mockCatalogApi';

// The plugin dev backend does not serve /api/catalog, so point the catalog
// plugin at an in-memory entity set with the same demo components.
const catalogWithMockApi = catalogPlugin.withOverrides({
  extensions: [
    catalogPlugin.getExtension('api:catalog').override({
      params: defineParams =>
        defineParams({
          api: catalogApiRef,
          deps: {},
          factory: () => createMockCatalogApi(),
        }),
    }),
  ],
});

// The catalog provides the entity page the plugin extends; the home plugin
// provides the page that hosts the two widgets.
createDevApp({
  features: [catalogWithMockApi, homePlugin, plugin],
});
