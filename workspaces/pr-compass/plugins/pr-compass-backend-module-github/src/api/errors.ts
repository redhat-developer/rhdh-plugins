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

import { GraphqlResponseError } from '@octokit/graphql';
import {
  SourceErrorCodes,
  type SourceErrorCode,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import { PullRequestProviderError } from '@red-hat-developer-hub/backstage-plugin-pr-compass-node';

type ProviderErrorCode = Exclude<
  SourceErrorCode,
  typeof SourceErrorCodes.SCM_SESSION_REQUIRED
>;

/** GraphQL error types that map to a specific source error code. */
const graphqlErrorCodes: Record<string, ProviderErrorCode> = {
  BAD_CREDENTIALS: SourceErrorCodes.UNAUTHORIZED,
  UNAUTHORIZED: SourceErrorCodes.UNAUTHORIZED,
  FORBIDDEN: SourceErrorCodes.FORBIDDEN,
  NOT_FOUND: SourceErrorCodes.NOT_FOUND,
  RATE_LIMITED: SourceErrorCodes.RATE_LIMITED,
};

/**
 * Maps a GitHub client failure to a `PullRequestProviderError`.
 *
 * @internal
 */
export function toGithubPullRequestProviderError(
  error: unknown,
  host: string,
): PullRequestProviderError {
  if (PullRequestProviderError.is(error)) {
    return error;
  }

  const context = `GitHub request failed for host '${host}'`;

  if (error instanceof GraphqlResponseError) {
    const type = error.errors?.[0]?.type;
    const code = type ? graphqlErrorCodes[type] : undefined;
    return new PullRequestProviderError(
      code ?? SourceErrorCodes.FETCH_FAILED,
      `${context}: ${error.errors?.[0]?.message ?? error.message}`,
    );
  }

  // RequestError from the octokit request layer
  const { status, response } = error as {
    status?: unknown;
    response?: { headers?: Record<string, unknown> };
  };
  const responseHeaders = response?.headers;
  if (status === 401) {
    return new PullRequestProviderError(
      SourceErrorCodes.UNAUTHORIZED,
      `${context}: credentials were rejected`,
    );
  }
  if (status === 403 || status === 429) {
    // GitHub returns 403 or 429 for rate limits
    if (
      responseHeaders?.['x-ratelimit-remaining'] === '0' ||
      responseHeaders?.['retry-after'] !== undefined ||
      status === 429
    ) {
      return new PullRequestProviderError(
        SourceErrorCodes.RATE_LIMITED,
        `${context}: rate limit exceeded`,
      );
    }
    return new PullRequestProviderError(
      SourceErrorCodes.FORBIDDEN,
      `${context}: access was denied`,
    );
  }
  if (status === 404) {
    return new PullRequestProviderError(
      SourceErrorCodes.NOT_FOUND,
      `${context}: not found`,
    );
  }

  return new PullRequestProviderError(
    SourceErrorCodes.FETCH_FAILED,
    `${context}: ${error instanceof Error ? error.message : String(error)}`,
  );
}
