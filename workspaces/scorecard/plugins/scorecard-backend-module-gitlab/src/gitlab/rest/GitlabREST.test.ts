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

import { mockServices } from '@backstage/backend-test-utils';
import { DefaultGitlabCredentialsProvider } from '@backstage/integration';
import { GitbeakerRequestError } from '@gitbeaker/rest';
import { GitlabREST } from './GitlabREST';

jest.mock('@gitbeaker/rest', () => {
  const actual = jest.requireActual('@gitbeaker/rest');
  return {
    ...actual,
    Gitlab: jest.fn(),
  };
});

const { Gitlab } = jest.requireMock('@gitbeaker/rest') as {
  Gitlab: jest.Mock;
  GitbeakerRequestError: typeof GitbeakerRequestError;
};

describe('GitlabREST', () => {
  const url = 'https://gitlab.com/my-group/my-project';
  const projectSlug = 'my-group/my-project';
  const mockedLogger = mockServices.logger.mock();

  const getCredentialsSpy = jest
    .spyOn(DefaultGitlabCredentialsProvider.prototype, 'getCredentials')
    .mockResolvedValue({
      headers: { Authorization: 'Bearer dummy-token' },
      token: 'dummy-token',
    });

  const mockConfig = mockServices.rootConfig({
    data: {
      integrations: {
        gitlab: [
          {
            host: 'gitlab.com',
            token: 'dummy-token',
            apiBaseUrl: 'https://gitlab.com/api/v4',
          },
        ],
      },
    },
  });

  const mergeRequestsAll = jest.fn();
  const jobsAll = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    getCredentialsSpy.mockResolvedValue({
      headers: { Authorization: 'Bearer dummy-token' },
      token: 'dummy-token',
    });
    Gitlab.mockImplementation(() => ({
      MergeRequests: { all: mergeRequestsAll },
      Jobs: { all: jobsAll },
    }));
  });

  describe('mergeRequests', () => {
    it('should return parsed merge requests', async () => {
      mergeRequestsAll.mockResolvedValue([
        { closed_at: '2024-01-01T00:00:00Z', merged_at: null },
      ]);

      const client = new GitlabREST(mockConfig, mockedLogger);
      const result = await client.mergeRequests(url, projectSlug, {
        state: 'closed',
      });

      expect(result.data).toEqual([
        { closed_at: '2024-01-01T00:00:00Z', merged_at: null },
      ]);
    });

    it('should throw a safe message for gitbeaker HTTP errors', async () => {
      mergeRequestsAll.mockRejectedValue(
        new GitbeakerRequestError('API error with secrets', {
          cause: {
            description: 'raw body',
            request: {} as Request,
            response: { status: 403 } as Response,
          },
        }),
      );

      const client = new GitlabREST(mockConfig, mockedLogger);
      await expect(
        client.mergeRequests(url, projectSlug, { state: 'opened' }),
      ).rejects.toThrow('GitLab REST request failed: Forbidden');
    });

    it('should throw a default safe message when status is unavailable', async () => {
      mergeRequestsAll.mockRejectedValue(new Error('socket hang up'));

      const client = new GitlabREST(mockConfig, mockedLogger);
      await expect(
        client.mergeRequests(url, projectSlug, { state: 'opened' }),
      ).rejects.toThrow('GitLab REST request failed');
    });
  });

  describe('jobs', () => {
    it('should return parsed jobs', async () => {
      jobsAll.mockResolvedValue([
        {
          status: 'success',
          created_at: '2024-01-01T00:00:00Z',
          started_at: '2024-01-01T00:00:00Z',
          finished_at: '2024-01-01T00:01:00Z',
        },
      ]);

      const client = new GitlabREST(mockConfig, mockedLogger);
      const result = await client.jobs(url, projectSlug, {});

      expect(result.data).toEqual([
        {
          status: 'success',
          created_at: '2024-01-01T00:00:00Z',
          started_at: '2024-01-01T00:00:00Z',
          finished_at: '2024-01-01T00:01:00Z',
        },
      ]);
    });

    it('should throw a safe message for gitbeaker HTTP errors', async () => {
      jobsAll.mockRejectedValue(
        new GitbeakerRequestError('API error with secrets', {
          cause: {
            description: 'raw body',
            request: {} as Request,
            response: { status: 401 } as Response,
          },
        }),
      );

      const client = new GitlabREST(mockConfig, mockedLogger);
      await expect(client.jobs(url, projectSlug, {})).rejects.toThrow(
        'GitLab REST request failed: Unauthorized',
      );
    });
  });
});
