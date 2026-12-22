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
import {
  graphqlError,
  networkError,
  requestError,
} from '../../__fixtures__/octokitErrors';
import { toGithubPullRequestProviderError } from './errors';

const HOST = 'github.com';

describe('toGithubPullRequestProviderError', () => {
  it('returns an existing provider error unchanged', () => {
    const error = new PullRequestProviderError(
      SourceErrorCodes.NOT_FOUND,
      'already mapped',
    );

    expect(toGithubPullRequestProviderError(error, HOST)).toBe(error);
  });

  it.each([
    ['BAD_CREDENTIALS', SourceErrorCodes.UNAUTHORIZED],
    ['UNAUTHORIZED', SourceErrorCodes.UNAUTHORIZED],
    ['FORBIDDEN', SourceErrorCodes.FORBIDDEN],
    ['NOT_FOUND', SourceErrorCodes.NOT_FOUND],
    ['RATE_LIMITED', SourceErrorCodes.RATE_LIMITED],
  ])(
    'maps the GraphQL %s error type to %s',
    (type: string, expectedCode: SourceErrorCode) => {
      const error = toGithubPullRequestProviderError(
        graphqlError([{ type, message: 'from GitHub' }]),
        HOST,
      );

      expect(error).toBeInstanceOf(PullRequestProviderError);
      expect(error.code).toBe(expectedCode);
      expect(error.message).toContain(
        `GitHub request failed for host '${HOST}': from GitHub`,
      );
    },
  );

  it('maps an unknown GraphQL error type to FETCH_FAILED', () => {
    const error = toGithubPullRequestProviderError(
      graphqlError([{ type: 'SOME_NEW_TYPE', message: 'unexpected' }]),
      HOST,
    );

    expect(error.code).toBe(SourceErrorCodes.FETCH_FAILED);
    expect(error.message).toContain('unexpected');
  });

  it('maps a GraphQL response without errors to FETCH_FAILED', () => {
    const error = toGithubPullRequestProviderError(
      new GraphqlResponseError({} as never, {}, {
        data: null,
        errors: [],
        message: 'Something went wrong while executing your query.',
      } as never),
      HOST,
    );

    expect(error.code).toBe(SourceErrorCodes.FETCH_FAILED);
    expect(error.message).toContain(
      `GitHub request failed for host '${HOST}':`,
    );
  });

  it.each([
    [
      'network failure',
      new Error('socket hang up'),
      SourceErrorCodes.FETCH_FAILED,
    ],
    [
      'an octokit RequestError for a server error',
      requestError(500),
      SourceErrorCodes.FETCH_FAILED,
    ],
    [
      'a network failure wrapped by octokit',
      networkError(),
      SourceErrorCodes.FETCH_FAILED,
    ],
    [
      'an octokit RequestError with expired credentials',
      requestError(401),
      SourceErrorCodes.UNAUTHORIZED,
    ],
    [
      'an octokit RequestError primary rate limit',
      requestError(403, { 'x-ratelimit-remaining': '0' }),
      SourceErrorCodes.RATE_LIMITED,
    ],
    [
      'an octokit RequestError secondary rate limit',
      requestError(403, { 'retry-after': '60' }),
      SourceErrorCodes.RATE_LIMITED,
    ],
    [
      'an octokit RequestError too many requests',
      requestError(429),
      SourceErrorCodes.RATE_LIMITED,
    ],
    [
      'an octokit RequestError without access',
      requestError(403),
      SourceErrorCodes.FORBIDDEN,
    ],
    [
      'an octokit RequestError for a missing resource',
      requestError(404),
      SourceErrorCodes.NOT_FOUND,
    ],
  ])(
    'maps %s',
    (_name: string, cause: unknown, expectedCode: SourceErrorCode) => {
      const error = toGithubPullRequestProviderError(cause, HOST);

      expect(error).toBeInstanceOf(PullRequestProviderError);
      expect(error.code).toBe(expectedCode);
      expect(error.message).toContain(
        `GitHub request failed for host '${HOST}':`,
      );
    },
  );

  it('includes the error message for non-error causes', () => {
    const error = toGithubPullRequestProviderError('boom', HOST);

    expect(error.code).toBe(SourceErrorCodes.FETCH_FAILED);
    expect(error.message).toContain('boom');
  });
});
