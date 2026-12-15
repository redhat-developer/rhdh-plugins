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
import { resolveVisibleTechDocs } from '../TopTechDocsCard';
import {
  applyTechDocsCatalogAccess,
  canonicalTechDocsEntityRef,
  isTechDocsAccessible,
  mapTechDocsToPopularContentItems,
  TECHDOCS_ROOT_ID,
  techDocsPath,
} from '../mapTechDocs';

const parksMetadata = new Map([
  [
    'component:default/nationalparks-py',
    { title: 'National Parks', kind: 'Component' },
  ],
]);

describe('canonicalTechDocsEntityRef', () => {
  it('canonicalizes kind and namespace and accepts the TechDocs root id', () => {
    expect(
      canonicalTechDocsEntityRef('Component:Default/nationalparks-py'),
    ).toBe('component:default/nationalparks-py');
    expect(
      canonicalTechDocsEntityRef('  component:default/nationalparks-py  '),
    ).toBe('component:default/nationalparks-py');
    expect(canonicalTechDocsEntityRef(TECHDOCS_ROOT_ID)).toBe(TECHDOCS_ROOT_ID);
    expect(canonicalTechDocsEntityRef('not a ref')).toBeUndefined();
    expect(canonicalTechDocsEntityRef('')).toBeUndefined();
  });
});

describe('techDocsPath', () => {
  it('builds the TechDocs reader path or the docs index', () => {
    expect(techDocsPath('component:default/nationalparks-py')).toBe(
      '/docs/default/component/nationalparks-py',
    );
    expect(techDocsPath('system:team-a/platform')).toBe(
      '/docs/team-a/system/platform',
    );
    expect(techDocsPath(TECHDOCS_ROOT_ID)).toBe('/docs');
    expect(techDocsPath('nope')).toBeUndefined();
  });
});

describe('mapTechDocsToPopularContentItems', () => {
  it('maps site_name, entity refs, view counts, and trend into the shared list model', () => {
    expect(
      mapTechDocsToPopularContentItems([
        {
          site_name: 'nationalparks-doc',
          kind: 'component',
          namespace: 'default',
          name: 'nationalparks-py',
          count: 12,
          last_used: '2025-03-17T20:22:09.000Z',
          trend_percentage: 15,
        },
        {
          site_name: '',
          kind: '',
          namespace: '',
          name: '',
          count: 2,
          last_used: '2025-03-06T06:25:16.708Z',
          trend_percentage: null,
        },
      ]),
    ).toEqual([
      {
        id: 'component:default/nationalparks-py',
        title: 'nationalparks-doc',
        subtitle: 'nationalparks-py',
        href: '/docs/default/component/nationalparks-py',
        visitCount: 12,
        trendPercentage: 15,
      },
      {
        id: TECHDOCS_ROOT_ID,
        title: 'docs',
        subtitle: undefined,
        href: '/docs',
        visitCount: 2,
      },
    ]);
  });

  it('drops rows with a name but no kind, and keeps NaN counts as undefined', () => {
    expect(
      mapTechDocsToPopularContentItems([
        {
          site_name: 'broken',
          kind: '',
          namespace: 'default',
          name: 'missing-kind',
          count: 4,
          last_used: '2025-03-06T06:25:16.708Z',
        },
        {
          site_name: 'broken-empty-name',
          kind: 'component',
          namespace: 'default',
          name: '',
          count: 3,
          last_used: '2025-03-06T06:25:16.708Z',
        },
        {
          site_name: 'ok',
          kind: 'Component',
          namespace: 'Default',
          name: 'service',
          count: Number.NaN,
          last_used: '2025-03-06T06:25:16.708Z',
        },
      ]),
    ).toEqual([
      {
        id: 'component:default/service',
        title: 'ok',
        subtitle: 'service',
        href: '/docs/default/component/service',
        visitCount: undefined,
      },
    ]);
  });
});

describe('isTechDocsAccessible', () => {
  it('allows the TechDocs root and requires a catalog hit for entities', () => {
    expect(isTechDocsAccessible(TECHDOCS_ROOT_ID, parksMetadata)).toBe(true);
    expect(
      isTechDocsAccessible('component:default/nationalparks-py', parksMetadata),
    ).toBe(true);
    expect(
      isTechDocsAccessible('component:default/secret', parksMetadata),
    ).toBe(false);
    expect(isTechDocsAccessible('not a ref', parksMetadata)).toBe(false);
    expect(
      isTechDocsAccessible(
        'component:default/nationalparks-py',
        new Map([
          [
            'component:default/nationalparks-py',
            { title: 'Parks', kind: 'System' },
          ],
        ]),
      ),
    ).toBe(false);
  });
});

