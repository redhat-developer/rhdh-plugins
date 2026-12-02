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
import { act, renderHook, waitFor } from '@testing-library/react';
import { useApi } from '@backstage/core-plugin-api';

import { useNotificationPreference } from '../useNotificationPreference';

jest.mock('@backstage/core-plugin-api', () => ({
  useApi: jest.fn(),
}));

jest.mock('../../api', () => ({
  adoptionInsightsApiRef: {},
}));

describe('useNotificationPreference', () => {
  const mockApi = {
    getNotificationPreference: jest.fn(),
    updateNotificationPreference: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (useApi as jest.Mock).mockReturnValue(mockApi);
  });

  it('should return loading state initially', () => {
    mockApi.getNotificationPreference.mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(() => useNotificationPreference());

    expect(result.current.loading).toBe(true);
    expect(result.current.frequency).toBe('off');
    expect(result.current.error).toBeUndefined();
  });

  it('should return the saved frequency after the API resolves', async () => {
    mockApi.getNotificationPreference.mockResolvedValueOnce({
      frequency: 'weekly',
    });

    const { result } = renderHook(() => useNotificationPreference());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.frequency).toBe('weekly');
    expect(result.current.error).toBeUndefined();
  });

  it('should handle a failed preference load', async () => {
    const mockError = new Error('API Error');
    mockApi.getNotificationPreference.mockRejectedValueOnce(mockError);

    const { result } = renderHook(() => useNotificationPreference());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toEqual(mockError);
    expect(result.current.frequency).toBe('off');
  });

  it('should save a new frequency', async () => {
    mockApi.getNotificationPreference.mockResolvedValueOnce({
      frequency: 'off',
    });
    mockApi.updateNotificationPreference.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useNotificationPreference());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    act(() => {
      result.current.updateFrequency('daily');
    });

    await waitFor(() => {
      expect(result.current.frequency).toBe('daily');
    });

    expect(mockApi.updateNotificationPreference).toHaveBeenCalledWith('daily');
    expect(result.current.error).toBeUndefined();
  });

  it('should keep the previous frequency when saving fails', async () => {
    mockApi.getNotificationPreference.mockResolvedValueOnce({
      frequency: 'monthly',
    });
    mockApi.updateNotificationPreference.mockRejectedValueOnce(
      new Error('Save failed'),
    );

    const { result } = renderHook(() => useNotificationPreference());

    await waitFor(() => {
      expect(result.current.frequency).toBe('monthly');
    });

    act(() => {
      result.current.updateFrequency('daily');
    });

    await waitFor(() => {
      expect(result.current.error).toEqual(new Error('Save failed'));
    });

    expect(result.current.frequency).toBe('monthly');
  });

  it('should clear a displayed error', async () => {
    mockApi.getNotificationPreference.mockRejectedValueOnce(
      new Error('API Error'),
    );

    const { result } = renderHook(() => useNotificationPreference());

    await waitFor(() => {
      expect(result.current.error).toEqual(new Error('API Error'));
    });

    act(() => {
      result.current.clearError();
    });

    expect(result.current.error).toBeUndefined();
  });
});
