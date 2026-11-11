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

import { Fragment } from 'react';
import { screen, waitFor } from '@testing-library/react';
import {
  createExtensionTester,
  renderInTestApp,
} from '@backstage/frontend-test-utils';
import { EntityProvider } from '@backstage/plugin-catalog-react';
import {
  EntityCardBlueprint,
  EntityContentLayoutBlueprint,
} from '@backstage/plugin-catalog-react/alpha';
import { EntityAlertBlueprint } from '@red-hat-developer-hub/backstage-plugin-app-react';

import { entityOverviewContentExtension } from './entityOverviewContentExtension';
import type { EntityOverviewLayoutProps } from './entityOverviewLayout';

const componentEntity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: { name: 'demo' },
};

describe('entityOverviewContentExtension', () => {
  it('replaces stock overview and declares an alerts input', () => {
    const spec = JSON.parse(JSON.stringify(entityOverviewContentExtension));

    expect(spec).toMatchObject({
      kind: 'entity-content',
      name: 'overview',
    });
    expect(Object.keys(spec.inputs ?? {})).toEqual(
      expect.arrayContaining(['layouts', 'cards', 'alerts']),
    );
  });

  it('passes EntityAlertBlueprint contributions to the overview layout', async () => {
    const customLayout = EntityContentLayoutBlueprint.make({
      name: 'custom-layout',
      params: {
        loader: async () => (props: EntityOverviewLayoutProps) =>
          (
            <div>
              <div data-testid="alerts">
                {props.alerts?.map((alert, index) => (
                  <Fragment key={alert.element.key ?? index}>
                    {alert.element}
                  </Fragment>
                ))}
              </div>
              <div data-testid="cards">
                {props.cards.map((card, index) => (
                  <Fragment key={card.element.key ?? index}>
                    {card.element}
                  </Fragment>
                ))}
              </div>
            </div>
          ),
      },
    });

    const aboutCard = EntityCardBlueprint.make({
      name: 'about',
      params: {
        type: 'info',
        loader: async () => <div>About card</div>,
      },
    });

    // Mirrors scorecard's entity-alert:scorecard/failing-metrics contribution.
    const scorecardAlert = EntityAlertBlueprint.make({
      name: 'failing-metrics',
      params: {
        loader: async () => (
          <div data-testid="scorecard-alert">Scorecard metrics failing</div>
        ),
      },
    });

    const tester = createExtensionTester(
      Object.assign({ namespace: 'catalog' }, entityOverviewContentExtension),
    )
      .add(customLayout)
      .add(aboutCard)
      .add(scorecardAlert);

    await renderInTestApp(
      <EntityProvider entity={componentEntity as any}>
        {tester.reactElement()}
      </EntityProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('scorecard-alert')).toHaveTextContent(
        'Scorecard metrics failing',
      );
    });
    expect(screen.getByTestId('alerts')).toContainElement(
      screen.getByTestId('scorecard-alert'),
    );
    expect(screen.getByText('About card')).toBeInTheDocument();
  });
});
