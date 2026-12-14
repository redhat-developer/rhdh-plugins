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
  PullRequestBadges,
  ScmUserAccountTypes,
  SourceErrorCodes,
  type PullRequest,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import {
  PullRequestProviderError,
  type PullRequestProvider,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-node';
import { pr } from '../../__fixtures__';
import { createMockPullRequestProvider } from '../../__fixtures__/mockPullRequestProvider';
import { PullRequestProvidersRegistry } from '../providers/PullRequestProvidersRegistry';
import type { CatalogRepositoryService } from './CatalogRepositoryService';
import { PullRequestService } from './PullRequestService';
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
    github.listPullRequests.mockResolvedValue({ items: [], truncated: false });
    gitlab.listPullRequests.mockResolvedValue({ items: [], truncated: false });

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
    github.listPullRequests.mockResolvedValue({ items: [], truncated: false });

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
    github.listPullRequests.mockResolvedValue({ items: [], truncated: false });
    gitlab.listPullRequests.mockResolvedValue({ items: [], truncated: false });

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
    github.listPullRequests.mockResolvedValue({ items: [], truncated: false });
    gitlab.listPullRequests.mockResolvedValue({ items: [], truncated: false });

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
      scmTokens: { 'github:github.com': 'token', 'gitlab:gitlab.com': 'token' },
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
    expect(result.overview?.filters.repositories.map(repo => repo.id)).toEqual([
      'github.com/acme/platform',
      'gitlab.com/acme/platform',
    ]);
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
    gitlab.listPullRequests.mockResolvedValue({ items: [], truncated: false });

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

  it('removes duplicates', async () => {
    github.listPullRequests.mockResolvedValue({
      items: [
        pr({ number: 1, updatedAt: '2026-01-02T00:00:00Z' }),
        pr({ number: 1, updatedAt: '2026-01-02T00:00:00Z' }),
        pr({ number: 2, updatedAt: '2026-01-01T00:00:00Z' }),
      ],
      truncated: false,
    });
    gitlab.listPullRequests.mockResolvedValue({ items: [], truncated: false });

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

    expect(getOwnedRepositories).toHaveBeenCalledWith(options.userCredentials);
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
    expect(logger.error).toHaveBeenCalledWith('Failed to list pull requests', {
      source: 'gitlab:gitlab.com',
      code: SourceErrorCodes.FETCH_FAILED,
    });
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
    expect(logger.error).toHaveBeenCalledWith('Failed to list pull requests', {
      source: 'github:github.com',
      code,
    });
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
    expect(logger.error).toHaveBeenCalledWith('Failed to list pull requests', {
      source: 'github:github.com',
      code: SourceErrorCodes.FETCH_FAILED,
    });
  });
});
