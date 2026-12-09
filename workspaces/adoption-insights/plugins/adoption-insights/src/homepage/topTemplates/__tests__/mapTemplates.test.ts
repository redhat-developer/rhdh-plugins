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
import { resolveVisibleTemplates } from '../TopTemplatesCard';
import {
  applyTemplateCatalogAccess,
  canonicalTemplateEntityRef,
  isTemplateAccessible,
  mapTemplatesToPopularContentItems,
  templateScaffolderPath,
} from '../mapTemplates';

const nodeMetadata = new Map([
  ['template:default/nodejs', { title: 'Node.js', kind: 'Template' }],
]);

describe('canonicalTemplateEntityRef', () => {
  it('canonicalizes kind and namespace and rejects non-templates', () => {
    expect(canonicalTemplateEntityRef('Template:Default/nodejs')).toBe(
      'template:default/nodejs',
    );
    expect(canonicalTemplateEntityRef('  template:default/nodejs  ')).toBe(
      'template:default/nodejs',
    );
    expect(
      canonicalTemplateEntityRef('component:default/website'),
    ).toBeUndefined();
    expect(canonicalTemplateEntityRef('not a ref')).toBeUndefined();
    expect(canonicalTemplateEntityRef('')).toBeUndefined();
  });
});

describe('templateScaffolderPath', () => {
  it('builds the scaffolder wizard path', () => {
    expect(templateScaffolderPath('template:default/nodejs')).toBe(
      '/create/templates/default/nodejs',
    );
    expect(templateScaffolderPath('template:team-a/golden-path')).toBe(
      '/create/templates/team-a/golden-path',
    );
    expect(templateScaffolderPath('nope')).toBeUndefined();
  });
});

describe('mapTemplatesToPopularContentItems', () => {
  it('maps entity refs to scaffolder links and execution counts', () => {
    expect(
      mapTemplatesToPopularContentItems([
        {
          entityref: 'template:default/nodejs',
          count: 12,
          trend_percentage: 0,
        },
        {
          entityref: 'Template:Default/python',
          count: 0,
          trend_percentage: null,
        },
      ]),
    ).toEqual([
      {
        id: 'template:default/nodejs',
        title: 'nodejs',
        subtitle: 'nodejs',
        href: '/create/templates/default/nodejs',
        visitCount: 12,
        trendPercentage: 0,
      },
      {
        id: 'template:default/python',
        title: 'python',
        subtitle: 'python',
        href: '/create/templates/default/python',
        visitCount: 0,
      },
    ]);
  });

  it('drops empty, unparseable, and non-template refs', () => {
    expect(
      mapTemplatesToPopularContentItems([
        { entityref: '', count: 4 },
        { entityref: 'not a ref', count: 3 },
        { entityref: 'component:default/website', count: 9 },
        { entityref: 'template:default/nodejs', count: Number.NaN },
      ]),
    ).toEqual([
      {
        id: 'template:default/nodejs',
        title: 'nodejs',
        subtitle: 'nodejs',
        href: '/create/templates/default/nodejs',
        visitCount: undefined,
      },
    ]);
  });
});

describe('isTemplateAccessible', () => {
  it('requires a catalog hit for a template kind', () => {
    expect(isTemplateAccessible('template:default/nodejs', nodeMetadata)).toBe(
      true,
    );
    expect(isTemplateAccessible('template:default/secret', nodeMetadata)).toBe(
      false,
    );
    expect(isTemplateAccessible('not a ref', nodeMetadata)).toBe(false);
    expect(
      isTemplateAccessible(
        'template:default/nodejs',
        new Map([
          ['template:default/nodejs', { title: 'Node', kind: 'Component' }],
        ]),
      ),
    ).toBe(false);
  });
});

describe('applyTemplateCatalogAccess', () => {
  it('uses the catalog title and template name, and drops templates the user cannot read', () => {
    expect(
      applyTemplateCatalogAccess(
        [
          {
            id: 'template:default/nodejs',
            title: 'nodejs',
            href: '/create/templates/default/nodejs',
            visitCount: 12,
          },
          {
            id: 'template:default/secret',
            title: 'secret',
            href: '/create/templates/default/secret',
            visitCount: 9,
          },
        ],
        nodeMetadata,
      ),
    ).toEqual([
      {
        id: 'template:default/nodejs',
        title: 'Node.js',
        subtitle: 'nodejs',
        href: '/create/templates/default/nodejs',
        visitCount: 12,
      },
    ]);
  });

  it('keeps an admin title and href', () => {
    expect(
      applyTemplateCatalogAccess(
        [
          {
            id: 'template:default/nodejs',
            title: 'Pinned Node',
            href: '/custom/node',
          },
        ],
        nodeMetadata,
      ),
    ).toEqual([
      {
        id: 'template:default/nodejs',
        title: 'Pinned Node',
        subtitle: 'nodejs',
        href: '/custom/node',
      },
    ]);
  });
});

describe('resolveVisibleTemplates', () => {
  const config = {
    mode: 'hybrid',
    displayCount: 2,
    items: [
      { id: 'template:default/secret', title: 'Hidden pin' },
      { id: 'template:default/nodejs', title: 'Pinned Node' },
    ],
  } as PopularContentCardConfig;

  const metadata = new Map([
    ['template:default/nodejs', { title: 'Node.js', kind: 'Template' }],
    ['template:default/go', { title: 'Go', kind: 'Template' }],
  ]);

  it('drops inaccessible pins before they take a display slot', () => {
    expect(
      resolveVisibleTemplates({
        config,
        ranked: [
          {
            id: 'template:default/go',
            title: 'go',
            href: '/create/templates/default/go',
            visitCount: 4,
          },
          {
            id: 'template:default/nodejs',
            title: 'nodejs',
            href: '/create/templates/default/nodejs',
            visitCount: 8,
          },
        ],
        metadataByRef: metadata,
        catalogReady: true,
      }),
    ).toEqual([
      {
        id: 'template:default/nodejs',
        title: 'Pinned Node',
        subtitle: 'nodejs',
        href: '/create/templates/default/nodejs',
        visitCount: 8,
      },
      {
        id: 'template:default/go',
        title: 'Go',
        subtitle: 'go',
        href: '/create/templates/default/go',
        visitCount: 4,
      },
    ]);
  });

  it('returns nothing while catalog access is still loading', () => {
    expect(
      resolveVisibleTemplates({
        config,
        ranked: [],
        metadataByRef: metadata,
        catalogReady: false,
      }),
    ).toEqual([]);
  });
});
