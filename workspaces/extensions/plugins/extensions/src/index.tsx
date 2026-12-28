/*
 * Copyright The Backstage Authors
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

import { unstable_ClassNameGenerator as ClassNameGenerator } from '@mui/material/className';
import {
  createFrontendPlugin,
  PageBlueprint,
  type OverridableExtensionDefinition,
} from '@backstage/frontend-plugin-api';
import { compatWrapper } from '@backstage/core-compat-api';
import ExtensionsIcon from '@mui/icons-material/ShoppingBasketOutlined';

import { SidebarItemBlueprint } from '@red-hat-developer-hub/backstage-plugin-app-react';

import { dynamicPluginsInfoApi, extensionApi } from './apis';
import { allRoutes, rootRouteRef } from './routes';
import { extensionsTranslationRef } from './alpha/translations/ref';

ClassNameGenerator.configure(componentName => {
  return componentName.startsWith('v5-')
    ? componentName
    : `v5-${componentName}`;
});

/**
 * @public
 */
export const extensionsPage = PageBlueprint.make({
  params: {
    path: '/extensions',
    title: extensionsTranslationRef('page.title'),
    icon: <ExtensionsIcon fontSize="inherit" />,
    routeRef: rootRouteRef,
    loader: () =>
      import('./pages/DynamicExtensionsPluginRouter').then(m =>
        compatWrapper(<m.DynamicExtensionsPluginRouter />),
      ),
  },
});

/**
 * @public
 */
export const sidebarItem = SidebarItemBlueprint.make({
  params: {
    title: 'Extensions',
    to: '/extensions',
    group: 'admin',
    // icon: ExtensionsIcon,
    // routeRef: rootRouteRef,
    // loader: () =>
    //   import('./pages/DynamicExtensionsPluginRouter').then(m =>
    //     compatWrapper(<m.DynamicExtensionsPluginRouter />),
    //   ),
  },
}) as OverridableExtensionDefinition;

/**
 * @public
 */
const extensionsPlugin = createFrontendPlugin({
  pluginId: 'extensions',
  info: { packageJson: () => import('../package.json') },
  extensions: [
    dynamicPluginsInfoApi,
    extensionApi,
    extensionsPage,
    sidebarItem,
  ],
  routes: allRoutes,
});

export default extensionsPlugin;
