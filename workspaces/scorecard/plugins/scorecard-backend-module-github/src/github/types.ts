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

export type GithubDeploymentStatusConnection = {
  nodes?: Array<{
    state?: string | null;
    createdAt?: string | null;
  } | null> | null;
  pageInfo?: {
    hasNextPage: boolean;
    endCursor: string | null;
  } | null;
};

export type GithubRepository = {
  owner: string;
  repo: string;
};

export type GithubDeployment = {
  id: number;
  sha: string;
  createdAt: string;
  environment: string | null;
  status: string | null;
};

export type GithubPullRequest = {
  number: number;
  firstCommitAt: string | null;
};

export type GithubWorkflowRun = {
  id: number;
  sha: string;
  createdAt: string;
  status: string | null;
  conclusion: string | null;
};

export type PullRequestWithReviews = {
  createdAt: string;
  mergedAt: string | null;
  reviews: {
    nodes: Array<{
      createdAt: string;
      state: string;
    }>;
  };
};

/**
 * Wire subset of Octokit `listWorkflowRunsForRepo` items (REST / snake_case).
 * Keep API nullability here; normalize in the mapper before use as {@link WorkflowRun}.
 */
export type WorkflowRunRestDto = {
  status: string | null;
  conclusion: string | null;
  created_at: string;
  run_started_at?: string | null;
  updated_at: string;
};

export type WorkflowRunOptions = {
  created: string;
};

export type WorkflowRun = {
  status: string;
  conclusion: string | null;
  createdAt: string;
  runStartedAt: string | null;
  /** Completion proxy when status === 'completed' (GitHub has no finished_at). */
  updatedAt: string;
};

export type PullRequestCommitStatus = {
  createdAt: string;
  firstPushLastCommitState: string | null;
};
