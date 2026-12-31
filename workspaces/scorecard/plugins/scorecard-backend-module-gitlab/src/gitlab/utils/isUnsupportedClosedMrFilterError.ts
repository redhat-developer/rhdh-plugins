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

import { GitlabGraphqlError } from '../graphQL/GitlabGraphqlError';
import { isArgumentNotAcceptedError } from './isArgumentNotAcceptedError';

/** MR `closedAfter` / `closedBefore` require GitLab ≥ 18.6. */
const UNSUPPORTED_CLOSED_MR_ARGS = new Set(['closedAfter', 'closedBefore']);

/**
 * True when GraphQL rejected MR closed-window filters as unknown arguments.
 * Auth, network, and other GraphQL failures do not match.
 */
export function isUnsupportedClosedMrFilterError(error: unknown): boolean {
  return (
    GitlabGraphqlError.is(error) &&
    error.errors.some(
      e =>
        isArgumentNotAcceptedError(e) &&
        UNSUPPORTED_CLOSED_MR_ARGS.has(e.extensions.argumentName),
    )
  );
}
