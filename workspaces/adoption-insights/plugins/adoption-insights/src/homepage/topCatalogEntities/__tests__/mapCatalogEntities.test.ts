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

import { PopularContentCardConfig } from '../../popularContent';
import { resolveVisibleCatalogEntities } from '../TopCatalogEntitiesCard';
import {
  applyCatalogEntityAccess,
  canonicalCatalogEntityRef,
  catalogEntityPath,
  formatCatalogKind,
  isCatalogEntityAccessible,
  mapCatalogEntitiesToPopularContentItems,
} from '../mapCatalogEntities';

const artistMetadata = new Map([
  [
    'component:team-a/artist-lookup',
    { title: 'Artist Lookup', kind: 'Component' },
  ],
]);

describe('formatCatalogKind', () => {
  it('title-cases kinds and uppercases API', () => {
    expect(formatCatalogKind('component')).toBe('Component');
    expect(formatCatalogKind('API')).toBe('API');
    expect(formatCatalogKind('system')).toBe('System');
  });
});

describe('canonicalCatalogEntityRef', () => {
  it('canonicalizes kind and namespace', () => {
    expect(canonicalCatalogEntityRef('Component:Team-A/artist-lookup')).toBe(
      'component:team-a/artist-lookup',
    );
    expect(canonicalCatalogEntityRef('  api:default/petstore  ')).toBe(
      'api:default/petstore',
    );
    expect(canonicalCatalogEntityRef('not a ref')).toBeUndefined();
    expect(canonicalCatalogEntityRef('')).toBeUndefined();
  });
});

describe('catalogEntityPath', () => {
  it('builds the catalog entity page path', () => {
    expect(catalogEntityPath('component:team-a/artist-lookup')).toBe(
      '/catalog/team-a/component/artist-lookup',
    );
    expect(catalogEntityPath('api:default/petstore')).toBe(
      '/catalog/default/api/petstore',
    );
    expect(catalogEntityPath('nope')).toBeUndefined();
  });
});

describe('mapCatalogEntitiesToPopularContentItems', () => {
  it('maps kind, namespace, and name into a catalog link and view count', () => {
    expect(
      mapCatalogEntitiesToPopularContentItems([
        {
          plugin_id: 'catalog',
          kind: 'component',
          name: 'artist-lookup',
          namespace: 'team-a',
          last_used: '2025-06-05T10:00:00Z',
          count: 892,
          trend_percentage: 15,
        },
        {
          plugin_id: 'catalog',
          kind: 'api',
          name: 'petstore',
          namespace: 'team-c',
          last_used: '2025-06-04T10:00:00Z',
          count: 511,
          trend_percentage: null,
        },
      ]),
    ).toEqual([
      {
        id: 'component:team-a/artist-lookup',
        title: 'artist-lookup',
        subtitle: 'Component · team-a',
        href: '/catalog/team-a/component/artist-lookup',
        visitCount: 892,
        trendPercentage: 15,
      },
      {
        id: 'api:team-c/petstore',
        title: 'petstore',
        subtitle: 'API · team-c',
        href: '/catalog/team-c/api/petstore',
        visitCount: 511,
      },
    ]);
  });

  it('drops rows that cannot identify an entity', () => {
    expect(
      mapCatalogEntitiesToPopularContentItems([
        {
          plugin_id: 'catalog',
          kind: '',
          name: 'artist-lookup',
          namespace: 'team-a',
          last_used: '',
          count: 4,
        },
        {
          plugin_id: 'catalog',
          kind: 'component',
          name: '',
          namespace: 'default',
          last_used: '',
          count: 3,
        },
        {
          plugin_id: 'catalog',
          kind: 'component',
          name: 'website',
          namespace: 'default',
          last_used: '',
          count: Number.NaN,
        },
      ]),
    ).toEqual([
      {
        id: 'component:default/website',
        title: 'website',
        subtitle: 'Component · default',
        href: '/catalog/default/component/website',
        visitCount: undefined,
      },
    ]);
  });
});

