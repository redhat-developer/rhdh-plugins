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
import {
  InfoCard,
  Select,
  type SelectedItems,
} from '@backstage/core-components';
import { NotificationFrequency } from '@red-hat-developer-hub/backstage-plugin-adoption-insights-common';

import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { useNotificationPreference } from '../../hooks/useNotificationPreference';
import { useTranslation } from '../../hooks/useTranslation';

/**
 * Settings component for time-saved notification frequency.
 *
 * This component allows users to choose how often they want to receive
 * summaries of time saved from using RHDH templates.
 */
export const TimeSavedNotificationSettings = () => {
  const { t } = useTranslation();
  const { frequency, loading, error, updateFrequency, clearError } =
    useNotificationPreference();

  const handleFrequencyChange = (selected: SelectedItems) => {
    if (typeof selected !== 'string') {
      return;
    }

    updateFrequency(selected as NotificationFrequency);
  };

  return (
    <Grid container direction="row" spacing={3}>
      <Grid item xs={12} md={6}>
        <InfoCard title={t('timeSavedNotifications.title')} variant="gridItem">
          {loading ? (
            <Box display="flex" justifyContent="center" py={2}>
              <CircularProgress aria-label={t('common.loading')} />
            </Box>
          ) : (
            <>
              <Typography variant="body2" color="text.secondary" paragraph>
                {t('timeSavedNotifications.description')}
              </Typography>
              {error && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={clearError}>
                  {error.message}
                </Alert>
              )}
              <Box sx={{ maxWidth: 240 }}>
                <Select
                  label={t('timeSavedNotifications.frequencyLabel')}
                  selected={frequency}
                  items={[
                    {
                      label: t('timeSavedNotifications.daily'),
                      value: 'daily',
                    },
                    {
                      label: t('timeSavedNotifications.weekly'),
                      value: 'weekly',
                    },
                    {
                      label: t('timeSavedNotifications.monthly'),
                      value: 'monthly',
                    },
                    {
                      label: t('timeSavedNotifications.off'),
                      value: 'off',
                    },
                  ]}
                  onChange={handleFrequencyChange}
                />
              </Box>
            </>
          )}
        </InfoCard>
      </Grid>
    </Grid>
  );
};
