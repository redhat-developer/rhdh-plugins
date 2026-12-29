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
  coreServices,
  createBackendModule,
} from '@backstage/backend-plugin-api';
import { incrementalIngestionProvidersExtensionPoint } from '@backstage/plugin-catalog-backend-module-incremental-ingestion';
import {
  createAccessTokenProvider,
  readRhoaiMcpCatalogProviderConfig,
} from './config';
import { resolveRhoaiMcpCatalogNativeOptions } from './ingestion';
import { RhoaiMcpCatalogEntityProvider } from './RhoaiMcpCatalogEntityProvider';

/** RHOAI MCP Catalog provider module for the Backstage catalog. @public */
export const catalogModuleRhoaiMcpCatalogProvider = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'rhoai-mcp-catalog-provider',
  register(env) {
    env.registerInit({
      deps: {
        incremental: incrementalIngestionProvidersExtensionPoint,
        config: coreServices.rootConfig,
        logger: coreServices.logger,
      },
      async init({ incremental, config, logger }) {
        const providerConfig = readRhoaiMcpCatalogProviderConfig(config);
        if (!providerConfig) {
          logger.info(
            'catalog.providers.rhoaiMcpCatalog.rhoaiMcpCatalog not configured; RHOAI MCP Catalog provider is inactive.',
          );
          return;
        }
        incremental.addProvider({
          provider: new RhoaiMcpCatalogEntityProvider(providerConfig, logger, {
            tokenProvider: createAccessTokenProvider(providerConfig),
          }),
          options: resolveRhoaiMcpCatalogNativeOptions(
            providerConfig.ingestion,
          ),
        });
      },
    });
  },
});

export default catalogModuleRhoaiMcpCatalogProvider;
