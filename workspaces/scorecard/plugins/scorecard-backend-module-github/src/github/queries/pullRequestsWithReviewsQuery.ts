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

import type { PullRequestWithReviews } from '../types';

export type PullRequestsWithReviewsVariables = {
  q: string;
  cursor?: string | null;
};

export type PullRequestsWithReviewsResponse = {
  search: {
    nodes: PullRequestWithReviews[];
    pageInfo: {
      hasNextPage: boolean;
      endCursor: string | null;
    };
  };
};

export const PULL_REQUESTS_WITH_REVIEWS_QUERY = `
  query getPRsWithReviews($q: String!, $cursor: String) {
    search(query: $q, type: ISSUE, first: 100, after: $cursor) {
      nodes {
        ... on PullRequest {
          createdAt
          mergedAt
          reviews(first: 100) {
            nodes {
              createdAt
              state
            }
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;
