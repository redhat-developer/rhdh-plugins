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

import type { PullRequestDetails } from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import { pullRequestDetailsSchema } from './schemas';

/**
 * Validates a pull request details payload returned by a provider.
 * Returns `undefined` when the payload is invalid.
 */
export function validatePullRequestDetails(
  details: unknown,
): PullRequestDetails | undefined {
  const result = pullRequestDetailsSchema.safeParse(details);
  return result.success ? result.data : undefined;
}
