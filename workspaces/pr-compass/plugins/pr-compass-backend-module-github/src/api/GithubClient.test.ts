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

import { ConfigReader } from '@backstage/config';
import { githubPullRequestNode } from '../../__fixtures__/githubNode';
import { GithubClient } from './GithubClient';

const mockedGraphql = jest.fn();
const mockedDefaults = jest.fn((_arg: unknown) => mockedGraphql);

jest.mock('@octokit/graphql', () => ({
  ...jest.requireActual('@octokit/graphql'),
  graphql: {
    defaults: (arg: unknown) => mockedDefaults(arg),
  },
}));

const HOST = 'github.com';
const TOKEN = 'ghu_caller_token';
const VIEWER_LOGIN = 'jdoe';

describe('GithubClient', () => {
  let client: GithubClient;

  beforeEach(() => {
    jest.clearAllMocks();
    client = new GithubClient(
      new ConfigReader({ integrations: { github: [{ host: HOST }] } }),
    );
  });

  it('creates request clients with only the caller token', async () => {
    mockedGraphql.mockResolvedValue({ viewer: { login: VIEWER_LOGIN } });

    await client.getViewerLogin({ host: HOST, token: TOKEN });

    expect(mockedDefaults).toHaveBeenCalledWith({
      baseUrl: 'https://api.github.com',
      headers: { authorization: `Bearer ${TOKEN}` },
    });
  });

  it('resolves the apiBaseUrl of GitHub Enterprise hosts', async () => {
    const gheClient = new GithubClient(
      new ConfigReader({
        integrations: { github: [{ host: 'ghe.example.com' }] },
      }),
    );
    mockedGraphql.mockResolvedValue({ viewer: { login: VIEWER_LOGIN } });

    await gheClient.getViewerLogin({ host: 'ghe.example.com', token: TOKEN });

    expect(mockedDefaults).toHaveBeenCalledWith(
      expect.objectContaining({ baseUrl: 'https://ghe.example.com/api/v3' }),
    );
  });

  it('resolves the login of the caller', async () => {
    mockedGraphql.mockResolvedValue({ viewer: { login: VIEWER_LOGIN } });

    await expect(
      client.getViewerLogin({ host: HOST, token: TOKEN }),
    ).resolves.toBe(VIEWER_LOGIN);
    expect(mockedGraphql).toHaveBeenCalledWith(
      expect.stringContaining('query viewerLogin'),
    );
  });

  describe('searchPullRequests', () => {
    it('maps a page of results', async () => {
      mockedGraphql.mockResolvedValue({
        search: {
          pageInfo: { hasNextPage: true, endCursor: 'cursor-1' },
          nodes: [githubPullRequestNode({ number: 1 }), null],
        },
      });

      const page = await client.searchPullRequests({
        host: HOST,
        token: TOKEN,
        searchQuery: 'is:pr',
        requestedReview: true,
        first: 50,
      });

      expect(page.items.map(pullRequest => pullRequest.id)).toEqual([
        'github.com/acme/platform#1',
      ]);
      expect(page.skippedCount).toBe(1);
      expect(page.hasNextPage).toBe(true);
      expect(page.endCursor).toBe('cursor-1');
    });

    it('counts unmappable nodes as skipped', async () => {
      mockedGraphql.mockResolvedValue({
        search: {
          pageInfo: { hasNextPage: false, endCursor: null },
          nodes: [
            githubPullRequestNode({ repository: undefined }),
            githubPullRequestNode({ number: 2 }),
          ],
        },
      });

      const page = await client.searchPullRequests({
        host: HOST,
        token: TOKEN,
        searchQuery: 'is:pr',
        requestedReview: true,
        first: 50,
      });

      expect(page.items.map(pullRequest => pullRequest.number)).toEqual([2]);
      expect(page.skippedCount).toBe(1);
    });
  });

  describe('getPullRequest', () => {
    const OPTIONS = {
      host: HOST,
      token: TOKEN,
      owner: 'acme',
      name: 'platform',
      number: 42,
    };

    it('clamps the comments page size to the GitHub maximum', async () => {
      mockedGraphql.mockResolvedValue({ repository: null });

      await client
        .getPullRequest({ ...OPTIONS, commentsLimit: 500 })
        .catch((error: unknown) => error);

      expect(mockedGraphql).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ commentsFirst: 100 }),
      );
    });

    it('clamps the comments page size to a minimum of one', async () => {
      mockedGraphql.mockResolvedValue({ repository: null });

      await client
        .getPullRequest({ ...OPTIONS, commentsLimit: 0 })
        .catch((error: unknown) => error);

      expect(mockedGraphql).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ commentsFirst: 1 }),
      );
    });

    it('returns null when the repository is not visible', async () => {
      mockedGraphql.mockResolvedValue({ repository: null });

      await expect(
        client.getPullRequest({ ...OPTIONS, commentsLimit: 50 }),
      ).resolves.toBeNull();
    });

    it('returns null when the pull request does not exist', async () => {
      mockedGraphql.mockResolvedValue({ repository: { pullRequest: null } });

      await expect(
        client.getPullRequest({ ...OPTIONS, commentsLimit: 50 }),
      ).resolves.toBeNull();
    });
  });

  describe('getOwnedRepositoryPullRequests', () => {
    const OPTIONS = {
      host: HOST,
      token: TOKEN,
      viewerLogin: VIEWER_LOGIN,
      first: 10,
    };

    it('skips invalid repository paths without a request', async () => {
      const page = await client.getOwnedRepositoryPullRequests({
        ...OPTIONS,
        repositories: ['not-a-repo', 'acme/platform/extra'],
      });

      expect(page).toEqual({ items: [], skippedCount: 2, truncated: false });
      expect(mockedGraphql).not.toHaveBeenCalled();
    });

    it('maps the results of each repository alias', async () => {
      mockedGraphql.mockResolvedValue({
        r0: {
          pullRequests: {
            totalCount: 1,
            nodes: [githubPullRequestNode({ number: 1 })],
          },
        },
        r1: { pullRequests: { totalCount: 0, nodes: [] } },
      });

      const page = await client.getOwnedRepositoryPullRequests({
        ...OPTIONS,
        repositories: ['acme/platform', 'acme/other'],
      });

      expect(page.items.map(pullRequest => pullRequest.id)).toEqual([
        'github.com/acme/platform#1',
      ]);
      expect(mockedGraphql).toHaveBeenCalledWith(
        expect.stringContaining('r1: repository'),
        expect.objectContaining({ owner1: 'acme', name1: 'other' }),
      );
    });

    it('counts unresolvable repositories as skipped', async () => {
      mockedGraphql.mockResolvedValue({ r0: null });

      const page = await client.getOwnedRepositoryPullRequests({
        ...OPTIONS,
        repositories: ['acme/platform'],
      });

      expect(page.items).toEqual([]);
      expect(page.skippedCount).toBe(1);
    });

    it('reports truncation when a repository has more open pull requests', async () => {
      mockedGraphql.mockResolvedValue({
        r0: {
          pullRequests: {
            totalCount: 12,
            nodes: [githubPullRequestNode({ number: 1 })],
          },
        },
      });

      const page = await client.getOwnedRepositoryPullRequests({
        ...OPTIONS,
        repositories: ['acme/platform'],
      });

      expect(page.truncated).toBe(true);
    });

    it("excludes the viewer's own pull requests", async () => {
      mockedGraphql.mockResolvedValue({
        r0: {
          pullRequests: {
            totalCount: 2,
            nodes: [
              githubPullRequestNode({
                number: 5,
                author: {
                  __typename: 'User',
                  login: VIEWER_LOGIN,
                  avatarUrl: `https://avatars.example/${VIEWER_LOGIN}`,
                },
              }),
              githubPullRequestNode({ number: 6 }),
            ],
          },
        },
      });

      const page = await client.getOwnedRepositoryPullRequests({
        ...OPTIONS,
        repositories: ['acme/platform'],
      });

      expect(page.items.map(pullRequest => pullRequest.number)).toEqual([6]);
    });
  });
});
