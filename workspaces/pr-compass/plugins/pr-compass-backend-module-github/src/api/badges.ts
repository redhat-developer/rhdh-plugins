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
  PullRequestBadges,
  type PullRequestBadge,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import {
  GithubMergeableStates,
  GithubReviewDecisions,
  GithubReviewStates,
  GithubStatusCheckStates,
  type GithubPullRequestNode,
} from './types';

/**
 * Classifies a GitHub pull request relative to the signed-in user, by
 * whether the pull request requests their review.
 *
 * - `NeedsReview` — the pull request requests the user's review, directly,
 *   from a team they belong to, or by an explicit re-request.
 * - `MergeReady` — the user approved the current head and GitHub reports
 *   the pull request mergeable, with any required reviews satisfied and
 *   checks green.
 * - `InProgress` — everything else. A draft is always `InProgress`.
 *
 * @internal
 */
export function classifyGithubBadge(
  node: GithubPullRequestNode,
  requestedReview: boolean,
): PullRequestBadge {
  if (node.isDraft) {
    return PullRequestBadges.InProgress;
  }
  if (requestedReview) {
    return PullRequestBadges.NeedsReview;
  }

  const review = node.viewerLatestReview;
  const approvedCurrentHead =
    review?.state === GithubReviewStates.Approved &&
    review?.commit?.oid === node.headRefOid;
  if (!approvedCurrentHead) {
    return PullRequestBadges.InProgress;
  }

  // Null means the repository requires no reviews.
  const requiredReviewsSatisfied =
    node.reviewDecision !== GithubReviewDecisions.ReviewRequired &&
    node.reviewDecision !== GithubReviewDecisions.ChangesRequested;
  const mergeReady =
    node.mergeable === GithubMergeableStates.Mergeable &&
    requiredReviewsSatisfied &&
    node.statusCheckRollup?.state === GithubStatusCheckStates.Success;
  return mergeReady
    ? PullRequestBadges.MergeReady
    : PullRequestBadges.InProgress;
}
