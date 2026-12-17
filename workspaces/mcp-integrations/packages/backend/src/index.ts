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
import guestAuthProvider from '@backstage/plugin-auth-backend-module-guest-provider';
import catalogBackend from '@backstage/plugin-catalog-backend';
import catalogLogsModule from '@backstage/plugin-catalog-backend-module-logs';
import scaffolderEntityModel from '@backstage/plugin-catalog-backend-module-scaffolder-entity-model';
import kubernetesBackend from '@backstage/plugin-kubernetes-backend';
import mcpActionsBackend from '@backstage/plugin-mcp-actions-backend';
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
import kubernetesMcpExtras from '@red-hat-developer-hub/backstage-plugin-kubernetes-mcp-extras';
import scaffolderMcpExtras from '@red-hat-developer-hub/backstage-plugin-scaffolder-mcp-extras';
import softwareCatalogMcpExtras from '@red-hat-developer-hub/backstage-plugin-software-catalog-mcp-extras';
import techdocsMcpExtras from '@red-hat-developer-hub/backstage-plugin-techdocs-mcp-extras';

const backend = createBackend();

// The Backstage 1.57 dev loader requires static feature imports on Node 22.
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

// MCP Server / Actions backend
backend.add(mcpActionsBackend);

// MCP tools
backend.add(softwareCatalogMcpExtras);
backend.add(techdocsMcpExtras);
backend.add(scaffolderMcpExtras);
backend.add(kubernetesMcpExtras);
backend.start();
