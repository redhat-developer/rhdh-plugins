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

import type {
  CatalogApi,
  GetEntitiesByRefsRequest,
  GetEntitiesRequest,
  GetEntityAncestorsRequest,
  GetEntityFacetsRequest,
  QueryEntitiesRequest,
} from '@backstage/catalog-client';
import type { CompoundEntityRef, Entity } from '@backstage/catalog-model';
import { stringifyEntityRef } from '@backstage/catalog-model';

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
      name: 'security-remediation-python-demo',
      title: 'Security remediation Python demo',
      tags: ['python'],
      annotations: {
        'security-remediation.io/ecosystem': 'pypi',
        'security-remediation.io/component-purl':
          'pkg:pypi/security-remediation-python-demo@0.1.0',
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

function refOf(entity: Entity): string {
  return stringifyEntityRef(entity);
}

function facetValues(entity: Entity, facet: string): string[] {
  const spec = entity.spec as Record<string, unknown> | undefined;
  switch (facet) {
    case 'kind':
      return [entity.kind];
    case 'metadata.name':
      return [entity.metadata.name];
    case 'metadata.namespace':
      return [entity.metadata.namespace ?? 'default'];
    case 'metadata.tags':
      return entity.metadata.tags ?? [];
    case 'spec.type':
      return spec?.type ? [String(spec.type)] : [];
    case 'spec.lifecycle':
      return spec?.lifecycle ? [String(spec.lifecycle)] : [];
    case 'spec.owner':
      return spec?.owner ? [String(spec.owner)] : [];
    default:
      return [];
  }
}

function matchesFilter(entity: Entity, filter: unknown): boolean {
  if (!filter || typeof filter !== 'object') {
    return true;
  }
  return Object.entries(filter).every(([path, expected]) => {
    if (expected === undefined) return true;
    const actual = path.split('.').reduce<unknown>((value, key) => {
      if (value && typeof value === 'object') {
        return (value as Record<string, unknown>)[key];
      }
      return undefined;
    }, entity);
    if (Array.isArray(expected)) {
      return expected.includes(actual);
    }
    if (
      path === 'kind' &&
      typeof actual === 'string' &&
      typeof expected === 'string'
    ) {
      return actual.toLowerCase() === expected.toLowerCase();
    }
    return actual === expected;
  });
}

function filterEntities(
  filter: unknown,
  term?: string,
  limit?: number,
): Entity[] {
  const filters = Array.isArray(filter) ? filter : [filter];
  const matches = ENTITIES.filter(entity => {
    const filterMatch = filters.some(item => matchesFilter(entity, item));
    if (!filterMatch) return false;
    if (!term) return true;
    const haystack = `${entity.metadata.name} ${entity.metadata.title ?? ''}`;
    return haystack.toLowerCase().includes(term.toLowerCase());
  });
  return typeof limit === 'number' ? matches.slice(0, limit) : matches;
}

/** In-memory catalog API so the standalone dev app needs no catalog backend. */
export function createMockCatalogApi(): CatalogApi {
  const api = {
    async getEntities(request?: GetEntitiesRequest) {
      return {
        items: filterEntities(request?.filter, undefined, request?.limit),
      };
    },
    async getEntitiesByRefs(request: GetEntitiesByRefsRequest) {
      return {
        items: request.entityRefs.map(entityRef =>
          ENTITIES.find(entity => refOf(entity) === entityRef),
        ),
      };
    },
    async queryEntities(request?: QueryEntitiesRequest) {
      const query = request as
        | {
            filter?: unknown;
            fullTextFilter?: { term?: string };
            limit?: number;
          }
        | undefined;
      const items = filterEntities(
        query?.filter,
        query?.fullTextFilter?.term,
        query?.limit,
      );
      return { items, totalItems: items.length, pageInfo: {} };
    },
    async getEntityByRef(entityRef: string | CompoundEntityRef) {
      const ref =
        typeof entityRef === 'string'
          ? entityRef
          : stringifyEntityRef(entityRef as CompoundEntityRef);
      return ENTITIES.find(entity => refOf(entity) === ref);
    },
    async getEntityAncestors(request: GetEntityAncestorsRequest) {
      const entity = ENTITIES.find(item => refOf(item) === request.entityRef);
      return {
        rootEntityRef: request.entityRef,
        items: entity ? [{ entity, parentEntityRefs: [] }] : [],
      };
    },
    async getEntityFacets(request: GetEntityFacetsRequest) {
      const facets: Record<
        string,
        Array<{ value: string; count: number }>
      > = {};
      for (const facet of request.facets) {
        const counts = new Map<string, number>();
        for (const entity of ENTITIES) {
          for (const value of facetValues(entity, facet)) {
            counts.set(value, (counts.get(value) ?? 0) + 1);
          }
        }
        facets[facet] = [...counts.entries()]
          .map(([value, count]) => ({ value, count }))
          .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
      }
      return { facets };
    },
    async getLocations() {
      return { locations: [] };
    },
    async queryLocations() {
      return { locations: [], totalItems: 0, pageInfo: {} };
    },
    async *streamLocations() {},
    async getLocationById() {
      return undefined;
    },
    async getLocationByRef() {
      return undefined;
    },
    async getLocationByEntity() {
      return undefined;
    },
    async addLocation() {
      throw new Error('Adding locations is not supported in the dev catalog');
    },
    async removeLocationById() {},
    async updateLocation() {},
    async removeEntityByUid() {},
    async refreshEntity() {},
    async validateEntity() {
      return { valid: true, errors: [] };
    },
    async analyzeLocation() {
      throw new Error(
        'Analyzing locations is not supported in the dev catalog',
      );
    },
  };
  return api as unknown as CatalogApi;
}
