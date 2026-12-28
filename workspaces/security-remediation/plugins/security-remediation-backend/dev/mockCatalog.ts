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

import { createServiceFactory } from '@backstage/backend-plugin-api';
import type { CompoundEntityRef, Entity } from '@backstage/catalog-model';
import {
  catalogServiceRef,
  type CatalogService,
} from '@backstage/plugin-catalog-node';

const ENTITIES: Entity[] = [
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      name: 'hello-world-app',
      title: 'Hello World App',
      tags: ['java', 'maven'],
      annotations: {
        'security-remediation.io/ecosystem': 'maven',
        'security-remediation.io/component-purl':
          'pkg:maven/com.example/hello-world-app@1.0-SNAPSHOT',
      },
    },
    spec: {
      type: 'service',
      lifecycle: 'production',
      owner: 'guests',
    },
  },
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      name: 'python-app',
      title: 'Python-app',
      tags: ['python'],
      annotations: {
        'security-remediation.io/ecosystem': 'pypi',
        'security-remediation.io/component-purl': 'pkg:pypi/python-app@0.1.0',
      },
    },
    spec: {
      type: 'service',
      lifecycle: 'production',
      owner: 'guests',
    },
  },
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      name: 'example-website',
      title: 'Example website',
      annotations: {
        'security-remediation.io/ecosystem': 'pypi',
      },
    },
    spec: {
      type: 'website',
      lifecycle: 'experimental',
      owner: 'guests',
    },
  },
  {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      name: 'example-grpc-api',
      title: 'Example gRPC API',
    },
    spec: {
      type: 'service',
      lifecycle: 'experimental',
      owner: 'guests',
    },
  },
];

function nameFromRef(ref: string): string {
  return ref.split('/').pop() ?? ref;
}

/** In-memory catalog so the standalone dev backend does not need Postgres. */
export const mockCatalogServiceFactory = createServiceFactory({
  service: catalogServiceRef,
  deps: {},
  async factory() {
    const catalog: CatalogService = {
      async queryEntities() {
        return {
          items: ENTITIES,
          totalItems: ENTITIES.length,
          pageInfo: {},
        };
      },
      async getEntityByRef(entityRef: string | CompoundEntityRef) {
        const name = nameFromRef(
          typeof entityRef === 'string' ? entityRef : `${entityRef}`,
        );
        return ENTITIES.find(entity => entity.metadata.name === name);
      },
    } as unknown as CatalogService;
    return catalog;
  },
});
