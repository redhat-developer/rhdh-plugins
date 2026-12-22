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

import { PullRequestCommitStatus } from '../../github/types';

export function computePassRate(statuses: PullRequestCommitStatus[]): number {
  if (statuses.length === 0) {
    throw new Error('Cannot compute pass rate for empty statuses');
  }

  const passed = statuses.filter(
    s => s.firstPushLastCommitState === 'SUCCESS',
  ).length;

  return Math.round((passed / statuses.length) * 100);
}
