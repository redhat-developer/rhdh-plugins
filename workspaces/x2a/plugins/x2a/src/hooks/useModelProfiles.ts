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

import useAsync from 'react-use/lib/useAsync';
import {
  DEFAULT_MODEL_PROFILE_ID,
  ModelProfile,
} from '@red-hat-developer-hub/backstage-plugin-x2a-common';

import { useClientService } from '../ClientService';
import { useTranslation } from './useTranslation';
import {
  extractResponseError,
  isHttpSuccessResponse,
} from '../components/tools';

export const useModelProfiles = () => {
  const clientService = useClientService();
  const { t } = useTranslation();

  const { value, loading, error } = useAsync(async (): Promise<
    ModelProfile[]
  > => {
    const response = await clientService.modelProfilesGet({});
    if (!isHttpSuccessResponse(response)) {
      const message = await extractResponseError(
        response,
        t('modelProfiles.fetchError'),
      );
      throw new Error(message);
    }
    const data = await response.json();
    return data.items ?? [];
  }, [clientService, t]);

  const profiles = value ?? [];
  const getProfileLabel = (profileId: string): string => {
    if (error) {
      return t('modelProfiles.fetchError');
    }
    if (loading) {
      return t('modelProfiles.loading');
    }
    if (profileId === DEFAULT_MODEL_PROFILE_ID) {
      return t('modelProfiles.default');
    }
    return (
      profiles.find(profile => profile.id === profileId)?.label ??
      t('modelProfiles.unknownProfile', { profileId })
    );
  };

  return {
    profiles,
    loading,
    error,
    getProfileLabel,
  };
};

export type ModelProfilesState = ReturnType<typeof useModelProfiles>;
