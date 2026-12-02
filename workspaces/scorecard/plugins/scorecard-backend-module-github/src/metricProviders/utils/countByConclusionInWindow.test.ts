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

import { WorkflowRun } from '../../github/types';
import { countByConclusionInWindow } from './countByConclusionInWindow';

function workflowRun(
  overrides: Partial<WorkflowRun> &
    Pick<WorkflowRun, 'conclusion' | 'updatedAt'>,
): WorkflowRun {
  return {
    status: 'completed',
    createdAt: '2024-06-01T00:00:00.000Z',
    runStartedAt: '2024-06-01T00:01:00.000Z',
    ...overrides,
  };
}

describe('countByConclusionInWindow', () => {
  const since = '2024-06-08T00:00:00.000Z';

  it('should count completed runs with the matching conclusion in the window', () => {
    const workflowRuns = [
      workflowRun({
        conclusion: 'success',
        updatedAt: '2024-06-10T11:00:00.000Z',
      }),
      workflowRun({
        conclusion: 'failure',
        updatedAt: '2024-06-10T11:00:00.000Z',
      }),
      workflowRun({
        conclusion: 'success',
        updatedAt: '2024-06-01T11:00:00.000Z',
      }),
      workflowRun({
        status: 'in_progress',
        conclusion: null,
        updatedAt: '2024-06-10T11:00:00.000Z',
      }),
      workflowRun({
        conclusion: 'cancelled',
        updatedAt: '2024-06-10T11:00:00.000Z',
      }),
    ];

    expect(countByConclusionInWindow(workflowRuns, since, 'success')).toBe(1);
    expect(countByConclusionInWindow(workflowRuns, since, 'failure')).toBe(1);
  });

  it('should return 0 when no runs match', () => {
    expect(countByConclusionInWindow([], since, 'success')).toBe(0);
  });
});
