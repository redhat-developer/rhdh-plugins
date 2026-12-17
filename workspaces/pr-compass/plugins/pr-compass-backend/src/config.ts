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

import type { Config } from '@backstage/config';
import {
  DEFAULT_MAX_PULL_REQUESTS,
  MAX_ALLOWED_PULL_REQUESTS,
} from './constants';

const PR_COMPASS_CONFIG_PATH = 'prCompass';

/**
 * Read `prCompass.maxPullRequests`, validate and apply default.
 *
 * @internal
 */
export function readMaxPullRequests(config: Config): number {
  const maxPullRequests =
    config.getOptionalNumber(`${PR_COMPASS_CONFIG_PATH}.maxPullRequests`) ??
    DEFAULT_MAX_PULL_REQUESTS;

  if (!Number.isInteger(maxPullRequests) || maxPullRequests < 1) {
    throw new Error(
      `Invalid ${PR_COMPASS_CONFIG_PATH}.maxPullRequests configuration: must be an integer of at least 1, got ${maxPullRequests}.`,
    );
  }

  if (maxPullRequests > MAX_ALLOWED_PULL_REQUESTS) {
    throw new Error(
      `Invalid ${PR_COMPASS_CONFIG_PATH}.maxPullRequests configuration: must be at most ${MAX_ALLOWED_PULL_REQUESTS}, got ${maxPullRequests}.`,
    );
  }

  return maxPullRequests;
}
