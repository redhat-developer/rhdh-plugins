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
        eventRefName: '',
      };
    case 'parallel':
      return {
        parallelBranches: [
          createDefaultBranch('branch1'),
          createDefaultBranch('branch2'),
        ],
        parallelCompletionType: 'allOf',
        parallelMinBranches: 1,
      };
    case 'sleep':
      return { sleepDuration: 'PT5S' };
    case 'callback':
      return {
        callbackFunctionRefName: undefined,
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

export const dataFieldsToInjectJson = (
  fields: WorkflowBuilderDataField[] | undefined,
): string => {
  const data: Record<string, string> = {};
  for (const field of fields ?? []) {
    if (!field.key.trim()) {
      continue;
    }
    data[field.key.trim()] =
      field.source === 'literal'
        ? (field.literalValue ?? '')
        : `\${ .${field.key.trim()} }`;
  }
  return JSON.stringify(data);
};

const clearStepId = (
  value: string | undefined,
  removedId: string,
): string | undefined => (value === removedId ? undefined : value);

/**
 * Remove a step and clear any transitions / error-handler / branch links that
 * pointed at it. If the deleted step was Start, the first remaining step becomes
 * Start.
 */
export const removeStep = (
  steps: WorkflowBuilderStep[],
  stepId: string,
): WorkflowBuilderStep[] => {
  const removed = steps.find(step => step.id === stepId);
  if (!removed) {
    return steps;
  }

  const remaining = steps
    .filter(step => step.id !== stepId)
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
    // Keep a valid workflow with at least one Start step.
    return [createDefaultStartStep()];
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
