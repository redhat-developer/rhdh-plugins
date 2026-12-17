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

import type { ScmUser, SourceStatus, PullRequestBadge } from '../types';
import type { PullRequestOverview } from './overview';

/**
 * States of the CI checks of a pull request.
 *
 * @public
 */
export const PullRequestCIStates = {
  Success: 'Success',
  Failure: 'Failure',
  Pending: 'Pending',
  Unknown: 'Unknown',
} as const;

/**
 * A state of the CI checks of a pull request.
 *
 * @public
 */
export type PullRequestCIState =
  (typeof PullRequestCIStates)[keyof typeof PullRequestCIStates];

/**
 * A pull request retrieved from an SCM.
 *
 * @public
 */
export type PullRequest = {
  /** Unique pull request ID in the form of `host/owner/repo#number` */
  id: string;
  /** The SCM provider type that retrieved the pull request, matches Backstage integration type, e.g. `github`. */
  provider: string;
  host: string;
  url: string;
  title: string;
  /** Repository in the form of `owner/repo`. */
  repo: string;
  number: number;
  /** ISO 8601 UTC timestamp */
  updatedAt: string;
  badge: PullRequestBadge;
  author: ScmUser;
};

/**
 * Response of `GET /pull-requests`.
 *
 * @public
 */
export type ListPullRequestsResponse = {
  items: PullRequest[];
  page: number;
  pageSize: number;
  total: number;
  sources: SourceStatus[];
  overview?: PullRequestOverview;
};

/**
 * The CI status of a pull request, aggregated across its checks.
 *
 * @public
 */
export type PullRequestCIStatus = {
  /** Aggregated state of the CI checks of the pull request. */
  state: PullRequestCIState;
};

/**
 * A comment on a pull request.
 *
 * @public
 */
export type PullRequestComment = {
  id: string;
  author: ScmUser;
  body: string;
  /** ISO 8601 UTC timestamp of when the comment was created. */
  createdAt: string;
  /** ISO 8601 UTC timestamp of when the comment was last edited. */
  updatedAt?: string;
};

/**
 * Details of a single pull request, in addition to
 * {@link PullRequest}.
 *
 * @public
 */
export type PullRequestDetails = PullRequest & {
  description: string;
  ciStatus: PullRequestCIStatus;
  /**
   * The most recent comments, at most the requested number, in
   * chronological order.
   */
  comments: PullRequestComment[];
  /** Whether older comments were omitted because of the requested limit. */
  commentsTruncated: boolean;
};
