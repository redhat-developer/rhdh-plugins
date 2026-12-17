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

import type {
  WorkflowBuilderDataField,
  WorkflowBuilderParallelBranch,
  WorkflowBuilderStep,
  WorkflowBuilderStepAction,
  WorkflowBuilderStepType,
  WorkflowBuilderSwitchCondition,
} from './types';
import { DEFAULT_EVENT_NAME, DEFAULT_EVENT_SOURCE } from './types';

/** Shared id generator for builder steps, actions, conditions, etc. */
export const newId = (prefix: string): string =>
  `${prefix}-${window.crypto.randomUUID()}`;

export const createDefaultAction = (
  name = 'action',
): WorkflowBuilderStepAction => ({
  id: newId('action'),
  name,
  arguments: [],
});

export const createDefaultSwitchCondition =
  (): WorkflowBuilderSwitchCondition => ({
    id: newId('cond'),
    source: 'custom',
    expression: '',
  });

export const createDefaultDataField = (
  key = 'field1',
): WorkflowBuilderDataField => ({
  id: newId('field'),
  key,
  source: 'literal',
  literalValue: '',
});

export const createDefaultBranch = (
  name: string,
): WorkflowBuilderParallelBranch => ({
  id: newId('branch'),
  name,
});

const typeDefaults = (
  type: WorkflowBuilderStepType,
): Partial<WorkflowBuilderStep> => {
  switch (type) {
    case 'operation':
      return { actions: [] };
    case 'inject':
      return { dataFields: [], injectDataJson: '{}' };
    case 'switch':
      return {
        switchConditions: [createDefaultSwitchCondition()],
      };
    case 'event':
      return {
        eventRefName: DEFAULT_EVENT_NAME,
        eventSource: DEFAULT_EVENT_SOURCE,
        eventType: '',
      };
    case 'parallel':
      // Branches + canvas children are seeded in addParallelBranchInWorkflow /
      // changeStepTypeInWorkflow (two Branch stubs).
      return {
        parallelBranches: [],
        parallelCompletionType: 'allOf',
        parallelMinBranches: 1,
      };
    case 'sleep':
      return { sleepDuration: 'PT5S' };
    case 'callback':
      return {
        callbackFunctionRefName: undefined,
        callbackEventSource: DEFAULT_EVENT_SOURCE,
        callbackEventType: '',
        callbackEventTimeout: '',
      };
    case 'foreach':
      return {
        foreachCollection: '',
        foreachMode: 'sequential',
        actions: [],
      };
    default:
      return {};
  }
};

/** True when injectDataJson has at least one property (treat `{}` as empty). */
const hasMeaningfulInjectJson = (raw: string | undefined): boolean => {
  const trimmed = (raw ?? '').trim();
  if (!trimmed || trimmed === '{}' || trimmed === '[]') {
    return false;
  }
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return Object.keys(parsed as Record<string, unknown>).length > 0;
    }
    return parsed !== null && parsed !== undefined;
  } catch {
    return true;
  }
};

export const isStepConfigured = (step: WorkflowBuilderStep): boolean => {
  switch (step.type) {
    case 'operation':
      return (step.actions ?? []).some(
        action => (action.functionRefName ?? '').trim() !== '',
      );
    case 'inject':
      return (
        (step.dataFields ?? []).some(
          field =>
            field.key.trim() !== '' &&
            (field.source !== 'literal' ||
              (field.literalValue ?? '').trim() !== ''),
        ) || hasMeaningfulInjectJson(step.injectDataJson)
      );
    case 'switch':
      return (
        (step.switchConditions ?? []).some(
          condition =>
            condition.expression.trim() !== '' &&
            Boolean(condition.transitionStepId),
        ) || Boolean(step.switchDefaultTransitionStepId)
      );
    case 'event':
      return (step.eventRefName ?? '').trim() !== '';
    case 'parallel':
      return (step.parallelBranches ?? []).some(
        branch =>
          branch.name.trim() !== '' &&
          (branch.functionRefName ?? '').trim() !== '',
      );
    case 'sleep':
      return (step.sleepDuration ?? '').trim() !== '';
    case 'callback':
      return (step.callbackFunctionRefName ?? '').trim() !== '';
    case 'foreach':
      return (
        (step.foreachCollection ?? '').trim() !== '' &&
        (step.actions ?? []).some(
          action => (action.functionRefName ?? '').trim() !== '',
        )
      );
    default:
      return false;
  }
};

/**
 * Setup warnings for the selected step (first message is shown).
 * `functionCount` is the workflow Functions list length.
 */
