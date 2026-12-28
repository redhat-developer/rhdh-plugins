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
  ApiBlueprint,
  createApiFactory,
  createFrontendModule,
} from '@backstage/frontend-plugin-api';
import { orchestratorFormApiRef } from '@red-hat-developer-hub/backstage-plugin-orchestrator-form-api';
import {
  ExampleActiveWidget,
  FormWidgetsApi,
} from '@red-hat-developer-hub/backstage-plugin-orchestrator-form-widgets/active';

/**
 * Registers {@link ExampleActiveWidget} for the workspace app.
 *
 * `orchestratorFormApiRef` allows one factory. This module belongs to the
 * `orchestrator` plugin, which owns that API, and replaces the default
 * form-widgets factory. Built-in Active widgets stay registered because
 * `FormWidgetsApi` merges `additionalWidgets` onto the default registry.
 */
export const exampleActiveWidgetsModule = createFrontendModule({
  pluginId: 'orchestrator',
  extensions: [
    ApiBlueprint.make({
      name: 'example-active-widgets',
      params: defineParams =>
        defineParams(
          createApiFactory({
            api: orchestratorFormApiRef,
            deps: {},
            factory: () =>
              new FormWidgetsApi({
                additionalWidgets: {
                  ExampleActiveWidget,
                },
              }),
          }),
        ),
    }),
  ],
});
