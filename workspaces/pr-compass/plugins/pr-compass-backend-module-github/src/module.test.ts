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

import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import { requestError } from '../__fixtures__/octokitErrors';
import { SourceErrorCodes } from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import prCompassPlugin from '@red-hat-developer-hub/backstage-plugin-pr-compass-backend';
import request from 'supertest';
import type { Server } from 'http';
import {
  githubPullRequestDetailsNode,
  githubPullRequestNode,
  githubCommentNode,
} from '../__fixtures__/githubNode';
import { prCompassModuleGithub } from './module';

const mockedGraphql = jest.fn();

jest.mock('@octokit/graphql', () => ({
  ...jest.requireActual('@octokit/graphql'),
  graphql: {
    defaults: () => mockedGraphql,
  },
}));

const SCM_TOKENS = JSON.stringify({
  'github:github.com': 'ghu_caller_token',
});

function searchResponse(
  nodes: Array<ReturnType<typeof githubPullRequestNode> | null>,
  options: { hasNextPage?: boolean } = {},
) {
  return {
    search: {
      pageInfo: {
        hasNextPage: options.hasNextPage ?? false,
        endCursor: null,
      },
      nodes,
    },
  };
}

describe('prCompassModuleGithub', () => {
  let server: Server;

  beforeAll(async () => {
    ({ server } = await startTestBackend({
      features: [
        prCompassPlugin,
        prCompassModuleGithub,
        catalogServiceMock.factory({ entities: [] }),
        mockServices.rootConfig.factory({
          data: {
            integrations: { github: [{ host: 'github.com' }] },
            prCompass: { maxPullRequests: 10 },
          },
        }),
        mockServices.auth.factory(),
        mockServices.httpAuth.factory(),
      ],
    }));
  });

  afterAll(() => {
    server?.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('registers the GitHub provider as a source', async () => {
    const res = await request(server)
      .get('/api/pr-compass/sources')
      .set('Authorization', 'Bearer mock-user-token');

    expect(res.status).toBe(200);
    expect(res.body.sources).toEqual([
      {
        id: 'github:github.com',
        type: 'github',
        host: 'github.com',
        title: 'github.com',
        baseUrl: 'https://github.com',
      },
    ]);
  });

  it('returns the review requests of the caller through the API', async () => {
    mockedGraphql.mockImplementation(async (query: string) => {
      if (query.includes('viewerLogin')) {
        return { viewer: { login: 'jdoe' } };
      }
      return searchResponse([
        githubPullRequestNode({ number: 1 }),
        githubPullRequestNode({
          number: 2,
          isDraft: true,
          repository: { nameWithOwner: 'acme/drafts' },
        }),
        githubPullRequestNode({
          number: 3,
          repository: { nameWithOwner: 'outside/catalog' },
        }),
      ]);
    });

    const res = await request(server)
      .get('/api/pr-compass/pull-requests')
      .set('Authorization', 'Bearer mock-user-token')
      .set('X-SCM-Tokens', SCM_TOKENS);

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    // Requests outside the catalog are included.
    expect(res.body.items.map((item: { id: string }) => item.id)).toEqual(
      expect.arrayContaining(['github.com/outside/catalog#3']),
    );
    expect(res.body.sources).toEqual([
      { sourceId: 'github:github.com', truncated: false },
    ]);
  });

  it('filters the returned badge through the API', async () => {
    mockedGraphql.mockImplementation(async (query: string) => {
      if (query.includes('viewerLogin')) {
        return { viewer: { login: 'jdoe' } };
      }
      return searchResponse([
        githubPullRequestNode({ number: 1 }),
        githubPullRequestNode({
          number: 2,
          isDraft: true,
          repository: { nameWithOwner: 'acme/drafts' },
        }),
      ]);
    });

    const res = await request(server)
      .get('/api/pr-compass/pull-requests?badge=InProgress')
      .set('Authorization', 'Bearer mock-user-token')
      .set('X-SCM-Tokens', SCM_TOKENS);

    expect(res.status).toBe(200);
    expect(res.body.items.map((item: { id: string }) => item.id)).toEqual([
      'github.com/acme/drafts#2',
    ]);
  });

  it('reports truncation through the API', async () => {
    mockedGraphql.mockImplementation(async (query: string) => {
      if (query.includes('viewerLogin')) {
        return { viewer: { login: 'jdoe' } };
      }
      return searchResponse([githubPullRequestNode({ number: 1 })], {
        hasNextPage: true,
      });
    });

    const res = await request(server)
      .get('/api/pr-compass/pull-requests')
      .set('Authorization', 'Bearer mock-user-token')
      .set('X-SCM-Tokens', SCM_TOKENS);

    expect(res.status).toBe(200);
    expect(res.body.sources).toEqual([
      { sourceId: 'github:github.com', truncated: true },
    ]);
  });

  it('reports a safe source error for expired credentials', async () => {
    const error = Object.assign(new Error('Bad credentials'), { status: 401 });
    mockedGraphql.mockRejectedValue(error);

    const res = await request(server)
      .get('/api/pr-compass/pull-requests')
      .set('Authorization', 'Bearer mock-user-token')
      .set('X-SCM-Tokens', SCM_TOKENS);

    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([]);
    expect(res.body.sources).toEqual([
      { sourceId: 'github:github.com', error: SourceErrorCodes.UNAUTHORIZED },
    ]);
  });

  it('reports a safe source error for throttling', async () => {
    mockedGraphql.mockRejectedValue(
      requestError(403, { 'x-ratelimit-remaining': '0' }),
    );

    const res = await request(server)
      .get('/api/pr-compass/pull-requests')
      .set('Authorization', 'Bearer mock-user-token')
      .set('X-SCM-Tokens', SCM_TOKENS);

    expect(res.status).toBe(200);
    expect(res.body.sources).toEqual([
      { sourceId: 'github:github.com', error: SourceErrorCodes.RATE_LIMITED },
    ]);
  });

  it('fetches a single pull request through the API', async () => {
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

    const res = await request(server)
      .get(
        '/api/pr-compass/pull-request?id=github.com%2Facme%2Fplatform%2342&provider=github',
      )
      .set('Authorization', 'Bearer mock-user-token')
      .set('X-SCM-Tokens', SCM_TOKENS);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: 'github.com/acme/platform#42',
      provider: 'github',
      badge: 'InProgress',
      description: 'Please review this change.',
      comments: [{ id: '1' }],
    });
  });

  it('returns 404 for a missing pull request through the API', async () => {
    mockedGraphql.mockResolvedValue({ repository: null });

    const res = await request(server)
      .get(
        '/api/pr-compass/pull-request?id=github.com%2Facme%2Fplatform%23999&provider=github',
      )
      .set('Authorization', 'Bearer mock-user-token')
      .set('X-SCM-Tokens', SCM_TOKENS);

    expect(res.status).toBe(404);
  });
});