export type StepSetupMessageKey =
  | 'builder.step.needsStepNameBanner'
  | 'builder.step.needsFunctionBanner'
  | 'builder.step.needsActionBanner'
  | 'builder.step.needsEventNameBanner'
  | 'builder.step.needsDataFieldBanner'
  | 'builder.step.needsConditionBanner'
  | 'builder.step.needsBranchBanner'
  | 'builder.step.needsSleepDurationBanner'
  | 'builder.step.needsCallbackFunctionBanner'
  | 'builder.step.needsForeachCollectionBanner'
  | 'builder.step.needsForeachActionBanner';

export const getStepSetupMessageKeys = (
  step: WorkflowBuilderStep,
  functionCount: number,
): StepSetupMessageKey[] => {
  const messages: StepSetupMessageKey[] = [];
  if (!step.name.trim()) {
    messages.push('builder.step.needsStepNameBanner');
  }
  switch (step.type) {
    case 'operation': {
      const hasWiredAction = (step.actions ?? []).some(
        action => (action.functionRefName ?? '').trim() !== '',
      );
      if (!hasWiredAction) {
        messages.push(
          functionCount === 0
            ? 'builder.step.needsFunctionBanner'
            : 'builder.step.needsActionBanner',
        );
      }
      break;
    }
    case 'event':
      if (!(step.eventRefName ?? '').trim()) {
        messages.push('builder.step.needsEventNameBanner');
      }
      break;
    case 'inject': {
      const hasField = (step.dataFields ?? []).some(
        field =>
          field.key.trim() !== '' &&
          (field.source !== 'literal' ||
            (field.literalValue ?? '').trim() !== ''),
      );
      if (!hasField && !hasMeaningfulInjectJson(step.injectDataJson)) {
        messages.push('builder.step.needsDataFieldBanner');
      }
      break;
    }
    case 'switch': {
      const hasRoute = (step.switchConditions ?? []).some(
        condition =>
          condition.expression.trim() !== '' &&
          Boolean(condition.transitionStepId),
      );
      if (!hasRoute && !step.switchDefaultTransitionStepId) {
        messages.push('builder.step.needsConditionBanner');
      }
      break;
    }
    case 'parallel': {
      const hasBranch = (step.parallelBranches ?? []).some(
        branch =>
          branch.name.trim() !== '' &&
          (branch.functionRefName ?? '').trim() !== '',
      );
      if (!hasBranch) {
        messages.push('builder.step.needsBranchBanner');
      }
      break;
    }
    case 'sleep':
      if (!(step.sleepDuration ?? '').trim()) {
        messages.push('builder.step.needsSleepDurationBanner');
      }
      break;
    case 'callback':
      if (!(step.callbackFunctionRefName ?? '').trim()) {
        messages.push(
          functionCount === 0
            ? 'builder.step.needsFunctionBanner'
            : 'builder.step.needsCallbackFunctionBanner',
        );
      }
      break;
    case 'foreach': {
      if (!(step.foreachCollection ?? '').trim()) {
        messages.push('builder.step.needsForeachCollectionBanner');
      } else {
        const hasWiredAction = (step.actions ?? []).some(
          action => (action.functionRefName ?? '').trim() !== '',
        );
        if (!hasWiredAction) {
          messages.push(
            functionCount === 0
              ? 'builder.step.needsFunctionBanner'
              : 'builder.step.needsForeachActionBanner',
          );
        }
      }
      break;
    }
    default:
      break;
  }
  return messages;
};

export const withConfiguredFlag = (
  step: WorkflowBuilderStep,
): WorkflowBuilderStep => ({
  ...step,
  configured: isStepConfigured(step),
});

export const createDefaultStartStep = (label = 'Start'): WorkflowBuilderStep =>
  withConfiguredFlag({
    id: 'start',
    name: label,
    type: 'operation',
    configured: false,
    isStart: true,
    actions: [],
  });

export const createStep = (
  type: WorkflowBuilderStepType,
  name: string,
): WorkflowBuilderStep =>
  withConfiguredFlag({
    id: newId('step'),
    name,
    type,
    configured: false,
    ...typeDefaults(type),
  });

/**
 * Change step type and reset type-specific fields.
 */
export const changeStepType = (
  step: WorkflowBuilderStep,
  type: WorkflowBuilderStepType,
): WorkflowBuilderStep =>
  withConfiguredFlag({
    id: step.id,
    name: step.name,
    description: step.description,
    type,
    configured: false,
    isStart: step.isStart,
    end: step.end,
    transitionStepId: step.transitionStepId,
    errorHandlers: step.errorHandlers,
    ...typeDefaults(type),
  });

