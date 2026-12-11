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

import { MockConfigApi } from '@backstage/test-utils';

import {
  getBulkImportScmConfigStatus,
  getMissingAuthProvidersSnippet,
  isApprovalToolMissingAuth,
} from './scmConfig';

describe('scmConfig', () => {
  describe('getBulkImportScmConfigStatus', () => {
    it('detects missing integrations', () => {
      const status = getBulkImportScmConfigStatus(new MockConfigApi({}));
      expect(status.hasMissingIntegrations).toBe(true);
      expect(status.hasMissingAuthProviders).toBe(false);
    });

    it('detects integrations without matching auth providers', () => {
      const status = getBulkImportScmConfigStatus(
        new MockConfigApi({
          integrations: {
            github: [{ host: 'github.com', token: 'token' }],
          },
        }),
      );
      expect(status.hasMissingIntegrations).toBe(false);
      expect(status.hasMissingAuthProviders).toBe(true);
      expect(status.hasUsableGitHub).toBe(false);
    });

    it('treats integration + auth provider for the active environment as usable', () => {
      const status = getBulkImportScmConfigStatus(
        new MockConfigApi({
          auth: {
            environment: 'development',
            providers: {
              github: {
                development: {
                  clientId: 'id',
                  clientSecret: 'secret',
                },
              },
            },
          },
          integrations: {
            github: [{ host: 'github.com', token: 'token' }],
          },
        }),
      );
      expect(status.hasMissingAuthProviders).toBe(false);
      expect(status.hasUsableGitHub).toBe(true);
    });

    it('treats production-only auth as missing when environment is development', () => {
      // Matches rhdh-local: github auth dynamic plugin injects production stubs
      // while app-config uses auth.environment: development without credentials.
      const status = getBulkImportScmConfigStatus(
        new MockConfigApi({
          auth: {
            environment: 'development',
            providers: {
              github: {
                production: {
                  clientId: '${GITHUB_CLIENT_ID}',
                  clientSecret: '${GITHUB_CLIENT_SECRET}',
                },
              },
            },
          },
          integrations: {
            github: [{ host: 'github.com', token: 'token' }],
          },
        }),
      );
      expect(status.hasGitHubAuthProvider).toBe(false);
      expect(status.hasMissingAuthProviders).toBe(true);
    });

    it('treats unresolved ${ENV} clientId placeholders as missing', () => {
      const status = getBulkImportScmConfigStatus(
        new MockConfigApi({
          auth: {
            environment: 'development',
            providers: {
              github: {
                development: {
                  clientId: '${GITHUB_CLIENT_ID}',
                  clientSecret: '${GITHUB_CLIENT_SECRET}',
                },
              },
            },
          },
          integrations: {
            github: [{ host: 'github.com', token: 'token' }],
          },
        }),
      );
      expect(status.hasGitHubAuthProvider).toBe(false);
      expect(status.hasMissingAuthProviders).toBe(true);
    });

    it('is usable when one SCM has both integration and auth', () => {
      const status = getBulkImportScmConfigStatus(
        new MockConfigApi({
          auth: {
            environment: 'development',
            providers: {
              gitlab: {
                development: {
                  clientId: 'id',
                  clientSecret: 'secret',
                },
              },
            },
          },
          integrations: {
            github: [{ host: 'github.com', token: 'token' }],
            gitlab: [{ host: 'gitlab.com', token: 'token' }],
          },
        }),
      );
      expect(status.hasMissingAuthProviders).toBe(false);
      expect(status.hasUsableGitHub).toBe(false);
      expect(status.hasUsableGitLab).toBe(true);
    });
  });

  describe('isApprovalToolMissingAuth', () => {
    const mixedStatus = getBulkImportScmConfigStatus(
      new MockConfigApi({
        auth: {
          environment: 'development',
          providers: {
            github: {
              development: {
                clientId: 'id',
                clientSecret: 'secret',
              },
            },
          },
        },
        integrations: {
          github: [{ host: 'github.com', token: 'token' }],
          gitlab: [{ host: 'gitlab.com', token: 'token' }],
        },
      }),
    );

    it('is false for GitHub when GitHub is usable in a mixed setup', () => {
      expect(mixedStatus.hasMissingAuthProviders).toBe(false);
      expect(isApprovalToolMissingAuth(mixedStatus, 'GIT')).toBe(false);
    });

    it('is true for GitLab when GitLab integration lacks auth', () => {
      expect(isApprovalToolMissingAuth(mixedStatus, 'GITLAB')).toBe(true);
    });
  });

  describe('getMissingAuthProvidersSnippet', () => {
    it('includes only providers missing auth for configured integrations', () => {
      const status = getBulkImportScmConfigStatus(
        new MockConfigApi({
          auth: {
            environment: 'development',
            providers: {
              gitlab: {
                development: {
                  clientId: 'id',
                  clientSecret: 'secret',
                },
              },
            },
          },
          integrations: {
            github: [{ host: 'github.com', token: 'token' }],
            gitlab: [{ host: 'gitlab.com', token: 'token' }],
          },
        }),
      );

      const snippet = getMissingAuthProvidersSnippet({
        ...status,
        // Force the missing-auth path for snippet generation coverage when
        // only GitHub auth is absent.
        hasMissingAuthProviders: true,
        hasGitHubAuthProvider: false,
        hasUsableGitHub: false,
      });

      expect(snippet).toContain('environment: development');
      expect(snippet).toContain('github:');
      expect(snippet).toContain('development:');
      expect(snippet).not.toContain('gitlab:');
      expect(snippet).toContain('GITHUB_CLIENT_ID');
    });
  });
});
