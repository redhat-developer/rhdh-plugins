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

import { isTimestampInWindow } from '@red-hat-developer-hub/backstage-plugin-scorecard-node';
import { WorkflowRun } from '../../github/types';

export function countByConclusionInWindow(
  workflowRuns: WorkflowRun[],
  since: Date | string,
  conclusion: string,
): number {
  return workflowRuns.filter(
    workflowRun =>
      workflowRun.status === 'completed' &&
      workflowRun.conclusion === conclusion &&
      isTimestampInWindow(workflowRun.updatedAt, since),
  ).length;
}