/** Labels for auto-created Switch / Parallel branch child steps. */
export type BranchAutoCreateLabels = {
  whenTrueStepName: string;
  otherwiseStepName: string;
  branch1StepName: string;
  branch2StepName: string;
  branch1Name: string;
  branch2Name: string;
  /** Template with `{{count}}` for Branch 3+ step names. */
  branchNStepName: string;
  /** Template with `{{count}}` for branch3+ branch names. */
  branchNName: string;
};

const pushUniqueId = (ids: string[], id: string | undefined): void => {
  if (id && !ids.includes(id)) {
    ids.push(id);
  }
};

export const collectOutgoingTargets = (step: WorkflowBuilderStep): string[] => {
  const ids: string[] = [];
  if (step.type === 'switch') {
    for (const condition of step.switchConditions ?? []) {
      pushUniqueId(ids, condition.transitionStepId);
    }
    pushUniqueId(ids, step.switchDefaultTransitionStepId);
  } else if (step.type === 'parallel') {
    for (const branch of step.parallelBranches ?? []) {
      pushUniqueId(ids, branch.transitionStepId);
    }
    pushUniqueId(ids, step.transitionStepId);
  } else {
    pushUniqueId(ids, step.transitionStepId);
  }
  return ids;
};

/**
 * Real SW 0.8 transition targets for a step (what ends up in YAML
 * `transition:` / condition next). Parallel branch Connected-to is canvas
 * fan-out only and is intentionally omitted.
 */
export const collectSwTransitionTargets = (
  step: WorkflowBuilderStep,
): string[] => {
  const ids: string[] = [];
  if (step.type === 'switch') {
    for (const condition of step.switchConditions ?? []) {
      pushUniqueId(ids, condition.transitionStepId);
    }
    pushUniqueId(ids, step.switchDefaultTransitionStepId);
  } else {
    // parallel: state-level join next only (not branch Connected-to)
    pushUniqueId(ids, step.transitionStepId);
  }
  for (const handler of step.errorHandlers ?? []) {
    pushUniqueId(ids, handler.transitionStepId);
  }
  return ids;
};

/**
 * Auto-created Switch/Parallel branch ends from createEndOperation — empty
 * End Operations with no wired action. Real user steps must not be deleted
 * just because a type change dropped their inbound link.
 */
const isAutoCreatedBranchStub = (step: WorkflowBuilderStep): boolean =>
  step.type === 'operation' &&
  Boolean(step.end) &&
  !(step.actions ?? []).some(
    action => (action.functionRefName ?? '').trim() !== '',
  );

/**
 * Steps that should appear under `states:` in sw.yaml.
 * Drops auto-created Parallel Branch 1/2 stubs that exist only for canvas
 * fan-out. Real author steps wired via Parallel Connected-to are kept so they
 * do not silently vanish from YAML (branch actions still come from
 * `functionRefName`; Connected-to remains canvas-only for transitions).
 */
export const stepsForWorkflowStates = (
  steps: WorkflowBuilderStep[],
): WorkflowBuilderStep[] => {
  const swTargets = new Set(
    steps.flatMap(step => collectSwTransitionTargets(step)),
  );
  const parallelCanvasTargets = new Set<string>();
  for (const step of steps) {
    if (step.type !== 'parallel') {
      continue;
    }
    for (const branch of step.parallelBranches ?? []) {
      if (branch.transitionStepId) {
        parallelCanvasTargets.add(branch.transitionStepId);
      }
    }
  }
  return steps.filter(step => {
    if (step.isStart || swTargets.has(step.id)) {
      return true;
    }
    if (!parallelCanvasTargets.has(step.id)) {
      return true;
    }
    return !isAutoCreatedBranchStub(step);
  });
};

/** Whether a step can accept another canvas outgoing. */
export const hasFreeOutgoingConnectSlot = (
  step: WorkflowBuilderStep,
): boolean => {
  if (step.type === 'parallel') {
    // Fan-out slots first; the state-level next is the join continuation and
    // is set only once from the canvas (retarget via Next Step Link/editor).
    return (
      (step.parallelBranches ?? []).some(branch => !branch.transitionStepId) ||
      !step.transitionStepId
    );
  }
  if (step.type !== 'switch') {
    // Linear promotes to Switch on a second outgoing.
    return true;
  }
  const hasEmptyCondition = (step.switchConditions ?? []).some(
    condition => !condition.transitionStepId,
  );
  if (hasEmptyCondition) {
    return true;
  }
  return !step.switchDefaultTransitionStepId;
};

