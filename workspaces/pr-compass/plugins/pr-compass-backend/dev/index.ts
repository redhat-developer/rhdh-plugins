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
import { mockCredentials, mockServices } from '@backstage/backend-test-utils';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import { prCompassProvidersExtensionPoint } from '@red-hat-developer-hub/backstage-plugin-pr-compass-node';
import {
  catalogEntities,
  githubOwnedRepositoryPullRequests,
  githubPullRequests,
  gitlabOwnedRepositoryPullRequests,
  gitlabPullRequests,
} from '../__data__';
import { createFixturePullRequestProvider } from '../__fixtures__/fixturePullRequestProvider';

const testProvidersModule = createBackendModule({
  pluginId: 'pr-compass',
  moduleId: 'test-providers',
  register(reg) {
    reg.registerInit({
      deps: { providers: prCompassProvidersExtensionPoint },
      async init({ providers }) {
        providers.addPullRequestProvider(
          createFixturePullRequestProvider(
            'github',
            githubPullRequests,
            githubOwnedRepositoryPullRequests,
          ),
          createFixturePullRequestProvider(
            'gitlab',
            gitlabPullRequests,
            gitlabOwnedRepositoryPullRequests,
          ),
        );
      },
    });
  },
});

const backend = createBackend();

backend.add(mockServices.auth.factory());
backend.add(
  mockServices.httpAuth.factory({
    defaultCredentials: mockCredentials.none(),
  }),
);
backend.add(mockServices.userInfo.factory());
backend.add(catalogServiceMock.factory({ entities: catalogEntities }));

backend.add(import('../src'));
backend.add(testProvidersModule);

backend.start();
