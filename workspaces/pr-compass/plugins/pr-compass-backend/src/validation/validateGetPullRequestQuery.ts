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

import { InputError } from '@backstage/errors';
import { z } from 'zod';
import { isValidRepoPath } from './schemas';

/** Matches `host/owner/repo#number`, with possibly nested repo segments. */
const PULL_REQUEST_ID_REGEX = /^([^/]+)\/(.+)#(\d+)$/;

/** Matches a hostname with an optional numeric port, e.g. `ghe.example.com:8443`. */
const HOST_REGEX =
  /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*(?::\d{1,5})?$/;

export interface PullRequestIdParts {
  host: string;
  /** Repository in the form of `owner/repo`. */
  repo: string;
  number: number;
}

/** Parses a pull request ID into its host, repo and number. */
export function parsePullRequestId(id: string): PullRequestIdParts {
  const match = PULL_REQUEST_ID_REGEX.exec(id);
  if (!match) {
    throw new InputError(
      "Query parameter 'id': must be 'host/owner/repo#number'",
    );
  }
  const [, host, repo, digits] = match;
  if (!HOST_REGEX.test(host)) {
    throw new InputError("Query parameter 'id': host must be a hostname");
  }
  if (!isValidRepoPath(repo)) {
    throw new InputError(
      "Query parameter 'id': repo must be at least two nonempty '/'-separated segments of safe characters",
    );
  }
  const number = Number(digits);
  if (
    !(Number.isSafeInteger(number) && number > 0) ||
    String(number) !== digits
  ) {
    throw new InputError(
      "Query parameter 'id': number must be a positive safe integer",
    );
  }
  return { host, repo, number };
}

export function validateGetPullRequestQuery(query: unknown): {
  id: string;
  /** SCM provider type matching the Backstage integration type, e.g. `github`. */
  provider: string;
  parts: PullRequestIdParts;
} {
  const schema = z.object({
    id: z
      .string()
      .min(1, 'must be a pull request ID')
      .regex(PULL_REQUEST_ID_REGEX, "must be 'host/owner/repo#number'"),
    provider: z.string().min(1, 'must be an SCM provider type, e.g. github'),
  });

  const parsed = schema.safeParse(query);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new InputError(
      `Query parameter '${issue.path.join('.')}': ${issue.message}`,
    );
  }

  return {
    id: parsed.data.id,
    provider: parsed.data.provider,
    parts: parsePullRequestId(parsed.data.id),
  };
}
