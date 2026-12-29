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
import appBackend from '@backstage/plugin-app-backend';
import authBackend from '@backstage/plugin-auth-backend';
import githubAuthProvider from '@backstage/plugin-auth-backend-module-github-provider';
import guestAuthProvider from '@backstage/plugin-auth-backend-module-guest-provider';
import catalogBackend from '@backstage/plugin-catalog-backend';
import aiModelCatalogModule from '@backstage/plugin-catalog-backend-module-ai-model';
import incrementalIngestionModule from '@backstage/plugin-catalog-backend-module-incremental-ingestion';
import catalogLogsModule from '@backstage/plugin-catalog-backend-module-logs';
import scaffolderEntityModel from '@backstage/plugin-catalog-backend-module-scaffolder-entity-model';
import kubernetesBackend from '@backstage/plugin-kubernetes-backend';
import permissionBackend from '@backstage/plugin-permission-backend';
import allowAllPermissionPolicy from '@backstage/plugin-permission-backend-module-allow-all-policy';
import proxyBackend from '@backstage/plugin-proxy-backend';
import scaffolderBackend from '@backstage/plugin-scaffolder-backend';
import scaffolderGithubModule from '@backstage/plugin-scaffolder-backend-module-github';
import searchBackend from '@backstage/plugin-search-backend';
import catalogSearchModule from '@backstage/plugin-search-backend-module-catalog';
import pgSearchEngine from '@backstage/plugin-search-backend-module-pg';
import techdocsSearchModule from '@backstage/plugin-search-backend-module-techdocs';
import techdocsBackend from '@backstage/plugin-techdocs-backend';
import aiExperienceBackend from '@red-hat-developer-hub/backstage-plugin-ai-experience-backend';
import aiModelServerCatalogModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-ai-model-server';
import aiResourceAgentCatalogModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-ai-resource-agent';
import aiResourceExtensionsCatalogModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-ai-resource-extensions';
import mcpRegistryProviderCatalogModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-mcp-registry-provider';
import rhoaiMcpCatalogProviderModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-rhoai-mcp-catalog-provider';
import modelCatalogModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-model-catalog';
import skillsCatalogProviderModule from '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-skills-catalog-provider';
import techdocUrlReaderBackend from '@red-hat-developer-hub/backstage-plugin-catalog-techdoc-url-reader-backend';
import kserveKubeflowConnectorBackend from '@red-hat-developer-hub/backstage-plugin-kserve-kubeflow-connector-backend';
import npxSkillConnectorBackend from '@red-hat-developer-hub/backstage-plugin-npx-skill-connector-backend';
import skillImageConnectorBackend from '@red-hat-developer-hub/backstage-plugin-skill-image-connector-backend';

import { aiSourceRelationsModule } from './aiSourceRelations';

// Features are imported statically: the Backstage 1.57 CLI loader fails to
// load workspace plugin sources through dynamic `import()` under Node 22.

const backend = createBackend();

backend.add(appBackend);
backend.add(proxyBackend);
backend.add(scaffolderBackend);
backend.add(scaffolderGithubModule);
backend.add(techdocsBackend);

// auth plugin
backend.add(authBackend);
// See https://backstage.io/docs/backend-system/building-backends/migrating#the-auth-plugin
backend.add(guestAuthProvider);
// See https://backstage.io/docs/auth/guest/provider

// catalog plugin
backend.add(catalogBackend);
backend.add(scaffolderEntityModel);
// Native incremental ingestion (scheduling, migrations, marks and sweep) for
// natively registered providers such as model-catalog. Install exactly once.
backend.add(incrementalIngestionModule);
// This host does not install OGX, which otherwise supplies this processor.
backend.add(aiSourceRelationsModule);

// See https://backstage.io/docs/features/software-catalog/configuration#subscribing-to-catalog-errors
backend.add(catalogLogsModule);

// permission plugin
backend.add(permissionBackend);
// See https://backstage.io/docs/permissions/getting-started for how to create your own permission policy
backend.add(allowAllPermissionPolicy);

// search plugin
backend.add(searchBackend);

// search engine
// See https://backstage.io/docs/features/search/search-engines
backend.add(pgSearchEngine);

// search collators
backend.add(catalogSearchModule);
backend.add(techdocsSearchModule);

// kubernetes
backend.add(kubernetesBackend);
backend.add(modelCatalogModule);

backend.add(aiExperienceBackend);

backend.add(githubAuthProvider);

backend.add(techdocUrlReaderBackend);
backend.add(aiModelCatalogModule);
backend.add(aiResourceExtensionsCatalogModule);
backend.add(aiResourceAgentCatalogModule);
backend.add(aiModelServerCatalogModule);
backend.add(mcpRegistryProviderCatalogModule);
backend.add(rhoaiMcpCatalogProviderModule);
backend.add(kserveKubeflowConnectorBackend);
backend.add(npxSkillConnectorBackend);
backend.add(skillImageConnectorBackend);
backend.add(skillsCatalogProviderModule);
backend.start();
