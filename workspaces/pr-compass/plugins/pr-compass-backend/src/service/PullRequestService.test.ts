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

import { mockCredentials, mockServices } from '@backstage/backend-test-utils';
import { ConfigReader } from '@backstage/config';
import {
  AuthenticationError,
  NotAllowedError,
  NotFoundError,
} from '@backstage/errors';
import {
  PullRequestBadges,
  ScmUserAccountTypes,
  SourceErrorCodes,
  type PullRequest,
  type PullRequestDetails,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import {
  PullRequestProviderError,
  type ListPullRequestsResult,
  type PullRequestProvider,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-node';
import { pr, prDetails } from '../../__fixtures__';
import { createMockPullRequestProvider } from '../../__fixtures__/mockPullRequestProvider';
import { RECENT_COMMENTS_LIMIT } from '../constants';
import { PullRequestProvidersRegistry } from '../providers/PullRequestProvidersRegistry';
import type { CatalogRepositoryService } from './CatalogRepositoryService';
import { PullRequestService } from './PullRequestService';
import { RateLimitedError } from '../errors';
import { SourceResolver } from './SourceResolver';

const options = {
  filters: {},
  page: 1,
  pageSize: 20,
  userCredentials: mockCredentials.user(),
  includeOwnedRepositories: false,
};

describe('PullRequestService', () => {
  let service: PullRequestService;
  let registry: PullRequestProvidersRegistry;
  let sourceResolver: SourceResolver;
  let getOwnedRepositories: jest.Mock;
  let github: jest.Mocked<PullRequestProvider>;
  let gitlab: jest.Mocked<PullRequestProvider>;
  let logger: ReturnType<typeof mockServices.logger.mock>;

  beforeEach(() => {
    registry = new PullRequestProvidersRegistry();
    github = createMockPullRequestProvider('github');
    gitlab = createMockPullRequestProvider('gitlab');
    registry.register(github);
    registry.register(gitlab);
    sourceResolver = SourceResolver.fromConfig(new ConfigReader({}), {
      providersRegistry: registry,
    });
    getOwnedRepositories = jest.fn().mockResolvedValue(new Map());
    logger = mockServices.logger.mock();
    service = new PullRequestService({
      sourceResolver,
      providersRegistry: registry,
      catalogRepositoryService: {
        getOwnedRepositories,
      } as unknown as CatalogRepositoryService,
      logger,
      maxPullRequests: 100,
    });
  });

  describe('list', () => {
    it('sorts pull requests from all sources before paging', async () => {
      github.listPullRequests.mockResolvedValue({
        items: [
          pr({ number: 4, badge: PullRequestBadges.MergeReady }),
          pr({
            number: 1,
            badge: PullRequestBadges.NeedsReview,
            updatedAt: '2026-01-01T00:00:00Z',
          }),
        ],
        truncated: false,
      });
      gitlab.listPullRequests.mockResolvedValue({
        items: [
          pr({
            number: 3,
            provider: 'gitlab',
            badge: PullRequestBadges.InProgress,
          }),
          pr({
            number: 2,
            provider: 'gitlab',
            badge: PullRequestBadges.NeedsReview,
            updatedAt: '2026-01-01T00:00:00Z',
          }),
        ],
        truncated: true,
      });

      const result = await service.list({
        ...options,
        page: 2,
        pageSize: 2,
        scmTokens: {
          'github:github.com': 'github-token',
          'gitlab:gitlab.com': 'gitlab-token',
        },
      });

      expect(result.items.map(item => item.id)).toEqual([
        'gitlab.com/acme/repo#3',
        'github.com/acme/repo#4',
      ]);
      expect(result).toMatchObject({
        page: 2,
        pageSize: 2,
        total: 4,
        sources: [
          { sourceId: 'github:github.com', truncated: false },
          { sourceId: 'gitlab:gitlab.com', truncated: true },
        ],
      });
    });

    it('filters pull requests by badge', async () => {
      github.listPullRequests.mockResolvedValue({
        items: [
          pr({
            number: 1,
            badge: PullRequestBadges.NeedsReview,
            updatedAt: '2026-01-02T00:00:00Z',
          }),
          pr({ number: 2, badge: PullRequestBadges.MergeReady }),
        ],
        truncated: false,
      });
      gitlab.listPullRequests.mockResolvedValue({
        items: [
          pr({
            number: 3,
            provider: 'gitlab',
            badge: PullRequestBadges.NeedsReview,
            updatedAt: '2026-01-01T00:00:00Z',
          }),
          pr({
            number: 4,
            provider: 'gitlab',
            badge: PullRequestBadges.InProgress,
          }),
        ],
        truncated: false,
      });

      const result = await service.list({
        ...options,
        filters: { badge: PullRequestBadges.NeedsReview },
        scmTokens: {
          'github:github.com': 'github-token',
          'gitlab:gitlab.com': 'gitlab-token',
        },
      });

      expect(result.items.map(item => item.id)).toEqual([
        'github.com/acme/repo#1',
        'gitlab.com/acme/repo#3',
      ]);
      expect(result.total).toBe(2);
      expect(github.listPullRequests).toHaveBeenCalledWith({
        host: 'github.com',
        token: 'github-token',
        limit: 50,
        ownedRepositories: [],
      });
      expect(gitlab.listPullRequests).toHaveBeenCalledWith({
        host: 'gitlab.com',
        token: 'gitlab-token',
        limit: 50,
        ownedRepositories: [],
      });
    });

    it('divides the maximum number of pull requests equally across the sources queried', async () => {
      github.listPullRequests.mockResolvedValue({
        items: [],
        truncated: false,
      });
      gitlab.listPullRequests.mockResolvedValue({
        items: [],
        truncated: false,
      });

      await service.list({
        ...options,
        scmTokens: {
          'github:github.com': 'github-token',
          'gitlab:gitlab.com': 'gitlab-token',
        },
      });

      expect(github.listPullRequests).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 50 }),
      );
      expect(gitlab.listPullRequests).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 50 }),
      );
    });

    it('gives the full limit to the only source that can be queried', async () => {
      github.listPullRequests.mockResolvedValue({
        items: [],
        truncated: false,
      });

      await service.list({
        ...options,
        scmTokens: { 'github:github.com': 'github-token' },
      });

      // gitlab has no token
      expect(github.listPullRequests).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 100 }),
      );
      expect(gitlab.listPullRequests).not.toHaveBeenCalled();
    });

    it('rounds the per-source limit down', async () => {
      service = new PullRequestService({
        sourceResolver,
        providersRegistry: registry,
        catalogRepositoryService: {
          getOwnedRepositories,
        } as unknown as CatalogRepositoryService,
        logger,
        maxPullRequests: 3,
      });
      github.listPullRequests.mockResolvedValue({
        items: [],
        truncated: false,
      });
      gitlab.listPullRequests.mockResolvedValue({
        items: [],
        truncated: false,
      });

      await service.list({
        ...options,
        scmTokens: {
          'github:github.com': 'github-token',
          'gitlab:gitlab.com': 'gitlab-token',
        },
      });

      expect(github.listPullRequests).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 1 }),
      );
      expect(gitlab.listPullRequests).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 1 }),
      );
    });

    it('discards pull requests beyond the per-source limit and reports the source as truncated', async () => {
      service = new PullRequestService({
        sourceResolver,
        providersRegistry: registry,
        catalogRepositoryService: {
          getOwnedRepositories,
        } as unknown as CatalogRepositoryService,
        logger,
        maxPullRequests: 4,
      });
      github.listPullRequests.mockResolvedValue({
        items: [
          pr({ number: 1, updatedAt: '2026-01-04T00:00:00Z' }),
          pr({ number: 2, updatedAt: '2026-01-03T00:00:00Z' }),
          pr({ number: 3, updatedAt: '2026-01-02T00:00:00Z' }),
          pr({ number: 4, updatedAt: '2026-01-01T00:00:00Z' }),
        ],
        truncated: false,
      });
      gitlab.listPullRequests.mockResolvedValue({
        items: [],
        truncated: false,
      });

      const result = await service.list({
        ...options,
        scmTokens: {
          'github:github.com': 'github-token',
          'gitlab:gitlab.com': 'gitlab-token',
        },
      });

      expect(github.listPullRequests).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 2 }),
      );
      expect(result.items.map(item => item.id)).toEqual([
        'github.com/acme/repo#1',
        'github.com/acme/repo#2',
      ]);
      expect(result.total).toBe(2);
      expect(result.sources).toEqual([
        { sourceId: 'github:github.com', truncated: true },
        { sourceId: 'gitlab:gitlab.com', truncated: false },
      ]);
      expect(logger.warn).toHaveBeenCalledWith(
        "Discarded 2 pull request(s) beyond the limit of 2 from source 'github:github.com'",
      );
    });

    it('throws when the maximum is below the number of sources being queried', async () => {
      service = new PullRequestService({
        sourceResolver,
        providersRegistry: registry,
        catalogRepositoryService: {
          getOwnedRepositories,
        } as unknown as CatalogRepositoryService,
        logger,
        maxPullRequests: 1,
      });
      github.listPullRequests.mockResolvedValue({
        items: [],
        truncated: false,
      });
      gitlab.listPullRequests.mockResolvedValue({
        items: [],
        truncated: false,
      });

      await expect(
        service.list({
          ...options,
          scmTokens: {
            'github:github.com': 'github-token',
            'gitlab:gitlab.com': 'gitlab-token',
          },
        }),
      ).rejects.toThrow(
        "Invalid 'prCompass.maxPullRequests' configuration: must be at least the number of sources being queried (2), got 1.",
      );
      expect(logger.error).toHaveBeenCalledWith(
        "Invalid 'prCompass.maxPullRequests' configuration: must be at least the number of sources being queried (2), got 1.",
      );
      expect(github.listPullRequests).not.toHaveBeenCalled();
      expect(gitlab.listPullRequests).not.toHaveBeenCalled();
    });

    it.each([
      [1, 2, ['github.com/acme/repo#1', 'github.com/acme/repo#2']],
      [2, 2, ['github.com/acme/repo#3', 'github.com/acme/repo#4']],
      [2, 3, ['github.com/acme/repo#4']],
      [99, 2, []],
    ])('returns page %i with page size %i', async (page, pageSize, ids) => {
      github.listPullRequests.mockResolvedValue({
        items: Array.from({ length: 4 }, (_, i) =>
          pr({
            number: i + 1,
            badge: PullRequestBadges.InProgress,
            updatedAt: `2026-01-0${4 - i}T00:00:00Z`,
          }),
        ),
        truncated: false,
      });

      const result = await service.list({
        ...options,
        page,
        pageSize,
        scmTokens: {
          'github:github.com': 'github-token',
          'gitlab:gitlab.com': 'gitlab-token',
        },
      });

      expect(result.items.map(item => item.id)).toEqual(ids);
      expect(result).toMatchObject({ page, pageSize, total: 4 });
    });

    it('filters and summarizes pull requests across hosts before pagination', async () => {
      const date = '2026-01-01T00:00:00Z';
      const review = PullRequestBadges.NeedsReview;
      const inProgress = PullRequestBadges.InProgress;
      const githubItems = Array.from({ length: 22 }, (_, i) =>
        pr({
          host: 'github.com',
          repo: 'acme/platform',
          number: i + 1,
          title: i === 21 ? 'Refresh contributor guidelines' : 'Review docs',
          badge: i === 21 ? inProgress : review,
          updatedAt: date,
          author: {
            id: '42',
            username: 'maya',
            accountType: ScmUserAccountTypes.User,
          },
        }),
      );
      github.listPullRequests.mockResolvedValue({
        items: githubItems,
        truncated: false,
      });
      gitlab.listPullRequests.mockResolvedValue({
        items: [
          pr({
            ...githubItems[21],
            id: 'gitlab.com/acme/platform#22',
            url: 'https://gitlab.com/acme/platform/-/merge_requests/22',
            host: 'gitlab.com',
            provider: 'gitlab',
            updatedAt: '2026-02-01T00:00:00Z',
          }),
        ],
        truncated: true,
      });
      const request = {
        ...options,
        scmTokens: {
          'github:github.com': 'token',
          'gitlab:gitlab.com': 'token',
        },
        pageSize: 1,
        includeOverview: true,
      } as const;
      const result = await service.list({
        ...request,
        sort: 'oldest',
        filters: { q: 'CONTRIBUTOR', badge: inProgress },
      });

      expect(result.items.map(item => item.id)).toEqual([
        'github.com/acme/platform#22',
      ]);
      expect(result.total).toBe(2);
      expect(result.overview?.counts).toMatchObject({
        all: 2,
        InProgress: 2,
        NeedsReview: 0,
      });
      expect(
        result.overview?.filters.repositories.map(repo => repo.id),
      ).toEqual(['github.com/acme/platform', 'gitlab.com/acme/platform']);
      expect(
        result.overview?.summary.contributors.map(author => author.id),
      ).toEqual(['gitlab.com:42', 'github.com:42']);
      expect(result.overview?.summary.oldestUpdatedAt).toBe(date);
      expect(result.sources).toContainEqual({
        sourceId: 'gitlab:gitlab.com',
        truncated: true,
      });
      expect(github.listPullRequests).toHaveBeenCalledTimes(1);
      expect(github.listPullRequests).toHaveBeenCalledWith({
        host: 'github.com',
        token: 'token',
        limit: 50,
        ownedRepositories: [],
      });

      const combined = await service.list({
        ...request,
        filters: {
          q: '#22',
          repo: 'github.com/acme/platform',
          author: 'github.com:42',
        },
      });
      expect(combined.total).toBe(1);
      expect(combined.items[0].id).toBe('github.com/acme/platform#22');
      expect(combined.overview?.filters.contributors).toHaveLength(2);
    });

    it('reports a missing SCM session when no token is supplied', async () => {
      const result = await service.list({ ...options, scmTokens: {} });

      expect(result.sources).toEqual([
        {
          sourceId: 'github:github.com',
          error: SourceErrorCodes.SCM_SESSION_REQUIRED,
        },
        {
          sourceId: 'gitlab:gitlab.com',
          error: SourceErrorCodes.SCM_SESSION_REQUIRED,
        },
      ]);
      expect(github.listPullRequests).not.toHaveBeenCalled();
      expect(gitlab.listPullRequests).not.toHaveBeenCalled();
    });

    it('ignores unknown source tokens and reports each missing session', async () => {
      const result = await service.list({
        ...options,
        scmTokens: { 'github:unknown.example': 'token' },
      });

      expect(result.sources).toEqual([
        {
          sourceId: 'github:github.com',
          error: SourceErrorCodes.SCM_SESSION_REQUIRED,
        },
        {
          sourceId: 'gitlab:gitlab.com',
          error: SourceErrorCodes.SCM_SESSION_REQUIRED,
        },
      ]);
      expect(github.listPullRequests).not.toHaveBeenCalled();
      expect(gitlab.listPullRequests).not.toHaveBeenCalled();
    });

    it('reports a missing session alongside a successful source', async () => {
      const result = await service.list({
        ...options,
        scmTokens: {
          'github:github.com': 'github-token',
          'github:unknown.example': 'unknown-token',
        },
      });

      expect(result.sources).toEqual([
        { sourceId: 'github:github.com', truncated: false },
        {
          sourceId: 'gitlab:gitlab.com',
          error: SourceErrorCodes.SCM_SESSION_REQUIRED,
        },
      ]);
      expect(github.listPullRequests).toHaveBeenCalledWith(
        expect.objectContaining({
          host: 'github.com',
          token: 'github-token',
        }),
      );
      expect(gitlab.listPullRequests).not.toHaveBeenCalled();
    });

    it('returns no source statuses when no providers are registered', async () => {
      const emptyRegistry = new PullRequestProvidersRegistry();
      const emptySourceResolver = SourceResolver.fromConfig(
        new ConfigReader({}),
        {
          providersRegistry: emptyRegistry,
        },
      );
      service = new PullRequestService({
        sourceResolver: emptySourceResolver,
        providersRegistry: emptyRegistry,
        catalogRepositoryService: {
          getOwnedRepositories,
        } as unknown as CatalogRepositoryService,
        logger,
        maxPullRequests: 100,
      });
      const tokenMaps: Record<string, string>[] = [
        {},
        { 'github:github.com': 'github-token' },
      ];
      for (const scmTokens of tokenMaps) {
        const result = await service.list({ ...options, scmTokens });
        expect(result.sources).toEqual([]);
      }
    });

    it('skips discovered sources without a provider', async () => {
      jest.spyOn(registry, 'getProvider').mockReturnValue(undefined);
      const result = await service.list({
        ...options,
        scmTokens: { 'github:github.com': 'github-token' },
      });
      expect(result.sources).toEqual([]);
      expect(github.listPullRequests).not.toHaveBeenCalled();
      expect(gitlab.listPullRequests).not.toHaveBeenCalled();
    });

    it('drops malformed pull requests from a provider', async () => {
      github.listPullRequests.mockResolvedValue({
        items: [
          pr({ number: 1 }),
          pr({
            number: 2,
            updatedAt: '2026-01-02T00:00:00+02:00',
          }),
          {
            ...pr({ number: 3 }),
            badge: 'ghu_secret',
          } as unknown as PullRequest,
          {
            ...pr({ number: 4 }),
            badge: 'ghu_secret',
          } as unknown as PullRequest,
        ],
        truncated: false,
      });
      gitlab.listPullRequests.mockResolvedValue({
        items: [],
        truncated: false,
      });

      const result = await service.list({
        ...options,
        scmTokens: {
          'github:github.com': 'github-token',
          'gitlab:gitlab.com': 'gitlab-token',
        },
      });

      expect(result.total).toBe(1);
      expect(logger.warn).toHaveBeenCalledTimes(1);
      expect(logger.warn).toHaveBeenCalledWith(
        "Discarded 3 invalid pull request(s) from source 'github:github.com'",
      );
      expect(logger.warn.mock.calls[0][0]).not.toContain('ghu_secret');
    });

    it('reports FETCH_FAILED when the provider returns a malformed payload', async () => {
      github.listPullRequests.mockResolvedValue({
        truncated: false,
      } as unknown as ListPullRequestsResult);
      gitlab.listPullRequests.mockResolvedValue({
        items: [],
        truncated: false,
      });

      const result = await service.list({
        ...options,
        scmTokens: {
          'github:github.com': 'github-token',
          'gitlab:gitlab.com': 'gitlab-token',
        },
      });

      expect(result.sources).toEqual([
        { sourceId: 'github:github.com', error: SourceErrorCodes.FETCH_FAILED },
        { sourceId: 'gitlab:gitlab.com', truncated: false },
      ]);
      expect(result.items).toEqual([]);
    });

    it('removes duplicates', async () => {
      github.listPullRequests.mockResolvedValue({
        items: [
          pr({ number: 1, updatedAt: '2026-01-02T00:00:00Z' }),
          pr({ number: 1, updatedAt: '2026-01-02T00:00:00Z' }),
          pr({ number: 2, updatedAt: '2026-01-01T00:00:00Z' }),
        ],
        truncated: false,
      });
      gitlab.listPullRequests.mockResolvedValue({
        items: [],
        truncated: false,
      });

      const result = await service.list({
        ...options,
        scmTokens: {
          'github:github.com': 'github-token',
          'gitlab:gitlab.com': 'gitlab-token',
        },
      });

      expect(result.items.map(item => item.id)).toEqual([
        'github.com/acme/repo#1',
        'github.com/acme/repo#2',
      ]);
      expect(result.total).toBe(2);
      expect(logger.warn).toHaveBeenCalledWith(
        'Discarded 1 duplicate pull request(s)',
      );
    });

    it('skips the catalog service when owned repositories are not included', async () => {
      await service.list({
        ...options,
        scmTokens: {
          'github:github.com': 'github-token',
          'gitlab:gitlab.com': 'gitlab-token',
        },
      });

      expect(getOwnedRepositories).not.toHaveBeenCalled();
      expect(github.listPullRequests).toHaveBeenCalledWith(
        expect.objectContaining({ ownedRepositories: [] }),
      );
      expect(gitlab.listPullRequests).toHaveBeenCalledWith(
        expect.objectContaining({ ownedRepositories: [] }),
      );
    });

    it('matches owned repositories by lowercased source host', async () => {
      const mixedCaseHostResolver = {
        listSources: () => [
          {
            id: 'github:GitHub.com',
            type: 'github',
            host: 'GitHub.com',
            title: 'GitHub.com',
            baseUrl: 'https://GitHub.com',
          },
        ],
      } as unknown as SourceResolver;
      service = new PullRequestService({
        sourceResolver: mixedCaseHostResolver,
        providersRegistry: registry,
        catalogRepositoryService: {
          getOwnedRepositories,
        } as unknown as CatalogRepositoryService,
        logger,
        maxPullRequests: 100,
      });
      getOwnedRepositories.mockResolvedValue(
        new Map([['github.com', new Set(['acme/repo'])]]),
      );

      await service.list({
        ...options,
        includeOwnedRepositories: true,
        scmTokens: { 'github:GitHub.com': 'github-token' },
      });

      expect(github.listPullRequests).toHaveBeenCalledWith(
        expect.objectContaining({ ownedRepositories: ['acme/repo'] }),
      );
    });

    it('passes the owned repositories from the catalog service to each provider', async () => {
      getOwnedRepositories.mockResolvedValue(
        new Map([
          ['github.com', new Set(['acme/repo', 'acme/other'])],
          ['gitlab.com', new Set(['acme/repo'])],
        ]),
      );

      await service.list({
        ...options,
        includeOwnedRepositories: true,
        scmTokens: {
          'github:github.com': 'github-token',
          'gitlab:gitlab.com': 'gitlab-token',
        },
      });

      expect(getOwnedRepositories).toHaveBeenCalledWith(
        options.userCredentials,
      );
      expect(github.listPullRequests).toHaveBeenCalledWith(
        expect.objectContaining({
          ownedRepositories: ['acme/repo', 'acme/other'],
        }),
      );
      expect(gitlab.listPullRequests).toHaveBeenCalledWith(
        expect.objectContaining({ ownedRepositories: ['acme/repo'] }),
      );
    });

    it('reports a provider failure alongside another source success', async () => {
      const error = new Error('fetch failed');
      gitlab.listPullRequests.mockRejectedValue(error);

      const result = await service.list({
        ...options,
        scmTokens: {
          'github:github.com': 'github-token',
          'gitlab:gitlab.com': 'gitlab-token',
        },
      });

      expect(result.sources).toEqual(
        expect.arrayContaining([
          { sourceId: 'github:github.com', truncated: false },
          {
            sourceId: 'gitlab:gitlab.com',
            error: SourceErrorCodes.FETCH_FAILED,
          },
        ]),
      );
      expect(github.listPullRequests).toHaveBeenCalledWith(
        expect.objectContaining({
          host: 'github.com',
          token: 'github-token',
        }),
      );
      expect(logger.error).toHaveBeenCalledTimes(1);
      expect(logger.error).toHaveBeenCalledWith(
        'Failed to list pull requests',
        {
          source: 'gitlab:gitlab.com',
          code: SourceErrorCodes.FETCH_FAILED,
        },
      );
    });

    it.each([
      SourceErrorCodes.UNAUTHORIZED,
      SourceErrorCodes.FORBIDDEN,
      SourceErrorCodes.RATE_LIMITED,
      SourceErrorCodes.FETCH_FAILED,
    ])('reports provider error %s without its message', async code => {
      github.listPullRequests.mockRejectedValue(
        new PullRequestProviderError(code, 'upstream details: github-token'),
      );

      const result = await service.list({
        ...options,
        scmTokens: { 'github:github.com': 'github-token' },
      });

      expect(result.sources).toContainEqual({
        sourceId: 'github:github.com',
        error: code,
      });
      expect(logger.error).toHaveBeenCalledWith(
        'Failed to list pull requests',
        {
          source: 'github:github.com',
          code,
        },
      );
      expect(JSON.stringify(logger.error.mock.calls)).not.toContain(
        'github-token',
      );
      expect(JSON.stringify(result)).not.toContain('github-token');
    });

    it('maps an unrecognized provider error code to FETCH_FAILED', async () => {
      github.listPullRequests.mockRejectedValue(
        new PullRequestProviderError('github-token' as never),
      );

      const result = await service.list({
        ...options,
        scmTokens: { 'github:github.com': 'github-token' },
      });

      expect(result.sources).toContainEqual({
        sourceId: 'github:github.com',
        error: SourceErrorCodes.FETCH_FAILED,
      });
      expect(logger.error).toHaveBeenCalledWith(
        'Failed to list pull requests',
        {
          source: 'github:github.com',
          code: SourceErrorCodes.FETCH_FAILED,
        },
      );
    });
  });

  describe('get', () => {
    const getOptions = {
      provider: 'github',
      host: 'github.com',
      repo: 'acme/repo',
      number: 1,
    };

    it('returns the details from the source selected by provider and host', async () => {
      const expected = prDetails({
        number: 1,
        updatedAt: '2026-01-01T00:00:00Z',
      });
      github.getPullRequest.mockResolvedValue(expected);

      const details = await service.get({
        scmTokens: {
          'github:github.com': 'github-token',
          'gitlab:gitlab.com': 'gitlab-token',
        },
        ...getOptions,
      });

      expect(details).toEqual(expected);
      expect(github.getPullRequest).toHaveBeenCalledWith({
        host: 'github.com',
        token: 'github-token',
        repo: 'acme/repo',
        number: 1,
        commentsLimit: 50,
      });
      expect(gitlab.getPullRequest).not.toHaveBeenCalled();
    });

    it('matches the host and repo case-insensitively', async () => {
      github.getPullRequest.mockResolvedValue(prDetails({ number: 1 }));

      await service.get({
        scmTokens: { 'github:github.com': 'github-token' },
        ...getOptions,
        host: 'GitHub.com',
        repo: 'Acme/Repo',
      });

      expect(github.getPullRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          host: 'GitHub.com',
          repo: 'Acme/Repo',
        }),
      );
    });

    it('throws NotFoundError for an unknown host', async () => {
      const error = await service
        .get({
          scmTokens: { 'github:github.com': 'github-token' },
          ...getOptions,
          host: 'unknown.example',
        })
        .catch((err: unknown) => err as Error);

      expect(error).toBeInstanceOf(NotFoundError);
      expect(error).not.toHaveProperty('code');
      expect(github.getPullRequest).not.toHaveBeenCalled();
    });

    it('throws NotFoundError when no source combines the provider and host', async () => {
      const error = await service
        .get({
          scmTokens: {
            'github:github.com': 'github-token',
            'gitlab:gitlab.com': 'gitlab-token',
          },
          ...getOptions,
          provider: 'gitlab',
        })
        .catch((err: unknown) => err as Error);

      expect(error).toBeInstanceOf(NotFoundError);
      expect(error).not.toHaveProperty('code');
      expect(github.getPullRequest).not.toHaveBeenCalled();
      expect(gitlab.getPullRequest).not.toHaveBeenCalled();
    });

    it('throws with code SCM_SESSION_REQUIRED when no token is supplied for the host', async () => {
      const error = await service
        .get({ scmTokens: {}, ...getOptions })
        .catch((err: unknown) => err as Error);

      expect(error).toBeInstanceOf(AuthenticationError);
      expect(error).toMatchObject({
        code: SourceErrorCodes.SCM_SESSION_REQUIRED,
      });
      expect(github.getPullRequest).not.toHaveBeenCalled();
    });

    it('throws with code SCM_SESSION_REQUIRED when tokens are supplied for other hosts', async () => {
      const error = await service
        .get({
          scmTokens: { 'gitlab:gitlab.com': 'gitlab-token' },
          ...getOptions,
        })
        .catch((err: unknown) => err as Error);

      expect(error).toBeInstanceOf(AuthenticationError);
      expect(error).toMatchObject({
        code: SourceErrorCodes.SCM_SESSION_REQUIRED,
      });
      expect(github.getPullRequest).not.toHaveBeenCalled();
    });

    it('throws NotFoundError with code NOT_FOUND when the provider reports it', async () => {
      github.getPullRequest.mockRejectedValue(
        new PullRequestProviderError(
          SourceErrorCodes.NOT_FOUND,
          'upstream details: github-token',
        ),
      );

      const error = await service
        .get({
          scmTokens: { 'github:github.com': 'github-token' },
          ...getOptions,
        })
        .catch((err: unknown) => err as Error);

      expect(error).toBeInstanceOf(NotFoundError);
      expect(error).toMatchObject({ code: SourceErrorCodes.NOT_FOUND });
    });

    it('selects among sources sharing a host by the provider', async () => {
      const sharedHostResolver = SourceResolver.fromConfig(
        new ConfigReader({
          integrations: {
            github: [{ host: 'scm.example', token: 'unused' }],
            gitlab: [
              {
                host: 'scm.example',
                apiBaseUrl: 'https://scm.example/api/v4',
                token: 'unused',
              },
            ],
          },
        }),
        { providersRegistry: registry },
      );
      service = new PullRequestService({
        sourceResolver: sharedHostResolver,
        providersRegistry: registry,
        catalogRepositoryService: {
          getOwnedRepositories,
        } as unknown as CatalogRepositoryService,
        logger,
        maxPullRequests: 100,
      });

      const expected = prDetails({
        number: 1,
        host: 'scm.example',
        provider: 'gitlab',
        id: 'scm.example/acme/repo#1',
        updatedAt: '2026-01-01T00:00:00Z',
      });
      gitlab.getPullRequest.mockResolvedValue(expected);

      const details = await service.get({
        scmTokens: {
          'github:scm.example': 'github-token',
          'gitlab:scm.example': 'gitlab-token',
        },
        ...getOptions,
        provider: 'gitlab',
        host: 'scm.example',
      });

      expect(details).toEqual(expected);
      expect(gitlab.getPullRequest).toHaveBeenCalledWith(
        expect.objectContaining({ token: 'gitlab-token' }),
      );
      expect(github.getPullRequest).not.toHaveBeenCalled();
    });

    it.each([
      [
        SourceErrorCodes.UNAUTHORIZED,
        AuthenticationError,
        'The SCM rejected the credentials',
      ],
      [
        SourceErrorCodes.FORBIDDEN,
        NotAllowedError,
        'The SCM denied access to pull request',
      ],
      [SourceErrorCodes.RATE_LIMITED, RateLimitedError, 'rate limited'],
      [
        SourceErrorCodes.FETCH_FAILED,
        Error,
        "Failed to retrieve pull request 'github.com/acme/repo#1'",
      ],
    ])(
      'maps provider error %s with its code',
      async (code, errorType, message) => {
        github.getPullRequest.mockRejectedValue(
          new PullRequestProviderError(code, 'upstream details: github-token'),
        );

        const call = () =>
          service.get({
            scmTokens: { 'github:github.com': 'github-token' },
            ...getOptions,
          });

        await expect(call()).rejects.toThrow(message);
        await expect(call()).rejects.toThrow(errorType);
        await expect(call()).rejects.toMatchObject({ code });
      },
    );

    it('carries FETCH_FAILED without leaking the provider error message or cause', async () => {
      github.getPullRequest.mockRejectedValue(
        new PullRequestProviderError(
          SourceErrorCodes.FETCH_FAILED,
          'upstream details: github-token',
        ),
      );

      const error = (await service
        .get({
          scmTokens: { 'github:github.com': 'github-token' },
          ...getOptions,
        })
        .catch((err: unknown) => err as Error)) as Error;

      expect(error).toBeInstanceOf(Error);
      expect(error.message).toBe(
        "Failed to retrieve pull request 'github.com/acme/repo#1' from source 'github:github.com'",
      );
      expect(error).toMatchObject({ code: SourceErrorCodes.FETCH_FAILED });
      expect(error.cause).toBeUndefined();
      expect(JSON.stringify(error)).not.toContain('github-token');
      expect(JSON.stringify(logger.error.mock.calls)).not.toContain(
        'github-token',
      );
    });

    it('throws when the provider returns an invalid payload', async () => {
      github.getPullRequest.mockResolvedValue({
        ...prDetails({ number: 1 }),
        number: 2,
      } as unknown as PullRequestDetails);

      const error = (await service
        .get({
          scmTokens: { 'github:github.com': 'github-token' },
          ...getOptions,
        })
        .catch((err: unknown) => err as Error)) as Error;

      expect(error).not.toHaveProperty('code');
      expect(error.message).toBe(
        "Provider 'github' returned an invalid payload for pull request 'github.com/acme/repo#1'",
      );
      expect(logger.warn).toHaveBeenCalledWith(
        "Provider 'github' returned an invalid payload for pull request 'github.com/acme/repo#1'",
      );
    });

    it('throws when the provider returns a valid payload for a different pull request', async () => {
      github.getPullRequest.mockResolvedValue(
        prDetails({ repo: 'acme/other' }),
      );

      const error = (await service
        .get({
          scmTokens: { 'github:github.com': 'github-token' },
          ...getOptions,
        })
        .catch((err: unknown) => err as Error)) as Error;

      expect(error).not.toHaveProperty('code');
      expect(error.message).toBe(
        "Provider 'github' returned an invalid payload for pull request 'github.com/acme/repo#1'",
      );
      expect(logger.warn).toHaveBeenCalledWith(
        "Provider 'github' returned an invalid payload for pull request 'github.com/acme/repo#1'",
      );
    });

    it('keeps the newest comments when the provider returns more than the limit', async () => {
      const base = prDetails({ number: 1 });
      const comments = Array.from(
        { length: RECENT_COMMENTS_LIMIT + 10 },
        (_, i) => ({
          id: `${base.id}/comment/${i + 1}`,
          author: base.author,
          body: `Comment ${i + 1}`,
          createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, i + 1)).toISOString(),
        }),
      );
      github.getPullRequest.mockResolvedValue({
        ...base,
        comments,
        commentsTruncated: false,
      });

      const details = await service.get({
        scmTokens: { 'github:github.com': 'github-token' },
        ...getOptions,
      });

      expect(details.comments).toHaveLength(RECENT_COMMENTS_LIMIT);
      expect(details.comments.map(comment => comment.id)).toEqual(
        comments.slice(10).map(comment => comment.id),
      );
      expect(details.commentsTruncated).toBe(true);
      expect(logger.warn).toHaveBeenCalledWith(
        "Discarded 10 comment(s) beyond the limit of 50 returned by provider 'github' for pull request 'github.com/acme/repo#1'",
      );
    });
  });
});
