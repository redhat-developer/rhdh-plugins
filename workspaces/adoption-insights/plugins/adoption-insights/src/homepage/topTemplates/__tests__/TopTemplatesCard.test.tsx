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
import { TopTemplatesCard } from '../TopTemplatesCard';

jest.mock('@backstage/plugin-permission-react', () => ({
  usePermission: () => ({ loading: false, allowed: true }),
}));

jest.mock('../../../hooks/useTranslation', () => ({
  useTranslation: mockUseTranslation,
}));

const nodeEntity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Template',
  metadata: {
    name: 'nodejs',
    namespace: 'default',
    title: 'Node.js',
  },
};

describe('TopTemplatesCard', () => {
  const getTemplates = jest.fn(async () => ({
    data: [
      { entityref: 'template:default/nodejs', count: 12, trend_percentage: 0 },
      { entityref: 'template:default/secret', count: 9 },
      { entityref: 'not a ref', count: 3 },
    ],
  }));

  const getEntities = jest.fn(async () => ({
    items: [nodeEntity],
  }));

  const renderCard = (props?: Record<string, unknown>) =>
    renderInTestApp(
      <TestApiProvider
        apis={[
          [adoptionInsightsApiRef, { getTemplates }],
          [catalogApiRef, { getEntities }],
        ]}
      >
        <TopTemplatesCard {...props} />
      </TestApiProvider>,
    );

  beforeEach(() => {
    getTemplates.mockClear();
    getEntities.mockClear();
  });

  it('shows catalog-visible templates and links them to the scaffolder', async () => {
    await renderCard();

    await waitFor(() => {
      expect(screen.getByText('Node.js')).toBeInTheDocument();
    });

    expect(getTemplates).toHaveBeenCalledTimes(1);
    expect(getTemplates).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'top_templates',
        limit: 3,
      }),
    );
    expect(screen.queryByText('secret')).not.toBeInTheDocument();
    expect(screen.getByText('nodejs')).toBeInTheDocument();
    expect(screen.getByText('No change')).toBeInTheDocument();
    expect(screen.getByText('12 uses')).toBeInTheDocument();
    expect(screen.getByRole('row', { name: 'Node.js' })).toHaveAttribute(
      'data-href',
      '/create/templates/default/nodejs',
    );
  });

  it('does not call Adoption Insights in curated mode and hides inaccessible pins', async () => {
    await renderCard({
      mode: 'curated',
      items: [
        { id: 'template:default/nodejs', title: 'Pinned Node' },
        { id: 'template:default/secret', title: 'Hidden' },
      ],
    });

    await waitFor(() => {
      expect(screen.getByText('Pinned Node')).toBeInTheDocument();
    });

    expect(getTemplates).not.toHaveBeenCalled();
    expect(screen.queryByText('Hidden')).not.toBeInTheDocument();
    expect(screen.getByRole('row', { name: 'Pinned Node' })).toHaveAttribute(
      'data-href',
      '/create/templates/default/nodejs',
    );
  });

  it('shows the shared error state when the catalog lookup fails', async () => {
    getEntities.mockRejectedValueOnce(new Error('catalog down'));

    await renderCard();

    await waitFor(() => {
      expect(
        screen.getByText("Couldn't load template data"),
      ).toBeInTheDocument();
    });
    expect(screen.queryByText('Node.js')).not.toBeInTheDocument();
  });
});
