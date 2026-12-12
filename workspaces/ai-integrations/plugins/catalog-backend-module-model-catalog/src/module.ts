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
  ModelCatalogResourceEntityProvider,
  resolveModelCatalogNativeOptions,
} from './providers';

/**
 * Registers one native incremental model-catalog provider per
 * `catalog.providers.modelCatalog.<id>` instance.
 *
 * Host prerequisite: install the upstream incremental-ingestion module
 * (`@backstage/plugin-catalog-backend-module-incremental-ingestion`) exactly
 * once in the same backend. It owns scheduling, migrations, burst pacing,
 * backoff, marks, mutations and sweep; this module registers no scheduler
 * task of its own.
 *
 * @public
 */
export const catalogModuleModelCatalogResourceEntityProvider =
  createBackendModule({
    moduleId: 'catalog-backend-module-model-catalog',
    pluginId: 'catalog',
    register(env) {
      env.registerInit({
        deps: {
          incremental: incrementalIngestionProvidersExtensionPoint,
          config: coreServices.rootConfig,
          discovery: coreServices.discovery,
          auth: coreServices.auth,
          logger: coreServices.logger,
        },
        async init({ incremental, config, discovery, auth, logger }) {
          const providers = ModelCatalogResourceEntityProvider.fromConfig({
            config,
            logger,
            discovery,
            auth,
          });
          // Resolve every instance's options before registering any provider,
          // so invalid settings fail startup without a partial registration.
          const registrations = providers.map(provider => ({
            provider,
            options: resolveModelCatalogNativeOptions(
              provider.getConfig(),
              logger,
            ),
          }));
          for (const registration of registrations) {
            incremental.addProvider(registration);
            logger.info(
              `Registered native provider ${registration.provider.getProviderName()} ` +
                `(rest ${JSON.stringify(registration.options.restLength)})`,
            );
          }
        },
      });
    },
  });