/**
 * Model + preview guard for canvas connect.
 * Loops (A→B→A) are allowed — SW 0.8 expresses them as normal transitions.
 * Self-edges (A→A) stay blocked; Next Step Link also
 * lists other steps only.
 */
export const isCanvasConnectAllowed = (
  steps: WorkflowBuilderStep[],
  sourceId: string,
  targetId: string,
): boolean => {
  if (!sourceId || !targetId || sourceId === targetId) {
    return false;
  }
  if (!steps.some(step => step.id === targetId)) {
    return false;
  }
  const source = steps.find(step => step.id === sourceId);
  if (!source || !hasFreeOutgoingConnectSlot(source)) {
    return false;
  }
  return true;
};

/**
 * Unique canvas step name: keep `desired` when free, else
 * `desired 2`, `desired 3`, … so a second Parallel does not reuse "Branch 1".
 */
export const uniqueStepNameAmong = (
  desired: string,
  taken: Iterable<string>,
): string => {
  const used = new Set(
    [...taken].map(name => name.trim()).filter(name => name !== ''),
  );
  const base = desired.trim() || 'State';
  if (!used.has(base)) {
    return base;
  }
  let n = 2;
  let candidate = `${base} ${n}`;
  while (used.has(candidate)) {
    n += 1;
    candidate = `${base} ${n}`;
  }
  return candidate;
};

const takenStepNames = (
  steps: WorkflowBuilderStep[],
  extra: string[] = [],
): string[] => [...steps.map(step => step.name), ...extra];

const createEndOperation = (name: string): WorkflowBuilderStep =>
  withConfiguredFlag({
    ...createStep('operation', name),
    end: true,
  });

/** Create an End Operation with a name unique among `steps` (+ optional reserved). */
const createUniqueEndOperation = (
  steps: WorkflowBuilderStep[],
  desiredName: string,
  reserved: string[] = [],
): WorkflowBuilderStep =>
  createEndOperation(
    uniqueStepNameAmong(desiredName, takenStepNames(steps, reserved)),
  );

/**
 * Drop unreferenced auto-created branch stubs after a type change or Connected-to
 * rewire (avoids leftover "When true" / "Branch N" End nodes). Keeps any former
 * target that is still linked elsewhere or looks like a real user step.
 */
const dropUnreferencedFormerTargets = (
  steps: WorkflowBuilderStep[],
  formerTargetIds: string[],
): WorkflowBuilderStep[] => {
  if (formerTargetIds.length === 0) {
    return steps;
  }
  const referenced = new Set(
    steps.flatMap(step => collectOutgoingTargets(step)),
  );
  return steps.filter(step => {
    if (!formerTargetIds.includes(step.id) || referenced.has(step.id)) {
      return true;
    }
    return !isAutoCreatedBranchStub(step);
  });
};

/**
 * Rewire one Parallel branch Connected-to and drop the previous auto stub when
 * nothing else references it (real steps like Step 4 are never removed).
 */
export const setParallelBranchTarget = (
  steps: WorkflowBuilderStep[],
  stepId: string,
  branchId: string,
  targetId: string | undefined,
): WorkflowBuilderStep[] => {
  const parallel = steps.find(step => step.id === stepId);
  if (parallel?.type !== 'parallel') {
    return steps;
  }
  const branch = (parallel.parallelBranches ?? []).find(b => b.id === branchId);
  if (!branch) {
    return steps;
  }
  const previousTarget = branch.transitionStepId;
  if (previousTarget === targetId) {
    return steps;
  }
  const updated = steps.map(step =>
    step.id !== stepId
      ? step
      : withConfiguredFlag({
          ...step,
          end: targetId ? false : step.end,
          parallelBranches: (step.parallelBranches ?? []).map(b =>
            b.id === branchId ? { ...b, transitionStepId: targetId } : b,
          ),
        }),
  );
  return dropUnreferencedFormerTargets(
    updated,
    previousTarget ? [previousTarget] : [],
  );
};

/**
 * Rewire one Switch condition Connected-to and drop the previous auto stub when
 * unreferenced.
 */
