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
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { catalogServiceRef } from '@backstage/plugin-catalog-node';

import { readConfig } from './config';
import { createSecurityRemediation } from './providers/registry';
import { createRouter } from './router';

/**
 * Security remediation backend plugin.
 *
 * @public
 */
export const securityRemediationPlugin = createBackendPlugin({
  pluginId: 'security-remediation',
  register(env) {
    env.registerInit({
      deps: {
        httpRouter: coreServices.httpRouter,
        logger: coreServices.logger,
        config: coreServices.rootConfig,
        cache: coreServices.cache,
        httpAuth: coreServices.httpAuth,
        catalog: catalogServiceRef,
        permissions: coreServices.permissions,
      },
      async init({
        httpRouter,
        logger,
        config,
        cache,
        httpAuth,
        catalog,
        permissions,
      }) {
        const runtimeConfig = readConfig(config);
        const { source, providers } = createSecurityRemediation({
          config: runtimeConfig,
          logger,
        });

        const router = await createRouter({
          logger,
          httpAuth,
          cache,
          catalog,
          config: runtimeConfig,
          source,
          providers,
          permissions,
        });

        httpRouter.use(router);
        httpRouter.addAuthPolicy({
          path: '/health',
          allow: 'unauthenticated',
        });
      },
    });
  },
});
