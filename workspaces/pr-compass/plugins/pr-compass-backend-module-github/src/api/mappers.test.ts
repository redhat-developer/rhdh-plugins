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

import {
  PullRequestCIStates,
  ScmUserAccountTypes,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import {
  githubCommentNode,
  githubPullRequestDetailsNode,
  githubPullRequestNode,
  viewerReview,
} from '../../__fixtures__/githubNode';
import { GithubReviewStates, GithubStatusCheckStates } from './types';
import {
  toCIState,
  toPullRequest,
  toPullRequestDetails,
  toRequestedReview,
  toScmUser,
} from './mappers';

describe('toScmUser', () => {
  it('maps a user author with identity', () => {
    expect(
      toScmUser({
        __typename: 'User',
        login: 'alice',
        name: 'Alice Jones',
        avatarUrl: 'https://avatars.example/alice',
      }),
    ).toEqual({
      id: 'alice',
      username: 'alice',
      accountType: ScmUserAccountTypes.User,
      displayName: 'Alice Jones',
      avatarUrl: 'https://avatars.example/alice',
    });
  });

  it('maps a bot author', () => {
    expect(
      toScmUser({
        __typename: 'Bot',
        login: 'dependabot[bot]',
        avatarUrl: 'https://avatars.example/dependabot',
      }),
    ).toEqual({
      id: 'dependabot[bot]',
      username: 'dependabot[bot]',
      accountType: ScmUserAccountTypes.Bot,
      displayName: undefined,
      avatarUrl: 'https://avatars.example/dependabot',
    });
  });

  it('maps a missing author to the ghost user', () => {
    expect(toScmUser(null)).toEqual({
      id: 'ghost',
      username: 'ghost',
      accountType: ScmUserAccountTypes.User,
    });
  });

  it('maps a user without a display name', () => {
    expect(
      toScmUser({
        __typename: 'User',
        login: 'alice',
        avatarUrl: 'https://avatars.example/alice',
      }),
    ).toEqual({
      id: 'alice',
      username: 'alice',
      accountType: ScmUserAccountTypes.User,
      displayName: undefined,
      avatarUrl: 'https://avatars.example/alice',
    });
  });
});

describe('toCIState', () => {
  it.each([
    [GithubStatusCheckStates.Success, PullRequestCIStates.Success],
    [GithubStatusCheckStates.Failure, PullRequestCIStates.Failure],
    [GithubStatusCheckStates.Error, PullRequestCIStates.Failure],
    [GithubStatusCheckStates.Pending, PullRequestCIStates.Pending],
    [GithubStatusCheckStates.Expected, PullRequestCIStates.Pending],
  ])('maps %s to %s', (state, expected) => {
    expect(toCIState(state)).toBe(expected);
  });

  it('maps a missing rollup to Unknown', () => {
    expect(toCIState(null)).toBe(PullRequestCIStates.Unknown);
    expect(toCIState(undefined)).toBe(PullRequestCIStates.Unknown);
  });
});

describe('toPullRequest', () => {
  it('maps repository and author identity', () => {
    expect(
      toPullRequest(githubPullRequestNode({ number: 42 }), 'github.com', true),
    ).toEqual({
      id: 'github.com/acme/platform#42',
      provider: 'github',
      host: 'github.com',
      url: 'https://github.com/acme/platform/pull/42',
      title: 'Add retry to the API client',
      repo: 'acme/platform',
      number: 42,
      updatedAt: '2026-12-01T00:00:00Z',
      badge: 'NeedsReview',
      author: {
        id: 'alice',
        username: 'alice',
        accountType: ScmUserAccountTypes.User,
        displayName: 'Alice Jones',
        avatarUrl: 'https://avatars.example/alice',
      },
    });
  });

  it('computes the badge from the viewer state', () => {
    expect(
      toPullRequest(
        githubPullRequestNode({
          viewerLatestReview: viewerReview(GithubReviewStates.Approved),
          statusCheckRollup: { state: GithubStatusCheckStates.Success },
          reviewDecision: 'APPROVED',
        }),
        'github.com',
        false,
      )?.badge,
    ).toBe('MergeReady');
  });

  it('returns null when the repository cannot be resolved', () => {
    expect(
      toPullRequest(
        githubPullRequestNode({ repository: undefined }),
        'github.com',
        true,
      ),
    ).toBeNull();
  });
});

describe('toRequestedReview', () => {
  it('matches a direct request', () => {
    expect(
      toRequestedReview(
        [{ requestedReviewer: { __typename: 'User', login: 'jdoe' } }],
        'jdoe',
        new Set(),
      ),
    ).toBe(true);
  });

  it('matches a team request the viewer belongs to', () => {
    expect(
      toRequestedReview(
        [
          {
            requestedReviewer: {
              __typename: 'Team',
              combinedSlug: 'acme/devs',
            },
          },
        ],
        'jdoe',
        new Set(['acme/devs']),
      ),
    ).toBe(true);
  });

  it('does not match another user or a team the viewer is not on', () => {
    expect(
      toRequestedReview(
        [
          { requestedReviewer: { __typename: 'User', login: 'alice' } },
          {
            requestedReviewer: {
              __typename: 'Team',
              combinedSlug: 'acme/other',
            },
          },
        ],
        'jdoe',
        new Set(['acme/devs']),
      ),
    ).toBe(false);
  });

  it('matches an enterprise team the viewer is a member of', () => {
    expect(
      toRequestedReview(
        [
          {
            requestedReviewer: {
              __typename: 'EnterpriseTeam',
              combinedSlug: 'acme/devs',
              isViewerMember: true,
            },
          },
        ],
        'jdoe',
        new Set(),
      ),
    ).toBe(true);
  });

  it('does not match an enterprise team the viewer is not a member of', () => {
    expect(
      toRequestedReview(
        [
          {
            requestedReviewer: {
              __typename: 'EnterpriseTeam',
              combinedSlug: 'acme/devs',
              isViewerMember: false,
            },
          },
        ],
        'jdoe',
        new Set(['acme/devs']),
      ),
    ).toBe(false);
  });

  it('tolerates empty and missing requests', () => {
    expect(toRequestedReview(null, 'jdoe', new Set())).toBe(false);
    expect(
      toRequestedReview([null, { requestedReviewer: null }], 'jdoe', new Set()),
    ).toBe(false);
  });
});

describe('toPullRequestDetails', () => {
  it('maps description, CI status, and comments in chronological order', () => {
    const details = toPullRequestDetails(
      githubPullRequestDetailsNode(
        {
          number: 42,
          statusCheckRollup: { state: GithubStatusCheckStates.Success },
        },
        [
          githubCommentNode({
            databaseId: 2,
            createdAt: '2026-12-03T00:00:00Z',
            updatedAt: '2026-12-03T00:00:00Z',
          }),
          githubCommentNode({
            databaseId: 1,
            createdAt: '2026-12-02T00:00:00Z',
          }),
        ],
      ),
      'github.com',
      true,
    );

    expect(details).toMatchObject({
      id: 'github.com/acme/platform#42',
      description: 'Please review this change.',
      ciStatus: { state: PullRequestCIStates.Success },
      commentsTruncated: false,
    });
    expect(details?.comments.map(comment => comment.id)).toEqual(['1', '2']);
    expect(details?.comments[0]).toEqual({
      id: '1',
      author: {
        id: 'bob',
        username: 'bob',
        accountType: ScmUserAccountTypes.User,
        displayName: undefined,
        avatarUrl: 'https://avatars.example/bob',
      },
      body: 'Comment body',
      createdAt: '2026-12-02T00:00:00Z',
      updatedAt: '2026-12-02T00:00:00Z',
    });
  });

  it('reports truncated comments from the total count', () => {
    const details = toPullRequestDetails(
      githubPullRequestDetailsNode({
        comments: { totalCount: 1, nodes: [githubCommentNode()] },
      }),
      'github.com',
      true,
    );

    expect(details?.comments).toHaveLength(1);
    expect(details?.commentsTruncated).toBe(false);

    const truncated = toPullRequestDetails(
      githubPullRequestDetailsNode({
        comments: { totalCount: 51, nodes: [githubCommentNode()] },
      }),
      'github.com',
      true,
    );
    expect(truncated?.commentsTruncated).toBe(true);
  });

  it('drops comments without an ID', () => {
    const details = toPullRequestDetails(
      githubPullRequestDetailsNode({}, [
        githubCommentNode({ databaseId: 1 }),
        githubCommentNode({ databaseId: null }),
        null,
      ]),
      'github.com',
      true,
    );

    expect(details?.comments).toHaveLength(1);
  });

  it('returns null when the repository cannot be resolved', () => {
    expect(
      toPullRequestDetails(
        githubPullRequestDetailsNode({ repository: undefined }),
        'github.com',
        true,
      ),
    ).toBeNull();
  });
});