export const setSwitchConditionTarget = (
  steps: WorkflowBuilderStep[],
  stepId: string,
  conditionId: string,
  targetId: string | undefined,
): WorkflowBuilderStep[] => {
  const switchStep = steps.find(step => step.id === stepId);
  if (switchStep?.type !== 'switch') {
    return steps;
  }
  const condition = (switchStep.switchConditions ?? []).find(
    c => c.id === conditionId,
  );
  if (!condition) {
    return steps;
  }
  const previousTarget = condition.transitionStepId;
  if (previousTarget === targetId) {
    return steps;
  }
  const updated = steps.map(step =>
    step.id !== stepId
      ? step
      : withConfiguredFlag({
          ...step,
          end: targetId ? false : step.end,
          switchConditions: (step.switchConditions ?? []).map(c =>
            c.id === conditionId ? { ...c, transitionStepId: targetId } : c,
          ),
        }),
  );
  return dropUnreferencedFormerTargets(
    updated,
    previousTarget ? [previousTarget] : [],
  );
};

/**
 * Rewire Switch Otherwise Connected-to and drop the previous auto stub when
 * unreferenced.
 */
export const setSwitchDefaultTarget = (
  steps: WorkflowBuilderStep[],
  stepId: string,
  targetId: string | undefined,
): WorkflowBuilderStep[] => {
  const switchStep = steps.find(step => step.id === stepId);
  if (switchStep?.type !== 'switch') {
    return steps;
  }
  const previousTarget = switchStep.switchDefaultTransitionStepId;
  if (previousTarget === targetId) {
    return steps;
  }
  const updated = steps.map(step =>
    step.id !== stepId
      ? step
      : withConfiguredFlag({
          ...step,
          switchDefaultTransitionStepId: targetId,
          end: !targetId,
        }),
  );
  return dropUnreferencedFormerTargets(
    updated,
    previousTarget ? [previousTarget] : [],
  );
};

/**
 * Change a step’s type and, for Switch / Parallel, ensure two outgoing canvas
 * targets exist (reuse existing links when possible; otherwise create child
 * Operation steps).
 */
export const changeStepTypeInWorkflow = (
  steps: WorkflowBuilderStep[],
  stepId: string,
  type: WorkflowBuilderStepType,
  labels: BranchAutoCreateLabels,
): WorkflowBuilderStep[] => {
  const index = steps.findIndex(step => step.id === stepId);
  if (index < 0) {
    return steps;
  }
  const current = steps[index];
  if (current.type === type) {
    return steps;
  }

  const priorTargets = collectOutgoingTargets(current);
  let nextSteps = [...steps];
  const base = changeStepType(current, type);

  if (type === 'switch') {
    const created: WorkflowBuilderStep[] = [];
    let whenTrueId = priorTargets[0];
    let otherwiseId = priorTargets[1];
    if (!whenTrueId) {
      const child = createUniqueEndOperation(
        nextSteps,
        labels.whenTrueStepName,
        created.map(step => step.name),
      );
      created.push(child);
      whenTrueId = child.id;
    }
    if (!otherwiseId) {
      const child = createUniqueEndOperation(
        nextSteps,
        labels.otherwiseStepName,
        created.map(step => step.name),
      );
      created.push(child);
      otherwiseId = child.id;
    }
    const condition = createDefaultSwitchCondition();
    condition.transitionStepId = whenTrueId;
    nextSteps[index] = withConfiguredFlag({
      ...base,
      end: false,
      transitionStepId: undefined,
      switchConditions: [condition],
      switchDefaultTransitionStepId: otherwiseId,
    });
    nextSteps = [...nextSteps, ...created];
    return dropUnreferencedFormerTargets(nextSteps, priorTargets);
  }

  if (type === 'parallel') {
    const created: WorkflowBuilderStep[] = [];
    let branch1Id = priorTargets[0];
    let branch2Id = priorTargets[1];
    if (!branch1Id) {
      const child = createUniqueEndOperation(
        nextSteps,
        labels.branch1StepName,
        created.map(step => step.name),
      );
      created.push(child);
      branch1Id = child.id;
    }
    if (!branch2Id) {
      const child = createUniqueEndOperation(
        nextSteps,
        labels.branch2StepName,
        created.map(step => step.name),
      );
      created.push(child);
      branch2Id = child.id;
    }
    const branch1 = createDefaultBranch(labels.branch1Name);
    branch1.transitionStepId = branch1Id;
    const branch2 = createDefaultBranch(labels.branch2Name);
    branch2.transitionStepId = branch2Id;
    nextSteps[index] = withConfiguredFlag({
      ...base,
      end: false,
      transitionStepId: undefined,
      parallelBranches: [branch1, branch2],
      parallelCompletionType: 'allOf',
      parallelMinBranches: 1,
    });
    nextSteps = [...nextSteps, ...created];
    return dropUnreferencedFormerTargets(nextSteps, priorTargets);
  }

  nextSteps[index] = base;
  return dropUnreferencedFormerTargets(nextSteps, priorTargets);
};

