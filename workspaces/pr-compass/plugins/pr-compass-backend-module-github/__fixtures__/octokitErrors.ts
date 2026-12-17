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
import { RequestError } from '@octokit/request-error';

/** Builds a GraphqlResponseError with the given GraphQL error list. */
export function graphqlError(
  errors: Array<{ type?: string; message?: string }>,
) {
  return new GraphqlResponseError({} as never, {}, {
    data: null,
    errors,
  } as never);
}

/** Builds an octokit RequestError carrying headers on the response. */
export function requestError(
  status: number,
  headers: Record<string, string> = {},
): RequestError {
  return new RequestError(`Request failed with status ${status}`, status, {
    request: {
      method: 'GET',
      url: 'https://api.github.com/graphql',
      headers: {},
    },
    response: {
      status,
      url: 'https://api.github.com/graphql',
      headers,
      data: {},
    },
  });
}

export function networkError(): RequestError {
  return new RequestError('fetch failed', 500, {
    request: {
      method: 'GET',
      url: 'https://api.github.invalid.example/graphql',
      headers: {},
    },
  });
}
