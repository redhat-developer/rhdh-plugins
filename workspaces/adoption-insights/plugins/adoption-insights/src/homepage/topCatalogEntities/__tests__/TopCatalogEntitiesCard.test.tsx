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

import { screen, waitFor } from '@testing-library/react';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';

import { adoptionInsightsApiRef } from '../../../api';
import { mockUseTranslation } from '../../../test-utils/mockTranslations';
import { TopCatalogEntitiesCard } from '../TopCatalogEntitiesCard';

jest.mock('@backstage/plugin-permission-react', () => ({
  usePermission: () => ({ loading: false, allowed: true }),
}));

jest.mock('../../../hooks/useTranslation', () => ({
  useTranslation: mockUseTranslation,
}));

const artistEntity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: {
    name: 'artist-lookup',
    namespace: 'team-a',
    title: 'Artist Lookup',
  },
};

describe('TopCatalogEntitiesCard', () => {
  const getCatalogEntities = jest.fn(async () => ({
    data: [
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
        name: 'secret',
        namespace: 'team-c',
        last_used: '2025-06-04T10:00:00Z',
        count: 9,
      },
      {
        plugin_id: 'catalog',
        kind: '',
        name: 'broken',
        namespace: 'default',
        last_used: '',
        count: 3,
      },
    ],
  }));

  const getEntities = jest.fn(async () => ({
    items: [artistEntity],
  }));

  const renderCard = (props?: Record<string, unknown>) =>
    renderInTestApp(
      <TestApiProvider
        apis={[
          [adoptionInsightsApiRef, { getCatalogEntities }],
          [catalogApiRef, { getEntities }],
        ]}
      >
        <TopCatalogEntitiesCard {...props} />
      </TestApiProvider>,
    );

  beforeEach(() => {
    getCatalogEntities.mockClear();
    getEntities.mockClear();
  });

  it('shows catalog-visible entities and links them to the entity page', async () => {
    await renderCard();

    await waitFor(() => {
      expect(screen.getByText('Artist Lookup')).toBeInTheDocument();
    });

    expect(getCatalogEntities).toHaveBeenCalledTimes(1);
    expect(getCatalogEntities).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'top_catalog_entities',
        limit: 3,
      }),
    );
    expect(screen.queryByText('secret')).not.toBeInTheDocument();
    expect(screen.getByText('Component · team-a')).toBeInTheDocument();
    expect(screen.getByText('15%')).toBeInTheDocument();
    expect(screen.getByText('892 views')).toBeInTheDocument();
    expect(screen.getByRole('row', { name: 'Artist Lookup' })).toHaveAttribute(
      'data-href',
      '/catalog/team-a/component/artist-lookup',
    );
  });

  it('does not call Adoption Insights in curated mode and hides inaccessible pins', async () => {
    await renderCard({
      mode: 'curated',
      items: [
        { id: 'component:team-a/artist-lookup', title: 'Pinned artist' },
        { id: 'api:team-c/secret', title: 'Hidden' },
      ],
    });

    await waitFor(() => {
      expect(screen.getByText('Pinned artist')).toBeInTheDocument();
    });

    expect(getCatalogEntities).not.toHaveBeenCalled();
    expect(screen.queryByText('Hidden')).not.toBeInTheDocument();
    expect(screen.getByRole('row', { name: 'Pinned artist' })).toHaveAttribute(
      'data-href',
      '/catalog/team-a/component/artist-lookup',
    );
  });

  it('shows the shared error state when the catalog lookup fails', async () => {
    getEntities.mockRejectedValueOnce(new Error('catalog down'));

    await renderCard();

    await waitFor(() => {
      expect(
        screen.getByText("Couldn't load catalog entity data"),
      ).toBeInTheDocument();
    });
    expect(screen.queryByText('Artist Lookup')).not.toBeInTheDocument();
  });
});
