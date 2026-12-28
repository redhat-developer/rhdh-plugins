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
import { renderHook, waitFor } from '@testing-library/react';
import { EntityProvider } from '@backstage/plugin-catalog-react';

import { EntityAlert } from '@red-hat-developer-hub/backstage-plugin-app-react';

import {
  resetRegisteredEntityAlertsForTests,
  setRegisteredEntityAlerts,
} from './entityAlertRegistry';
import { useEntityAlertTabAttentions } from './useEntityAlertTabAttentions';

const componentEntity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: { name: 'demo' },
};

describe('useEntityAlertTabAttentions', () => {
  beforeEach(() => {
    resetRegisteredEntityAlertsForTests();
  });

  it('returns empty map when disabled', async () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <EntityProvider entity={componentEntity as any}>
        {children}
      </EntityProvider>
    );

    const { result } = renderHook(
      () => useEntityAlertTabAttentions({ enabled: false }),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current?.size).toBe(0);
    });
  });

  it('maps routePath to severity from EntityAlert loaders', async () => {
    setRegisteredEntityAlerts([
      {
        routePath: '/scorecard',
        tabCue: true,
        filter: () => true,
        loader: async () =>
          createElement(EntityAlert, {
            plugin: 'Scorecard',
            type: 'critical',
            title: 'x',
          }),
      },
      {
        routePath: '/scorecard',
        tabCue: true,
        filter: () => true,
        loader: async () =>
          createElement(EntityAlert, {
            plugin: 'Scorecard',
            type: 'warning',
            title: 'y',
          }),
      },
    ]);

    const wrapper = ({ children }: { children: ReactNode }) => (
      <EntityProvider entity={componentEntity as any}>
        {children}
      </EntityProvider>
    );

    const { result } = renderHook(
      () => useEntityAlertTabAttentions({ enabled: true }),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current?.get('/scorecard')).toBe('critical');
    });
  });

  it('skips alerts with tabCue false', async () => {
    setRegisteredEntityAlerts([
      {
        routePath: '/scorecard',
        tabCue: false,
        filter: () => true,
        loader: async () =>
          createElement(EntityAlert, {
            plugin: 'Scorecard',
            type: 'critical',
            title: 'x',
          }),
      },
    ]);

    const wrapper = ({ children }: { children: ReactNode }) => (
      <EntityProvider entity={componentEntity as any}>
        {children}
      </EntityProvider>
    );

    const { result } = renderHook(
      () => useEntityAlertTabAttentions({ enabled: true }),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current?.has('/scorecard')).toBe(false);
    });
  });

  it('skips loaders that return null', async () => {
    setRegisteredEntityAlerts([
      {
        routePath: '/kubernetes',
        tabCue: true,
        filter: () => true,
        loader: async () => null,
      },
    ]);

    const wrapper = ({ children }: { children: ReactNode }) => (
      <EntityProvider entity={componentEntity as any}>
        {children}
      </EntityProvider>
    );

    const { result } = renderHook(
      () => useEntityAlertTabAttentions({ enabled: true }),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current?.has('/kubernetes')).toBe(false);
    });
  });
});