const branchLabel = (template: string, count: number): string =>
  template.replace('{{count}}', String(count));

/**
 * Parallel "Add branch" (and canvas Add-step seed):
 * - Zero branches → two branches + two End Operation canvas children.
 * - Later clicks → one more branch + one End Operation child.
 */
export const addParallelBranchInWorkflow = (
  steps: WorkflowBuilderStep[],
  stepId: string,
  labels: BranchAutoCreateLabels,
): WorkflowBuilderStep[] => {
  const index = steps.findIndex(step => step.id === stepId);
  if (index < 0) {
    return steps;
  }
  const current = steps[index];
  if (current.type !== 'parallel') {
    return steps;
  }

  const existing = current.parallelBranches ?? [];

  if (existing.length === 0) {
    const child1 = createUniqueEndOperation(steps, labels.branch1StepName);
    const child2 = createUniqueEndOperation(steps, labels.branch2StepName, [
      child1.name,
    ]);
    const branch1 = createDefaultBranch(labels.branch1Name);
    branch1.transitionStepId = child1.id;
    const branch2 = createDefaultBranch(labels.branch2Name);
    branch2.transitionStepId = child2.id;
    const next = [...steps];
    next[index] = withConfiguredFlag({
      ...current,
      end: false,
      parallelBranches: [branch1, branch2],
    });
    return [...next, child1, child2];
  }

  const n = existing.length + 1;
  const child = createUniqueEndOperation(
    steps,
    branchLabel(labels.branchNStepName, n),
  );
  const branch = createDefaultBranch(branchLabel(labels.branchNName, n));
  branch.transitionStepId = child.id;
  const next = [...steps];
  next[index] = withConfiguredFlag({
    ...current,
    end: false,
    parallelBranches: [...existing, branch],
  });
  return [...next, child];
};

/**
 * Wire a canvas drag-connect. Second outgoing from a linear step promotes it
 * to Switch (when-true / otherwise). Switch fills the next free condition or
 * Otherwise. Parallel fills the next free branch, then sets the state-level
 * next only if unset; once both are occupied, further canvas connects are
 * refused (retarget via Next Step Link/editor instead).
 */
export type ApplyCanvasConnectResult = {
  steps: WorkflowBuilderStep[];
  connected: boolean;
};

export const applyCanvasConnectResult = (
  steps: WorkflowBuilderStep[],
  sourceId: string,
  targetId: string,
): ApplyCanvasConnectResult => {
  if (!isCanvasConnectAllowed(steps, sourceId, targetId)) {
    return { steps, connected: false };
  }
  const source = steps.find(step => step.id === sourceId);
  if (!source) {
    return { steps, connected: false };
  }

  if (source.type === 'switch') {
    const conditions = [...(source.switchConditions ?? [])];
    const emptyIndex = conditions.findIndex(c => !c.transitionStepId);
    if (emptyIndex >= 0) {
      conditions[emptyIndex] = {
        ...conditions[emptyIndex],
        transitionStepId: targetId,
      };
      return {
        steps: steps.map(step =>
          step.id === sourceId
            ? withConfiguredFlag({
                ...step,
                end: false,
                switchConditions: conditions,
              })
            : step,
        ),
        connected: true,
      };
    }
    // Next free slot is Otherwise. Once set, further connects are ignored
    // (do not silently retarget Otherwise).
    if (!source.switchDefaultTransitionStepId) {
      return {
        steps: steps.map(step =>
          step.id === sourceId
            ? withConfiguredFlag({
                ...step,
                end: false,
                switchDefaultTransitionStepId: targetId,
              })
            : step,
        ),
        connected: true,
      };
    }
    return { steps, connected: false };
  }

  if (source.type === 'parallel') {
    const branches = [...(source.parallelBranches ?? [])];
    const emptyIndex = branches.findIndex(b => !b.transitionStepId);
    if (emptyIndex >= 0) {
      branches[emptyIndex] = {
        ...branches[emptyIndex],
        transitionStepId: targetId,
      };
      return {
        steps: steps.map(step =>
          step.id === sourceId
            ? withConfiguredFlag({
                ...step,
                end: false,
                parallelBranches: branches,
              })
            : step,
        ),
        connected: true,
      };
    }
    // Slots are full; hasFreeOutgoingConnectSlot guarantees the join
    // continuation is still unset, so set it rather than retarget it.
    return {
      steps: steps.map(step =>
        step.id === sourceId
          ? withConfiguredFlag({
              ...step,
              end: false,
              transitionStepId: targetId,
            })
          : step,
      ),
      connected: true,
    };
  }

  // Linear / other: second distinct outgoing → promote to Switch.
  if (
    source.transitionStepId &&
    source.transitionStepId !== targetId &&
    !source.end
  ) {
    const firstTarget = source.transitionStepId;
    const condition = createDefaultSwitchCondition();
    condition.transitionStepId = firstTarget;
    const promoted = withConfiguredFlag({
      ...changeStepType(source, 'switch'),
      end: false,
      transitionStepId: undefined,
      switchConditions: [condition],
      switchDefaultTransitionStepId: targetId,
    });
    return {
      steps: steps.map(step => (step.id === sourceId ? promoted : step)),
      connected: true,
    };
  }

  return {
    steps: steps.map(step =>
      step.id === sourceId
        ? withConfiguredFlag({
            ...step,
            end: false,
            transitionStepId: targetId,
          })
        : step,
    ),
    connected: true,
  };
};

