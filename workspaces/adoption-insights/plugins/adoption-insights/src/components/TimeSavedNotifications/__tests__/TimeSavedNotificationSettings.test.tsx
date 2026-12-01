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
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { TestApiProvider } from '@backstage/test-utils';
import type { NotificationFrequency } from '@red-hat-developer-hub/backstage-plugin-adoption-insights-common';

import { adoptionInsightsApiRef } from '../../../api';
import { mockUseTranslation } from '../../../test-utils/mockTranslations';
import { TimeSavedNotificationSettings } from '../TimeSavedNotificationSettings';

jest.mock('../../../hooks/useTranslation', () => ({
  useTranslation: mockUseTranslation,
}));

function createMockApi(
  frequency: NotificationFrequency = 'off',
  updateError?: Error,
) {
  return {
    getNotificationPreference: jest.fn(async () => ({ frequency })),
    updateNotificationPreference: jest.fn(async () => {
      if (updateError) {
        throw updateError;
      }
    }),
  };
}

const renderSettings = (api: ReturnType<typeof createMockApi>) =>
  render(
    <TestApiProvider apis={[[adoptionInsightsApiRef, api as any]]}>
      <ThemeProvider theme={createTheme()}>
        <TimeSavedNotificationSettings />
      </ThemeProvider>
    </TestApiProvider>,
  );

describe('TimeSavedNotificationSettings', () => {
  it('renders radio buttons for all frequency options', async () => {
    const api = createMockApi('off');
    renderSettings(api);

    await waitFor(() =>
      expect(screen.getByRole('radio', { name: /Daily/i })).toBeInTheDocument(),
    );

    expect(screen.getByRole('radio', { name: /Weekly/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Monthly/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Never/i })).toBeInTheDocument();
  });

  it('loads and displays current preference', async () => {
    const api = createMockApi('daily');
    renderSettings(api);

    await waitFor(() =>
      expect(api.getNotificationPreference).toHaveBeenCalled(),
    );

    const dailyRadio = screen.getByRole('radio', {
      name: /Daily/i,
    }) as HTMLInputElement;
    expect(dailyRadio.checked).toBe(true);
  });

  it('updates preference when user selects a different option', async () => {
    const user = userEvent.setup();
    const api = createMockApi('off');
    renderSettings(api);

    await waitFor(() =>
      expect(screen.getByRole('radio', { name: /Daily/i })).toBeInTheDocument(),
    );

    await user.click(screen.getByRole('radio', { name: /Weekly/i }));

    await waitFor(() =>
      expect(api.updateNotificationPreference).toHaveBeenCalledWith('weekly'),
    );

    expect(
      await screen.findByText(/Preference saved successfully/i),
    ).toBeInTheDocument();
  });

  it('displays error message when update fails', async () => {
    const user = userEvent.setup();
    const api = createMockApi('off', new Error('Network error'));
    renderSettings(api);

    await waitFor(() =>
      expect(screen.getByRole('radio', { name: /Daily/i })).toBeInTheDocument(),
    );

    await user.click(screen.getByRole('radio', { name: /Daily/i }));

    expect(
      await screen.findByText(/Failed to save notification settings/i),
    ).toBeInTheDocument();
  });

  it('shows loading state while fetching preference', () => {
    const api = createMockApi('off');
    renderSettings(api);

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('disables radio buttons while saving', async () => {
    const user = userEvent.setup();
    const api = createMockApi('off');
    // Make updateNotificationPreference slow to simulate saving
    api.updateNotificationPreference = jest.fn(
      () =>
        new Promise(resolve => {
          setTimeout(resolve, 100);
        }),
    );

    renderSettings(api);

    await waitFor(() =>
      expect(screen.getByRole('radio', { name: /Daily/i })).toBeInTheDocument(),
    );

    const weeklyRadio = screen.getByRole('radio', { name: /Weekly/i });
    await user.click(weeklyRadio);

    // Radio buttons should be disabled during save
    expect(screen.getByRole('radio', { name: /Daily/i })).toBeDisabled();
  });
});
