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

const frequencySelect = (name: string) => screen.findByRole('button', { name });

describe('TimeSavedNotificationSettings', () => {
  it('should render the frequency options', async () => {
    const user = userEvent.setup();
    const api = createMockApi('off');
    renderSettings(api);

    await user.click(await frequencySelect('No notifications'));

    expect(screen.getByRole('option', { name: 'Daily' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Weekly' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Monthly' })).toBeInTheDocument();
    expect(
      screen.getByRole('option', { name: 'No notifications' }),
    ).toBeInTheDocument();
  });

  it('should load and display the current preference', async () => {
    const api = createMockApi('daily');
    renderSettings(api);

    expect(await frequencySelect('Daily')).toBeInTheDocument();
    expect(api.getNotificationPreference).toHaveBeenCalled();
  });

  it('should save the frequency the user selects', async () => {
    const user = userEvent.setup();
    const api = createMockApi('off');
    renderSettings(api);

    await user.click(await frequencySelect('No notifications'));
    await user.click(screen.getByRole('option', { name: 'Weekly' }));

    await waitFor(() =>
      expect(api.updateNotificationPreference).toHaveBeenCalledWith('weekly'),
    );

    expect(await frequencySelect('Weekly')).toBeInTheDocument();
  });

  it('should display the error message when saving fails', async () => {
    const user = userEvent.setup();
    const api = createMockApi('off', new Error('Network error'));
    renderSettings(api);

    await user.click(await frequencySelect('No notifications'));
    await user.click(screen.getByRole('option', { name: 'Daily' }));

    expect(await screen.findByText('Network error')).toBeInTheDocument();
  });

  it('should show a loading indicator while the preference is loading', () => {
    const api = createMockApi('off');
    api.getNotificationPreference.mockReturnValue(new Promise(() => {}));
    renderSettings(api);

    expect(
      screen.getByRole('progressbar', { name: 'Loading' }),
    ).toBeInTheDocument();
  });
});
