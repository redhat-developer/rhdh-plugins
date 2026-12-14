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

import { configApiRef, useApi } from '@backstage/core-plugin-api';

import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import FormControl from '@mui/material/FormControl';
import { useFormikContext } from 'formik';

import { useImportFlow } from '../../hooks/useImportFlow';
import { useTranslation } from '../../hooks/useTranslation';
import {
  AddRepositoriesFormValues,
  ErrorType,
  ImportFlow,
  PullRequestPreviewData,
} from '../../types';
import { getCustomisedErrorMessage } from '../../utils/repository-utils';
import {
  getBulkImportScmConfigStatus,
  isApprovalToolMissingAuth,
} from '../../utils/scmConfig';
import { useDrawer } from '../DrawerContext';
import { PreviewFileSidebar } from '../PreviewFile/PreviewFileSidebar';
import { AddRepositoriesFormFooter } from './AddRepositoriesFormFooter';
import { AddRepositoriesTable } from './AddRepositoriesTable';
import { MissingConfigurationPage } from './MissingConfigurationPage';

const INTEGRATIONS_SNIPPET = `integrations:
  github:
    - host: github.com
      token: \${GITHUB_TOKEN}
  # or
  gitlab:
    - host: gitlab.com
      token: \${GITLAB_TOKEN}`;

export const AddRepositories = ({ error }: { error?: any }) => {
  const { t } = useTranslation();
  const configApi = useApi(configApiRef);
  const importFlow = useImportFlow();
  const { openDrawer, setOpenDrawer, drawerData } = useDrawer();
  const { setFieldValue, values, status } =
    useFormikContext<AddRepositoriesFormValues>();
  const jobErrors = (status?.errors as ErrorType) || {};
  const showOrchestratorJobErrors =
    importFlow === ImportFlow.Orchestrator && Object.keys(jobErrors).length > 0;

  const scmConfig = getBulkImportScmConfigStatus(configApi);
  const selectedToolMissingAuth = isApprovalToolMissingAuth(
    scmConfig,
    values.approvalTool,
  );

  // Parse error message if it exists and is valid JSON
  const errorMessage = (() => {
    try {
      return error?.error?.message ? JSON.parse(error.error.message) : null;
    } catch {
      // If parsing fails, return null and use the raw error message
      return null;
    }
  })();

  const closeDrawer = () => {
    setOpenDrawer(false);
  };

  const handleSave = (pullRequest: PullRequestPreviewData, _event: any) => {
    Object.keys(pullRequest).forEach(pr => {
      setFieldValue(
        `repositories.${pr}.catalogInfoYaml.prTemplate`,
        pullRequest[pr],
      );
    });
    setOpenDrawer(false);
  };

  // Full-page guidance only when nothing is selectable (no integrations).
  // Missing auth for the selected tool is rendered inside AddRepositoriesTable
  // so the approval-tool selector stays mounted in mixed SCM setups.
  if (scmConfig.hasMissingIntegrations) {
    return (
      <MissingConfigurationPage
        description={t('errors.noIntegrationsConfigured')}
        resolution={t('errors.addIntegrationsToConfig')}
        snippet={INTEGRATIONS_SNIPPET}
        docsUrl="https://backstage.io/docs/integrations/#configuration"
      />
    );
  }

  return (
    <>
      <FormControl fullWidth>
        <div
          style={{
            marginBottom: '50px',
            padding: '24px',
          }}
        >
          {error && (
            <div style={{ paddingBottom: '10px' }}>
              <Alert severity="error">
                <AlertTitle>
                  {errorMessage?.error?.name ??
                    error?.error?.name ??
                    error?.name ??
                    t('errors.errorOccurred')}
                </AlertTitle>
                {errorMessage?.error?.message ??
                  error?.error?.message ??
                  error?.message ??
                  error?.err ??
                  t('errors.failedToCreatePullRequest')}
              </Alert>
            </div>
          )}
          {showOrchestratorJobErrors && (
            <div
              style={{ paddingBottom: '10px' }}
              data-testid="orchestrator-job-errors"
            >
              {Object.entries(jobErrors).map(([repoId, jobError]) => {
                const { message } = getCustomisedErrorMessage(
                  jobError.error.message,
                  t,
                );
                const repoLabel = [
                  jobError.repository.organization,
                  jobError.repository.name,
                ]
                  .filter(Boolean)
                  .join('/');
                return (
                  <Alert
                    key={repoId}
                    severity="error"
                    sx={{ mb: 1 }}
                    data-testid={`orchestrator-job-error-${repoId}`}
                  >
                    <AlertTitle>
                      {repoLabel || t('errors.errorOccurred')}
                    </AlertTitle>
                    {message}
                  </Alert>
                );
              })}
            </div>
          )}
          <AddRepositoriesTable />
        </div>
        <br />
      </FormControl>
      {!selectedToolMissingAuth && <AddRepositoriesFormFooter />}
      {openDrawer && (
        <PreviewFileSidebar
          open={openDrawer}
          onClose={closeDrawer}
          data={drawerData}
          repositoryType={values.repositoryType}
          handleSave={handleSave}
        />
      )}
    </>
  );
};