describe('isCatalogEntityAccessible', () => {
  it('requires a catalog hit whose kind matches the entity ref', () => {
    expect(
      isCatalogEntityAccessible(
        'component:team-a/artist-lookup',
        artistMetadata,
      ),
    ).toBe(true);
    expect(
      isCatalogEntityAccessible('component:team-a/secret', artistMetadata),
    ).toBe(false);
    expect(isCatalogEntityAccessible('not a ref', artistMetadata)).toBe(false);
    expect(
      isCatalogEntityAccessible(
        'component:team-a/artist-lookup',
        new Map([
          [
            'component:team-a/artist-lookup',
            { title: 'Artist Lookup', kind: 'API' },
          ],
        ]),
      ),
    ).toBe(false);
  });
});

describe('applyCatalogEntityAccess', () => {
  it('uses the catalog title and kind subtitle, and drops entities the user cannot read', () => {
    expect(
      applyCatalogEntityAccess(
        [
          {
            id: 'component:team-a/artist-lookup',
            title: 'artist-lookup',
            subtitle: 'Component · team-a',
            href: '/catalog/team-a/component/artist-lookup',
            visitCount: 892,
          },
          {
            id: 'api:team-c/secret',
            title: 'secret',
            subtitle: 'API · team-c',
            href: '/catalog/team-c/api/secret',
            visitCount: 9,
          },
        ],
        artistMetadata,
      ),
    ).toEqual([
      {
        id: 'component:team-a/artist-lookup',
        title: 'Artist Lookup',
        subtitle: 'Component · team-a',
        href: '/catalog/team-a/component/artist-lookup',
        visitCount: 892,
      },
    ]);
  });

  it('keeps an admin title, subtitle, and href', () => {
    expect(
      applyCatalogEntityAccess(
        [
          {
            id: 'component:team-a/artist-lookup',
            title: 'Pinned artist',
            subtitle: 'Featured',
            href: '/custom/artist',
          },
        ],
        artistMetadata,
      ),
    ).toEqual([
      {
        id: 'component:team-a/artist-lookup',
        title: 'Pinned artist',
        subtitle: 'Featured',
        href: '/custom/artist',
      },
    ]);
  });
});

describe('resolveVisibleCatalogEntities', () => {
  const config = {
    mode: 'hybrid',
    displayCount: 2,
    items: [
      { id: 'component:team-a/secret', title: 'Hidden pin' },
      { id: 'component:team-a/artist-lookup', title: 'Pinned artist' },
    ],
  } as PopularContentCardConfig;

  const metadata = new Map([
    [
      'component:team-a/artist-lookup',
      { title: 'Artist Lookup', kind: 'Component' },
    ],
    [
      'component:team-a/website',
      { title: 'Artist website', kind: 'Component' },
    ],
  ]);

  it('drops inaccessible pins before they take a display slot', () => {
    expect(
      resolveVisibleCatalogEntities({
        config,
        ranked: [
          {
            id: 'component:team-a/website',
            title: 'website',
            subtitle: 'Component · team-a',
            href: '/catalog/team-a/component/website',
            visitCount: 4,
          },
          {
            id: 'component:team-a/artist-lookup',
            title: 'artist-lookup',
            subtitle: 'Component · team-a',
            href: '/catalog/team-a/component/artist-lookup',
            visitCount: 8,
          },
        ],
        metadataByRef: metadata,
        catalogReady: true,
      }),
    ).toEqual([
      {
        id: 'component:team-a/artist-lookup',
        title: 'Pinned artist',
        subtitle: 'Component · team-a',
        href: '/catalog/team-a/component/artist-lookup',
        visitCount: 8,
      },
      {
        id: 'component:team-a/website',
        title: 'Artist website',
        subtitle: 'Component · team-a',
        href: '/catalog/team-a/component/website',
        visitCount: 4,
      },
    ]);
  });

  it('returns nothing while catalog access is still loading', () => {
    expect(
      resolveVisibleCatalogEntities({
        config,
        ranked: [],
        metadataByRef: metadata,
        catalogReady: false,
      }),
    ).toEqual([]);
  });
});