describe('applyTechDocsCatalogAccess', () => {
  it('keeps site_name titles, fills catalog titles for placeholders, and drops inaccessible entities', () => {
    expect(
      applyTechDocsCatalogAccess(
        [
          {
            id: 'component:default/nationalparks-py',
            title: 'nationalparks-doc',
            subtitle: 'nationalparks-py',
            href: '/docs/default/component/nationalparks-py',
            visitCount: 12,
          },
          {
            id: 'component:default/secret',
            title: 'secret',
            href: '/docs/default/component/secret',
            visitCount: 9,
          },
          {
            id: TECHDOCS_ROOT_ID,
            title: 'docs',
            href: '/docs',
            visitCount: 2,
          },
        ],
        parksMetadata,
      ),
    ).toEqual([
      {
        id: 'component:default/nationalparks-py',
        title: 'nationalparks-doc',
        subtitle: 'nationalparks-py',
        href: '/docs/default/component/nationalparks-py',
        visitCount: 12,
      },
      {
        id: TECHDOCS_ROOT_ID,
        title: 'docs',
        subtitle: undefined,
        href: '/docs',
        visitCount: 2,
      },
    ]);
  });

  it('uses the catalog title when site_name fell back to the entity name', () => {
    expect(
      applyTechDocsCatalogAccess(
        [
          {
            id: 'component:default/nationalparks-py',
            title: 'nationalparks-py',
            href: '/docs/default/component/nationalparks-py',
          },
        ],
        parksMetadata,
      ),
    ).toEqual([
      {
        id: 'component:default/nationalparks-py',
        title: 'National Parks',
        subtitle: 'nationalparks-py',
        href: '/docs/default/component/nationalparks-py',
      },
    ]);
  });

  it('keeps an admin title and href', () => {
    expect(
      applyTechDocsCatalogAccess(
        [
          {
            id: 'component:default/nationalparks-py',
            title: 'Pinned Parks Docs',
            href: '/custom/docs',
          },
        ],
        parksMetadata,
      ),
    ).toEqual([
      {
        id: 'component:default/nationalparks-py',
        title: 'Pinned Parks Docs',
        subtitle: 'nationalparks-py',
        href: '/custom/docs',
      },
    ]);
  });
});

describe('resolveVisibleTechDocs', () => {
  const config = {
    mode: 'hybrid',
    displayCount: 2,
    items: [
      { id: 'component:default/secret', title: 'Hidden pin' },
      { id: 'component:default/nationalparks-py', title: 'Pinned Parks' },
    ],
  } as PopularContentCardConfig;

  const metadata = new Map([
    [
      'component:default/nationalparks-py',
      { title: 'National Parks', kind: 'Component' },
    ],
    ['component:default/website', { title: 'Website', kind: 'Component' }],
  ]);

  it('drops inaccessible pins before they take a display slot', () => {
    expect(
      resolveVisibleTechDocs({
        config,
        ranked: [
          {
            id: 'component:default/website',
            title: 'website-docs',
            href: '/docs/default/component/website',
            visitCount: 4,
          },
          {
            id: 'component:default/nationalparks-py',
            title: 'nationalparks-doc',
            href: '/docs/default/component/nationalparks-py',
            visitCount: 8,
          },
        ],
        metadataByRef: metadata,
        catalogReady: true,
      }),
    ).toEqual([
      {
        id: 'component:default/nationalparks-py',
        title: 'Pinned Parks',
        subtitle: 'nationalparks-py',
        href: '/docs/default/component/nationalparks-py',
        visitCount: 8,
      },
      {
        id: 'component:default/website',
        title: 'website-docs',
        subtitle: 'website',
        href: '/docs/default/component/website',
        visitCount: 4,
      },
    ]);
  });

  it('returns nothing while catalog access is still loading', () => {
    expect(
      resolveVisibleTechDocs({
        config,
        ranked: [],
        metadataByRef: metadata,
        catalogReady: false,
      }),
    ).toEqual([]);
  });
});
