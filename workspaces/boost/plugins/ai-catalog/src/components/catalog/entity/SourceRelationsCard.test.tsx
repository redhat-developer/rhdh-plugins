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
import {
  EntityProvider,
  entityRouteRef,
} from '@backstage/plugin-catalog-react';
import { renderInTestApp } from '@backstage/frontend-test-utils';
import { screen } from '@testing-library/react';
import { SourceRelationsCard } from './SourceRelationsCard';

function renderCard(entity: Entity) {
  return renderInTestApp(
    <EntityProvider entity={entity}>
      <SourceRelationsCard />
    </EntityProvider>,
    {
      mountedRoutes: { '/catalog/:namespace/:kind/:name': entityRouteRef },
    },
  );
}
const asset: Entity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'AiResource',
  metadata: { name: 'agent' },
  relations: [
    { type: 'sourcedFrom', targetRef: 'location:sources/registry' },
    { type: 'ownedBy', targetRef: 'group:default/team' },
  ],
};
describe('SourceRelationsCard', () => {
  it('links an asset to its source Location using the registered catalog route', async () => {
    await renderCard(asset);
    expect(screen.getByText('Source')).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      '/catalog/sources/location/registry',
    );
  });
  it('links a source Location to each imported asset, without duplicate links', async () => {
    await renderCard({
      ...asset,
      kind: 'Location',
      relations: [
        { type: 'sourceOf', targetRef: 'airesource:default/agent' },
        { type: 'sourceOf', targetRef: 'aimodelserverapi:default/server' },
        { type: 'sourceOf', targetRef: 'airesource:default/agent' },
      ],
    });
    expect(screen.getByText('Assets from this source')).toBeInTheDocument();
    expect(
      screen
        .getAllByRole('link')
        .map(a => a.getAttribute('href'))
        .sort(),
    ).toEqual([
      '/catalog/default/aimodelserverapi/server',
      '/catalog/default/airesource/agent',
    ]);
  });
  it('omits the card for an unrelated entity', async () => {
    const { container } = await renderCard({ ...asset, relations: [] });
    expect(container).not.toHaveTextContent('Source');
    expect(screen.queryByRole('link')).toBeNull();
  });
});
