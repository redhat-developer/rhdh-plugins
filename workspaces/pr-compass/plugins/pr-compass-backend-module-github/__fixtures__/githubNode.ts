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
  GithubMergeableStates,
  type GithubCommentNode,
  type GithubPullRequestDetailsNode,
  type GithubPullRequestNode,
  type GithubReviewState,
  type GithubViewerReview,
} from '../src/api/types';

export const CURRENT_HEAD_OID = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2';
const OLD_HEAD_OID = '0000000000000000000000000000000000000000';

/**
 * Builds a GitHub pull request node. Defaults describe a pull request that
 * directly requests the viewer's review and has no review from the viewer
 * yet.
 */
export function githubPullRequestNode(
  overrides: Partial<GithubPullRequestNode> = {},
): GithubPullRequestNode {
  const repo = overrides.repository?.nameWithOwner ?? 'acme/platform';
  const number = overrides.number ?? 841;
  return {
    number,
    url: `https://github.com/${repo}/pull/${number}`,
    title: 'Add retry to the API client',
    updatedAt: '2026-12-01T00:00:00Z',
    isDraft: false,
    headRefOid: CURRENT_HEAD_OID,
    mergeable: GithubMergeableStates.Mergeable,
    reviewDecision: null,
    viewerLatestReview: null,
    statusCheckRollup: null,
    repository: { nameWithOwner: repo },
    author: {
      __typename: 'User',
      login: 'alice',
      name: 'Alice Jones',
      avatarUrl: 'https://avatars.example/alice',
    },
    ...overrides,
  };
}

/** Builds a GitHub pull request node with comment fields. */
export function githubPullRequestDetailsNode(
  overrides: Partial<GithubPullRequestDetailsNode> = {},
  comments: Array<GithubCommentNode | null> = [],
): GithubPullRequestDetailsNode {
  return {
    ...githubPullRequestNode(overrides),
    body: 'Please review this change.',
    comments: {
      totalCount: comments.length,
      nodes: comments,
    },
    reviewRequests: { nodes: [] },
    ...overrides,
  };
}

/** Builds a review node for the viewer, on the current head by default. */
export function viewerReview(
  state: GithubReviewState,
  options: { onCurrentHead?: boolean } = {},
): GithubViewerReview {
  return {
    state,
    commit: {
      oid: options.onCurrentHead === false ? OLD_HEAD_OID : CURRENT_HEAD_OID,
    },
  };
}

/** Builds a comment node. */
export function githubCommentNode(
  overrides: Partial<GithubCommentNode> = {},
): GithubCommentNode {
  return {
    databaseId: 1,
    body: 'Comment body',
    createdAt: '2026-12-02T00:00:00Z',
    updatedAt: '2026-12-02T00:00:00Z',
    author: {
      __typename: 'User',
      login: 'bob',
      avatarUrl: 'https://avatars.example/bob',
    },
    ...overrides,
  };
}
