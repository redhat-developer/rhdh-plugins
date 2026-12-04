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

import type { GithubDeploymentStatusConnection } from '../types';

export type DeploymentStatusesVariables = {
  id: string;
  after: string;
  first: number;
};

export type DeploymentStatusesResponse = {
  node?: { statuses?: GithubDeploymentStatusConnection | null } | null;
};

export const DEPLOYMENT_STATUSES_QUERY = `
  query getDeploymentStatuses($id: ID!, $after: String!, $first: Int!) {
    node(id: $id) {
      ... on Deployment {
        statuses(first: $first, after: $after) {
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
    }
  }
`;
