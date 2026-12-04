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
import { countStartedInWindow } from './countStartedInWindow';

function workflowRun(overrides: Partial<WorkflowRun>): WorkflowRun {
  return {
    status: 'completed',
    conclusion: 'success',
    createdAt: '2024-06-01T00:00:00.000Z',
    runStartedAt: '2024-06-10T10:01:00.000Z',
    updatedAt: '2024-06-10T11:00:00.000Z',
    ...overrides,
  };
}

describe('countStartedInWindow', () => {
  const since = '2024-06-08T00:00:00.000Z';

  it('should count runs whose runStartedAt falls in the window', () => {
    const workflowRuns = [
      workflowRun({ runStartedAt: '2024-06-10T10:01:00.000Z' }),
      workflowRun({ runStartedAt: '2024-06-01T10:01:00.000Z' }),
      workflowRun({
        status: 'in_progress',
        conclusion: null,
        runStartedAt: '2024-06-09T10:01:00.000Z',
      }),
      workflowRun({ runStartedAt: null }),
    ];

    expect(countStartedInWindow(workflowRuns, since)).toBe(2);
  });

  it('should return 0 for an empty list', () => {
    expect(countStartedInWindow([], since)).toBe(0);
  });
});
