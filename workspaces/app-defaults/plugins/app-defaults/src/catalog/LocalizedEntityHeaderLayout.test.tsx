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

import { createElement, type ReactNode } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import { EntityProvider } from '@backstage/plugin-catalog-react';

import { LocalizedEntityHeaderLayout } from './LocalizedEntityHeaderLayout';
import {
  resetRegisteredEntityAlertsForTests,
  setRegisteredEntityAlerts,
} from './entityAlertRegistry';

const componentEntity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: { name: 'demo' },
};

// Known translations used by the mocked `t`. Individual tab titles live under
// `catalog.entityTabs.*`, group titles under `catalog.entityTabGroups.*`.
const messages: Record<string, string> = {
  'catalog.entityTabs.Overview': 'Übersicht',
  'catalog.entityTabs.Docs': 'Dokumentation',
  'catalog.entityTabGroups.Deployment': 'Bereitstellung',
  'catalog.entityTabs.Mend_io': 'Mend',
};

jest.mock('@backstage/core-plugin-api/alpha', () => ({
  ...jest.requireActual('@backstage/core-plugin-api/alpha'),
  useTranslationRef: () => ({
    t: (key: string, options: { defaultValue: string }) =>
      messages[key] ?? options.defaultValue,
  }),
}));

jest.mock('@red-hat-developer-hub/backstage-plugin-app-react', () => ({
  appReactTranslationRef: { id: 'plugin.app-react' },
  extractEntityAlertSeverity: (element: { props?: { type?: string } } | null) =>
    element?.props?.type,
  mergeEntityAlertSeverity: (
    current: 'critical' | 'warning' | 'info' | undefined,
    next: 'critical' | 'warning' | 'info',
  ) => {
    const rank = { critical: 3, warning: 2, info: 1 };
    if (!current) {
      return next;
    }
    return rank[next] > rank[current] ? next : current;
  },
  EntityAlertTabAttentionLabel: ({
    label,
    attentionType,
  }: {
    label: ReactNode;
    attentionType?: string;
  }) => (
    <>
      {label}
      {attentionType ? (
        <span data-testid={`entity-tab-attention-${attentionType}`} />
      ) : null}
    </>
  ),
}));

jest.mock('@red-hat-developer-hub/backstage-plugin-app-react/alpha', () => ({
  EntityHeaderBui: (props: any) => (
    <div data-testid="entity-header-bui" data-active={props.activeTabId}>
      {props.tabs.map((tab: any) => (
        <div key={tab.id} data-testid={`tab-${tab.id}`}>
          <span data-testid="tab-label">{tab.label}</span>
          {tab.items?.map((item: any) => (
            <span key={item.id} data-testid="item-label">
              {item.label}
            </span>
          ))}
        </div>
      ))}
    </div>
  ),
}));

const renderLayout = async (
  tabs: any[],
  options?: { activeTabId?: string; tabAttentionFromAlerts?: boolean },
) => {
  const view = render(
    <EntityProvider entity={componentEntity as any}>
      <LocalizedEntityHeaderLayout
        {...({
          tabs,
          activeTabId: options?.activeTabId,
          tabAttentionFromAlerts: options?.tabAttentionFromAlerts,
        } as any)}
      />
    </EntityProvider>,
  );
  await waitFor(() => {
    expect(screen.getByTestId('entity-header-bui')).toBeInTheDocument();
  });
  return view;
};

describe('LocalizedEntityHeaderLayout', () => {
  beforeEach(() => {
    resetRegisteredEntityAlertsForTests();
  });

  it('localizes a known individual tab title', async () => {
    await renderLayout([
      { id: 'overview', label: 'Overview', href: 'overview' },
    ]);

    expect(screen.getByTestId('tab-overview')).toHaveTextContent('Übersicht');
  });

  it('falls back to the group namespace when the tab namespace has no match', async () => {
    await renderLayout([
      { id: 'deployment', label: 'Deployment', href: 'deploy' },
    ]);

    expect(screen.getByTestId('tab-deployment')).toHaveTextContent(
      'Bereitstellung',
    );
  });

  it('falls back to the original label when no translation exists', async () => {
    await renderLayout([{ id: 'custom', label: 'My Plugin', href: 'custom' }]);

    expect(screen.getByTestId('tab-custom')).toHaveTextContent('My Plugin');
  });

  it('translates group labels and their nested item labels', async () => {
    await renderLayout([
      {
        id: 'group',
        label: 'Deployment',
        items: [
          { id: 'docs', label: 'Docs', href: 'docs' },
          { id: 'unknown', label: 'Custom Item', href: 'unknown' },
        ],
      },
    ]);

    const group = screen.getByTestId('tab-group');
    expect(within(group).getByTestId('tab-label')).toHaveTextContent(
      'Bereitstellung',
    );
    const items = within(group)
      .getAllByTestId('item-label')
      .map(node => node.textContent);
    expect(items).toEqual(['Dokumentation', 'Custom Item']);
  });

  it('replaces dots in the label so dotted titles stay a single key', async () => {
    await renderLayout([{ id: 'mend', label: 'Mend.io', href: 'mend' }]);

    expect(screen.getByTestId('tab-mend')).toHaveTextContent('Mend');
  });

  it('passes other props through to EntityHeaderBui', async () => {
    await renderLayout(
      [{ id: 'overview', label: 'Overview', href: 'overview' }],
      {
        activeTabId: 'overview',
      },
    );

    expect(screen.getByTestId('entity-header-bui')).toHaveAttribute(
      'data-active',
      'overview',
    );
  });

  it('shows a severity icon on the matching tab', async () => {
    setRegisteredEntityAlerts([
      {
        routePath: '/scorecard',
        tabCue: true,
        filter: () => true,
        loader: async () => createElement('div', { type: 'critical' }),
      },
    ]);

    await renderLayout([
      { id: '/scorecard', label: 'Scorecard', href: 'scorecard' },
    ]);

    await waitFor(() => {
      expect(
        screen.getByTestId('entity-tab-attention-critical'),
      ).toBeInTheDocument();
    });
  });

  it('puts the highest child severity on a grouped tab label', async () => {
    setRegisteredEntityAlerts([
      {
        routePath: '/kubernetes',
        tabCue: true,
        filter: () => true,
        loader: async () => createElement('div', { type: 'info' }),
      },
      {
        routePath: '/topology',
        tabCue: true,
        filter: () => true,
        loader: async () => createElement('div', { type: 'warning' }),
      },
    ]);

    await renderLayout([
      {
        id: 'deployment',
        label: 'Deployment',
        items: [
          { id: '/kubernetes', label: 'Kubernetes', href: 'kubernetes' },
          { id: '/topology', label: 'Topology', href: 'topology' },
        ],
      },
    ]);

    await waitFor(() => {
      expect(
        within(screen.getByTestId('tab-label')).getByTestId(
          'entity-tab-attention-warning',
        ),
      ).toBeInTheDocument();
    });
  });

  it('does not show alert-derived icons when tabAttentionFromAlerts is false', async () => {
    setRegisteredEntityAlerts([
      {
        routePath: '/scorecard',
        tabCue: true,
        filter: () => true,
        loader: async () => createElement('div', { type: 'critical' }),
      },
    ]);

    await renderLayout(
      [{ id: '/scorecard', label: 'Scorecard', href: 'scorecard' }],
      { tabAttentionFromAlerts: false },
    );

    await waitFor(() => {
      expect(screen.getByTestId('tab-/scorecard')).toHaveTextContent(
        'Scorecard',
      );
    });
    expect(
      screen.queryByTestId('entity-tab-attention-critical'),
    ).not.toBeInTheDocument();
  });
});
