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

import { useEffect, useState } from 'react';
import { ResponseErrorPanel } from '@backstage/core-components';
import {
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@material-ui/core';
import type { Module } from '@red-hat-developer-hub/backstage-plugin-x2a-common';

import { useClientService } from '../../ClientService';
import { useTranslation } from '../../hooks/useTranslation';
import type { ModelProfilesState } from '../../hooks/useModelProfiles';
import {
  INHERIT_PROJECT_PROFILE,
  ModelProfileSelect,
} from '../ModelProfileSelect';
import { extractResponseError } from '../tools';

export const EditModuleModelProfileDialog = ({
  open,
  onClose,
  onUpdated,
  module,
  projectProfileLabel,
  modelProfiles,
}: {
  open: boolean;
  onClose: () => void;
  onUpdated: () => void;
  module: Module;
  projectProfileLabel: string;
  modelProfiles: ModelProfilesState;
}) => {
  const { t } = useTranslation();
  const clientService = useClientService();
  const initialValue = module.modelProfileId ?? INHERIT_PROJECT_PROFILE;
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<Error | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setValue(initialValue);
      setError(null);
    }
  }, [initialValue, open]);

  const submitUpdate = async () => {
    setError(null);
    setIsSubmitting(true);

    try {
      const response =
        await clientService.projectsProjectIdModulesModuleIdPatch({
          path: { projectId: module.projectId, moduleId: module.id },
          body: {
            modelProfileId: value === INHERIT_PROJECT_PROFILE ? null : value,
          },
        });

      if (!response.ok) {
        const message = await extractResponseError(
          response,
          t('modulePage.modelProfile.updateError'),
        );
        setError(new Error(message));
        return;
      }

      onClose();
      onUpdated();
    } catch (e) {
      setError(e as Error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{t('modulePage.modelProfile.editTitle')}</DialogTitle>
      <DialogContent>
        {error && <ResponseErrorPanel error={error} />}
        <ModelProfileSelect
          modelProfiles={modelProfiles}
          value={value}
          onChange={setValue}
          label={t('modulePage.modelProfile.label')}
          projectProfileLabel={projectProfileLabel}
          includeInheritOption
          fullWidth
          margin="dense"
          disabled={isSubmitting}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} variant="outlined" disabled={isSubmitting}>
          {t('modulePage.modelProfile.cancel')}
        </Button>
        <Button
          onClick={submitUpdate}
          variant="contained"
          color="primary"
          disabled={isSubmitting || value === initialValue}
        >
          {isSubmitting ? (
            <CircularProgress size={24} />
          ) : (
            t('modulePage.modelProfile.update')
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
