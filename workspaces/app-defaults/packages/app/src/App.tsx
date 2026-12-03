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

import { createApp } from '@backstage/frontend-defaults';
import { appAuthModule } from '@red-hat-developer-hub/backstage-plugin-app-auth';
import appDefaultsFeatureLoader from '@red-hat-developer-hub/backstage-plugin-app-defaults';
import { appIntegrationsModule } from '@red-hat-developer-hub/backstage-plugin-app-integrations';
import { drawerDemoModule } from './modules/drawer-demo';
import {
  kubernetesAlertsDemoModule,
  scorecardAlertsDemoModule,
  topologyAlertsDemoModule,
} from './modules/entity-alerts-demo';
import { sidebarDemoModule } from './modules/sidebar-demo';
import { templateCardDemoModule } from './modules/template-card-demo';

export default createApp({
  features: [
    // Production path: feature loader with the app defaults module
    // (drawer + sidebar + template card + common icons + global header)
    // plus the catalog, catalog graph, scaffolder, API docs, and TechDocs
    // empty-state overrides.
    appDefaultsFeatureLoader,
    appAuthModule,
    appIntegrationsModule,
    drawerDemoModule,
    // Local harness demos (same pattern as drawer/sidebar/template-card demos).
    // Not part of the published app-defaults package — replace with real plugin
    // EntityAlertBlueprint contributions in production apps.
    scorecardAlertsDemoModule,
    topologyAlertsDemoModule,
    kubernetesAlertsDemoModule,
    sidebarDemoModule,
    templateCardDemoModule,
  ],
});
