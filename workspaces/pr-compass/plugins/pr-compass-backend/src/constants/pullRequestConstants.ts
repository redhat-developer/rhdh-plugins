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

export const DEFAULT_MAX_PULL_REQUESTS = 100;

/**  Upper bound for `prCompass.maxPullRequests`. */
export const MAX_ALLOWED_PULL_REQUESTS = 1000;

/** Maximum number of owned repositories from the catalog passed to PullRequestProvider. */
export const MAX_OWNED_REPOSITORIES = 500;

/** Maximum number of recent comments returned for a single pull request. */
export const RECENT_COMMENTS_LIMIT = 50;
