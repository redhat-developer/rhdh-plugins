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
import { resolveMcpRegistryNativeOptions } from './ingestion';
import { readMcpRegistryProviderConfig } from './config';
import { McpRegistryEntityProvider } from './McpRegistryEntityProvider';

/**
 * The mcp-registry-provider backend module for the catalog plugin.
 *
 * Registers a single entity provider that ingests MCP servers from
 * one configured MCP Registry into the catalog as `mcp-server` API
 * entities.
 *
 * @public
 */
export const catalogModuleMcpRegistryProvider = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'mcp-registry-provider',
  register(env) {
    env.registerInit({
      deps: {
        incremental: incrementalIngestionProvidersExtensionPoint,
        config: coreServices.rootConfig,
        logger: coreServices.logger,
      },
      async init({ incremental, config, logger }) {
        const providerConfig = readMcpRegistryProviderConfig(config, message =>
          logger.warn(message),
        );

        if (!providerConfig) {
          logger.info(
            'catalog.providers.mcpRegistry.mcpRegistry not configured; ' +
              'MCP Registry provider is inactive.',
          );
          return;
        }

        const options = resolveMcpRegistryNativeOptions(providerConfig, logger);
        const provider = new McpRegistryEntityProvider(providerConfig, logger);
        incremental.addProvider({ provider, options });
      },
    });
  },
});
