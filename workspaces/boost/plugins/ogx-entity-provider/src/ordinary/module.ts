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
import { catalogProcessingExtensionPoint } from '@backstage/plugin-catalog-node';

import {
  DEFAULT_AGENT_REFRESH_SECONDS,
  DEFAULT_MODEL_REFRESH_SECONDS,
  readOgxEntityProviderConfig,
} from '../config';
import {
  OgxAgentOrdinaryEntityProvider,
  OgxModelOrdinaryEntityProvider,
} from './OgxOrdinaryEntityProviders';

/**
 * Qualified ordinary rollback artifact for the OGX entity providers.
 *
 * Registers ordinary (non-native) providers through the catalog processing
 * extension point with the original provider names, entity names and
 * `locationKey`s, scheduled as `<provider>:refresh` tasks at the existing
 * refresh intervals (3/5-minute timeouts). They emit the same adopted
 * asset/version/source annotations and passive source Locations as the
 * native providers, and a failed or malformed model read submits no
 * replacement.
 *
 * Use this entry point only for a quiesced rollback from native ingestion:
 * stop every native replica first. It shares the native module's ID
 * (`catalog`/`ogx-entity-provider`), so a backend that installs both entry
 * points fails at startup instead of running two writers. It does not
 * require the incremental-ingestion module and never reads or edits its
 * tables; switching back to native ingestion after this module has run is
 * not a supported automatic transition.
 *
 * @public
 */
export const catalogModuleOgxEntityProviderOrdinary = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'ogx-entity-provider',
  register(reg) {
    reg.registerInit({
      deps: {
        catalog: catalogProcessingExtensionPoint,
        config: coreServices.rootConfig,
        logger: coreServices.logger,
        scheduler: coreServices.scheduler,
      },
      async init({ catalog, config, logger, scheduler }) {
        logger.info('Initializing ordinary OGX rollback entity providers');

        const providerConfig = readOgxEntityProviderConfig(config);
        const modelRefreshSeconds =
          providerConfig.modelRefreshIntervalSeconds ??
          DEFAULT_MODEL_REFRESH_SECONDS;
        const agentRefreshSeconds =
          providerConfig.agentRefreshIntervalSeconds ??
          DEFAULT_AGENT_REFRESH_SECONDS;

        catalog.addEntityProvider(
          new OgxModelOrdinaryEntityProvider({
            config: providerConfig,
            logger,
            taskRunner: scheduler.createScheduledTaskRunner({
              frequency: { seconds: modelRefreshSeconds },
              timeout: { minutes: 3 },
            }),
          }),
        );

        catalog.addEntityProvider(
          new OgxAgentOrdinaryEntityProvider({
            config: providerConfig,
            logger,
            taskRunner: scheduler.createScheduledTaskRunner({
              frequency: { seconds: agentRefreshSeconds },
              timeout: { minutes: 5 },
            }),
          }),
        );

        logger.info(
          `Ordinary OGX rollback entity providers registered (models: ${modelRefreshSeconds}s, agents: ${agentRefreshSeconds}s)`,
        );
      },
    });
  },
});
