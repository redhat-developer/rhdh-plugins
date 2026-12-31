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

export type GitlabApiKind = 'GraphQL' | 'REST';

/**
 * Safe error message for GitLab HTTP failures.
 * Avoids propagating raw statusText or upstream response bodies to callers.
 */
export function getGitlabHttpErrorMessage(
  api: GitlabApiKind,
  status?: number,
): string {
  const prefix = `GitLab ${api} request failed`;

  switch (status) {
    case 401:
      return `${prefix}: Unauthorized`;
    case 403:
      return `${prefix}: Forbidden`;
    case 404:
      return `${prefix}: Not Found`;
    case 429:
      return `${prefix}: Rate Limit Exceeded`;
    default:
      return status === undefined ? prefix : `${prefix} with status ${status}`;
  }
}
