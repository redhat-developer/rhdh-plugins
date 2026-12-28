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
  BRANCH_GAP_X,
  computeStepLayout,
  LAYOUT_GAP_Y,
  LAYOUT_ORIGIN,
} from './computeStepLayout';
import { createDefaultBranch, createStep } from './steps';
import type { WorkflowBuilderStep } from './types';

/** Step cards are ~176px wide — overlaps below that width must fail. */
const overlap = (
  a: { x: number; y: number },
  b: { x: number; y: number },
  minGap = 176,
): boolean => Math.abs(a.x - b.x) < minGap && Math.abs(a.y - b.y) < minGap;

describe('computeStepLayout', () => {
  it('stacks a linear chain top to bottom', () => {
    const steps: WorkflowBuilderStep[] = [
      {
        ...createStep('operation', 'A'),
        id: 'a',
        isStart: true,
        transitionStepId: 'b',
      },
      { ...createStep('operation', 'B'), id: 'b', transitionStepId: 'c' },
      { ...createStep('operation', 'C'), id: 'c', end: true },
    ];

    const layout = computeStepLayout(steps);

    expect(layout.get('a')).toEqual(LAYOUT_ORIGIN);
    expect(layout.get('b')).toEqual({
      x: LAYOUT_ORIGIN.x,
      y: LAYOUT_ORIGIN.y + LAYOUT_GAP_Y,
    });
    expect(layout.get('c')).toEqual({
      x: LAYOUT_ORIGIN.x,
      y: LAYOUT_ORIGIN.y + 2 * LAYOUT_GAP_Y,
    });
  });

  it('fans Switch branches and centers the join under both', () => {
    const steps: WorkflowBuilderStep[] = [
      {
        ...createStep('switch', 'Choose'),
        id: 'sw',
        isStart: true,
        switchConditions: [
          {
            id: 'c1',
            source: 'custom',
            expression: '.ok',
            transitionStepId: 'left',
          },
        ],
        switchDefaultTransitionStepId: 'right',
      },
      {
        ...createStep('operation', 'Left'),
        id: 'left',
        transitionStepId: 'join',
      },
      {
        ...createStep('operation', 'Right'),
        id: 'right',
        transitionStepId: 'join',
      },
      { ...createStep('operation', 'Join'), id: 'join', end: true },
    ];

    const layout = computeStepLayout(steps);
    const left = layout.get('left')!;
    const right = layout.get('right')!;
    const join = layout.get('join')!;
    const sw = layout.get('sw')!;

    expect(left.y).toBe(right.y);
    expect(left.y).toBe(sw.y + LAYOUT_GAP_Y);
    expect(right.x - left.x).toBeCloseTo(BRANCH_GAP_X);
    expect(join.x).toBeCloseTo((left.x + right.x) / 2);
    expect(join.y).toBeGreaterThan(left.y);
    expect(overlap(left, right)).toBe(false);
    expect(overlap(join, left)).toBe(false);
    expect(overlap(join, right)).toBe(false);
  });

  it('places Parallel join-next below the parallel (not overlapping the switch column)', () => {
    const steps: WorkflowBuilderStep[] = [
      {
        ...createStep('operation', 'Start'),
        id: 'start',
        isStart: true,
        transitionStepId: 'fan',
      },
      {
        ...createStep('parallel', 'Fan'),
        id: 'fan',
        parallelBranches: [
          { ...createDefaultBranch('a'), id: 'b1' },
          { ...createDefaultBranch('b'), id: 'b2' },
        ],
        transitionStepId: 'after',
      },
      { ...createStep('inject', 'After'), id: 'after', end: true },
    ];

    const layout = computeStepLayout(steps);
    const start = layout.get('start')!;
    const fan = layout.get('fan')!;
    const after = layout.get('after')!;

    expect(fan.y).toBe(start.y + LAYOUT_GAP_Y);
    expect(after.y).toBe(fan.y + LAYOUT_GAP_Y);
    expect(after.x).toBe(fan.x);
    expect(overlap(fan, after)).toBe(false);
  });

  it('parks error-only sinks to the right of the main column', () => {
    const steps: WorkflowBuilderStep[] = [
      {
        ...createStep('operation', 'Start'),
        id: 'start',
        isStart: true,
        transitionStepId: 'ok',
        errorHandlers: [
          {
            id: 'e1',
            errorType: '.*',
            action: 'transition',
            transitionStepId: 'fail',
          },
        ],
      },
      { ...createStep('operation', 'Ok'), id: 'ok', end: true },
      { ...createStep('operation', 'Fail'), id: 'fail', end: true },
    ];

    const layout = computeStepLayout(steps);
    const ok = layout.get('ok')!;
    const fail = layout.get('fail')!;

    expect(fail.x).toBeGreaterThan(ok.x);
    expect(overlap(ok, fail)).toBe(false);
  });

  it('lays out an expense-like diamond without node overlaps', () => {
    const steps: WorkflowBuilderStep[] = [
      {
        ...createStep('operation', 'Validate'),
        id: 'validate',
        isStart: true,
        transitionStepId: 'gateway',
        errorHandlers: [
          {
            id: 'e1',
            errorType: '.*',
            action: 'transition',
            transitionStepId: 'fail',
          },
        ],
      },
      {
        ...createStep('switch', 'Gateway'),
        id: 'gateway',
        switchConditions: [
          {
            id: 'c1',
            source: 'custom',
            expression: '.high',
            transitionStepId: 'manual',
          },
          {
            id: 'c2',
            source: 'custom',
            expression: '.amount',
            transitionStepId: 'manual',
          },
        ],
        switchDefaultTransitionStepId: 'auto',
      },
      {
        ...createStep('event', 'Manual'),
        id: 'manual',
        transitionStepId: 'notify',
      },
      {
        ...createStep('callback', 'Notify'),
        id: 'notify',
        transitionStepId: 'audit',
      },
      {
        ...createStep('operation', 'Auto'),
        id: 'auto',
        transitionStepId: 'audit',
      },
      {
        ...createStep('parallel', 'Audit'),
        id: 'audit',
        parallelBranches: [
          { ...createDefaultBranch('a'), id: 'b1' },
          { ...createDefaultBranch('b'), id: 'b2' },
        ],
        transitionStepId: 'summary',
      },
      {
        ...createStep('inject', 'Summary'),
        id: 'summary',
        transitionStepId: 'wait',
      },
      {
        ...createStep('sleep', 'Wait'),
        id: 'wait',
        transitionStepId: 'end',
      },
      { ...createStep('operation', 'End'), id: 'end', end: true },
      { ...createStep('operation', 'Fail'), id: 'fail', end: true },
    ];

    const layout = computeStepLayout(steps);
    const ids = steps.map(step => step.id);
    for (let i = 0; i < ids.length; i += 1) {
      for (let j = i + 1; j < ids.length; j += 1) {
        expect(overlap(layout.get(ids[i]!)!, layout.get(ids[j]!)!, 80)).toBe(
          false,
        );
      }
    }

    const manual = layout.get('manual')!;
    const auto = layout.get('auto')!;
    const audit = layout.get('audit')!;
    const summary = layout.get('summary')!;
    const gateway = layout.get('gateway')!;

    expect(manual.x).toBeLessThan(auto.x);
    expect(auto.x - manual.x).toBeCloseTo(BRANCH_GAP_X);
    // Switch targets stay on the same row (wide fan), notify continues below.
    expect(auto.y).toBe(manual.y);
    expect(layout.get('notify')!.y).toBe(manual.y + LAYOUT_GAP_Y);
    expect(audit.x).toBeCloseTo((manual.x + auto.x) / 2);
    expect(audit.y).toBeGreaterThan(layout.get('notify')!.y);
    expect(summary.y).toBeGreaterThan(audit.y);
    expect(summary.x).toBe(audit.x);
    expect(overlap(gateway, summary)).toBe(false);
  });

  it('terminates for a two-step cycle (A→B→A)', () => {
    const steps: WorkflowBuilderStep[] = [
      {
        ...createStep('operation', 'A'),
        id: 'a',
        isStart: true,
        transitionStepId: 'b',
      },
      {
        ...createStep('operation', 'B'),
        id: 'b',
        transitionStepId: 'a',
      },
    ];

    const layout = computeStepLayout(steps);
    expect(layout.size).toBe(2);
    expect(layout.get('a')).toBeDefined();
    expect(layout.get('b')).toBeDefined();
    expect(Number.isFinite(layout.get('a')!.y)).toBe(true);
    expect(Number.isFinite(layout.get('b')!.y)).toBe(true);
  });

  it('terminates for a self-loop', () => {
    const steps: WorkflowBuilderStep[] = [
      {
        ...createStep('operation', 'Loop'),
        id: 'loop',
        isStart: true,
        transitionStepId: 'loop',
      },
    ];

    const layout = computeStepLayout(steps);
    expect(layout.size).toBe(1);
    expect(layout.get('loop')).toBeDefined();
    expect(Number.isFinite(layout.get('loop')!.x)).toBe(true);
    expect(Number.isFinite(layout.get('loop')!.y)).toBe(true);
  });
});

