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

import { CustomErrorBase, isError } from '@backstage/errors';
import type { GraphqlError } from './types';

/**
 * Thrown when a GitLab GraphQL response includes an `errors` array.
 * Preserves structured error entries (including `extensions`) for callers.
 */
export class GitlabGraphqlError extends CustomErrorBase {
  name = 'GitlabGraphqlError' as const;

  static is(value: unknown): value is GitlabGraphqlError {
    return isError(value) && value.name === 'GitlabGraphqlError';
  }

  constructor(readonly errors: ReadonlyArray<GraphqlError>, message?: string) {
    super(
      message ??
        `GitLab GraphQL errors: ${errors
          .map(error => error.message ?? 'Unknown GraphQL error')
          .join('; ')}`,
    );
  }
}
