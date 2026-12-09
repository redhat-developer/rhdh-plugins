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

import { ConfigApi } from '@backstage/core-plugin-api';

export type BulkImportScmConfigStatus = {
  authEnvironment: string;
  hasGitHubIntegration: boolean;
  hasGitLabIntegration: boolean;
  hasGitHubAuthProvider: boolean;
  hasGitLabAuthProvider: boolean;
  /** True when neither GitHub nor GitLab integrations are configured. */
  hasMissingIntegrations: boolean;
  /**
   * True when at least one SCM integration is configured, but none of those
   * integrations have a usable auth.providers entry for the active
   * auth.environment. In that state the SCM login dialog can open and fail
   * with a raw auth-backend error / 404.
   */
  hasMissingAuthProviders: boolean;
  hasUsableGitHub: boolean;
  hasUsableGitLab: boolean;
};

/**
 * An SCM OAuth provider is usable only when the active auth.environment has a
 * real clientId. Checking auth.providers.<id> alone is not enough: dynamic
 * auth plugins often inject a stub production block, while auth.environment
 * may still be development with no credentials.
 *
 * clientId is frontend-visible via this plugin's config.d.ts schema override;
 * without that, the frontend only sees empty auth.providers.<id> objects.
 */
function hasConfiguredAuthProvider(
  configApi: ConfigApi,
  provider: 'github' | 'gitlab',
  authEnvironment: string,
): boolean {
  const clientId = configApi.getOptionalString(
    `auth.providers.${provider}.${authEnvironment}.clientId`,
  );
  if (!clientId?.trim()) {
    return false;
  }
  // Unresolved ${ENV_VAR} placeholders are not a working provider config.
  if (/^\$\{[^}]+\}$/.test(clientId.trim())) {
    return false;
  }
  return true;
}

export function getBulkImportScmConfigStatus(
  configApi: ConfigApi,
): BulkImportScmConfigStatus {
  const authEnvironment =
    configApi.getOptionalString('auth.environment') ?? 'development';
  const hasGitHubIntegration = configApi.has('integrations.github');
  const hasGitLabIntegration = configApi.has('integrations.gitlab');
  const hasGitHubAuthProvider = hasConfiguredAuthProvider(
    configApi,
    'github',
    authEnvironment,
  );
  const hasGitLabAuthProvider = hasConfiguredAuthProvider(
    configApi,
    'gitlab',
    authEnvironment,
  );

  const hasMissingIntegrations = !hasGitHubIntegration && !hasGitLabIntegration;
  const hasUsableGitHub = hasGitHubIntegration && hasGitHubAuthProvider;
  const hasUsableGitLab = hasGitLabIntegration && hasGitLabAuthProvider;
  const hasMissingAuthProviders =
    !hasMissingIntegrations && !hasUsableGitHub && !hasUsableGitLab;

  return {
    authEnvironment,
    hasGitHubIntegration,
    hasGitLabIntegration,
    hasGitHubAuthProvider,
    hasGitLabAuthProvider,
    hasMissingIntegrations,
    hasMissingAuthProviders,
    hasUsableGitHub,
    hasUsableGitLab,
  };
}

/**
 * Sample app-config snippet for auth.providers matching the integrations that
 * are present but missing OAuth configuration for the active environment.
 */
/**
 * True when the selected approval tool's SCM integration is present but its
 * matching auth.providers entry is not usable. Used for mixed setups where
 * one SCM is fully configured and another is not — hasMissingAuthProviders is
 * false in that case, but switching approval tool must still show guidance.
 *
 * ApprovalTool.Gitlab is `'GITLAB'`; everything else (including GitHub `'GIT'`)
 * is treated as GitHub.
 */
export function isApprovalToolMissingAuth(
  status: BulkImportScmConfigStatus,
  approvalTool: string | undefined,
): boolean {
  if (approvalTool === 'GITLAB') {
    return status.hasGitLabIntegration && !status.hasGitLabAuthProvider;
  }
  return status.hasGitHubIntegration && !status.hasGitHubAuthProvider;
}

export function getMissingAuthProvidersSnippet(
  status: BulkImportScmConfigStatus,
): string {
  const env = status.authEnvironment || 'development';
  const providers: string[] = [];

  if (status.hasGitHubIntegration && !status.hasGitHubAuthProvider) {
    providers.push(`    github:
      ${env}:
        clientId: \${GITHUB_CLIENT_ID}
        clientSecret: \${GITHUB_CLIENT_SECRET}`);
  }

  if (status.hasGitLabIntegration && !status.hasGitLabAuthProvider) {
    providers.push(`    gitlab:
      ${env}:
        clientId: \${GITLAB_CLIENT_ID}
        clientSecret: \${GITLAB_CLIENT_SECRET}`);
  }

  return `auth:
  environment: ${env}
  providers:
${providers.join('\n')}`;
}
