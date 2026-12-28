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

import { Fragment, type ReactElement } from 'react';
import { screen, waitFor } from '@testing-library/react';
import {
  createExtensionTester,
  renderInTestApp,
} from '@backstage/frontend-test-utils';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import { EntityContentLayoutBlueprint } from '@backstage/plugin-catalog-react/alpha';
import { EntityAlertBlueprint } from '@red-hat-developer-hub/backstage-plugin-app-react';

import { resetRegisteredEntityAlertsForTests } from './entityAlertRegistry';
import { entityOverviewLayoutExtension } from './entityOverviewLayoutExtension';

jest.mock('./entityOverviewLayout', () => ({
  EntityOverviewLayout: ({
    cards,
    alerts = [],
  }: {
    cards: Array<{ element: ReactElement }>;
    alerts?: Array<{ element: ReactElement }>;
  }) => (
    <div data-testid="rhdh-overview-layout">
      <div data-testid="alerts">
        {alerts.map((alert, index) => (
          <Fragment key={alert.element.key ?? index}>{alert.element}</Fragment>
        ))}
      </div>
      <div data-testid="cards">
        {cards.map((card, index) => (
          <Fragment key={card.element.key ?? index}>{card.element}</Fragment>
        ))}
      </div>
    </div>
  ),
}));

const componentEntity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: { name: 'demo' },
};

describe('entityOverviewLayoutExtension', () => {
  afterEach(() => {
    resetRegisteredEntityAlertsForTests();
  });

  it('declares an alerts input on the RHDH overview layout', () => {
    const spec = JSON.parse(JSON.stringify(entityOverviewLayoutExtension));

    expect(spec).toMatchObject({
      kind: 'entity-content-layout',
      name: 'rhdh',
      attachTo: { id: 'entity-content:catalog/overview', input: 'layouts' },
    });
    expect(Object.keys(spec.inputs ?? {})).toEqual(
      expect.arrayContaining(['alerts']),
    );
  });

  it('passes EntityAlertBlueprint contributions into EntityOverviewLayout', async () => {
    const scorecardAlert = EntityAlertBlueprint.make({
      name: 'failing-metrics',
      params: {
        loader: async () => (
          <div data-testid="scorecard-alert">Scorecard metrics failing</div>
        ),
      },
    });

    const tester = createExtensionTester(
      Object.assign({ namespace: 'catalog' }, entityOverviewLayoutExtension),
    ).add(scorecardAlert);

    const Layout = tester.get(EntityContentLayoutBlueprint.dataRefs.component);

    await renderInTestApp(
      <EntityProvider entity={componentEntity as any}>
        <Layout
          cards={[
            {
              type: 'info',
              element: <div>About card</div>,
            },
          ]}
        />
      </EntityProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('scorecard-alert')).toHaveTextContent(
        'Scorecard metrics failing',
      );
    });
    expect(screen.getByTestId('rhdh-overview-layout')).toBeInTheDocument();
    expect(screen.getByTestId('alerts')).toContainElement(
      screen.getByTestId('scorecard-alert'),
    );
    expect(screen.getByText('About card')).toBeInTheDocument();
  });
});
