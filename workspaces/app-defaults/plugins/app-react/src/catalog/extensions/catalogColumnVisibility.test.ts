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

import type { Entity } from '@backstage/catalog-model';
import type { EntityListContextProps } from '@backstage/plugin-catalog-react';

import {
  getCatalogTableEffectiveKind,
  isCatalogColumnVisibleInContext,
} from './catalogColumnVisibility';

const component: Entity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: { name: 'svc' },
};

const api: Entity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'API',
  metadata: { name: 'api' },
};

function context(
  partial: Partial<EntityListContextProps>,
): EntityListContextProps {
  return {
    entities: [],
    filters: {},
    ...partial,
  } as EntityListContextProps;
}

describe('catalogColumnVisibility', () => {
  describe('getCatalogTableEffectiveKind', () => {
    it('prefers the first entity kind over the kind filter', () => {
      expect(
        getCatalogTableEffectiveKind(
          context({
            entities: [component],
            filters: {
              kind: { value: 'api' },
            } as EntityListContextProps['filters'],
          }),
        ),
      ).toBe('component');
    });

    it('falls back to the kind filter value', () => {
      expect(
        getCatalogTableEffectiveKind(
          context({
            filters: {
              kind: { value: 'api' },
            } as EntityListContextProps['filters'],
          }),
        ),
      ).toBe('api');
    });
  });

  describe('isCatalogColumnVisibleInContext', () => {
    const componentOnly = (entity: Entity) =>
      entity.kind.toLocaleLowerCase('en-US') === 'component';

    it('always shows columns without a filter', () => {
      expect(
        isCatalogColumnVisibleInContext(
          context({
            entities: [api],
            filters: {
              kind: { value: 'api' },
            } as EntityListContextProps['filters'],
          }),
          undefined,
        ),
      ).toBe(true);
    });

    it('hides the column when loaded entities cannot match the filter', () => {
      expect(
        isCatalogColumnVisibleInContext(
          context({ entities: [api] }),
          componentOnly,
        ),
      ).toBe(false);
    });

    it('shows the column when at least one loaded entity matches', () => {
      expect(
        isCatalogColumnVisibleInContext(
          context({ entities: [api, component] }),
          componentOnly,
        ),
      ).toBe(true);
    });

    it('hides the column when the kind filter alone cannot match', () => {
      expect(
        isCatalogColumnVisibleInContext(
          context({
            filters: {
              kind: { value: 'api' },
            } as EntityListContextProps['filters'],
          }),
          'Component',
        ),
      ).toBe(false);
    });

    it('shows the column on an unfiltered empty list', () => {
      expect(isCatalogColumnVisibleInContext(context({}), componentOnly)).toBe(
        true,
      );
    });
  });
});
