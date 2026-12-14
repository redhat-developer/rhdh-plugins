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

import type { PullRequestBadge } from './badge';

/** The order used to display a page of pull requests. @public */
export type PullRequestSort = 'ranked' | 'latest' | 'oldest';

/** A repository identified by its host and name. @public */
export type PullRequestRepository = {
  id: string;
  name: string;
  host: string;
};

/** A contributor identified by their host and account ID. @public */
export type PullRequestContributor = {
  id: string;
  name: string;
  host: string;
};

/** Contributor activity across the current view. @public */
export type PullRequestContributorActivity = PullRequestContributor & {
  pullRequestCount: number;
  latestUpdatedAt: string;
  repositories: PullRequestRepository[];
};

/** Counts, filter options, and summary computed before paginating pull requests. @public */
export type PullRequestOverview = {
  counts: Record<'all' | PullRequestBadge, number>;
  filters: {
    repositories: PullRequestRepository[];
    contributors: PullRequestContributor[];
  };
  summary: {
    repositories: PullRequestRepository[];
    contributors: PullRequestContributorActivity[];
    latestUpdatedAt?: string;
    oldestUpdatedAt?: string;
  };
};
