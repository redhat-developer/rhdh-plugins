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

import { createBackend } from '@backstage/backend-defaults';
import { createBackendModule } from '@backstage/backend-plugin-api';
import { CatalogModelSources } from '@backstage/catalog-model/alpha';
import appBackend from '@backstage/plugin-app-backend';
import authBackend from '@backstage/plugin-auth-backend';
import guestAuthProvider from '@backstage/plugin-auth-backend-module-guest-provider';
import catalogBackend from '@backstage/plugin-catalog-backend';
import aiModelCatalogModule from '@backstage/plugin-catalog-backend-module-ai-model';
import incrementalIngestionModule from '@backstage/plugin-catalog-backend-module-incremental-ingestion';
import catalogLogsModule from '@backstage/plugin-catalog-backend-module-logs';
import scaffolderEntityModel from '@backstage/plugin-catalog-backend-module-scaffolder-entity-model';
import { catalogModelExtensionPoint } from '@backstage/plugin-catalog-node/alpha';
import permissionBackend from '@backstage/plugin-permission-backend';
import allowAllPermissionPolicy from '@backstage/plugin-permission-backend-module-allow-all-policy';
import searchBackend from '@backstage/plugin-search-backend';
import catalogSearchModule from '@backstage/plugin-search-backend-module-catalog';
import techdocsSearchModule from '@backstage/plugin-search-backend-module-techdocs';
import techdocsBackend from '@backstage/plugin-techdocs-backend';
import agenticChatBackend from '@red-hat-developer-hub/backstage-plugin-agentic-chat-backend';
import aiModelServerCatalogModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-ai-model-server';
import aiResourceAgentCatalogModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-ai-resource-agent';
import aiResourceExtensionsCatalogModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-ai-resource-extensions';
import { agentRhdhChatAiResourceEntityModel } from '@red-hat-developer-hub/backstage-plugin-catalog-model-ai-resource-agent-rhdh-chat';
import ogxEntityProvider from '@red-hat-developer-hub/backstage-plugin-ogx-entity-provider';

const backend = createBackend();

backend.add(appBackend);

// auth
backend.add(authBackend);
backend.add(guestAuthProvider);

// catalog
backend.add(catalogBackend);
backend.add(scaffolderEntityModel);
backend.add(aiModelCatalogModule);
backend.add(aiModelServerCatalogModule);
backend.add(aiResourceAgentCatalogModule);
backend.add(aiResourceExtensionsCatalogModule);
backend.add(
  createBackendModule({
    pluginId: 'catalog',
    moduleId: 'rhdh-chat-agent-model',
    register(registry) {
      registry.registerInit({
        deps: { model: catalogModelExtensionPoint },
        async init({ model }) {
          model.addModelSource(
            CatalogModelSources.static([agentRhdhChatAiResourceEntityModel]),
          );
        },
      });
    },
  }),
);
backend.add(catalogLogsModule);

// techdocs
backend.add(techdocsBackend);

// permission (allow-all for dev)
backend.add(permissionBackend);
backend.add(allowAllPermissionPolicy);

// search
backend.add(searchBackend);
backend.add(catalogSearchModule);
backend.add(techdocsSearchModule);

// Boost catalog entity provider: native incremental registration. The
// incremental-ingestion module is installed once and owns OGX scheduling,
// migrations, marks and sweep.
backend.add(incrementalIngestionModule);
backend.add(ogxEntityProvider);

// Agentic chat
backend.add(agenticChatBackend);

backend.start();
