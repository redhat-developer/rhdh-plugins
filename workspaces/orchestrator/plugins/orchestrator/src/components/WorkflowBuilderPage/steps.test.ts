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
  addOperationOnConnectDrop,
  addParallelBranchInWorkflow,
  applyCanvasConnect,
  applyCanvasConnectResult,
  changeStepTypeInWorkflow,
  createDefaultAction,
  createDefaultBranch,
  createStep,
  getStepSetupMessageKeys,
  hasFreeOutgoingConnectSlot,
  isCanvasConnectAllowed,
  isStepConfigured,
  removeStep,
  rewriteFunctionRefsInSteps,
  setParallelBranchTarget,
  setSwitchConditionTarget,
  setSwitchDefaultTarget,
  stepsForWorkflowStates,
  uniqueStepNameAmong,
} from './steps';

const branchLabels = {
  whenTrueStepName: 'When true',
  otherwiseStepName: 'Otherwise',
  branch1StepName: 'Branch 1',
  branch2StepName: 'Branch 2',
  branch1Name: 'branch1',
  branch2Name: 'branch2',
  branchNStepName: 'Branch {{count}}',
  branchNName: 'branch{{count}}',
};

describe('removeStep', () => {
  it('leaves an empty workflow when the last step is deleted', () => {
    const only = {
      ...createStep('operation', 'Only'),
      id: 's1',
      isStart: true,
    };

    const next = removeStep([only], 's1');

    expect(next).toEqual([]);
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

  it('removes auto-created Parallel branch stubs with the Parallel step', () => {
    const withBranches = addParallelBranchInWorkflow(
      [{ ...createStep('parallel', 'Fan'), id: 'p1', isStart: true }],
      'p1',
      branchLabels,
    );
    expect(withBranches).toHaveLength(3);

    const next = removeStep(withBranches, 'p1');

    expect(next).toEqual([]);
  });

  it('keeps a real Parallel Connected-to step when Parallel is deleted', () => {
    const real = {
      ...createStep('operation', 'Do Work'),
      id: 'work',
      end: true,
      actions: [createDefaultAction('run')],
    };
    real.actions = [
      {
        ...real.actions![0],
        functionRefName: 'fn1',
      },
    ];
    const parallel = {
      ...createStep('parallel', 'Fan'),
      id: 'p1',
      isStart: true,
      parallelBranches: [
        {
          ...createDefaultBranch('branch1'),
          transitionStepId: 'work',
        },
      ],
    };

    const next = removeStep([parallel, real], 'p1');

    expect(next).toHaveLength(1);
    expect(next[0].id).toBe('work');
    expect(next[0].isStart).toBe(true);
  });

  it('after rewiring Branch 1 → real step, delete Parallel leaves no stub', () => {
    const seeded = addParallelBranchInWorkflow(
      [{ ...createStep('parallel', 'Fan'), id: 'p1', isStart: true }],
      'p1',
      branchLabels,
    );
    const parallel = seeded.find(step => step.id === 'p1')!;
    const branch1Id = parallel.parallelBranches![0].id;
    const stub1Id = parallel.parallelBranches![0].transitionStepId!;
    const stub2Id = parallel.parallelBranches![1].transitionStepId!;
    const real = {
      ...createStep('operation', 'Step 4'),
      id: 'work',
      end: true,
      actions: [{ ...createDefaultAction('run'), functionRefName: 'fn1' }],
    };

    const rewired = setParallelBranchTarget(
      [...seeded, real],
      'p1',
      branch1Id,
      'work',
    );
    expect(rewired.find(step => step.id === stub1Id)).toBeUndefined();

    const afterDelete = removeStep(rewired, 'p1');
    expect(afterDelete.map(step => step.id).sort()).toEqual(['work']);
    expect(afterDelete.find(step => step.id === stub2Id)).toBeUndefined();
  });
});

describe('setParallelBranchTarget / setSwitch*Target', () => {
  it('rewiring Branch 1 → real step drops the old auto stub', () => {
    const seeded = addParallelBranchInWorkflow(
      [{ ...createStep('parallel', 'Fan'), id: 'p1', isStart: true }],
      'p1',
      branchLabels,
    );
    const parallel = seeded.find(step => step.id === 'p1')!;
    const branch1Id = parallel.parallelBranches![0].id;
    const stub1Id = parallel.parallelBranches![0].transitionStepId!;
    const stub2Id = parallel.parallelBranches![1].transitionStepId!;
    const real = {
      ...createStep('operation', 'Step 4'),
      id: 'work',
      end: true,
      actions: [{ ...createDefaultAction('run'), functionRefName: 'fn1' }],
    };

    const next = setParallelBranchTarget(
      [...seeded, real],
      'p1',
      branch1Id,
      'work',
    );

    expect(next.find(step => step.id === stub1Id)).toBeUndefined();
    expect(next.find(step => step.id === stub2Id)).toBeDefined();
    expect(next.find(step => step.id === 'work')).toBeDefined();
    expect(
      next.find(step => step.id === 'p1')?.parallelBranches?.[0]
        .transitionStepId,
    ).toBe('work');
  });

  it('rewiring Branch 1 away from a real step keeps that real step', () => {
    const real = {
      ...createStep('operation', 'Step 4'),
      id: 'work',
      end: true,
      actions: [{ ...createDefaultAction('run'), functionRefName: 'fn1' }],
    };
    const stub = {
      ...createStep('operation', 'Branch 2'),
      id: 'stub2',
      end: true,
      actions: [createDefaultAction()],
    };
    const parallel = {
      ...createStep('parallel', 'Fan'),
      id: 'p1',
      isStart: true,
      parallelBranches: [
        {
          ...createDefaultBranch('branch1'),
          id: 'b1',
          transitionStepId: 'work',
        },
        {
          ...createDefaultBranch('branch2'),
          id: 'b2',
          transitionStepId: 'stub2',
        },
      ],
    };

    const next = setParallelBranchTarget(
      [parallel, real, stub],
      'p1',
      'b1',
      'stub2',
    );

    expect(next.find(step => step.id === 'work')).toBeDefined();
    expect(
      next.find(step => step.id === 'p1')?.parallelBranches?.[0]
        .transitionStepId,
    ).toBe('stub2');
  });

  it('rewiring a Switch condition → real step drops the old When-true stub', () => {
    const switched = changeStepTypeInWorkflow(
      [{ ...createStep('operation', 'Choose'), id: 's1', isStart: true }],
      's1',
      'switch',
      branchLabels,
    );
    const switchStep = switched.find(step => step.id === 's1')!;
    const conditionId = switchStep.switchConditions![0].id;
    const whenTrueId = switchStep.switchConditions![0].transitionStepId!;
    const otherwiseId = switchStep.switchDefaultTransitionStepId!;
    const real = {
      ...createStep('operation', 'Do Work'),
      id: 'work',
      end: true,
      actions: [{ ...createDefaultAction('run'), functionRefName: 'fn1' }],
    };

    const next = setSwitchConditionTarget(
      [...switched, real],
      's1',
      conditionId,
      'work',
    );

    expect(next.find(step => step.id === whenTrueId)).toBeUndefined();
    expect(next.find(step => step.id === otherwiseId)).toBeDefined();
    expect(next.find(step => step.id === 'work')).toBeDefined();
    expect(
      next.find(step => step.id === 's1')?.switchConditions?.[0]
        .transitionStepId,
    ).toBe('work');
  });

  it('rewiring Switch Otherwise → real step drops the old Otherwise stub', () => {
    const switched = changeStepTypeInWorkflow(
      [{ ...createStep('operation', 'Choose'), id: 's1', isStart: true }],
      's1',
      'switch',
      branchLabels,
    );
    const switchStep = switched.find(step => step.id === 's1')!;
    const whenTrueId = switchStep.switchConditions![0].transitionStepId!;
    const otherwiseId = switchStep.switchDefaultTransitionStepId!;
    const real = {
      ...createStep('operation', 'Fallback'),
      id: 'work',
      end: true,
      actions: [{ ...createDefaultAction('run'), functionRefName: 'fn1' }],
    };

    const next = setSwitchDefaultTarget([...switched, real], 's1', 'work');

    expect(next.find(step => step.id === otherwiseId)).toBeUndefined();
    expect(next.find(step => step.id === whenTrueId)).toBeDefined();
    expect(next.find(step => step.id === 'work')).toBeDefined();
    expect(
      next.find(step => step.id === 's1')?.switchDefaultTransitionStepId,
    ).toBe('work');
  });

  it('rewiring Switch condition away from a real step keeps that real step', () => {
    const real = {
      ...createStep('operation', 'Do Work'),
      id: 'work',
      end: true,
      actions: [{ ...createDefaultAction('run'), functionRefName: 'fn1' }],
    };
    const stub = {
      ...createStep('operation', 'Otherwise'),
      id: 'otherwise',
      end: true,
      actions: [createDefaultAction()],
    };
    const switchStep = {
      ...createStep('switch', 'Choose'),
      id: 's1',
      isStart: true,
      switchConditions: [
        {
          id: 'c1',
          source: 'custom' as const,
          expression: 'true',
          transitionStepId: 'work',
        },
      ],
      switchDefaultTransitionStepId: 'otherwise',
    };

    const next = setSwitchConditionTarget(
      [switchStep, real, stub],
      's1',
      'c1',
      'otherwise',
    );

    expect(next.find(step => step.id === 'work')).toBeDefined();
    expect(
      next.find(step => step.id === 's1')?.switchConditions?.[0]
        .transitionStepId,
    ).toBe('otherwise');
  });
});

describe('uniqueStepNameAmong + Parallel/Switch stub naming', () => {
  it('keeps the desired name when free, else appends 2, 3, …', () => {
    expect(uniqueStepNameAmong('Branch 1', [])).toBe('Branch 1');
    expect(uniqueStepNameAmong('Branch 1', ['Branch 1'])).toBe('Branch 1 2');
    expect(uniqueStepNameAmong('Branch 1', ['Branch 1', 'Branch 1 2'])).toBe(
      'Branch 1 3',
    );
  });

  it('second Parallel seeds Branch 1 2 / Branch 2 2 instead of duplicates', () => {
    const first = addParallelBranchInWorkflow(
      [{ ...createStep('parallel', 'Fan'), id: 'p1', isStart: true }],
      'p1',
      branchLabels,
    );
    expect(first.map(step => step.name).sort()).toEqual([
      'Branch 1',
      'Branch 2',
      'Fan',
    ]);

    const second = addParallelBranchInWorkflow(
      [...first, { ...createStep('parallel', 'Fan 2'), id: 'p2' }],
      'p2',
      branchLabels,
    );
    const names = second.map(step => step.name).sort();
    expect(names).toEqual([
      'Branch 1',
      'Branch 1 2',
      'Branch 2',
      'Branch 2 2',
      'Fan',
      'Fan 2',
    ]);
  });

  it('second Switch seeds When true 2 / Otherwise 2 instead of duplicates', () => {
    const first = changeStepTypeInWorkflow(
      [{ ...createStep('operation', 'Choose'), id: 's1', isStart: true }],
      's1',
      'switch',
      branchLabels,
    );
    const second = changeStepTypeInWorkflow(
      [...first, { ...createStep('operation', 'Choose 2'), id: 's2' }],
      's2',
      'switch',
      branchLabels,
    );
    const names = second.map(step => step.name).sort();
    expect(names).toContain('When true');
    expect(names).toContain('When true 2');
    expect(names).toContain('Otherwise');
    expect(names).toContain('Otherwise 2');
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

describe('getStepSetupMessageKeys + isStepConfigured (all types)', () => {
  it('operation: needs function/action until an action is wired', () => {
    const empty = createStep('operation', 'Op');
    expect(getStepSetupMessageKeys(empty, 0)).toContain(
      'builder.step.needsFunctionBanner',
    );
    expect(getStepSetupMessageKeys(empty, 1)).toContain(
      'builder.step.needsActionBanner',
    );
    expect(isStepConfigured(empty)).toBe(false);

    const wired = {
      ...empty,
      actions: [{ id: 'a1', name: 'call', functionRefName: 'function1' }],
    };
    expect(getStepSetupMessageKeys(wired, 1)).toEqual([]);
    expect(isStepConfigured(wired)).toBe(true);
  });

  it('event: defaults event name so new steps are configured', () => {
    const created = createStep('event', 'Wait');
    expect(created.eventRefName).toBe('approval-completed');
    expect(getStepSetupMessageKeys(created, 0)).toEqual([]);
    expect(isStepConfigured(created)).toBe(true);

    const cleared = { ...created, eventRefName: '' };
    expect(getStepSetupMessageKeys(cleared, 0)).toContain(
      'builder.step.needsEventNameBanner',
    );
    expect(isStepConfigured(cleared)).toBe(false);
  });

  it('inject: needs a data field until set', () => {
    const empty = createStep('inject', 'Inj');
    expect(getStepSetupMessageKeys(empty, 0)).toContain(
      'builder.step.needsDataFieldBanner',
    );
    expect(isStepConfigured(empty)).toBe(false);

    const filled = {
      ...empty,
      dataFields: [
        {
          id: 'd1',
          key: 'region',
          source: 'literal' as const,
          literalValue: 'us-east-1',
        },
      ],
    };
    expect(getStepSetupMessageKeys(filled, 0)).toEqual([]);
    expect(isStepConfigured(filled)).toBe(true);
  });

  it('switch: needs a routed condition or Otherwise', () => {
    const empty = createStep('switch', 'Choose');
    expect(getStepSetupMessageKeys(empty, 0)).toContain(
      'builder.step.needsConditionBanner',
    );
    expect(isStepConfigured(empty)).toBe(false);

    const withOtherwise = {
      ...empty,
      switchDefaultTransitionStepId: 'next',
    };
    expect(getStepSetupMessageKeys(withOtherwise, 0)).toEqual([]);
    expect(isStepConfigured(withOtherwise)).toBe(true);

    const withCondition = {
      ...empty,
      switchConditions: [
        {
          id: 'c1',
          source: 'custom' as const,
          expression: '.ok == true',
          transitionStepId: 'next',
        },
      ],
    };
    expect(getStepSetupMessageKeys(withCondition, 0)).toEqual([]);
    expect(isStepConfigured(withCondition)).toBe(true);
  });

  it('parallel: needs a named branch with a function', () => {
    const empty = createStep('parallel', 'Fan');
    expect(getStepSetupMessageKeys(empty, 0)).toContain(
      'builder.step.needsBranchBanner',
    );
    expect(isStepConfigured(empty)).toBe(false);

    const filled = {
      ...empty,
      parallelBranches: [
        {
          id: 'b1',
          name: 'branch1',
          functionRefName: 'function1',
        },
      ],
    };
    expect(getStepSetupMessageKeys(filled, 1)).toEqual([]);
    expect(isStepConfigured(filled)).toBe(true);
  });

  it('sleep: defaults to PT5S (configured); banner only if duration cleared', () => {
    const created = createStep('sleep', 'Pause');
    expect(created.sleepDuration).toBe('PT5S');
    expect(getStepSetupMessageKeys(created, 0)).toEqual([]);
    expect(isStepConfigured(created)).toBe(true);

    const cleared = { ...created, sleepDuration: '' };
    expect(getStepSetupMessageKeys(cleared, 0)).toContain(
      'builder.step.needsSleepDurationBanner',
    );
    expect(isStepConfigured(cleared)).toBe(false);
  });

  it('callback: needs callback function until set', () => {
    const empty = createStep('callback', 'Await');
    expect(getStepSetupMessageKeys(empty, 0)).toContain(
      'builder.step.needsFunctionBanner',
    );
    expect(getStepSetupMessageKeys(empty, 1)).toContain(
      'builder.step.needsCallbackFunctionBanner',
    );
    expect(isStepConfigured(empty)).toBe(false);

    const filled = { ...empty, callbackFunctionRefName: 'notify' };
    expect(getStepSetupMessageKeys(filled, 1)).toEqual([]);
    expect(isStepConfigured(filled)).toBe(true);
  });

  it('foreach: needs collection then action', () => {
    const empty = createStep('foreach', 'Loop');
    expect(getStepSetupMessageKeys(empty, 0)).toContain(
      'builder.step.needsForeachCollectionBanner',
    );
    expect(isStepConfigured(empty)).toBe(false);

    const withCollection = {
      ...empty,
      foreachCollection: '${ .items }',
    };
    expect(getStepSetupMessageKeys(withCollection, 1)).toContain(
      'builder.step.needsForeachActionBanner',
    );
    expect(isStepConfigured(withCollection)).toBe(false);

    const filled = {
      ...withCollection,
      actions: [{ id: 'a1', name: 'item', functionRefName: 'processItem' }],
    };
    expect(getStepSetupMessageKeys(filled, 1)).toEqual([]);
    expect(isStepConfigured(filled)).toBe(true);
  });

  it('flags missing step name for any type', () => {
    const step = { ...createStep('sleep', ''), name: '   ' };
    expect(getStepSetupMessageKeys(step, 0)[0]).toBe(
      'builder.step.needsStepNameBanner',
    );
  });
});

describe('changeStepTypeInWorkflow', () => {
  it('creates When true / Otherwise children when changing to switch', () => {
    const start = {
      ...createStep('operation', 'Start'),
      id: 's1',
      isStart: true,
    };

    const next = changeStepTypeInWorkflow(
      [start],
      's1',
      'switch',
      branchLabels,
    );

    expect(next).toHaveLength(3);
    const switchStep = next.find(step => step.id === 's1')!;
    expect(switchStep.type).toBe('switch');
    expect(switchStep.end).toBe(false);
    expect(switchStep.switchConditions?.[0].transitionStepId).toBeTruthy();
    expect(switchStep.switchDefaultTransitionStepId).toBeTruthy();
    const whenTrue = next.find(step => step.name === 'When true');
    const otherwise = next.find(step => step.name === 'Otherwise');
    expect(whenTrue?.type).toBe('operation');
    expect(whenTrue?.end).toBe(true);
    expect(otherwise?.type).toBe('operation');
    expect(otherwise?.end).toBe(true);
    expect(switchStep.switchConditions?.[0].transitionStepId).toBe(
      whenTrue?.id,
    );
    expect(switchStep.switchDefaultTransitionStepId).toBe(otherwise?.id);
  });

  it('starts Parallel with two branch children when changing type', () => {
    const start = {
      ...createStep('operation', 'Start'),
      id: 's1',
      isStart: true,
    };

    const next = changeStepTypeInWorkflow(
      [start],
      's1',
      'parallel',
      branchLabels,
    );

    expect(next).toHaveLength(3);
    const parallel = next.find(step => step.id === 's1')!;
    expect(parallel.type).toBe('parallel');
    expect(parallel.parallelBranches).toHaveLength(2);
    expect(parallel.parallelBranches?.[0].name).toBe('branch1');
    expect(parallel.parallelBranches?.[1].name).toBe('branch2');
    const branch1 = next.find(
      step => step.id === parallel.parallelBranches?.[0].transitionStepId,
    );
    const branch2 = next.find(
      step => step.id === parallel.parallelBranches?.[1].transitionStepId,
    );
    expect(branch1?.name).toBe('Branch 1');
    expect(branch1?.end).toBe(true);
    expect(branch2?.name).toBe('Branch 2');
    expect(branch2?.end).toBe(true);
  });

  it('createStep Parallel still starts with zero branches until seeded', () => {
    // Canvas Add-step calls addParallelBranchInWorkflow after createStep.
    const step = createStep('parallel', 'Fan');
    expect(step.parallelBranches).toEqual([]);
  });

  it('reuses existing transition targets when changing to switch', () => {
    const start = {
      ...createStep('operation', 'Start'),
      id: 's1',
      isStart: true,
      transitionStepId: 's2',
    };
    const nextOp = {
      ...createStep('operation', 'Step 2'),
      id: 's2',
      end: true,
    };

    const next = changeStepTypeInWorkflow(
      [start, nextOp],
      's1',
      'switch',
      branchLabels,
    );

    expect(next).toHaveLength(3);
    const switchStep = next.find(step => step.id === 's1')!;
    expect(switchStep.switchConditions?.[0].transitionStepId).toBe('s2');
    expect(
      next.find(step => step.id === switchStep.switchDefaultTransitionStepId)
        ?.name,
    ).toBe('Otherwise');
  });

  it('only changes shape for inject (no auto children)', () => {
    const start = {
      ...createStep('operation', 'Start'),
      id: 's1',
      isStart: true,
    };

    const next = changeStepTypeInWorkflow(
      [start],
      's1',
      'inject',
      branchLabels,
    );

    expect(next).toHaveLength(1);
    expect(next[0].type).toBe('inject');
  });
});

describe('addParallelBranchInWorkflow', () => {
  it('first Add branch creates two branches and two canvas children', () => {
    const parallel = {
      ...createStep('parallel', 'Fan'),
      id: 'p1',
    };

    const next = addParallelBranchInWorkflow([parallel], 'p1', branchLabels);

    expect(next).toHaveLength(3);
    const updated = next.find(step => step.id === 'p1')!;
    expect(updated.parallelBranches).toHaveLength(2);
    expect(updated.parallelBranches?.[0].name).toBe('branch1');
    expect(updated.parallelBranches?.[1].name).toBe('branch2');
    const b1 = next.find(step => step.name === 'Branch 1');
    const b2 = next.find(step => step.name === 'Branch 2');
    expect(b1?.end).toBe(true);
    expect(b2?.end).toBe(true);
    expect(updated.parallelBranches?.[0].transitionStepId).toBe(b1?.id);
    expect(updated.parallelBranches?.[1].transitionStepId).toBe(b2?.id);
  });

  it('later Add branch creates one more branch and child', () => {
    const seeded = addParallelBranchInWorkflow(
      [{ ...createStep('parallel', 'Fan'), id: 'p1' }],
      'p1',
      branchLabels,
    );

    const next = addParallelBranchInWorkflow(seeded, 'p1', branchLabels);

    expect(next).toHaveLength(4);
    const updated = next.find(step => step.id === 'p1')!;
    expect(updated.parallelBranches).toHaveLength(3);
    expect(updated.parallelBranches?.[2].name).toBe('branch3');
    const b3 = next.find(step => step.name === 'Branch 3');
    expect(b3?.end).toBe(true);
    expect(updated.parallelBranches?.[2].transitionStepId).toBe(b3?.id);
  });
});

describe('stepsForWorkflowStates', () => {
  it('excludes Parallel branch stubs but keeps real Connected-to steps', () => {
    const withBranches = addParallelBranchInWorkflow(
      [{ ...createStep('parallel', 'Fan'), id: 'p1', isStart: true }],
      'p1',
      branchLabels,
    );
    const stateSteps = stepsForWorkflowStates(withBranches);
    expect(stateSteps.map(s => s.id)).toEqual(['p1']);

    const join = {
      ...createStep('operation', 'AfterJoin'),
      id: 'after',
      end: true,
    };
    const parallel = withBranches.find(s => s.id === 'p1')!;
    const wired = [
      {
        ...parallel,
        end: false,
        transitionStepId: 'after',
      },
      ...withBranches.filter(s => s.id !== 'p1'),
      join,
    ];
    expect(
      stepsForWorkflowStates(wired)
        .map(s => s.id)
        .sort(),
    ).toEqual(['after', 'p1']);

    // Real author step only reached via Parallel Connected-to — keep it.
    const doWork = {
      ...createStep('operation', 'Do Work'),
      id: 'work',
      end: true,
      actions: [
        {
          ...createDefaultAction('run'),
          functionRefName: 'fn1',
        },
      ],
    };
    const withRealBranch = [
      {
        ...createStep('parallel', 'Fan'),
        id: 'p1',
        isStart: true,
        end: true,
        parallelBranches: [
          {
            ...createDefaultBranch('branch1'),
            transitionStepId: 'work',
          },
        ],
      },
      doWork,
    ];
    expect(
      stepsForWorkflowStates(withRealBranch)
        .map(s => s.id)
        .sort(),
    ).toEqual(['p1', 'work']);

    // Shared step: also a linear next → keep even if parallel Connected-to
    const b1 = withBranches.find(s => s.name === 'Branch 1')!;
    const shared = [
      {
        ...createStep('operation', 'Start'),
        id: 'start',
        isStart: true,
        end: false,
        transitionStepId: b1.id,
      },
      {
        ...createStep('parallel', 'Fan'),
        id: 'p1',
        end: true,
        parallelBranches: [
          {
            ...createDefaultBranch('branch1'),
            transitionStepId: b1.id,
          },
        ],
      },
      b1,
    ];
    expect(
      stepsForWorkflowStates(shared)
        .map(s => s.id)
        .sort(),
    ).toEqual(['p1', 'start', b1.id].sort());
  });
});

describe('addOperationOnConnectDrop', () => {
  it('creates an End Operation and wires the source to it', () => {
    const a = {
      ...createStep('operation', 'A'),
      id: 'a',
      isStart: true,
    };

    const {
      steps: next,
      created,
      connected,
    } = addOperationOnConnectDrop([a], 'a', 'Step 2');

    expect(connected).toBe(true);
    expect(created.type).toBe('operation');
    expect(created.end).toBe(true);
    expect(created.name).toBe('Step 2');
    expect(next).toHaveLength(2);
    expect(next.find(step => step.id === 'a')?.transitionStepId).toBe(
      created.id,
    );
  });

  it('does not leave an orphan when Switch has no free slot', () => {
    const sw = {
      ...createStep('switch', 'S'),
      id: 's',
      isStart: true,
      switchConditions: [
        {
          id: 'cond-1',
          source: 'custom' as const,
          expression: 'x',
          transitionStepId: 'b',
        },
      ],
      switchDefaultTransitionStepId: 'c',
    };
    const b = { ...createStep('operation', 'B'), id: 'b', end: true };
    const c = { ...createStep('operation', 'C'), id: 'c', end: true };
    const before = [sw, b, c];

    const { steps: next, connected } = addOperationOnConnectDrop(
      before,
      's',
      'Step 4',
    );

    expect(connected).toBe(false);
    expect(next).toHaveLength(3);
    expect(next.map(step => step.id)).toEqual(['s', 'b', 'c']);
    expect(
      next.find(step => step.id === 's')?.switchDefaultTransitionStepId,
    ).toBe('c');
  });
});

describe('isCanvasConnectAllowed', () => {
  it('allows a back-edge that closes a cycle (SW 0.8 / prototype)', () => {
    const a = {
      ...createStep('operation', 'A'),
      id: 'a',
      isStart: true,
      transitionStepId: 'b',
    };
    const b = {
      ...createStep('operation', 'B'),
      id: 'b',
      end: true,
    };

    expect(isCanvasConnectAllowed([a, b], 'b', 'a')).toBe(true);
    const result = applyCanvasConnectResult([a, b], 'b', 'a');
    expect(result.connected).toBe(true);
    expect(result.steps.find(step => step.id === 'b')?.transitionStepId).toBe(
      'a',
    );
    expect(result.steps.find(step => step.id === 'b')?.end).toBe(false);
  });

  it('allows a longer-path cycle back to start', () => {
    const a = {
      ...createStep('operation', 'A'),
      id: 'a',
      isStart: true,
      transitionStepId: 'b',
    };
    const b = {
      ...createStep('operation', 'B'),
      id: 'b',
      transitionStepId: 'c',
    };
    const c = { ...createStep('operation', 'C'), id: 'c', end: true };

    expect(isCanvasConnectAllowed([a, b, c], 'c', 'a')).toBe(true);
    expect(applyCanvasConnectResult([a, b, c], 'c', 'a').connected).toBe(true);
  });

  it('allows a forward edge', () => {
    const a = {
      ...createStep('operation', 'A'),
      id: 'a',
      isStart: true,
    };
    const b = { ...createStep('operation', 'B'), id: 'b', end: true };

    expect(isCanvasConnectAllowed([a, b], 'a', 'b')).toBe(true);
  });

  it('blocks a self-edge', () => {
    const a = {
      ...createStep('operation', 'A'),
      id: 'a',
      isStart: true,
    };

    expect(isCanvasConnectAllowed([a], 'a', 'a')).toBe(false);
  });

  it('treats a full Switch as having no free outgoing slot', () => {
    const sw = {
      ...createStep('switch', 'S'),
      id: 's',
      isStart: true,
      switchConditions: [
        {
          id: 'cond-1',
          source: 'custom' as const,
          expression: 'x',
          transitionStepId: 'b',
        },
      ],
      switchDefaultTransitionStepId: 'c',
    };
    const b = { ...createStep('operation', 'B'), id: 'b', end: true };
    const c = { ...createStep('operation', 'C'), id: 'c', end: true };
    const d = { ...createStep('operation', 'D'), id: 'd', end: true };

    expect(hasFreeOutgoingConnectSlot(sw)).toBe(false);
    expect(isCanvasConnectAllowed([sw, b, c, d], 's', 'd')).toBe(false);
  });
});

describe('applyCanvasConnect', () => {
  it('sets a linear transition on first connect', () => {
    const a = {
      ...createStep('operation', 'A'),
      id: 'a',
      isStart: true,
    };
    const b = { ...createStep('operation', 'B'), id: 'b' };

    const next = applyCanvasConnect([a, b], 'a', 'b');

    expect(next.find(step => step.id === 'a')?.transitionStepId).toBe('b');
    expect(next.find(step => step.id === 'a')?.type).toBe('operation');
  });

  it('promotes to switch on second outgoing connect', () => {
    const a = {
      ...createStep('operation', 'A'),
      id: 'a',
      isStart: true,
      transitionStepId: 'b',
    };
    const b = { ...createStep('operation', 'B'), id: 'b', end: true };
    const c = { ...createStep('operation', 'C'), id: 'c', end: true };

    const next = applyCanvasConnect([a, b, c], 'a', 'c');
    const source = next.find(step => step.id === 'a')!;

    expect(source.type).toBe('switch');
    expect(source.switchConditions?.[0].transitionStepId).toBe('b');
    expect(source.switchDefaultTransitionStepId).toBe('c');
    expect(source.transitionStepId).toBeUndefined();
  });

  it('fills an empty switch condition before Otherwise', () => {
    const sw = {
      ...createStep('switch', 'S'),
      id: 's',
      isStart: true,
      switchConditions: [
        {
          id: 'cond-1',
          source: 'custom' as const,
          expression: '',
        },
      ],
    };
    const b = { ...createStep('operation', 'B'), id: 'b' };

    const next = applyCanvasConnect([sw, b], 's', 'b');
    const source = next.find(step => step.id === 's')!;

    expect(source.switchConditions?.[0].transitionStepId).toBe('b');
    expect(source.switchDefaultTransitionStepId).toBeUndefined();
  });

  it('does not retarget Otherwise once it is already set', () => {
    const sw = {
      ...createStep('switch', 'S'),
      id: 's',
      isStart: true,
      switchConditions: [
        {
          id: 'cond-1',
          source: 'custom' as const,
          expression: 'x',
          transitionStepId: 'b',
        },
      ],
      switchDefaultTransitionStepId: 'c',
    };
    const b = { ...createStep('operation', 'B'), id: 'b', end: true };
    const c = { ...createStep('operation', 'C'), id: 'c', end: true };
    const d = { ...createStep('operation', 'D'), id: 'd', end: true };

    const next = applyCanvasConnect([sw, b, c, d], 's', 'd');
    const source = next.find(step => step.id === 's')!;

    expect(source.switchDefaultTransitionStepId).toBe('c');
  });
});

describe('parallel canvas connect', () => {
  const makeParallel = (overrides: Record<string, unknown> = {}) => ({
    ...createStep('parallel', 'Fan'),
    id: 'p',
    isStart: true,
    ...overrides,
  });

  it('fills a free branch and leaves the state-level next unset', () => {
    const fan = makeParallel({
      parallelBranches: [createDefaultBranch('branch1')],
    });
    const target = { ...createStep('operation', 'B'), id: 'b' };

    const { steps, connected } = applyCanvasConnectResult(
      [fan, target],
      'p',
      'b',
    );

    const source = steps.find(step => step.id === 'p')!;
    expect(connected).toBe(true);
    expect(source.parallelBranches?.[0].transitionStepId).toBe('b');
    expect(source.transitionStepId).toBeUndefined();
  });

  it('sets the state-level next when branches are full and it is unset', () => {
    const fan = makeParallel({
      parallelBranches: [
        { ...createDefaultBranch('branch1'), transitionStepId: 'b1' },
      ],
    });
    const target = { ...createStep('operation', 'Next'), id: 'n' };

    const { steps, connected } = applyCanvasConnectResult(
      [fan, target],
      'p',
      'n',
    );

    const source = steps.find(step => step.id === 'p')!;
    expect(connected).toBe(true);
    expect(source.transitionStepId).toBe('n');
    expect(source.parallelBranches?.[0].transitionStepId).toBe('b1');
  });

  it('refuses further connects once branches and the next are set', () => {
    const fan = makeParallel({
      parallelBranches: [
        { ...createDefaultBranch('branch1'), transitionStepId: 'b1' },
      ],
      transitionStepId: 'n',
    });
    const other = { ...createStep('operation', 'Other'), id: 'o' };

    expect(hasFreeOutgoingConnectSlot(fan)).toBe(false);
    expect(isCanvasConnectAllowed([fan, other], 'p', 'o')).toBe(false);

    const { steps, connected } = applyCanvasConnectResult(
      [fan, other],
      'p',
      'o',
    );
    expect(connected).toBe(false);
    expect(steps.find(step => step.id === 'p')?.transitionStepId).toBe('n');
  });
});

describe('changeStepTypeInWorkflow leftovers', () => {
  it('removes unreferenced auto-created Switch End stubs when changing away', () => {
    const whenTrue = {
      ...createStep('operation', 'When true'),
      id: 'wt',
      end: true,
    };
    const otherwise = {
      ...createStep('operation', 'Otherwise'),
      id: 'ow',
      end: true,
    };
    const sw = {
      ...createStep('switch', 'S'),
      id: 's',
      isStart: true,
      switchConditions: [
        {
          id: 'cond-1',
          source: 'custom' as const,
          expression: '',
          transitionStepId: 'wt',
        },
      ],
      switchDefaultTransitionStepId: 'ow',
    };

    const next = changeStepTypeInWorkflow(
      [sw, whenTrue, otherwise],
      's',
      'operation',
      branchLabels,
    );

    expect(next.map(step => step.id)).toEqual(['s']);
    expect(next[0].type).toBe('operation');
  });

  it('keeps a real downstream step that was only linked from the Switch', () => {
    const whenTrue = {
      ...createStep('operation', 'When true'),
      id: 'wt',
      end: true,
    };
    const realNext = {
      ...createStep('operation', 'Deploy'),
      id: 'deploy',
      end: true,
      actions: [
        { ...createDefaultAction('deploy'), functionRefName: 'deployFn' },
      ],
    };
    const sw = {
      ...createStep('switch', 'S'),
      id: 's',
      isStart: true,
      switchConditions: [
        {
          id: 'cond-1',
          source: 'custom' as const,
          expression: '',
          transitionStepId: 'wt',
        },
      ],
      switchDefaultTransitionStepId: 'deploy',
    };

    const next = changeStepTypeInWorkflow(
      [sw, whenTrue, realNext],
      's',
      'operation',
      branchLabels,
    );

    expect(next.map(step => step.id).sort()).toEqual(['deploy', 's']);
    expect(next.find(step => step.id === 'deploy')?.name).toBe('Deploy');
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
