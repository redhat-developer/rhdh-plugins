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

import {
  createDefaultAction,
  createDefaultBranch,
  createStep,
  isStepConfigured,
  removeStep,
  rewriteFunctionRefsInSteps,
} from './steps';

describe('removeStep', () => {
  it('recreates a Start step when the last step is deleted', () => {
    const only = {
      ...createStep('operation', 'Only'),
      id: 's1',
      isStart: true,
    };

    const next = removeStep([only], 's1');

    expect(next).toHaveLength(1);
    expect(next[0].isStart).toBe(true);
    expect(next[0].id).not.toBe('s1');
  });

  it('removes the step and clears inbound transitions', () => {
    const start = {
      ...createStep('operation', 'Start'),
      id: 's1',
      isStart: true,
      transitionStepId: 's2',
    };
    const middle = {
      ...createStep('operation', 'Middle'),
      id: 's2',
      transitionStepId: 's3',
    };
    const end = {
      ...createStep('operation', 'End'),
      id: 's3',
      end: true,
    };

    const next = removeStep([start, middle, end], 's2');

    expect(next.map(step => step.id)).toEqual(['s1', 's3']);
    expect(next[0].transitionStepId).toBeUndefined();
    expect(next[0].isStart).toBe(true);
  });

  it('promotes the first remaining step when Start is deleted', () => {
    const start = {
      ...createStep('operation', 'Start'),
      id: 's1',
      isStart: true,
      transitionStepId: 's2',
    };
    const nextStep = {
      ...createStep('operation', 'Next'),
      id: 's2',
    };

    const next = removeStep([start, nextStep], 's1');

    expect(next).toHaveLength(1);
    expect(next[0].id).toBe('s2');
    expect(next[0].isStart).toBe(true);
  });
});

describe('isStepConfigured', () => {
  it('treats a switch with only Otherwise as configured', () => {
    const step = {
      ...createStep('switch', 'Choose'),
      switchDefaultTransitionStepId: 'next',
      switchConditions: [],
    };

    expect(isStepConfigured(step)).toBe(true);
  });
});

describe('rewriteFunctionRefsInSteps', () => {
  it('renames callbackFunctionRefName when the function is renamed', () => {
    const step = {
      ...createStep('callback', 'Await'),
      callbackFunctionRefName: 'oldFn',
    };

    const [next] = rewriteFunctionRefsInSteps([step], 'oldFn', 'newFn');

    expect(next.callbackFunctionRefName).toBe('newFn');
  });

  it('clears callbackFunctionRefName when toName is undefined', () => {
    const step = {
      ...createStep('callback', 'Await'),
      callbackFunctionRefName: 'oldFn',
    };

    const [next] = rewriteFunctionRefsInSteps([step], 'oldFn', undefined);

    expect(next.callbackFunctionRefName).toBeUndefined();
  });

  it('rewrites action, event, and parallel function refs', () => {
    const operation = {
      ...createStep('operation', 'Op'),
      actions: [{ ...createDefaultAction('call'), functionRefName: 'oldFn' }],
    };
    const event = {
      ...createStep('event', 'Wait'),
      eventFunctionRefName: 'oldFn',
    };
    const parallel = {
      ...createStep('parallel', 'Fan'),
      parallelBranches: [
        { ...createDefaultBranch('branch1'), functionRefName: 'oldFn' },
        { ...createDefaultBranch('branch2'), functionRefName: 'otherFn' },
      ],
    };

    const next = rewriteFunctionRefsInSteps(
      [operation, event, parallel],
      'oldFn',
      'newFn',
    );

    expect(next[0].actions?.[0].functionRefName).toBe('newFn');
    expect(next[1].eventFunctionRefName).toBe('newFn');
    expect(next[2].parallelBranches?.[0].functionRefName).toBe('newFn');
    expect(next[2].parallelBranches?.[1].functionRefName).toBe('otherFn');
  });
});
