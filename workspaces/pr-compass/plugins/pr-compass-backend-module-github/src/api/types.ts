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

/**
 * Actor types returned by GitHub for pull request authors and commenters.
 *
 * @internal
 */
export const GithubActorTypes = {
  User: 'User',
  Bot: 'Bot',
} as const;

/**
 * An actor type returned by GitHub.
 *
 * @internal
 */
export type GithubActorType =
  (typeof GithubActorTypes)[keyof typeof GithubActorTypes];

/**
 * States of a GitHub pull request review.
 *
 * @internal
 */
export const GithubReviewStates = {
  Approved: 'APPROVED',
  ChangesRequested: 'CHANGES_REQUESTED',
  Commented: 'COMMENTED',
  Dismissed: 'DISMISSED',
  Pending: 'PENDING',
} as const;

/**
 * A state of a GitHub pull request review.
 *
 * @internal
 */
export type GithubReviewState =
  (typeof GithubReviewStates)[keyof typeof GithubReviewStates];

/**
 * Whether GitHub reports a pull request as mergeable.
 *
 * @internal
 */
export const GithubMergeableStates = {
  Mergeable: 'MERGEABLE',
  Conflicting: 'CONFLICTING',
  Unknown: 'UNKNOWN',
} as const;

/**
 * Whether GitHub reports a pull request as mergeable.
 *
 * @internal
 */
export type GithubMergeableState =
  (typeof GithubMergeableStates)[keyof typeof GithubMergeableStates];

/**
 * Branch protection review decisions reported by GitHub.
 *
 * @internal
 */
export const GithubReviewDecisions = {
  Approved: 'APPROVED',
  ChangesRequested: 'CHANGES_REQUESTED',
  ReviewRequired: 'REVIEW_REQUIRED',
} as const;

/**
 * A branch protection review decision reported by GitHub.
 *
 * @internal
 */
export type GithubReviewDecision =
  (typeof GithubReviewDecisions)[keyof typeof GithubReviewDecisions];

/**
 * Aggregated states of GitHub checks and statuses.
 *
 * @internal
 */
export const GithubStatusCheckStates = {
  Success: 'SUCCESS',
  Failure: 'FAILURE',
  Error: 'ERROR',
  Pending: 'PENDING',
  Expected: 'EXPECTED',
} as const;

/**
 * An aggregated state of GitHub checks and statuses.
 *
 * @internal
 */
export type GithubStatusCheckState =
  (typeof GithubStatusCheckStates)[keyof typeof GithubStatusCheckStates];

/**
 * A GitHub actor, e.g. a pull request author.
 *
 * @internal
 */
export type GithubActor = {
  __typename: string;
  login: string;
  avatarUrl: string;
  name?: string | null;
};

/**
 * The viewer's most recent review of a pull request.
 *
 * @internal
 */
export type GithubViewerReview = {
  state: GithubReviewState;
  /** Commit the review was submitted against. */
  commit?: { oid: string } | null;
};

/**
 * Reasons a pull request is gathered for the viewer.
 *
 * @internal
 */
export const GithubBadgeReasons = {
  /** The pull request directly requests the viewer's review. */
  RequestedReview: 'RequestedReview',
  /** The viewer reviewed the pull request, it is open and approved. */
  Reviewed: 'Reviewed',
  /** The pull request is in a repository the viewer owns. */
  OwnedRepository: 'OwnedRepository',
} as const;

/**
 * A reason a pull request is gathered for the viewer.
 *
 * @internal
 */
export type GithubBadgeReason =
  (typeof GithubBadgeReasons)[keyof typeof GithubBadgeReasons];

/**
 * A pull request node of a GitHub GraphQL response.
 *
 * @internal
 */
export type GithubPullRequestNode = {
  number: number;
  url: string;
  title: string;
  updatedAt: string;
  isDraft: boolean;
  headRefOid: string;
  mergeable: GithubMergeableState;
  reviewDecision?: GithubReviewDecision | null;
  viewerLatestReview?: GithubViewerReview | null;
  statusCheckRollup?: { state: GithubStatusCheckState } | null;
  repository?: { nameWithOwner: string };
  author?: GithubActor | null;
};

/**
 * A pending review request node of a GitHub GraphQL response. Teams,
 * including enterprise teams, carry `combinedSlug`; users carry `login`.
 *
 * @internal
 */
export type GithubReviewRequestNode = {
  requestedReviewer?: {
    __typename: string;
    login?: string | null;
    combinedSlug?: string | null;
    /** Whether the viewer is a member, present on enterprise teams only. */
    isViewerMember?: boolean;
  } | null;
};

/**
 * A comment node of a GitHub GraphQL response.
 *
 * @internal
 */
export type GithubCommentNode = {
  databaseId: number | null;
  body: string;
  createdAt: string;
  updatedAt: string;
  author: GithubActor | null;
};

/**
 * A pull request node with comments, for the single pull request query.
 *
 * @internal
 */
export type GithubPullRequestDetailsNode = GithubPullRequestNode & {
  body: string;
  comments: {
    totalCount: number;
    nodes: Array<GithubCommentNode | null> | null;
  };
  reviewRequests: {
    nodes: Array<GithubReviewRequestNode | null> | null;
  } | null;
};

/**
 * Response of an owned repositories query, keyed by the repository alias.
 *
 * @internal
 */
export type GithubOwnedRepositoriesResponse = {
  [alias: string]: {
    pullRequests: {
      totalCount: number;
      nodes: Array<GithubPullRequestNode | null> | null;
    };
  } | null;
};

/**
 * Response of the viewer login query.
 *
 * @internal
 */
export type GithubViewerResponse = {
  viewer: { login: string };
};

/**
 * Response of a pull request search query.
 *
 * @internal
 */
export type GithubSearchResponse = {
  search: {
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
    nodes: Array<GithubPullRequestNode | null> | null;
  };
};

/**
 * Response of the single pull request query.
 *
 * @internal
 */
export type GithubPullRequestResponse = {
  viewer: { login: string };
  repository: { pullRequest: GithubPullRequestDetailsNode | null } | null;
};
