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

import { PullRequestWithReviews } from '../../github/types';

type Duration = { count: number; total: number };

type ReviewNode = {
  createdAt: string;
};

export function getAverageDaysToFirstReview(
  pullRequests: PullRequestWithReviews[],
  since: Date | string,
): number | undefined {
  const getEndpointAt = (pullRequest: PullRequestWithReviews) => {
    if (pullRequest.reviews.nodes.length === 0) return undefined;
    return getTimeOfFirstReview(pullRequest.reviews.nodes);
  };

  return getAveragePrDurationDays(pullRequests, since, getEndpointAt);
}

export function getAverageDaysToFirstApproval(
  pullRequests: PullRequestWithReviews[],
  since: Date | string,
): number | undefined {
  const getEndpointAt = (pullRequest: PullRequestWithReviews) => {
    const approvals = pullRequest.reviews.nodes.filter(
      r => r.state === 'APPROVED',
    );
    if (approvals.length === 0) return undefined;
    return getTimeOfFirstReview(approvals);
  };

  return getAveragePrDurationDays(pullRequests, since, getEndpointAt);
}

export function getAverageDaysToMerge(
  pullRequests: PullRequestWithReviews[],
  since: Date | string,
): number | undefined {
  const getEndpointAt = (pullRequest: PullRequestWithReviews) => {
    if (pullRequest.mergedAt) return new Date(pullRequest.mergedAt).getTime();
    return undefined;
  };

  return getAveragePrDurationDays(pullRequests, since, getEndpointAt);
}

function getAveragePrDurationDays(
  pullRequests: PullRequestWithReviews[],
  since: Date | string,
  getEndpointAt: (pullRequest: PullRequestWithReviews) => number | undefined,
): number | undefined {
  const durations: Duration = { count: 0, total: 0 };

  const sinceAt = new Date(since).getTime();

  for (const pullRequest of pullRequests) {
    const endpointAt = getEndpointAt(pullRequest);

    if (endpointAt !== undefined && endpointAt >= sinceAt) {
      const prCreatedAt = new Date(pullRequest.createdAt).getTime();

      durations.count++;
      durations.total += endpointAt - prCreatedAt;
    }
  }

  return averageDays(durations);
}

function averageDays(duration: Duration): number | undefined {
  const msPerDay = 1000 * 60 * 60 * 24;

  if (duration.count === 0) return undefined;

  const averageMs = duration.total / duration.count;

  return Math.round((averageMs / msPerDay) * 10) / 10;
}

function getTimeOfFirstReview(nodes: ReviewNode[]): number {
  return Math.min(...nodes.map(node => new Date(node.createdAt).getTime()));
}
