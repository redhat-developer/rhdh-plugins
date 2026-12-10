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
import {
  incrementalIngestionProvidersExtensionPoint,
  type IncrementalEntityProviderOptions,
} from '@backstage/plugin-catalog-backend-module-incremental-ingestion';

import {
  DEFAULT_AGENT_REFRESH_SECONDS,
  DEFAULT_MODEL_REFRESH_SECONDS,
  readOgxEntityProviderConfig,
} from './config';
import { OgxModelEntityProvider } from './providers/OgxModelEntityProvider';
import { OgxAgentEntityProvider } from './providers/OgxAgentEntityProvider';
import type { OgxEntityProviderConfig } from './types';

export { readOgxEntityProviderConfig };

/**
 * Native incremental-ingestion options for both OGX providers.
 *
 * The existing refresh keys become the native rest lengths
 * (`modelRefreshIntervalSeconds`, default 60; `agentRefreshIntervalSeconds`,
 * default 300). Bursts start every 5 seconds; burst lengths of 2 and 4
 * minutes plus the module's one-minute scheduler margin match the former
 * 3/5-minute task timeouts. No custom backoff or removal guard is set, so the
 * module defaults apply.
 *
 * @internal Exported for testing only.
 */
export function ogxNativeProviderOptions(config: OgxEntityProviderConfig): {
  model: IncrementalEntityProviderOptions;
  agent: IncrementalEntityProviderOptions;
} {
  return {
    model: {
      burstInterval: { seconds: 5 },
      burstLength: { minutes: 2 },
      restLength: {
        seconds:
          config.modelRefreshIntervalSeconds ?? DEFAULT_MODEL_REFRESH_SECONDS,
      },
    },
    agent: {
      burstInterval: { seconds: 5 },
      burstLength: { minutes: 4 },
      restLength: {
        seconds:
          config.agentRefreshIntervalSeconds ?? DEFAULT_AGENT_REFRESH_SECONDS,
      },
    },
  };
}

/**
 * Catalog backend module that registers the OGX model and agent providers
 * exclusively through Backstage native incremental ingestion.
 *
 * Independently deployable as an RHDH dynamic plugin. It emits a model
 * server entity (kind: AiModelServerAPI, spec.type: ai-model-server), agents
 * (kind: AiResource, spec.type: agent) and one passive source Location per
 * provider, under the existing provider names `ogx-model-entity-provider`
 * and `ogx-agent-entity-provider`.
 *
 * Host prerequisite: install the upstream incremental-ingestion module
 * (`@backstage/plugin-catalog-backend-module-incremental-ingestion`) exactly
 * once in the same backend. That module owns scheduling (task IDs equal the
 * provider names), migrations, burst pacing, backoff, marks, mutations and
 * sweep; this module registers no scheduler task of its own.
 *
 * The ordinary rollback artifact is the separate
 * `@red-hat-developer-hub/backstage-plugin-ogx-entity-provider/ordinary`
 * entry point. It uses the same module ID, so Backstage refuses to start a
 * backend that installs both.
 *
 * Configuration (app-config.yaml):
 * ```yaml
 * ai-catalog:
 *   entityProviders:
 *     ogx:
 *       baseUrl: http://localhost:8321
 *       apiKey: ${OGX_API_KEY}  # optional
 *       serverVersion: 0.2.1    # optional; raw model-server version
 *       caData: '-----BEGIN CERTIFICATE-----\nTEST\n-----END CERTIFICATE-----' # optional
 *       skipTLSVerify: false # optional
 *       modelRefreshIntervalSeconds: 60   # native rest length
 *       agentRefreshIntervalSeconds: 300  # native rest length
 *       agents:
 *         - id: my-agent
 *           name: My Agent
 *           model: meta-llama/Llama-3.1-8B-Instruct
 * ```
 *
 * @public
 */
export const catalogModuleOgxEntityProvider = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'ogx-entity-provider',
  register(reg) {
    reg.registerInit({
      deps: {
        incremental: incrementalIngestionProvidersExtensionPoint,
        config: coreServices.rootConfig,
        logger: coreServices.logger,
      },
      async init({ incremental, config, logger }) {
        logger.info('Initializing native OGX entity providers');

        const providerConfig = readOgxEntityProviderConfig(config);
        const options = ogxNativeProviderOptions(providerConfig);

        incremental.addProvider({
          provider: new OgxModelEntityProvider({
            config: providerConfig,
            logger,
          }),
          options: options.model,
        });

        incremental.addProvider({
          provider: new OgxAgentEntityProvider({
            config: providerConfig,
            logger,
          }),
          options: options.agent,
        });

        logger.info(
          `Native OGX entity providers registered (rest: models ${JSON.stringify(
            options.model.restLength,
          )}, agents ${JSON.stringify(options.agent.restLength)})`,
        );
      },
    });
  },
});