export const applyCanvasConnect = (
  steps: WorkflowBuilderStep[],
  sourceId: string,
  targetId: string,
): WorkflowBuilderStep[] =>
  applyCanvasConnectResult(steps, sourceId, targetId).steps;

/**
 * Dropping a connection on empty canvas creates an End Operation
 * and wires source → new step (same rules as handle-to-handle connect).
 * If the source cannot accept another outgoing (e.g. full Switch), the new
 * node is discarded — no orphan.
 */
export const addOperationOnConnectDrop = (
  steps: WorkflowBuilderStep[],
  sourceId: string,
  label: string,
): {
  steps: WorkflowBuilderStep[];
  created: WorkflowBuilderStep;
  connected: boolean;
} => {
  const created: WorkflowBuilderStep = {
    ...createStep('operation', label),
    end: true,
  };
  const { steps: nextSteps, connected } = applyCanvasConnectResult(
    [...steps, created],
    sourceId,
    created.id,
  );
  if (!connected) {
    return { steps, created, connected: false };
  }
  return { steps: nextSteps, created, connected: true };
};

type StepParentLink = {
  parentId: string;
  slotIndex: number;
  slotCount: number;
};

const findSwitchParentLink = (
  step: WorkflowBuilderStep,
  childId: string,
): StepParentLink | undefined => {
  const conditions = step.switchConditions ?? [];
  const hasDefault = Boolean(step.switchDefaultTransitionStepId);
  const slotCount = conditions.length + (hasDefault ? 1 : 0);
  const conditionIndex = conditions.findIndex(
    condition => condition.transitionStepId === childId,
  );
  if (conditionIndex >= 0) {
    return { parentId: step.id, slotIndex: conditionIndex, slotCount };
  }
  if (step.switchDefaultTransitionStepId === childId) {
    return {
      parentId: step.id,
      slotIndex: conditions.length,
      slotCount,
    };
  }
  return undefined;
};

const findParallelParentLink = (
  step: WorkflowBuilderStep,
  childId: string,
): StepParentLink | undefined => {
  const branches = step.parallelBranches ?? [];
  const branchIndex = branches.findIndex(
    branch => branch.transitionStepId === childId,
  );
  if (branchIndex < 0) {
    return undefined;
  }
  return {
    parentId: step.id,
    slotIndex: branchIndex,
    slotCount: branches.length,
  };
};

/** Straight transition link (`transition:` → child). */
const linearParentLink = (
  step: WorkflowBuilderStep,
  childId: string,
): StepParentLink | undefined =>
  step.transitionStepId === childId
    ? { parentId: step.id, slotIndex: 0, slotCount: 1 }
    : undefined;

/** Parent link contributed by one step, if any. */
const parentLinkForStep = (
  step: WorkflowBuilderStep,
  childId: string,
): StepParentLink | undefined => {
  if (step.type === 'switch') {
    // Switch join targets use default / conditions, not a state transition.
    return findSwitchParentLink(step, childId);
  }
  if (step.type === 'parallel') {
    // Branch slot first, then the join `transition:` after the branches.
    return (
      findParallelParentLink(step, childId) ?? linearParentLink(step, childId)
    );
  }
  return linearParentLink(step, childId);
};

/** Parent that links to `childId` via transition / switch / parallel. */
export const findStepParentLink = (
  steps: WorkflowBuilderStep[],
  childId: string,
): StepParentLink | undefined => {
  for (const step of steps) {
    const link = parentLinkForStep(step, childId);
    if (link) {
      return link;
    }
  }
  return undefined;
};

