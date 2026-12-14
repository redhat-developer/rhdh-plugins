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
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import {
  catalogApiRef,
  EntityProvider,
  entityRouteRef,
} from '@backstage/plugin-catalog-react';
import {
  catalogGraphApiRef,
  catalogGraphRouteRef,
  EntityCatalogGraphCard,
} from '@backstage/plugin-catalog-graph';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import { fireEvent, screen } from '@testing-library/react';
import { useLocation } from 'react-router-dom';
import { catalogGraphApiFactory } from '../../apis';

function CurrentPath() {
  return <div data-testid="current-path">{useLocation().pathname}</div>;
}

const source: Entity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Location',
  metadata: { name: 'registry-source', namespace: 'default' },
  spec: {},
  relations: [{ type: 'sourceOf', targetRef: 'api:default/example-server' }],
};
const asset: Entity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'API',
  metadata: { name: 'example-server', namespace: 'default' },
  spec: {
    type: 'mcp-server',
    lifecycle: 'production',
    owner: 'team',
    definition: '{}',
  },
  relations: [
    { type: 'sourcedFrom', targetRef: 'location:default/registry-source' },
  ],
};

describe('development catalog source graph', () => {
  const originalGetBBox = Object.getOwnPropertyDescriptor(
    SVGElement.prototype,
    'getBBox',
  );
  beforeAll(() =>
    Object.defineProperty(SVGElement.prototype, 'getBBox', {
      configurable: true,
      value: () => ({ x: 0, y: 0, width: 160, height: 20 }),
    }),
  );
  afterAll(() => {
    if (originalGetBBox)
      Object.defineProperty(SVGElement.prototype, 'getBBox', originalGetBBox);
    else delete (SVGElement.prototype as Partial<SVGGraphicsElement>).getBBox;
  });

  it.each([
    {
      root: asset,
      target: 'registry-source',
      path: '/catalog/default/location/registry-source',
    },
    {
      root: source,
      target: 'example-server',
      path: '/catalog/default/api/example-server',
    },
  ])(
    'shows and navigates source links from $root.kind',
    async ({ root, target, path }) => {
      const entities = new Map(
        [source, asset].map(e => [stringifyEntityRef(e), e]),
      );
      const catalog = {
        getEntitiesByRefs: jest.fn(
          async ({ entityRefs }: { entityRefs: string[] }) => ({
            items: entityRefs.map(ref => entities.get(ref)),
          }),
        ),
      };
      const graph = catalogGraphApiFactory.factory({});
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [catalogApiRef, catalog],
            [catalogGraphApiRef, graph],
          ]}
        >
          <EntityProvider entity={root}>
            <EntityCatalogGraphCard height={300} zoom="disabled" />
          </EntityProvider>
          <CurrentPath />
        </TestApiProvider>,
        {
          mountedRoutes: {
            '/catalog/:namespace/:kind/:name': entityRouteRef,
            '/catalog-graph': catalogGraphRouteRef,
          },
        },
      );
      const targetNode = await screen.findByText(new RegExp(target), {
        selector: 'text',
      });
      fireEvent.click(targetNode);
      expect(await screen.findByTestId('current-path')).toHaveTextContent(path);
    },
  );
});
