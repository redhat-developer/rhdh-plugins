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
  CircularProgress,
  FormHelperText,
  MenuItem,
  TextField,
} from '@material-ui/core';

import { useModelProfiles } from '../hooks/useModelProfiles';
import { useTranslation } from '../hooks/useTranslation';

export const INHERIT_PROJECT_PROFILE = '__inherit_project_profile__';

export const ModelProfileSelect = ({
  value,
  onChange,
  label,
  inheritLabel,
  includeInheritOption = false,
  disabled = false,
  fullWidth = false,
  margin,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  inheritLabel?: string;
  includeInheritOption?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  margin?: 'dense' | 'none';
}) => {
  const { t } = useTranslation();
  const { profiles, loading, error, getProfileLabel } = useModelProfiles();
  const selectedProfile = profiles.find(profile => profile.id === value);
  const selectedLabel =
    value === INHERIT_PROJECT_PROFILE && !loading && !error
      ? (inheritLabel ?? t('modelProfiles.inheritProjectProfile'))
      : getProfileLabel(value);
  const hasSelectedOption =
    !!selectedProfile ||
    (includeInheritOption && value === INHERIT_PROJECT_PROFILE);

  let helperText: string | undefined;
  if (error) {
    helperText = error.message;
  } else if (loading) {
    helperText = t('modelProfiles.loading');
  } else {
    helperText = [
      selectedProfile?.description,
      selectedProfile
        ? t('modelProfiles.model', { model: selectedProfile.displayModel })
        : undefined,
    ]
      .filter(Boolean)
      .join(' • ');
  }

  return (
    <>
      <TextField
        select
        label={label}
        value={value}
        SelectProps={{
          renderValue: () => selectedLabel,
        }}
        onChange={event => onChange(event.target.value)}
        disabled={disabled || loading || !!error}
        error={!!error}
        fullWidth={fullWidth}
        margin={margin}
      >
        {!hasSelectedOption && (
          <MenuItem value={value} disabled>
            {selectedLabel}
          </MenuItem>
        )}
        {includeInheritOption && (
          <MenuItem value={INHERIT_PROJECT_PROFILE}>
            {inheritLabel ?? t('modelProfiles.inheritProjectProfile')}
          </MenuItem>
        )}
        {profiles.map(profile => (
          <MenuItem key={profile.id} value={profile.id}>
            {getProfileLabel(profile.id)}
          </MenuItem>
        ))}
      </TextField>
      {loading && <CircularProgress size={16} />}
      {helperText && (
        <FormHelperText error={!!error} role={error ? 'alert' : undefined}>
          {helperText}
        </FormHelperText>
      )}
    </>
  );
};
