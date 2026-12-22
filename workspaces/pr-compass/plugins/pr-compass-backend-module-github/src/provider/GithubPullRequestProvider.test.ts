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
import { ConfigReader } from '@backstage/config';
import { graphqlError, requestError } from '../../__fixtures__/octokitErrors';
import { SourceErrorCodes } from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import { PullRequestProviderError } from '@red-hat-developer-hub/backstage-plugin-pr-compass-node';
import {
  githubCommentNode,
  githubPullRequestDetailsNode,
  githubPullRequestNode,
  viewerReview,
} from '../../__fixtures__/githubNode';
import { GithubPullRequestProvider } from './GithubPullRequestProvider';
import {
  MAX_GATHER_REQUESTS,
  OPEN_PULL_REQUESTS_PER_REPOSITORY,
  GITHUB_PAGE_SIZE,
} from '../constants';
import {
  buildReviewedSearchQuery,
  buildReviewRequestsSearchQuery,
} from '../api/queries';
import {
  GithubReviewDecisions,
  GithubReviewStates,
  GithubStatusCheckStates,
} from '../api/types';

const mockedGraphql = jest.fn();
const mockedDefaults = jest.fn((_arg: unknown) => mockedGraphql);

jest.mock('@octokit/graphql', () => ({
  ...jest.requireActual('@octokit/graphql'),
  graphql: {
    defaults: (arg: unknown) => mockedDefaults(arg),
  },
}));

const TOKEN = 'ghu_caller_token';
const HOST = 'github.com';
const LIST_OPTIONS = {
  host: HOST,
  token: TOKEN,
  limit: 100,
  ownedRepositories: [],
};

function searchResponse(
  nodes: Array<ReturnType<typeof githubPullRequestNode> | null>,
  options: { hasNextPage?: boolean; endCursor?: string } = {},
) {
  return {
    search: {
      pageInfo: {
        hasNextPage: options.hasNextPage ?? false,
        endCursor: options.endCursor ?? null,
      },
      nodes,
    },
  };
}

function viewerResponse(login = 'jdoe') {
  return { viewer: { login } };
}

