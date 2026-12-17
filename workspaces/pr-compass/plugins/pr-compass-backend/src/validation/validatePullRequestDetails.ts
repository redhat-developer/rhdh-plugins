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
 * Validates a pull request details returned by a provider and bounds
 * its comments to the requested limit. Returns `undefined` when payload is invalid.
 */
export function validatePullRequestDetails(
  details: unknown,
  expected: {
    /** SCM provider type that produced the payload, e.g. `github`. */
    provider: string;
    host: string;
    /** Repository in the form of `owner/repo`. */
    repo: string;
    number: number;
    /** Maximum number of recent comments. */
    commentsLimit: number;
  },
): { valid: PullRequestDetails; commentsExcessCount: number } | undefined {
  const result = pullRequestDetailsSchema.safeParse(details);
  if (
    !result.success ||
    result.data.provider !== expected.provider ||
    result.data.host.toLowerCase() !== expected.host.toLowerCase() ||
    result.data.repo.toLowerCase() !== expected.repo.toLowerCase() ||
    result.data.number !== expected.number
  ) {
    return undefined;
  }

  const valid = {
    ...result.data,
    // Echo the requested host, repository and id back for consumers as provider may canonize them.
    host: expected.host,
    repo: expected.repo,
    id: `${expected.host}/${expected.repo}#${expected.number}`,
  };

  const { comments } = result.data;
  if (comments.length <= expected.commentsLimit) {
    return { valid, commentsExcessCount: 0 };
  }
  const newestComments = comments.slice(-expected.commentsLimit);
  return {
    valid: {
      ...valid,
      comments: newestComments,
      commentsTruncated: true,
    },
    commentsExcessCount: comments.length - expected.commentsLimit,
  };
}
