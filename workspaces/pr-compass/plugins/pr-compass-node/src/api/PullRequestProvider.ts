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

import type {
  PullRequest,
  PullRequestDetails,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';

/**
 * Options for listing pull requests for the authenticated user.
 *
 * @public
 */
export interface ListPullRequestsOptions {
  /** Hostname of the configured SCM integration to retrieve pull requests from. */
  host: string;
  /** Access token for the authenticated user. */
  token: string;
  /** Maximum number of pull requests to return. */
  limit: number;
  /**
   * Repositories (`owner/repo`) on this host that the user owns in
   * catalog. An empty list means review requests only.
   */
  ownedRepositories: string[];
}

/**
 * Options for retrieving a single pull request.
 *
 * @public
 */
export interface GetPullRequestOptions {
  /** Hostname of the configured SCM integration to retrieve the pull request from. */
  host: string;
  /** Access token for the authenticated user. */
  token: string;
  /** Repository in the form of `owner/repo`. */
  repo: string;
  /** Pull request number. */
  number: number;
  /** Maximum number of recent comments to return. */
  commentsLimit: number;
}

/**
 * Result of listing pull requests for the authenticated user.
 *
 * @public
 */
export interface ListPullRequestsResult {
  /** Unique pull requests for the authenticated user. */
  items: PullRequest[];
  /** Whether the result was truncated because of the requested limit {@link ListPullRequestsOptions.limit} was reached. */
  truncated: boolean;
}

/**
 * A provider that retrieves pull requests from SCM instance.
 *
 * Providers are registered through 'pr-compass.providers' extension point.
 *
 * @public
 */
export interface PullRequestProvider {
  /**
   * The SCM provider type matching the Backstage integration type, e.g. `github`.
   * (e.g. `github`, `gitlab`)
   */
  readonly type: string;

  /**
   * Retrieves unique pull requests on behalf of the authenticated user from the given SCM host.
   *
   * @throws {@link PullRequestProviderError} to report a specific source error.
   */
  listPullRequests(
    options: ListPullRequestsOptions,
  ): Promise<ListPullRequestsResult>;

  /**
   * Retrieves a single pull request on behalf of the authenticated user.
   *
   * @throws {@link PullRequestProviderError} to report a source error (e.g. `NOT_FOUND`).
   */
  getPullRequest(options: GetPullRequestOptions): Promise<PullRequestDetails>;
}
