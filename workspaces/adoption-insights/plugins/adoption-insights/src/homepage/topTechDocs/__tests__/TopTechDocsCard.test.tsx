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
import { TopTechDocsCard } from '../TopTechDocsCard';

jest.mock('@backstage/plugin-permission-react', () => ({
  usePermission: () => ({ loading: false, allowed: true }),
}));

jest.mock('../../../hooks/useTranslation', () => ({
  useTranslation: mockUseTranslation,
}));

const parksEntity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: {
    name: 'nationalparks-py',
    namespace: 'default',
    title: 'National Parks',
  },
};

const websiteEntity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: {
    name: 'website',
    namespace: 'default',
    title: 'Website',
  },
};

describe('TopTechDocsCard', () => {
  const getTechdocs = jest.fn(async () => ({
    data: [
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
        site_name: 'secret-docs',
        kind: 'component',
        namespace: 'default',
        name: 'secret',
        count: 9,
        last_used: '2025-03-17T20:22:09.000Z',
        trend_percentage: 5,
      },
      {
        site_name: '',
        kind: '',
        namespace: '',
        name: '',
        count: 2,
        last_used: '2025-03-06T06:25:16.708Z',
        trend_percentage: 0,
      },
    ],
  }));

  const getEntities = jest.fn(async () => ({
    items: [parksEntity, websiteEntity],
  }));

  const renderCard = (props?: Record<string, unknown>) =>
    renderInTestApp(
      <TestApiProvider
        apis={[
          [adoptionInsightsApiRef, { getTechdocs }],
          [catalogApiRef, { getEntities }],
        ]}
      >
        <TopTechDocsCard {...props} />
      </TestApiProvider>,
    );

  beforeEach(() => {
    getTechdocs.mockClear();
    getEntities.mockClear();
  });

  it('shows catalog-visible TechDocs and links them to the docs reader', async () => {
    await renderCard();

    await waitFor(() => {
      expect(screen.getByText('nationalparks-doc')).toBeInTheDocument();
    });

    expect(getTechdocs).toHaveBeenCalledTimes(1);
    expect(getTechdocs).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'top_techdocs',
        limit: 3,
      }),
    );
    expect(screen.queryByText('secret-docs')).not.toBeInTheDocument();
    expect(screen.getByText('nationalparks-py')).toBeInTheDocument();
    expect(screen.getByText('docs')).toBeInTheDocument();
    expect(screen.getByText('15%')).toBeInTheDocument();
    expect(screen.getByText('No change')).toBeInTheDocument();
    expect(screen.getByText('12 views')).toBeInTheDocument();
    expect(
      screen.getByRole('row', { name: 'nationalparks-doc' }),
    ).toHaveAttribute('data-href', '/docs/default/component/nationalparks-py');
    expect(screen.getByRole('row', { name: 'docs' })).toHaveAttribute(
      'data-href',
      '/docs',
    );
  });

  it('does not call Adoption Insights in curated mode and hides inaccessible pins', async () => {
    await renderCard({
      mode: 'curated',
      items: [
        {
          id: 'component:default/nationalparks-py',
          title: 'Pinned Parks',
        },
        { id: 'component:default/secret', title: 'Hidden' },
      ],
    });

    await waitFor(() => {
      expect(screen.getByText('Pinned Parks')).toBeInTheDocument();
    });

    expect(getTechdocs).not.toHaveBeenCalled();
    expect(screen.queryByText('Hidden')).not.toBeInTheDocument();
    expect(screen.getByRole('row', { name: 'Pinned Parks' })).toHaveAttribute(
      'data-href',
      '/docs/default/component/nationalparks-py',
    );
  });

  it('shows the shared error state when the catalog lookup fails', async () => {
    getEntities.mockRejectedValueOnce(new Error('catalog down'));

    await renderCard();

    await waitFor(() => {
      expect(
        screen.getByText("Couldn't load TechDocs data"),
      ).toBeInTheDocument();
    });
    expect(screen.queryByText('nationalparks-doc')).not.toBeInTheDocument();
  });

  it('shows accessible pins first in hybrid mode, then ranked TechDocs', async () => {
    getTechdocs.mockResolvedValueOnce({
      data: [
        {
          site_name: 'secret-docs',
          kind: 'component',
          namespace: 'default',
          name: 'secret',
          count: 20,
          last_used: '2025-03-17T20:22:09.000Z',
          trend_percentage: 5,
        },
        {
          site_name: 'website-docs',
          kind: 'component',
          namespace: 'default',
          name: 'website',
          count: 9,
          last_used: '2025-03-17T20:22:09.000Z',
          trend_percentage: 0,
        },
        {
          site_name: 'nationalparks-doc',
          kind: 'component',
          namespace: 'default',
          name: 'nationalparks-py',
          count: 4,
          last_used: '2025-03-17T20:22:09.000Z',
          trend_percentage: 15,
        },
      ],
    });

    await renderCard({
      mode: 'hybrid',
      displayCount: 2,
      items: [
        {
          id: 'component:default/nationalparks-py',
          title: 'Pinned Parks',
        },
      ],
    });

    await waitFor(() => {
      expect(screen.getByText('Pinned Parks')).toBeInTheDocument();
    });

    expect(getTechdocs).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'top_techdocs',
        limit: 2,
      }),
    );
    expect(screen.getByText('website-docs')).toBeInTheDocument();
    expect(screen.queryByText('secret-docs')).not.toBeInTheDocument();
    expect(
      screen.getAllByRole('row').map(row => row.getAttribute('data-href')),
    ).toEqual([
      '/docs/default/component/nationalparks-py',
      '/docs/default/component/website',
    ]);
  });
});