/**
 * Append a step and wire the previous step’s transition to it.
 * Used by tests / serializers that need a linear chain — canvas Add step does
 * not auto-connect.
 */
export const appendStep = (
  steps: WorkflowBuilderStep[],
  next: WorkflowBuilderStep,
): WorkflowBuilderStep[] => {
  if (steps.length === 0) {
    return [{ ...next, isStart: true }];
  }

  const previous = steps.at(-1)!;
  const updatedPrevious: WorkflowBuilderStep = {
    ...previous,
    end: false,
    transitionStepId: next.id,
  };

  return [...steps.slice(0, -1), updatedPrevious, next];
};

/** Mark one step as start; clears isStart on others. */
export const setStartStep = (
  steps: WorkflowBuilderStep[],
  stepId: string,
): WorkflowBuilderStep[] =>
  steps.map(step => ({
    ...step,
    isStart: step.id === stepId,
  }));

export { dataFieldsToInjectJson } from './injectDataFields';

const clearStepId = (
  value: string | undefined,
  removedId: string,
): string | undefined => (value === removedId ? undefined : value);

/**
 * Remove a step and clear any transitions / error-handler / branch links that
 * pointed at it. Also drops auto-created Switch/Parallel branch stubs that were
 * only linked from the deleted step (avoids orphan Branch 1/2 / When true nodes).
 * If the deleted step was Start, the first remaining step becomes Start.
 */
export const removeStep = (
  steps: WorkflowBuilderStep[],
  stepId: string,
): WorkflowBuilderStep[] => {
  const removed = steps.find(step => step.id === stepId);
  if (!removed) {
    return steps;
  }

  const stubChildrenToRemove = new Set<string>();
  if (removed.type === 'parallel' || removed.type === 'switch') {
    const linkedFromOthers = new Set(
      steps
        .filter(step => step.id !== stepId)
        .flatMap(step => collectOutgoingTargets(step)),
    );
    for (const targetId of collectOutgoingTargets(removed)) {
      if (linkedFromOthers.has(targetId)) {
        continue;
      }
      const target = steps.find(step => step.id === targetId);
      if (target && isAutoCreatedBranchStub(target)) {
        stubChildrenToRemove.add(targetId);
      }
    }
  }

  const remaining = steps
    .filter(step => step.id !== stepId && !stubChildrenToRemove.has(step.id))
    .map(step =>
      withConfiguredFlag({
        ...step,
        transitionStepId: clearStepId(step.transitionStepId, stepId),
        switchDefaultTransitionStepId: clearStepId(
          step.switchDefaultTransitionStepId,
          stepId,
        ),
        switchConditions: step.switchConditions?.map(condition => ({
          ...condition,
          transitionStepId: clearStepId(condition.transitionStepId, stepId),
        })),
        parallelBranches: step.parallelBranches?.map(branch => ({
          ...branch,
          transitionStepId: clearStepId(branch.transitionStepId, stepId),
        })),
        errorHandlers: step.errorHandlers?.map(handler => ({
          ...handler,
          transitionStepId: clearStepId(handler.transitionStepId, stepId),
          ...(handler.transitionStepId === stepId
            ? { action: 'end' as const }
            : {}),
        })),
      }),
    );

  if (remaining.length === 0) {
    // Last-step delete leaves an empty canvas.
    return [];
  }

  if (removed.isStart && !remaining.some(s => s.isStart)) {
    return remaining.map((step, index) => ({
      ...step,
      isStart: index === 0,
    }));
  }

  return remaining;
};

/** Rewrite or clear functionRefName fields when a function is renamed/deleted. */
export const rewriteFunctionRefsInSteps = (
  steps: WorkflowBuilderStep[],
  fromName: string,
  toName: string | undefined,
): WorkflowBuilderStep[] => {
  if (!fromName || fromName === toName) {
    return steps;
  }
  const rewrite = (ref: string | undefined): string | undefined => {
    if (!ref || ref !== fromName) {
      return ref;
    }
    return toName;
  };
  return steps.map(step =>
    withConfiguredFlag({
      ...step,
      actions: step.actions?.map(action => ({
        ...action,
        functionRefName: rewrite(action.functionRefName),
      })),
      eventFunctionRefName: rewrite(step.eventFunctionRefName),
      callbackFunctionRefName: rewrite(step.callbackFunctionRefName),
      parallelBranches: step.parallelBranches?.map(branch => ({
        ...branch,
        functionRefName: rewrite(branch.functionRefName),
      })),
    }),
  );
};
