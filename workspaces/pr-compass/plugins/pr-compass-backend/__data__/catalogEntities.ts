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

/**
 * Fixture catalog entities served by the mock catalog in the development
 * backend.
 */
export const catalogEntities = [
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      name: 'mock-github-service',
      namespace: 'default',
      annotations: {
        'backstage.io/source-location':
          'url:https://github.com/mock-user/mock-github-service',
      },
    },
    spec: { owner: 'user:default/mock' },
    relations: [{ type: 'ownedBy', targetRef: 'user:default/mock' }],
  },
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      name: 'mock-gitlab-service',
      namespace: 'default',
      annotations: {
        'backstage.io/source-location':
          'url:https://gitlab.com/mock-user/mock-gitlab-service',
      },
    },
    spec: { owner: 'user:default/mock' },
    relations: [{ type: 'ownedBy', targetRef: 'user:default/mock' }],
  },
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      name: 'mock-other-user-service',
      namespace: 'default',
      annotations: {
        'backstage.io/source-location':
          'url:https://github.com/other-user/mock-other-user-service',
      },
    },
    spec: { owner: 'user:default/other' },
    relations: [{ type: 'ownedBy', targetRef: 'user:default/other' }],
  },
];
