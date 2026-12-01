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
import { useCallback, useEffect, useState } from 'react';

import { useApi } from '@backstage/core-plugin-api';
import {
  DEFAULT_NOTIFICATION_FREQUENCY,
  type NotificationFrequency,
} from '@red-hat-developer-hub/backstage-plugin-adoption-insights-common';

import { adoptionInsightsApiRef } from '../api';

/**
 * Loads and updates the signed-in user's time-saved notification frequency.
 */

const toError = (err: unknown, fallback: string): Error =>
  err instanceof Error ? err : new Error(fallback);

export const useNotificationPreference = (): {
  frequency: NotificationFrequency;
  loading: boolean;
  error: Error | undefined;
  updateFrequency: (frequency: NotificationFrequency) => Promise<void>;
  clearError: () => void;
} => {
  const api = useApi(adoptionInsightsApiRef);
  const [frequency, setFrequency] = useState<NotificationFrequency>(
    DEFAULT_NOTIFICATION_FREQUENCY,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | undefined>();

  useEffect(() => {
    let mounted = true;

    const loadPreference = async () => {
      try {
        setLoading(true);
        setError(undefined);

        const response = await api.getNotificationPreference();
        if (mounted) {
          setFrequency(response.frequency);
        }
      } catch (err) {
        if (mounted) {
          setError(toError(err, 'Failed to load notification settings'));
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadPreference();

    return () => {
      mounted = false;
    };
  }, [api]);

  const updateFrequency = useCallback(
    async (newFrequency: NotificationFrequency) => {
      try {
        setError(undefined);
        await api.updateNotificationPreference(newFrequency);
        setFrequency(newFrequency);
      } catch (err) {
        setError(toError(err, 'Failed to save notification settings'));
      }
    },
    [api],
  );

  const clearError = useCallback(() => {
    setError(undefined);
  }, []);

  return { frequency, loading, error, updateFrequency, clearError };
};
