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
import { CatalogClient } from '@backstage/catalog-client';
import { InputError } from '@backstage/errors';
import { incrementalIngestionProvidersExtensionPoint } from '@backstage/plugin-catalog-backend-module-incremental-ingestion';
import { resolveSkillsNativeOptions } from './ingestion';

import { REQUEST_TIMEOUT_MS } from './request-timeout';
import { SkillsCatalogProvider } from './SkillsCatalogProvider';
import { readSkillsCatalogProviderConfigs } from './config';
import { DatabaseReconciliationStore } from './reconciliation-store';
import type { SkillsCatalogProviderConfig } from './types';

/**
 * Backend module that registers the common skills catalog entity provider.
 *
 * The module reads `catalog.providers.skillsCatalogProvider` from the
 * root config and creates one `SkillsCatalogProvider` per keyed entry.
 * Each provider instance uses Backstage's database service for durable
 * reconciliation state per design D6 tasks 4.3–4.4.
 *
 * @public
 */
export const catalogModuleSkillsCatalogProvider = createBackendModule({
  moduleId: 'catalog-backend-module-skills-catalog-provider',
  pluginId: 'catalog',
  register(env) {
    env.registerInit({
      deps: {
        incremental: incrementalIngestionProvidersExtensionPoint,
        config: coreServices.rootConfig,
        discovery: coreServices.discovery,
        auth: coreServices.auth,
        logger: coreServices.logger,
        database: coreServices.database,
      },
      async init({ incremental, config, discovery, auth, logger, database }) {
        const providerConfigs = readSkillsCatalogProviderConfigs(config);
        const knex = await database.getClient();

        // CatalogClient for D8 catalog visibility verification.
        // Uses the provider's own discovery and fetch to query the
        // catalog REST API for processed entity state.
        const catalogApi = new CatalogClient({
          discoveryApi: discovery,
          fetchApi: {
            fetch: (input, init) =>
              fetch(input, {
                ...init,
                redirect: 'error',
                // Keep the abort deadline active through response JSON consumption.
                signal: AbortSignal.any([
                  AbortSignal.timeout(REQUEST_TIMEOUT_MS),
                  ...(init?.signal ? [init.signal] : []),
                ]),
              }),
          },
        });

        // Validate no duplicate (sourceType, sourceId) retention-owner
        // assignments across all provider instances per D8.
        validateNoDuplicateRetentionOwners(providerConfigs);

        const registrations = providerConfigs.map(providerConfig => ({
          providerConfig,
          options: resolveSkillsNativeOptions(providerConfig, logger),
        }));
        for (const { providerConfig, options } of registrations) {
          // Create a provider-scoped store for data isolation
          const store = new DatabaseReconciliationStore(
            knex,
            providerConfig.id,
            database.migrations?.skip ?? false,
          );
          await store.initialize();

          const provider = new SkillsCatalogProvider(
            providerConfig,
            discovery,
            auth,
            logger,
            store,
            catalogApi,
          );

          incremental.addProvider({ provider, options });
        }
      },
    });
  },
});

/**
 * Validates no duplicate `(sourceType, sourceId)` retention-owner
 * assignments across all provider instances per design D8.
 *
 * Each source may have at most one active provider runner.
 * Duplicate assignments are configuration errors that could cause
 * conflicting acknowledgments.
 * @internal
 */
export function validateNoDuplicateRetentionOwners(
  configs: SkillsCatalogProviderConfig[],
): void {
  const seen = new Map<string, string>();
  for (const config of configs) {
    for (const source of config.sources) {
      const key = `${source.sourceType}:${source.sourceId}`;
      const existing = seen.get(key);
      if (existing) {
        throw new InputError(
          `Duplicate retention-owner assignment for ` +
            `(sourceType=${source.sourceType}, sourceId=${source.sourceId}): ` +
            `configured in both '${existing}' and '${config.id}'`,
        );
      }
      seen.set(key, config.id);
    }
  }
}
