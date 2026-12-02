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

import type { GithubDeploymentsQueryResponse } from '../types';

export type DeploymentsVariables = {
  owner: string;
  repo: string;
  after?: string | null;
  first: number;
  statusesFirst: number;
};

export type DeploymentsResponse = GithubDeploymentsQueryResponse;

export const DEPLOYMENTS_QUERY = `
  query getDeployments(
    $owner: String!
    $repo: String!
    $after: String
    $first: Int!
    $statusesFirst: Int!
  ) {
    repository(owner: $owner, name: $repo) {
      deployments(
        first: $first
        orderBy: { field: CREATED_AT, direction: DESC }
        after: $after
      ) {
        nodes {
          id
          databaseId
          commitOid
          createdAt
          environment
          latestStatus {
            state
          }
          statuses(first: $statusesFirst) {
            nodes {
              state
              createdAt
            }
            pageInfo {
              hasNextPage
              endCursor
            }
          }
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
`;
