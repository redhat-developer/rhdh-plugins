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

import type { PullRequest } from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import { pullRequestSchema } from './schemas';

/**
 * Validates pull requests returned by a provider and bounds them to `limit`.
 */
export function validatePullRequests(
  items: unknown,
  limit: number,
  expected: {
    /** SCM provider type that produced the payload, e.g. `github`. */
    provider: string;
    host: string;
  },
): {
  /** Pull requests that match the schema. */
  valid: PullRequest[];
  /** Number of items dropped because they did not match the schema. */
  invalidCount: number;
  /** Number of items dropped because the result exceeded the limit. */
  excessCount: number;
} {
  if (!Array.isArray(items)) {
    throw new TypeError(
      `Expected an array of pull requests, got ${
        items === null ? 'null' : typeof items
      }`,
    );
  }
  const boundedItems = items.slice(0, limit);
  const excessCount = items.length - boundedItems.length;
  const valid: PullRequest[] = [];
  let invalidCount = 0;

  boundedItems.forEach(item => {
    const result = pullRequestSchema.safeParse(item);
    if (
      result.success &&
      result.data.provider === expected.provider &&
      result.data.host.toLowerCase() === expected.host.toLowerCase()
    ) {
      valid.push(result.data);
    } else {
      invalidCount += 1;
    }
  });

  return { valid, invalidCount, excessCount };
}
