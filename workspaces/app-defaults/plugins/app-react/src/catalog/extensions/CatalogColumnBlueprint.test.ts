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

import { createExtensionTester } from '@backstage/frontend-test-utils';
import type { EntityListContextProps } from '@backstage/plugin-catalog-react';
import { CatalogTable } from '@backstage/plugin-catalog';

import { CatalogColumnBlueprint } from './CatalogColumnBlueprint';
import { catalogColumnDataRef } from './catalogColumnDataRef';

describe('CatalogColumnBlueprint', () => {
  it('attaches to page:catalog columns input', () => {
    const extension = CatalogColumnBlueprint.make({
      name: 'name',
      params: {
        column: CatalogTable.columns.createNameColumn(),
      },
    });
    const spec = JSON.parse(JSON.stringify(extension));

    expect(spec.kind).toBe('catalog-column');
    expect(spec.name).toBe('name');
    expect(spec.attachTo).toEqual({
      id: 'page:catalog',
      input: 'columns',
    });
  });

  it('yields a contribution that builds a static column', () => {
    const contribution = createExtensionTester(
      CatalogColumnBlueprint.make({
        name: 'owner',
        params: {
          column: CatalogTable.columns.createOwnerColumn(),
        },
      }),
    ).get(catalogColumnDataRef);

    expect(contribution.id).toContain('owner');
    const columns = contribution.getColumns({
      entities: [],
      filters: {},
    } as unknown as EntityListContextProps);
    expect(columns).toHaveLength(1);
  });

  it('builds a field-path column from params', () => {
    const contribution = createExtensionTester(
      CatalogColumnBlueprint.make({
        name: 'security-tier',
        params: {
          title: 'Security Tier',
          field: "metadata.annotations['example.com/security-tier']",
        },
      }),
    ).get(catalogColumnDataRef);

    const [column] = contribution.getColumns({
      entities: [],
      filters: {},
    } as unknown as EntityListContextProps);
    expect(column.title).toBe('Security Tier');
  });

  it('applies config width and title overrides', () => {
    const contribution = createExtensionTester(
      CatalogColumnBlueprint.make({
        name: 'description',
        params: {
          column: CatalogTable.columns.createMetadataDescriptionColumn(),
        },
      }),
      {
        config: {
          title: 'Summary',
          width: '40%',
          sortable: false,
        },
      },
    ).get(catalogColumnDataRef);

    const [column] = contribution.getColumns({
      entities: [],
      filters: {},
    } as unknown as EntityListContextProps);
    expect(column.title).toBe('Summary');
    expect(column.width).toBe('40%');
    expect(column.sorting).toBe(false);
  });

  it('treats a bare number width as a percentage', () => {
    const contribution = createExtensionTester(
      CatalogColumnBlueprint.make({
        name: 'description',
        params: {
          column: CatalogTable.columns.createMetadataDescriptionColumn(),
        },
      }),
      {
        config: {
          width: 25,
        },
      },
    ).get(catalogColumnDataRef);

    const [column] = contribution.getColumns({
      entities: [],
      filters: {},
    } as unknown as EntityListContextProps);
    expect(column.width).toBe('25%');
  });

  it('omits a kind-scoped field column when the list kind cannot match', () => {
    const contribution = createExtensionTester(
      CatalogColumnBlueprint.make({
        name: 'security-tier',
        params: {
          title: 'Security Tier',
          field: "metadata.annotations['example.com/security-tier']",
          kind: 'Component',
        },
      }),
    ).get(catalogColumnDataRef);

    expect(
      contribution.getColumns({
        entities: [],
        filters: { kind: { value: 'api' } },
      } as unknown as EntityListContextProps),
    ).toEqual([]);

    const [column] = contribution.getColumns({
      entities: [],
      filters: { kind: { value: 'component' } },
    } as unknown as EntityListContextProps);
    expect(column.title).toBe('Security Tier');
  });
});