describe('computeStepLayout — disconnected steps', () => {
  const node = (
    id: string,
    name: string,
    overrides: Partial<WorkflowBuilderStep> = {},
  ): WorkflowBuilderStep => ({
    ...createStep('operation', name),
    id,
    ...overrides,
  });

  it('parks an unreachable chain in a column right of the connected graph', () => {
    const steps: WorkflowBuilderStep[] = [
      node('start', 'Start', { isStart: true, transitionStepId: 'mainEnd' }),
      node('mainEnd', 'Main end', { end: true }),
      node('orphanA', 'Orphan A', { transitionStepId: 'orphanB' }),
      node('orphanB', 'Orphan B', { transitionStepId: 'orphanC' }),
      node('orphanC', 'Orphan C', { end: true }),
    ];

    const layout = computeStepLayout(steps);
    const mainEnd = layout.get('mainEnd')!;
    const orphanA = layout.get('orphanA')!;

    expect(orphanA.x).toBeGreaterThan(mainEnd.x);
    expect(overlap(mainEnd, orphanA)).toBe(false);
    // The right-hand column starts at the top, next to the main flow start.
    expect(orphanA.y).toBe(LAYOUT_ORIGIN.y);
    // The disconnected chain keeps its own column.
    expect(layout.get('orphanB')!.x).toBe(orphanA.x);
    expect(layout.get('orphanC')!.x).toBe(orphanA.x);
    expect(layout.get('orphanB')!.y).toBeGreaterThan(orphanA.y);
    expect(layout.get('orphanC')!.y).toBeGreaterThan(layout.get('orphanB')!.y);
  });
});