describe('GithubPullRequestProvider', () => {
  let provider: GithubPullRequestProvider;
  let logger: ReturnType<typeof mockServices.logger.mock>;

  beforeEach(() => {
    jest.clearAllMocks();
    logger = mockServices.logger.mock();
    provider = GithubPullRequestProvider.fromConfig(
      new ConfigReader({
        integrations: { github: [{ host: HOST }] },
      }),
      { logger },
    );
  });

  describe('listPullRequests', () => {
    it('gathers direct review requests with the caller login', async () => {
      mockedGraphql.mockImplementation(
        async (query: string, variables: { searchQuery?: string }) => {
          if (query.includes('viewerLogin')) {
            return viewerResponse('jdoe');
          }
          if (variables.searchQuery?.includes('reviewed-by')) {
            return searchResponse([]);
          }
          return searchResponse([githubPullRequestNode({ number: 1 })]);
        },
      );

      const result = await provider.listPullRequests(LIST_OPTIONS);

      expect(result).toEqual({
        items: [
          expect.objectContaining({
            id: 'github.com/acme/platform#1',
            provider: 'github',
            host: HOST,
            repo: 'acme/platform',
          }),
        ],
        truncated: false,
      });
      expect(mockedGraphql).toHaveBeenCalledWith(
        expect.stringContaining('query searchPullRequests'),
        expect.objectContaining({
          searchQuery: buildReviewRequestsSearchQuery('jdoe'),
          first: GITHUB_PAGE_SIZE,
        }),
      );
    });

    it('gathers approved pull requests reviewed by the caller', async () => {
      mockedGraphql.mockImplementation(
        async (query: string, variables: { searchQuery?: string }) => {
          if (query.includes('viewerLogin')) {
            return viewerResponse('jdoe');
          }
          if (variables.searchQuery?.includes('reviewed-by')) {
            return searchResponse([
              githubPullRequestNode({
                number: 7,
                viewerLatestReview: viewerReview(GithubReviewStates.Approved),
                reviewDecision: GithubReviewDecisions.Approved,
                statusCheckRollup: {
                  state: GithubStatusCheckStates.Success,
                },
              }),
            ]);
          }
          return searchResponse([]);
        },
      );

      const result = await provider.listPullRequests(LIST_OPTIONS);

      expect(result.items).toEqual([
        expect.objectContaining({
          id: 'github.com/acme/platform#7',
          badge: 'MergeReady',
        }),
      ]);
      expect(result.truncated).toBe(false);
      expect(mockedGraphql).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          searchQuery: buildReviewedSearchQuery('jdoe'),
        }),
      );
    });

    it('uses only the caller token against the configured host', async () => {
      mockedGraphql.mockImplementation(async (query: string) => {
        if (query.includes('viewerLogin')) {
          return viewerResponse();
        }
        return searchResponse([]);
      });

      await provider.listPullRequests(LIST_OPTIONS);

      expect(mockedDefaults).toHaveBeenCalledWith({
        baseUrl: 'https://api.github.com',
        headers: { authorization: `Bearer ${TOKEN}` },
      });
    });

    it('resolves the apiBaseUrl of GitHub Enterprise hosts', async () => {
      const gheProvider = GithubPullRequestProvider.fromConfig(
        new ConfigReader({
          integrations: { github: [{ host: 'ghe.example.com' }] },
        }),
        { logger },
      );
      mockedGraphql.mockImplementation(async (query: string) => {
        if (query.includes('viewerLogin')) {
          return viewerResponse();
        }
        return searchResponse([]);
      });

      await gheProvider.listPullRequests({
        ...LIST_OPTIONS,
        host: 'ghe.example.com',
      });

      expect(mockedDefaults).toHaveBeenCalledWith(
        expect.objectContaining({ baseUrl: 'https://ghe.example.com/api/v3' }),
      );
    });

    it('fetches pages of both searches until they are exhausted', async () => {
      mockedGraphql.mockImplementation(
        async (
          query: string,
          variables: { after?: string; searchQuery?: string },
        ) => {
          if (query.includes('viewerLogin')) {
            return viewerResponse();
          }
          if (variables.searchQuery?.includes('reviewed-by')) {
            return searchResponse([]);
          }
          if (!variables.after) {
            return searchResponse(
              Array.from({ length: GITHUB_PAGE_SIZE }, (_, i) =>
                githubPullRequestNode({ number: i + 1 }),
              ),
              { hasNextPage: true, endCursor: 'cursor-1' },
            );
          }
          return searchResponse([githubPullRequestNode({ number: 999 })]);
        },
      );

      const result = await provider.listPullRequests({
        ...LIST_OPTIONS,
        limit: GITHUB_PAGE_SIZE * 2,
      });

      expect(result.items).toHaveLength(GITHUB_PAGE_SIZE + 1);
      expect(result.truncated).toBe(false);
      // viewer + two review request pages + one approved search page
      expect(mockedGraphql).toHaveBeenCalledTimes(4);
      expect(mockedGraphql).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ after: 'cursor-1' }),
      );
    });

    it('deduplicates pull requests across the searches', async () => {
      const requested = githubPullRequestNode({ number: 1 });
      mockedGraphql.mockImplementation(async (query: string) => {
        if (query.includes('viewerLogin')) {
          return viewerResponse();
        }
        return searchResponse([requested]);
      });

      const result = await provider.listPullRequests(LIST_OPTIONS);

      expect(result.items.map(item => item.id)).toEqual([
        'github.com/acme/platform#1',
      ]);
    });

    describe('owned repositories', () => {
      it('gathers their open pull requests as not awaiting review', async () => {
        mockedGraphql.mockImplementation(
          async (query: string, _variables: Record<string, unknown>) => {
            if (query.includes('viewerLogin')) {
              return viewerResponse('jdoe');
            }
            if (query.includes('ownedRepositories')) {
              return {
                r0: {
                  pullRequests: {
                    totalCount: 1,
                    nodes: [githubPullRequestNode({ number: 5 })],
                  },
                },
              };
            }
            return searchResponse([]);
          },
        );

        const result = await provider.listPullRequests({
          ...LIST_OPTIONS,
          ownedRepositories: ['acme/platform'],
        });

        expect(result.items).toEqual([
          expect.objectContaining({
            id: 'github.com/acme/platform#5',
            badge: 'InProgress',
          }),
        ]);
        expect(result.truncated).toBe(false);
        expect(mockedGraphql).toHaveBeenCalledWith(
          expect.stringContaining('r0: repository'),
          expect.objectContaining({
            owner0: 'acme',
            name0: 'platform',
            first: OPEN_PULL_REQUESTS_PER_REPOSITORY,
          }),
        );
      });

      it("excludes the viewer's own pull requests", async () => {
        mockedGraphql.mockImplementation(async (query: string) => {
          if (query.includes('viewerLogin')) {
            return viewerResponse('jdoe');
          }
          if (query.includes('ownedRepositories')) {
            return {
              r0: {
                pullRequests: {
                  totalCount: 2,
                  nodes: [
                    githubPullRequestNode({
                      number: 5,
                      author: {
                        __typename: 'User',
                        login: 'jdoe',
                        avatarUrl: 'https://avatars.example/jdoe',
                      },
                    }),
                    githubPullRequestNode({ number: 6 }),
                  ],
                },
              },
            };
          }
          return searchResponse([]);
        });

        const result = await provider.listPullRequests({
          ...LIST_OPTIONS,
          ownedRepositories: ['acme/platform'],
        });

        expect(result.items.map(item => item.id)).toEqual([
          'github.com/acme/platform#6',
        ]);
        expect(logger.warn).not.toHaveBeenCalled();
      });

      it('reports truncation when a repository has more open pull requests', async () => {
        mockedGraphql.mockImplementation(async (query: string) => {
          if (query.includes('viewerLogin')) {
            return viewerResponse('jdoe');
          }
          if (query.includes('ownedRepositories')) {
            return {
              r0: {
                pullRequests: {
                  totalCount: 12,
                  nodes: [githubPullRequestNode({ number: 5 })],
                },
              },
            };
          }
          return searchResponse([]);
        });

        const result = await provider.listPullRequests({
          ...LIST_OPTIONS,
          ownedRepositories: ['acme/platform'],
        });

        expect(result.items).toHaveLength(1);
        expect(result.truncated).toBe(true);
      });

      it('stops querying repositories once the gather cap is reached', async () => {
        const repositories = Array.from(
          { length: 26 },
          (_, i) => `acme/repo-${i}`,
        );
        mockedGraphql.mockImplementation(async (query: string) => {
          if (query.includes('viewerLogin')) {
            return viewerResponse('jdoe');
          }
          if (query.includes('ownedRepositories')) {
            return {
              r0: {
                pullRequests: {
                  totalCount: 1,
                  nodes: [githubPullRequestNode({ number: 5 })],
                },
              },
            };
          }
          return searchResponse([]);
        });

        const result = await provider.listPullRequests({
          ...LIST_OPTIONS,
          limit: 1,
          ownedRepositories: repositories,
        });

        expect(result.items).toHaveLength(1);
        expect(result.truncated).toBe(true);
        expect(mockedGraphql).not.toHaveBeenCalledWith(
          expect.any(String),
          expect.objectContaining({ owner25: expect.anything() }),
        );
      });

      it('deduplicates owned pull requests against review requests', async () => {
        const requested = githubPullRequestNode({ number: 5 });
        mockedGraphql.mockImplementation(async (query: string) => {
          if (query.includes('viewerLogin')) {
            return viewerResponse('jdoe');
          }
          if (query.includes('ownedRepositories')) {
            return {
              r0: {
                pullRequests: { totalCount: 1, nodes: [requested] },
              },
            };
          }
          return searchResponse([requested]);
        });

        const result = await provider.listPullRequests({
          ...LIST_OPTIONS,
          ownedRepositories: ['acme/platform'],
        });

        expect(result.items).toEqual([
          expect.objectContaining({
            id: 'github.com/acme/platform#5',
            badge: 'NeedsReview',
          }),
        ]);
      });
    });

    it('warns once per gather about all unusable nodes', async () => {
      mockedGraphql.mockImplementation(
        async (
          query: string,
          variables: { after?: string; searchQuery?: string },
        ) => {
          if (query.includes('viewerLogin')) {
            return viewerResponse();
          }
          if (variables.searchQuery?.includes('reviewed-by')) {
            return searchResponse([]);
          }
          if (!variables.after) {
            return searchResponse(
              [null, githubPullRequestNode({ number: 1 })],
              { hasNextPage: true, endCursor: 'cursor-1' },
            );
          }
          return searchResponse([
            githubPullRequestNode({ repository: undefined }),
          ]);
        },
      );

      await provider.listPullRequests(LIST_OPTIONS);

      expect(logger.warn).toHaveBeenCalledTimes(1);
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('Skipped 2'),
      );
    });

    it('skips the approved search when review requests fill the cap', async () => {
      mockedGraphql.mockImplementation(
        async (query: string, variables: { searchQuery?: string }) => {
          if (query.includes('viewerLogin')) {
            return viewerResponse();
          }
          if (variables.searchQuery?.includes('reviewed-by')) {
            throw new Error('the approved search should not run');
          }
          return searchResponse([githubPullRequestNode({ number: 1 })]);
        },
      );

      const result = await provider.listPullRequests({
        ...LIST_OPTIONS,
        limit: 1,
      });

      expect(result.items.map(item => item.id)).toEqual([
        'github.com/acme/platform#1',
      ]);
      expect(result.truncated).toBe(false);
    });

    it('requests at most the remaining gather cap', async () => {
      mockedGraphql.mockImplementation(async (query: string) => {
        if (query.includes('viewerLogin')) {
          return viewerResponse();
        }
        return searchResponse([]);
      });

      await provider.listPullRequests({ ...LIST_OPTIONS, limit: 3 });

      expect(mockedGraphql).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ first: 3 }),
      );
    });

    it('reports truncation when the gather cap cuts the search short', async () => {
      mockedGraphql.mockImplementation(async (query: string) => {
        if (query.includes('viewerLogin')) {
          return viewerResponse();
        }
        return searchResponse([githubPullRequestNode({ number: 1 })], {
          hasNextPage: true,
          endCursor: 'cursor-1',
        });
      });

      const result = await provider.listPullRequests({
        ...LIST_OPTIONS,
        limit: 1,
      });

      expect(result.items).toHaveLength(1);
      expect(result.truncated).toBe(true);
    });

    it('bounds the number of search requests and reports truncation', async () => {
      let page = 0;
      mockedGraphql.mockImplementation(async (query: string) => {
        if (query.includes('viewerLogin')) {
          return viewerResponse();
        }
        page += 1;
        const offset = (page - 1) * GITHUB_PAGE_SIZE;
        return searchResponse(
          Array.from({ length: GITHUB_PAGE_SIZE }, (_, i) =>
            githubPullRequestNode({ number: offset + i + 1 }),
          ),
          { hasNextPage: true, endCursor: `cursor-${page}` },
        );
      });

      const result = await provider.listPullRequests({
        ...LIST_OPTIONS,
        limit: GITHUB_PAGE_SIZE * MAX_GATHER_REQUESTS,
      });

      expect(mockedGraphql).toHaveBeenCalledTimes(1 + MAX_GATHER_REQUESTS);
      expect(result.items).toHaveLength(GITHUB_PAGE_SIZE * MAX_GATHER_REQUESTS);
      expect(result.truncated).toBe(true);
    });

    it('deduplicates pull requests that appear in multiple pages', async () => {
      mockedGraphql.mockImplementation(
        async (query: string, variables: { after?: string }) => {
          if (query.includes('viewerLogin')) {
            return viewerResponse();
          }
          if (!variables.after) {
            return searchResponse([githubPullRequestNode({ number: 1 })], {
              hasNextPage: true,
              endCursor: 'cursor-1',
            });
          }
          return searchResponse([githubPullRequestNode({ number: 1 })]);
        },
      );

      const result = await provider.listPullRequests(LIST_OPTIONS);

      expect(result.items.map(item => item.id)).toEqual([
        'github.com/acme/platform#1',
      ]);
      expect(logger.warn).not.toHaveBeenCalled();
    });

    it.each([
      ['expired credentials', requestError(401), SourceErrorCodes.UNAUTHORIZED],
      [
        'throttling',
        requestError(403, { 'x-ratelimit-remaining': '0' }),
        SourceErrorCodes.RATE_LIMITED,
      ],
      [
        'secondary rate limit',
        requestError(403, { 'retry-after': '60' }),
        SourceErrorCodes.RATE_LIMITED,
      ],
      ['too many requests', requestError(429), SourceErrorCodes.RATE_LIMITED],
      [
        'too many requests with retry-after',
        requestError(429, { 'retry-after': '30' }),
        SourceErrorCodes.RATE_LIMITED,
      ],
      [
        'inaccessible repositories',
        requestError(403),
        SourceErrorCodes.FORBIDDEN,
      ],
      ['missing host', requestError(404), SourceErrorCodes.NOT_FOUND],
      [
        'rejected credentials in the GraphQL body',
        graphqlError([{ type: 'BAD_CREDENTIALS', message: 'Bad credentials' }]),
        SourceErrorCodes.UNAUTHORIZED,
      ],
      [
        'GraphQL rate limit',
        graphqlError([
          { type: 'RATE_LIMITED', message: 'API rate limit exceeded' },
        ]),
        SourceErrorCodes.RATE_LIMITED,
      ],
      [
        'GraphQL not found',
        graphqlError([
          { type: 'NOT_FOUND', message: 'Could not resolve to a Repository' },
        ]),
        SourceErrorCodes.NOT_FOUND,
      ],
      [
        'network failure',
        new Error('socket hang up'),
        SourceErrorCodes.FETCH_FAILED,
      ],
    ])('reports a safe error for %s', async (_name, error, expectedCode) => {
      mockedGraphql.mockRejectedValue(error);

      await expect(
        provider.listPullRequests(LIST_OPTIONS),
      ).rejects.toMatchObject({ code: expectedCode });
    });

    it('reports a missing GitHub integration for the host', async () => {
      await expect(
        provider.listPullRequests({
          ...LIST_OPTIONS,
          host: 'unknown.example.com',
        }),
      ).rejects.toMatchObject({ code: SourceErrorCodes.FETCH_FAILED });
    });

    it('does not leak the caller token in errors or logs', async () => {
      mockedGraphql.mockRejectedValue(requestError(401));

      const error: unknown = await provider
        .listPullRequests(LIST_OPTIONS)
        .catch((caught: unknown) => caught);

      const logged = JSON.stringify(
        logger.error.mock.calls.concat(logger.warn.mock.calls),
      );
      expect(String((error as Error)?.message ?? '')).not.toContain(TOKEN);
      expect(logged).not.toContain(TOKEN);
    });
  });

  describe('getPullRequest', () => {
    it('fetches a single pull request with the caller token', async () => {
      mockedGraphql.mockResolvedValue({
        viewer: { login: 'jdoe' },
        repository: {
          pullRequest: githubPullRequestDetailsNode(
            {
              number: 42,
              repository: { nameWithOwner: 'acme/platform' },
            },
            [githubCommentNode()],
          ),
        },
      });

      const details = await provider.getPullRequest({
        host: HOST,
        token: TOKEN,
        repo: 'acme/platform',
        number: 42,
        commentsLimit: 50,
      });

      expect(mockedGraphql).toHaveBeenCalledWith(
        expect.stringContaining('query pullRequest'),
        expect.objectContaining({
          owner: 'acme',
          name: 'platform',
          number: 42,
          commentsFirst: 50,
        }),
      );
      expect(details.id).toBe('github.com/acme/platform#42');
      expect(details.comments).toHaveLength(1);
    });

    it('classifies a direct review request as NeedsReview', async () => {
      mockedGraphql.mockResolvedValue({
        viewer: { login: 'jdoe' },
        repository: {
          pullRequest: githubPullRequestDetailsNode({
            number: 42,
            repository: { nameWithOwner: 'acme/platform' },
            reviewRequests: {
              nodes: [
                { requestedReviewer: { __typename: 'User', login: 'jdoe' } },
              ],
            },
          }),
        },
      });

      const details = await provider.getPullRequest({
        host: HOST,
        token: TOKEN,
        repo: 'acme/platform',
        number: 42,
        commentsLimit: 50,
      });

      expect(details.badge).toBe('NeedsReview');
    });

    it("classifies a team review request via the caller's teams", async () => {
      const fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(
          JSON.stringify([{ organization: { login: 'acme' }, slug: 'devs' }]),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          },
        ),
      );
      mockedGraphql.mockResolvedValue({
        viewer: { login: 'jdoe' },
        repository: {
          pullRequest: githubPullRequestDetailsNode({
            number: 42,
            repository: { nameWithOwner: 'acme/platform' },
            reviewRequests: {
              nodes: [
                {
                  requestedReviewer: {
                    __typename: 'Team',
                    combinedSlug: 'acme/devs',
                  },
                },
              ],
            },
          }),
        },
      });

      try {
        const details = await provider.getPullRequest({
          host: HOST,
          token: TOKEN,
          repo: 'acme/platform',
          number: 42,
          commentsLimit: 50,
        });

        expect(details.badge).toBe('NeedsReview');
        expect(fetchSpy).toHaveBeenCalledWith(
          expect.stringContaining('/user/teams'),
          expect.objectContaining({
            headers: expect.objectContaining({
              authorization: expect.stringContaining(TOKEN),
            }),
          }),
        );
      } finally {
        fetchSpy.mockRestore();
      }
    });

    it('classifies an enterprise team request without fetching the teams', async () => {
      const fetchSpy = jest.spyOn(globalThis, 'fetch');
      mockedGraphql.mockResolvedValue({
        viewer: { login: 'jdoe' },
        repository: {
          pullRequest: githubPullRequestDetailsNode({
            number: 42,
            repository: { nameWithOwner: 'acme/platform' },
            reviewRequests: {
              nodes: [
                {
                  requestedReviewer: {
                    __typename: 'EnterpriseTeam',
                    combinedSlug: 'acme/devs',
                    isViewerMember: true,
                  },
                },
              ],
            },
          }),
        },
      });

      const details = await provider.getPullRequest({
        host: HOST,
        token: TOKEN,
        repo: 'acme/platform',
        number: 42,
        commentsLimit: 50,
      });

      expect(details.badge).toBe('NeedsReview');
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('does not fetch the caller teams without a team request', async () => {
      const fetchSpy = jest.spyOn(globalThis, 'fetch');
      mockedGraphql.mockResolvedValue({
        viewer: { login: 'jdoe' },
        repository: {
          pullRequest: githubPullRequestDetailsNode(
            {
              number: 42,
              repository: { nameWithOwner: 'acme/platform' },
            },
            [githubCommentNode()],
          ),
        },
      });

      const details = await provider.getPullRequest({
        host: HOST,
        token: TOKEN,
        repo: 'acme/platform',
        number: 42,
        commentsLimit: 50,
      });

      expect(details.badge).toBe('InProgress');
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('reports a missing pull request as NOT_FOUND', async () => {
      mockedGraphql.mockResolvedValue({ repository: null });

      await expect(
        provider.getPullRequest({
          host: HOST,
          token: TOKEN,
          repo: 'acme/platform',
          number: 42,
          commentsLimit: 50,
        }),
      ).rejects.toMatchObject({ code: SourceErrorCodes.NOT_FOUND });
    });

    it('reports a GraphQL not-found error as NOT_FOUND', async () => {
      mockedGraphql.mockRejectedValue(
        graphqlError([
          { type: 'NOT_FOUND', message: 'Could not resolve to a Repository' },
        ]),
      );

      await expect(
        provider.getPullRequest({
          host: HOST,
          token: TOKEN,
          repo: 'acme/platform',
          number: 42,
          commentsLimit: 50,
        }),
      ).rejects.toMatchObject({ code: SourceErrorCodes.NOT_FOUND });
    });

    it('reports an invalid repository as NOT_FOUND', async () => {
      await expect(
        provider.getPullRequest({
          host: HOST,
          token: TOKEN,
          repo: 'not-a-repo',
          number: 42,
          commentsLimit: 50,
        }),
      ).rejects.toMatchObject({ code: SourceErrorCodes.NOT_FOUND });

      expect(mockedGraphql).not.toHaveBeenCalled();
    });

    it('reports expired credentials as UNAUTHORIZED', async () => {
      mockedGraphql.mockRejectedValue(
        graphqlError([{ type: 'BAD_CREDENTIALS', message: 'Bad credentials' }]),
      );

      await expect(
        provider.getPullRequest({
          host: HOST,
          token: TOKEN,
          repo: 'acme/platform',
          number: 42,
          commentsLimit: 50,
        }),
      ).rejects.toMatchObject({ code: SourceErrorCodes.UNAUTHORIZED });
    });

    it('passes provider errors through unchanged', async () => {
      const error = new PullRequestProviderError(
        SourceErrorCodes.RATE_LIMITED,
        'already classified',
      );
      mockedGraphql.mockRejectedValue(error);

      await expect(
        provider.getPullRequest({
          host: HOST,
          token: TOKEN,
          repo: 'acme/platform',
          number: 42,
          commentsLimit: 50,
        }),
      ).rejects.toBe(error);
    });
  });
});
