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

export type PullRequestWithCommitsNode = {
  createdAt: string;
  commits: {
    nodes: Array<{
      commit: {
        committedDate: string;
        statusCheckRollup: {
          state: string;
        } | null;
      };
    }>;
  };
};

export type PullRequestsWithCommitStatusesVariables = {
  q: string;
  cursor?: string | null;
};

export type PullRequestsWithCommitStatusesResponse = {
  search: {
    nodes: PullRequestWithCommitsNode[];
    pageInfo: {
      hasNextPage: boolean;
      endCursor: string | null;
    };
  };
};

export const PULL_REQUESTS_WITH_COMMIT_STATUSES_QUERY = `
  query getPRsWithStatuses($q: String!, $cursor: String) {
    search(query: $q, type: ISSUE, first: 100, after: $cursor) {
      nodes {
        ... on PullRequest {
          createdAt
          commits(first: 100) {
            nodes {
              commit {
                committedDate
                statusCheckRollup {
                  state
                }
              }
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
