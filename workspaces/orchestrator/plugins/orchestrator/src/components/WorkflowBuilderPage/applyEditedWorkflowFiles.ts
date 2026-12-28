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

import * as yaml from 'js-yaml';

import {
  createDefaultAction,
  createDefaultBranch,
  createDefaultDataField,
  createDefaultSwitchCondition,
  newId,
  withConfiguredFlag,
} from './steps';
import {
  DEFAULT_BUILDER_ADVANCED_SETTINGS,
  DEFAULT_BUILDER_CATALOG,
  DEFAULT_BUILDER_OUTPUT_SCHEMA,
  DEFAULT_EVENT_NAME,
  DEFAULT_EVENT_SOURCE,
  DEFAULT_OUTPUT_SUMMARY_MESSAGE,
  DEFAULT_WORKFLOW_SPEC_VERSION,
  WORKFLOW_BUILDER_STEP_TYPES,
  WORKFLOW_HTTP_ERROR_CODES,
  type WorkflowBuilderAdvancedSettings,
  type WorkflowBuilderCatalog,
  type WorkflowBuilderFiles,
  type WorkflowBuilderFunction,
  type WorkflowBuilderHttpErrorCode,
  type WorkflowBuilderIdentity,
  type WorkflowBuilderOutputFormat,
  type WorkflowBuilderOutputSchema,
  type WorkflowBuilderQuestion,
  type WorkflowBuilderQuestionStep,
  type WorkflowBuilderStep,
  type WorkflowBuilderStepAction,
  type WorkflowBuilderStepType,
  type WorkflowBuilderValueSource,
  type WorkflowBuilderWorkflowError,
} from './types';

export type BuilderFileKey = keyof WorkflowBuilderFiles;

/** Translation keys for every validation message shown in the files dialog. */
export type FileValidationMessageKey =
  | 'builder.files.validation.invalidYaml'
  | 'builder.files.validation.invalidYamlReason'
  | 'builder.files.validation.invalidYamlAtLine'
  | 'builder.files.validation.invalidJson'
  | 'builder.files.validation.invalidJsonReason'
  | 'builder.files.validation.circularYaml'
  | 'builder.files.validation.rootMustBeYamlObject'
  | 'builder.files.validation.rootMustBeJsonObject'
  | 'builder.files.validation.inputSchemaMustBeObject'
  | 'builder.files.validation.unsupportedSpecVersion'
  | 'builder.files.validation.statesArrayRequired'
  | 'builder.files.validation.statesMustBeArray'
  | 'builder.files.validation.stateMustBeObject'
  | 'builder.files.validation.stateNeedsName'
  | 'builder.files.validation.duplicateStateName'
  | 'builder.files.validation.unsupportedStateType'
  | 'builder.files.validation.endAndTransition'
  | 'builder.files.validation.operationRequiresActions'
  | 'builder.files.validation.foreachRequiresActions'
  | 'builder.files.validation.foreachRequiresInputCollection'
  | 'builder.files.validation.injectRequiresData'
  | 'builder.files.validation.injectStringValuesOnly'
  | 'builder.files.validation.eventSwitchUnsupported'
  | 'builder.files.validation.switchRequiresDataConditions'
  | 'builder.files.validation.switchConditionNeedsTarget'
  | 'builder.files.validation.switchDefaultNeedsTarget'
  | 'builder.files.validation.eventRequiresOnEvents'
  | 'builder.files.validation.eventMultipleOnEvents'
  | 'builder.files.validation.eventNeedsSingleRef'
  | 'builder.files.validation.eventNeedsName'
  | 'builder.files.validation.eventNotDefined'
  | 'builder.files.validation.parallelRequiresBranches'
  | 'builder.files.validation.parallelInvalidBranch'
  | 'builder.files.validation.parallelBranchAtMostOneAction'
  | 'builder.files.validation.callbackRequiresAction'
  | 'builder.files.validation.callbackRequiresEventRef'
  | 'builder.files.validation.sleepRequiresDuration'
  | 'builder.files.validation.onErrorsInvalidEntry'
  | 'builder.files.validation.onErrorsUnsupportedError'
  | 'builder.files.validation.onErrorsNeedsTarget'
  | 'builder.files.validation.functionNotDefined'
  | 'builder.files.validation.unknownTargetTransition'
  | 'builder.files.validation.unknownTargetOtherwise'
  | 'builder.files.validation.unknownTargetCondition'
  | 'builder.files.validation.unknownTargetOnErrors'
  | 'builder.files.validation.startNotAState';

/** A validation message ready to be translated by the UI layer. */
export type FileValidationMessage = {
  messageKey: FileValidationMessageKey;
  /** Values for the `{{placeholder}}` tokens in the translated message. */
  messageParams?: Record<string, string>;
};

export type FileValidationError = {
  file: BuilderFileKey;
} & FileValidationMessage;

/** Safety cap for `x-orchestrator-wizard-step-count` from untrusted schemas. */
const MAX_WIZARD_STEPS = 100;

export type AppliedBuilderSession = {
  identity: WorkflowBuilderIdentity;
  steps: WorkflowBuilderStep[];
  catalog: WorkflowBuilderCatalog;
  questions: WorkflowBuilderQuestion[];
  questionSteps: WorkflowBuilderQuestionStep[];
  functions: WorkflowBuilderFunction[];
  advancedSettings: WorkflowBuilderAdvancedSettings;
  outputSchema: WorkflowBuilderOutputSchema;
};

export type ApplyEditedWorkflowFilesResult =
  | {
      ok: true;
      files: WorkflowBuilderFiles;
      session: AppliedBuilderSession;
    }
  | {
      ok: false;
      errors: FileValidationError[];
    };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const asString = (value: unknown, fallback = ''): string =>
  typeof value === 'string' ? value : fallback;

const stringifyScalar = (value: unknown): string =>
  typeof value === 'string' ? value : JSON.stringify(value);

const defaultAnswerToString = (value: unknown): string => {
  if (value === undefined) {
    return '';
  }
  return stringifyScalar(value);
};

type YamlParseReason = { reason?: string; line?: number; column?: number };

const yamlParseReason = (error: unknown): YamlParseReason => {
  const reason =
    error instanceof Error && error.message
      ? error.message.split('\n')[0]
      : undefined;
  if (error && typeof error === 'object' && 'mark' in error) {
    const mark = (error as { mark?: { line?: number; column?: number } }).mark;
    if (mark && typeof mark.line === 'number') {
      return {
        reason,
        line: mark.line + 1,
        column: typeof mark.column === 'number' ? mark.column + 1 : undefined,
      };
    }
  }
  return { reason };
};

/** True when YAML anchors/aliases created a self-referencing object graph. */
const hasCircularReference = (
  value: unknown,
  ancestors: Set<object> = new Set(),
  visited: Set<object> = new Set(),
): boolean => {
  if (!value || typeof value !== 'object') {
    return false;
  }
  if (ancestors.has(value)) {
    return true;
  }
  // Shared aliases may appear many times; walk each object only once.
  if (visited.has(value)) {
    return false;
  }
  ancestors.add(value);
  const children = Array.isArray(value) ? value : Object.values(value);
  for (const child of children) {
    if (hasCircularReference(child, ancestors, visited)) {
      return true;
    }
  }
  ancestors.delete(value);
  visited.add(value);
  return false;
};

const parseYamlDocument = (
  raw: string,
  file: BuilderFileKey,
): { data?: unknown; error?: FileValidationError } => {
  let data: unknown;
  try {
    data = yaml.load(raw);
  } catch (error) {
    const { reason, line, column } = yamlParseReason(error);
    if (!reason) {
      return {
        error: { file, messageKey: 'builder.files.validation.invalidYaml' },
      };
    }
    if (line === undefined) {
      return {
        error: {
          file,
          messageKey: 'builder.files.validation.invalidYamlReason',
          messageParams: { reason },
        },
      };
    }
    return {
      error: {
        file,
        messageKey: 'builder.files.validation.invalidYamlAtLine',
        messageParams: {
          reason,
          line: String(line),
          column: column === undefined ? '' : `:${column}`,
        },
      },
    };
  }
  // yaml.load expands anchors/aliases; `&x { self: *x }` yields a cycle that
  // would make JSON.stringify (constants/inject rebuilding) throw at runtime.
  if (hasCircularReference(data)) {
    return {
      error: { file, messageKey: 'builder.files.validation.circularYaml' },
    };
  }
  return { data };
};

/** Both builder JSON files (input and output schema) may be empty. */
const parseJsonDocument = (
  raw: string,
  file: BuilderFileKey,
): { data?: unknown; error?: FileValidationError } => {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { data: undefined };
  }
  try {
    return { data: JSON.parse(trimmed) };
  } catch (error) {
    if (!(error instanceof Error) || !error.message) {
      return {
        error: { file, messageKey: 'builder.files.validation.invalidJson' },
      };
    }
    return {
      error: {
        file,
        messageKey: 'builder.files.validation.invalidJsonReason',
        messageParams: { reason: error.message },
      },
    };
  }
};

const isSupportedStepType = (type: string): type is WorkflowBuilderStepType =>
  (WORKFLOW_BUILDER_STEP_TYPES as readonly string[]).includes(type);

const transitionTargetName = (transition: unknown): string | undefined => {
  if (typeof transition === 'string' && transition.trim()) {
    return transition.trim();
  }
  if (isRecord(transition) && typeof transition.nextState === 'string') {
    return transition.nextState.trim() || undefined;
  }
  return undefined;
};

const parseAction = (raw: unknown): WorkflowBuilderStepAction => {
  if (!isRecord(raw)) {
    return createDefaultAction();
  }
  const name = asString(raw.name, 'action');
  let functionRefName: string | undefined;
  const functionRef = raw.functionRef;
  if (typeof functionRef === 'string') {
    functionRefName = functionRef.trim() || undefined;
  } else if (isRecord(functionRef)) {
    functionRefName = asString(functionRef.refName).trim() || undefined;
  }
  const argumentsRaw = isRecord(raw.functionRef)
    ? raw.functionRef.arguments
    : undefined;
  const args: WorkflowBuilderStepAction['arguments'] = [];
  if (isRecord(argumentsRaw)) {
    for (const [argName, value] of Object.entries(argumentsRaw)) {
      args.push({
        id: newId('arg'),
        name: argName,
        source: 'literal' as WorkflowBuilderValueSource,
        literalValue: typeof value === 'string' ? value : JSON.stringify(value),
      });
    }
  }
  return {
    id: newId('action'),
    name,
    functionRefName,
    saveResponseAs:
      asString(
        raw.actionDataFilter && isRecord(raw.actionDataFilter)
          ? raw.actionDataFilter.results
          : undefined,
      ).trim() || undefined,
    arguments: args,
  };
};

const parseEndFlag = (raw: unknown): boolean => {
  if (raw === true) {
    return true;
  }
  if (isRecord(raw) && raw.terminate === true) {
    return true;
  }
  return false;
};

type ParsedEventDefinition = { source: string; type: string };

const parseEventDefinitions = (
  raw: unknown,
): Map<string, ParsedEventDefinition> => {
  const definitions = new Map<string, ParsedEventDefinition>();
  if (!Array.isArray(raw)) {
    return definitions;
  }
  for (const entry of raw) {
    if (!isRecord(entry)) {
      continue;
    }
    const name = asString(entry.name).trim();
    if (!name) {
      continue;
    }
    definitions.set(name, {
      source: asString(entry.source, DEFAULT_EVENT_SOURCE),
      type: asString(entry.type, name),
    });
  }
  return definitions;
};

const validationMessage = (
  messageKey: FileValidationMessageKey,
  messageParams?: Record<string, string>,
): FileValidationMessage => ({ messageKey, messageParams });

type StateValidationContext = {
  name: string;
  eventDefs: Map<string, ParsedEventDefinition>;
};

type StateValidator = (
  rawState: Record<string, unknown>,
  context: StateValidationContext,
) => FileValidationMessage | undefined;

const stateHasActions = (rawState: Record<string, unknown>): boolean =>
  Array.isArray(rawState.actions) && rawState.actions.length > 0;

const validateOperationState: StateValidator = (rawState, { name }) =>
  stateHasActions(rawState)
    ? undefined
    : validationMessage('builder.files.validation.operationRequiresActions', {
        name,
      });

const validateForeachState: StateValidator = (rawState, { name }) => {
  if (!stateHasActions(rawState)) {
    return validationMessage(
      'builder.files.validation.foreachRequiresActions',
      {
        name,
      },
    );
  }
  if (!asString(rawState.inputCollection).trim()) {
    return validationMessage(
      'builder.files.validation.foreachRequiresInputCollection',
      { name },
    );
  }
  return undefined;
};

const validateInjectState: StateValidator = (rawState, { name }) => {
  if (!isRecord(rawState.data)) {
    return validationMessage('builder.files.validation.injectRequiresData', {
      name,
    });
  }
  if (Object.values(rawState.data).some(value => typeof value !== 'string')) {
    return validationMessage(
      'builder.files.validation.injectStringValuesOnly',
      { name },
    );
  }
  return undefined;
};

/** A Switch data condition must transition or end. */
const isConditionComplete = (condition: unknown): boolean =>
  isRecord(condition) &&
  (Boolean(transitionTargetName(condition.transition)) ||
    condition.end === true);

const validateSwitchDefault = (
  rawState: Record<string, unknown>,
  name: string,
): FileValidationMessage | undefined => {
  const defaultCondition = rawState.defaultCondition;
  if (!isRecord(defaultCondition)) {
    return undefined;
  }
  if (
    transitionTargetName(defaultCondition.transition) ||
    defaultCondition.end === true
  ) {
    return undefined;
  }
  return validationMessage(
    'builder.files.validation.switchDefaultNeedsTarget',
    { name },
  );
};

const validateSwitchState: StateValidator = (rawState, { name }) => {
  if (
    Array.isArray(rawState.eventConditions) &&
    rawState.eventConditions.length > 0
  ) {
    return validationMessage(
      'builder.files.validation.eventSwitchUnsupported',
      { name },
    );
  }
  const conditions = rawState.dataConditions;
  if (!Array.isArray(conditions)) {
    return validationMessage(
      'builder.files.validation.switchRequiresDataConditions',
      { name },
    );
  }
  // A condition may end the workflow instead of transitioning (the builder
  // emits `end: true` for conditions without a target).
  if (conditions.some(condition => !isConditionComplete(condition))) {
    return validationMessage(
      'builder.files.validation.switchConditionNeedsTarget',
      { name },
    );
  }
  return validateSwitchDefault(rawState, name);
};

const validateEventState: StateValidator = (rawState, { name, eventDefs }) => {
  const onEvents = rawState.onEvents;
  if (!Array.isArray(onEvents) || onEvents.length === 0) {
    return validationMessage('builder.files.validation.eventRequiresOnEvents', {
      name,
    });
  }
  if (onEvents.length > 1) {
    return validationMessage('builder.files.validation.eventMultipleOnEvents', {
      name,
    });
  }
  const first = onEvents[0];
  const refs =
    isRecord(first) && Array.isArray(first.eventRefs) ? first.eventRefs : [];
  if (refs.length !== 1) {
    return validationMessage('builder.files.validation.eventNeedsSingleRef', {
      name,
    });
  }
  const eventName = asString(refs[0]).trim();
  if (!eventName) {
    return validationMessage('builder.files.validation.eventNeedsName', {
      name,
    });
  }
  if (!eventDefs.has(eventName)) {
    return validationMessage('builder.files.validation.eventNotDefined', {
      event: eventName,
    });
  }
  return undefined;
};

/** A Parallel branch must be an object with at most one action. */
const validateParallelBranch = (
  branch: unknown,
  name: string,
): FileValidationMessage | undefined => {
  if (!isRecord(branch)) {
    return validationMessage('builder.files.validation.parallelInvalidBranch', {
      name,
    });
  }
  const actions = Array.isArray(branch.actions) ? branch.actions : [];
  if (actions.length > 1) {
    return validationMessage(
      'builder.files.validation.parallelBranchAtMostOneAction',
      { branch: asString(branch.name, '(unnamed)') },
    );
  }
  return undefined;
};

const validateParallelState: StateValidator = (rawState, { name }) => {
  const branches = rawState.branches;
  if (!Array.isArray(branches) || branches.length === 0) {
    return validationMessage(
      'builder.files.validation.parallelRequiresBranches',
      { name },
    );
  }
  for (const branch of branches) {
    const error = validateParallelBranch(branch, name);
    if (error) {
      return error;
    }
  }
  return undefined;
};

const validateCallbackState: StateValidator = (
  rawState,
  { name, eventDefs },
) => {
  if (!isRecord(rawState.action)) {
    return validationMessage(
      'builder.files.validation.callbackRequiresAction',
      { name },
    );
  }
  const eventRef = asString(rawState.eventRef).trim();
  if (!eventRef) {
    return validationMessage(
      'builder.files.validation.callbackRequiresEventRef',
      { name },
    );
  }
  if (!eventDefs.has(eventRef)) {
    return validationMessage('builder.files.validation.eventNotDefined', {
      event: eventRef,
    });
  }
  return undefined;
};

const validateSleepState: StateValidator = (rawState, { name }) =>
  asString(rawState.duration).trim()
    ? undefined
    : validationMessage('builder.files.validation.sleepRequiresDuration', {
        name,
      });

const STATE_VALIDATORS: Record<WorkflowBuilderStepType, StateValidator> = {
  operation: validateOperationState,
  foreach: validateForeachState,
  inject: validateInjectState,
  switch: validateSwitchState,
  event: validateEventState,
  parallel: validateParallelState,
  callback: validateCallbackState,
  sleep: validateSleepState,
};

/** Structural checks for the 0.8 subset the builder can round-trip. */
const validateStateShape = (
  rawState: Record<string, unknown>,
  type: WorkflowBuilderStepType,
  name: string,
  eventDefs: Map<string, ParsedEventDefinition>,
): FileValidationMessage | undefined => {
  const hasEnd = parseEndFlag(rawState.end);
  const hasTransition = Boolean(transitionTargetName(rawState.transition));
  if (hasEnd && hasTransition) {
    return validationMessage('builder.files.validation.endAndTransition', {
      name,
    });
  }
  return STATE_VALIDATORS[type](rawState, { name, eventDefs });
};

/** Map a 0.8 error name/code (`HTTP_503`, `503`, `*`) to a builder code. */
const errorCodeForWorkflowErrorName = (
  raw: unknown,
): WorkflowBuilderHttpErrorCode | undefined => {
  const name = asString(raw).trim();
  if (!name) {
    return undefined;
  }
  const code = name === '*' ? '.*' : name.replace(/^HTTP_/i, '');
  return (WORKFLOW_HTTP_ERROR_CODES as readonly string[]).includes(code)
    ? (code as WorkflowBuilderHttpErrorCode)
    : undefined;
};

type ParsedErrorHandler = {
  /** HTTP code for HTTP-style refs; `.*` placeholder for custom names. */
  errorType: WorkflowBuilderHttpErrorCode;
  /** Raw non-HTTP `errorRef`, preserved for serialization. */
  errorName?: string;
  targetName?: string;
};

const parseErrorHandlers = (
  raw: unknown,
  stateName: string,
  definedErrorNames: Set<string>,
): { handlers?: ParsedErrorHandler[]; error?: FileValidationMessage } => {
  if (!Array.isArray(raw)) {
    return { handlers: [] };
  }
  const handlers: ParsedErrorHandler[] = [];
  for (const entry of raw) {
    if (!isRecord(entry)) {
      return {
        error: validationMessage(
          'builder.files.validation.onErrorsInvalidEntry',
          { name: stateName },
        ),
      };
    }
    const refName = asString(entry.errorRef).trim();
    const errorType = errorCodeForWorkflowErrorName(refName);
    // Any name defined in the top-level `errors:` list is a valid 0.8 ref
    // (generated workflows use names like "Error on Action").
    const errorName = errorType ? undefined : refName;
    if (!errorType && (!errorName || !definedErrorNames.has(errorName))) {
      return {
        error: validationMessage(
          'builder.files.validation.onErrorsUnsupportedError',
          {
            name: stateName,
            error: refName || '(missing)',
          },
        ),
      };
    }
    const targetName = transitionTargetName(entry.transition);
    if (targetName) {
      handlers.push({ errorType: errorType ?? '.*', errorName, targetName });
    } else if (entry.end === true || isRecord(entry.end)) {
      handlers.push({ errorType: errorType ?? '.*', errorName });
    } else {
      return {
        error: validationMessage(
          'builder.files.validation.onErrorsNeedsTarget',
          { name: stateName, error: refName },
        ),
      };
    }
  }
  return { handlers };
};

const parseWorkflowErrors = (raw: unknown): WorkflowBuilderWorkflowError[] => {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.flatMap(entry => {
    if (!isRecord(entry)) {
      return [];
    }
    const rawName = asString(entry.name).trim();
    const rawCode = asString(entry.code).trim();
    const nameCode = errorCodeForWorkflowErrorName(rawName);
    if (nameCode) {
      return [{ id: newId('werr'), code: nameCode, action: 'end' as const }];
    }
    // Custom definition (e.g. "Error on Action"): keep the authored name and
    // code text so a later rebuild reproduces the file.
    if (rawName) {
      return [
        {
          id: newId('werr'),
          code: '.*' as const,
          name: rawName,
          ...(rawCode ? { rawCode } : {}),
          action: 'end' as const,
        },
      ];
    }
    const codeOnly = errorCodeForWorkflowErrorName(rawCode);
    return codeOnly
      ? [{ id: newId('werr'), code: codeOnly, action: 'end' as const }]
      : [];
  });
};

type StepDraft = {
  step: WorkflowBuilderStep;
  transitionName?: string;
  switchDefaultName?: string;
  switchConditionTargets: Array<string | undefined>;
  errorHandlers: ParsedErrorHandler[];
};

type StepFieldBuilder = (
  rawState: Record<string, unknown>,
  type: WorkflowBuilderStepType,
  eventDefs: Map<string, ParsedEventDefinition>,
) => Partial<WorkflowBuilderStep>;

const buildOperationFields: StepFieldBuilder = (rawState, type) => ({
  actions: Array.isArray(rawState.actions)
    ? rawState.actions.map(parseAction)
    : [createDefaultAction()],
  ...(type === 'foreach'
    ? {
        foreachCollection: asString(rawState.inputCollection, ''),
        foreachMode:
          rawState.mode === 'parallel'
            ? ('parallel' as const)
            : ('sequential' as const),
      }
    : {}),
});

const buildInjectFields: StepFieldBuilder = rawState => {
  const data = isRecord(rawState.data) ? rawState.data : {};
  const dataFields = Object.entries(data).map(([key, value]) => ({
    ...createDefaultDataField(key),
    source: 'literal' as const,
    literalValue: typeof value === 'string' ? value : JSON.stringify(value),
  }));
  return {
    dataFields,
    injectDataJson: JSON.stringify(data),
  };
};

const buildSwitchFields: StepFieldBuilder = rawState => {
  const conditionsRaw = Array.isArray(rawState.dataConditions)
    ? rawState.dataConditions
    : [];
  return {
    switchConditions: conditionsRaw.map(condition => {
      const base = createDefaultSwitchCondition();
      if (!isRecord(condition)) {
        return base;
      }
      return {
        ...base,
        expression: asString(condition.condition, ''),
      };
    }),
  };
};

const buildEventFields: StepFieldBuilder = (rawState, _type, eventDefs) => {
  const onEvents = Array.isArray(rawState.onEvents) ? rawState.onEvents : [];
  const first = isRecord(onEvents[0]) ? onEvents[0] : undefined;
  const eventRefs = Array.isArray(first?.eventRefs) ? first.eventRefs : [];
  const eventName = asString(eventRefs[0], DEFAULT_EVENT_NAME);
  const actions = Array.isArray(first?.actions) ? first.actions : [];
  const parsedAction = actions[0] ? parseAction(actions[0]) : undefined;
  const definition = eventDefs.get(eventName);
  return {
    eventRefName: eventName,
    eventSource: definition?.source ?? DEFAULT_EVENT_SOURCE,
    eventType: definition?.type ?? '',
    eventFunctionRefName: parsedAction?.functionRefName,
  };
};

const buildParallelBranch = (branch: unknown, index: number) => {
  const base = createDefaultBranch(
    isRecord(branch)
      ? asString(branch.name, `branch${index + 1}`)
      : `branch${index + 1}`,
  );
  if (!isRecord(branch)) {
    return base;
  }
  const actions = Array.isArray(branch.actions) ? branch.actions : [];
  const first = actions[0] ? parseAction(actions[0]) : undefined;
  return { ...base, functionRefName: first?.functionRefName };
};

const buildParallelFields: StepFieldBuilder = rawState => {
  const branchesRaw = Array.isArray(rawState.branches) ? rawState.branches : [];
  return {
    parallelBranches:
      branchesRaw.length > 0
        ? branchesRaw.map((branch, index) => buildParallelBranch(branch, index))
        : [createDefaultBranch('branch1'), createDefaultBranch('branch2')],
    parallelCompletionType:
      rawState.completionType === 'atLeast' ? 'atLeast' : 'allOf',
    parallelMinBranches:
      typeof rawState.numCompleted === 'number' ? rawState.numCompleted : 1,
  };
};

const buildSleepFields: StepFieldBuilder = rawState => ({
  sleepDuration: asString(rawState.duration, 'PT5S'),
});

const buildCallbackFields: StepFieldBuilder = (rawState, _type, eventDefs) => {
  const action = isRecord(rawState.action) ? rawState.action : {};
  const parsed = parseAction(action);
  const timeouts = isRecord(rawState.timeouts) ? rawState.timeouts : {};
  const eventRef = asString(rawState.eventRef).trim();
  const definition = eventDefs.get(eventRef);
  return {
    callbackEventName: eventRef,
    callbackFunctionRefName: parsed.functionRefName,
    callbackEventSource: definition?.source ?? DEFAULT_EVENT_SOURCE,
    callbackEventType: definition?.type ?? '',
    callbackEventTimeout: asString(timeouts.eventTimeout, ''),
  };
};

const STEP_FIELD_BUILDERS: Record<WorkflowBuilderStepType, StepFieldBuilder> = {
  operation: buildOperationFields,
  foreach: buildOperationFields,
  inject: buildInjectFields,
  switch: buildSwitchFields,
  event: buildEventFields,
  parallel: buildParallelFields,
  callback: buildCallbackFields,
  sleep: buildSleepFields,
};

const buildTypeFields = (
  rawState: Record<string, unknown>,
  type: WorkflowBuilderStepType,
  eventDefs: Map<string, ParsedEventDefinition>,
): Partial<WorkflowBuilderStep> =>
  STEP_FIELD_BUILDERS[type](rawState, type, eventDefs);

const stateDescription = (
  rawState: Record<string, unknown>,
): string | undefined =>
  isRecord(rawState.metadata) &&
  typeof rawState.metadata.description === 'string'
    ? rawState.metadata.description
    : undefined;

const collectSwitchTargets = (
  rawState: Record<string, unknown>,
  type: WorkflowBuilderStepType,
): Pick<StepDraft, 'switchDefaultName' | 'switchConditionTargets'> => {
  if (type !== 'switch') {
    return { switchConditionTargets: [] };
  }
  const conditions = Array.isArray(rawState.dataConditions)
    ? rawState.dataConditions
    : [];
  return {
    switchConditionTargets: conditions.map(condition =>
      isRecord(condition)
        ? transitionTargetName(condition.transition)
        : undefined,
    ),
    switchDefaultName: isRecord(rawState.defaultCondition)
      ? transitionTargetName(rawState.defaultCondition.transition)
      : undefined,
  };
};

/** Raw actions that may carry a functionRef, per state type. */
const functionActions = (
  rawState: Record<string, unknown>,
  type: WorkflowBuilderStepType,
): unknown[] => {
  if (type === 'operation' || type === 'foreach') {
    return Array.isArray(rawState.actions) ? rawState.actions : [];
  }
  if (type === 'callback') {
    return isRecord(rawState.action) ? [rawState.action] : [];
  }
  if (type === 'event') {
    const first = Array.isArray(rawState.onEvents)
      ? rawState.onEvents[0]
      : undefined;
    return isRecord(first) && Array.isArray(first.actions) ? first.actions : [];
  }
  if (type === 'parallel') {
    const branches = Array.isArray(rawState.branches) ? rawState.branches : [];
    return branches.flatMap(branch =>
      isRecord(branch) && Array.isArray(branch.actions) ? branch.actions : [],
    );
  }
  return [];
};

const actionFunctionRefName = (action: unknown): string | undefined => {
  if (!isRecord(action)) {
    return undefined;
  }
  const ref = action.functionRef;
  if (typeof ref === 'string') {
    return ref.trim() || undefined;
  }
  if (isRecord(ref)) {
    return asString(ref.refName).trim() || undefined;
  }
  return undefined;
};

/** Every present `functionRef` must name a defined top-level function. */
const validateFunctionRefs = (
  rawState: Record<string, unknown>,
  type: WorkflowBuilderStepType,
  stateName: string,
  functionNames: Set<string>,
): FileValidationMessage | undefined => {
  for (const action of functionActions(rawState, type)) {
    const functionName = actionFunctionRefName(action);
    if (functionName && !functionNames.has(functionName)) {
      return validationMessage('builder.files.validation.functionNotDefined', {
        name: stateName,
        function: functionName,
      });
    }
  }
  return undefined;
};

type ParseStateContext = {
  eventDefs: Map<string, ParsedEventDefinition>;
  definedErrorNames: Set<string>;
  functionNames: Set<string>;
  seenNames: Set<string>;
};

const parseOneState = (
  rawState: unknown,
  context: ParseStateContext,
): { draft?: StepDraft; error?: FileValidationMessage } => {
  if (!isRecord(rawState)) {
    return {
      error: validationMessage('builder.files.validation.stateMustBeObject'),
    };
  }
  const name = asString(rawState.name).trim();
  if (!name) {
    return {
      error: validationMessage('builder.files.validation.stateNeedsName'),
    };
  }
  if (context.seenNames.has(name)) {
    return {
      error: validationMessage('builder.files.validation.duplicateStateName', {
        name,
      }),
    };
  }
  context.seenNames.add(name);

  const typeRaw = asString(rawState.type).trim();
  if (!isSupportedStepType(typeRaw)) {
    return {
      error: validationMessage(
        'builder.files.validation.unsupportedStateType',
        { type: typeRaw || '(missing)', name },
      ),
    };
  }
  const shapeError = validateStateShape(
    rawState,
    typeRaw,
    name,
    context.eventDefs,
  );
  if (shapeError) {
    return { error: shapeError };
  }
  const functionError = validateFunctionRefs(
    rawState,
    typeRaw,
    name,
    context.functionNames,
  );
  if (functionError) {
    return { error: functionError };
  }
  const parsedHandlers = parseErrorHandlers(
    rawState.onErrors,
    name,
    context.definedErrorNames,
  );
  if (parsedHandlers.error) {
    return { error: parsedHandlers.error };
  }

  const step = withConfiguredFlag({
    id: newId('step'),
    name,
    description: stateDescription(rawState),
    type: typeRaw,
    configured: false,
    isStart: false,
    end: parseEndFlag(rawState.end),
    ...buildTypeFields(rawState, typeRaw, context.eventDefs),
  });

  return {
    draft: {
      step,
      transitionName: transitionTargetName(rawState.transition),
      ...collectSwitchTargets(rawState, typeRaw),
      errorHandlers: parsedHandlers.handlers ?? [],
    },
  };
};

const unknownTargetError = (
  entry: StepDraft,
  names: Set<string>,
): FileValidationMessage | undefined => {
  if (entry.transitionName && !names.has(entry.transitionName)) {
    return validationMessage(
      'builder.files.validation.unknownTargetTransition',
      { target: entry.transitionName, state: entry.step.name },
    );
  }
  if (entry.switchDefaultName && !names.has(entry.switchDefaultName)) {
    return validationMessage(
      'builder.files.validation.unknownTargetOtherwise',
      { target: entry.switchDefaultName, state: entry.step.name },
    );
  }
  for (const target of entry.switchConditionTargets) {
    if (target && !names.has(target)) {
      return validationMessage(
        'builder.files.validation.unknownTargetCondition',
        { target, state: entry.step.name },
      );
    }
  }
  for (const handler of entry.errorHandlers) {
    if (handler.targetName && !names.has(handler.targetName)) {
      return validationMessage(
        'builder.files.validation.unknownTargetOnErrors',
        { target: handler.targetName, state: entry.step.name },
      );
    }
  }
  return undefined;
};

const validateDraftTargets = (
  draft: StepDraft[],
  startName: string | undefined,
): FileValidationMessage | undefined => {
  const names = new Set(draft.map(entry => entry.step.name));
  for (const entry of draft) {
    const error = unknownTargetError(entry, names);
    if (error) {
      return error;
    }
  }
  if (startName && !names.has(startName)) {
    return validationMessage('builder.files.validation.startNotAState', {
      name: startName,
    });
  }
  return undefined;
};

const buildErrorHandlers = (
  handlers: ParsedErrorHandler[],
  resolveId: (name: string | undefined) => string | undefined,
) =>
  handlers.map(handler => {
    const stepId = resolveId(handler.targetName);
    const base = {
      id: newId('err'),
      errorType: handler.errorType,
      ...(handler.errorName ? { errorName: handler.errorName } : {}),
    };
    return stepId
      ? {
          ...base,
          action: 'transition' as const,
          transitionStepId: stepId,
        }
      : {
          ...base,
          action: 'end' as const,
        };
  });

const materializeSteps = (
  draft: StepDraft[],
  startName: string | undefined,
): WorkflowBuilderStep[] => {
  const byName = new Map(draft.map(entry => [entry.step.name, entry.step.id]));
  const resolveId = (name: string | undefined): string | undefined =>
    name ? byName.get(name) : undefined;

  const steps = draft.map(entry => {
    const next = { ...entry.step };
    const transitionStepId = resolveId(entry.transitionName);
    if (transitionStepId) {
      next.transitionStepId = transitionStepId;
      next.end = false;
    }
    if (next.type === 'switch') {
      next.switchDefaultTransitionStepId = resolveId(entry.switchDefaultName);
      next.switchConditions = (next.switchConditions ?? []).map(
        (condition, index) => ({
          ...condition,
          transitionStepId: resolveId(entry.switchConditionTargets[index]),
        }),
      );
    }
    if (entry.errorHandlers.length > 0) {
      next.errorHandlers = buildErrorHandlers(entry.errorHandlers, resolveId);
    }
    return withConfiguredFlag(next);
  });

  const start =
    (startName && steps.find(step => step.name === startName)) || steps[0];
  return steps.map(step => ({
    ...step,
    isStart: start ? step.id === start.id : false,
  }));
};

const parseStatesToSteps = (
  states: unknown,
  startName: string | undefined,
  eventDefs: Map<string, ParsedEventDefinition>,
  definedErrorNames: Set<string>,
  functionNames: Set<string>,
): { steps?: WorkflowBuilderStep[]; error?: FileValidationMessage } => {
  if (states === undefined || states === null) {
    return {
      error: validationMessage('builder.files.validation.statesArrayRequired'),
    };
  }
  if (!Array.isArray(states)) {
    return {
      error: validationMessage('builder.files.validation.statesMustBeArray'),
    };
  }

  const context: ParseStateContext = {
    eventDefs,
    definedErrorNames,
    functionNames,
    seenNames: new Set<string>(),
  };
  const draft: StepDraft[] = [];
  for (const rawState of states) {
    const parsed = parseOneState(rawState, context);
    if (parsed.error) {
      return { error: parsed.error };
    }
    if (parsed.draft) {
      draft.push(parsed.draft);
    }
  }

  const targetError = validateDraftTargets(draft, startName);
  if (targetError) {
    return { error: targetError };
  }
  return { steps: materializeSteps(draft, startName) };
};

const parseFunctions = (raw: unknown): WorkflowBuilderFunction[] => {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .filter(isRecord)
    .map(fn => ({
      id: newId('fn'),
      name: asString(fn.name).trim(),
      operation: asString(fn.operation).trim(),
      type: fn.type === 'rest' ? ('rest' as const) : ('custom' as const),
      description: asString(fn.description),
    }))
    .filter(fn => fn.name !== '');
};

const parseAdvancedSettings = (
  doc: Record<string, unknown>,
  steps: WorkflowBuilderStep[],
): WorkflowBuilderAdvancedSettings => {
  const runtime = { ...DEFAULT_BUILDER_ADVANCED_SETTINGS.runtime };
  const expressionLang = asString(doc.expressionLang, 'jq');
  if (expressionLang === 'jsonpath' || expressionLang === 'jq') {
    runtime.expressionLang = expressionLang;
  }
  if (isRecord(doc.timeouts) && isRecord(doc.timeouts.workflowExecTimeout)) {
    const timeout = doc.timeouts.workflowExecTimeout;
    runtime.executionTimeout = asString(timeout.duration, '');
    runtime.interruptOnTimeout = timeout.interrupt === true;
    const runBefore = asString(timeout.runBefore).trim();
    if (runBefore) {
      runtime.runBeforeStepId = steps.find(step => step.name === runBefore)?.id;
    }
  }

  const constants = isRecord(doc.constants)
    ? Object.entries(doc.constants).map(([name, value]) => ({
        id: newId('const'),
        name,
        value: stringifyScalar(value),
      }))
    : [];

  const secrets = Array.isArray(doc.secrets)
    ? doc.secrets
        .filter((name): name is string => typeof name === 'string')
        .map(name => ({ id: newId('secret'), name }))
    : [];

  return {
    ...DEFAULT_BUILDER_ADVANCED_SETTINGS,
    errors: parseWorkflowErrors(doc.errors),
    constants,
    secrets,
    runtime,
  };
};

const parseWorkflowYaml = (
  raw: string,
): {
  session?: Partial<AppliedBuilderSession>;
  error?: FileValidationError;
} => {
  const parsed = parseYamlDocument(raw, 'workflowYaml');
  if (parsed.error) {
    return { error: parsed.error };
  }
  if (!isRecord(parsed.data)) {
    return {
      error: {
        file: 'workflowYaml',
        messageKey: 'builder.files.validation.rootMustBeYamlObject',
      },
    };
  }
  const doc = parsed.data;
  const specVersion = asString(doc.specVersion, DEFAULT_WORKFLOW_SPEC_VERSION);
  if (specVersion !== DEFAULT_WORKFLOW_SPEC_VERSION) {
    return {
      error: {
        file: 'workflowYaml',
        messageKey: 'builder.files.validation.unsupportedSpecVersion',
        messageParams: {
          version: specVersion,
          expected: DEFAULT_WORKFLOW_SPEC_VERSION,
        },
      },
    };
  }
  const definedErrorNames = new Set(
    (Array.isArray(doc.errors) ? doc.errors : []).flatMap(entry => {
      const name = isRecord(entry) ? asString(entry.name).trim() : '';
      return name ? [name] : [];
    }),
  );
  const functions = parseFunctions(doc.functions);
  const functionNames = new Set(functions.map(fn => fn.name));
  const statesResult = parseStatesToSteps(
    doc.states,
    asString(doc.start).trim() || undefined,
    parseEventDefinitions(doc.events),
    definedErrorNames,
    functionNames,
  );
  if (statesResult.error) {
    return {
      error: { file: 'workflowYaml', ...statesResult.error },
    };
  }
  const steps = statesResult.steps ?? [];
  const identity: WorkflowBuilderIdentity = {
    name: asString(doc.name, 'New workflow'),
    description: asString(doc.description),
    workflowId: asString(doc.id, 'new-workflow'),
    version: asString(doc.version, '1.0'),
    specVersion: asString(doc.specVersion, DEFAULT_WORKFLOW_SPEC_VERSION),
  };
  return {
    session: {
      identity,
      steps,
      functions,
      advancedSettings: parseAdvancedSettings(doc, steps),
    },
  };
};

const parseTemplateYaml = (
  raw: string,
): { catalog?: WorkflowBuilderCatalog; error?: FileValidationError } => {
  const parsed = parseYamlDocument(raw, 'templateYaml');
  if (parsed.error) {
    return { error: parsed.error };
  }
  if (!isRecord(parsed.data)) {
    return {
      error: {
        file: 'templateYaml',
        messageKey: 'builder.files.validation.rootMustBeYamlObject',
      },
    };
  }
  const spec = isRecord(parsed.data.spec) ? parsed.data.spec : {};
  const ownerRef = asString(spec.owner);
  let componentRef = '';
  const parameters = Array.isArray(spec.parameters) ? spec.parameters : [];
  for (const group of parameters) {
    if (!isRecord(group) || !isRecord(group.properties)) {
      continue;
    }
    const component = group.properties.componentRef;
    if (isRecord(component) && typeof component.default === 'string') {
      componentRef = component.default;
      break;
    }
  }
  return {
    catalog: {
      ...DEFAULT_BUILDER_CATALOG,
      ownerRef,
      componentRef,
    },
  };
};

const parseInputSchema = (
  raw: string,
): {
  questions?: WorkflowBuilderQuestion[];
  questionSteps?: WorkflowBuilderQuestionStep[];
  error?: FileValidationError;
} => {
  // Input schema is optional: a workflow with no run-time questions is valid,
  // so an empty draft clears the Questions tab instead of blocking Apply.
  const parsed = parseJsonDocument(raw, 'inputSchemaJson');
  if (parsed.error) {
    return { error: parsed.error };
  }
  if (parsed.data === undefined) {
    return { questions: [] };
  }
  if (!isRecord(parsed.data)) {
    return {
      error: {
        file: 'inputSchemaJson',
        messageKey: 'builder.files.validation.rootMustBeJsonObject',
      },
    };
  }
  const doc = parsed.data;
  if (doc.type !== undefined && doc.type !== 'object') {
    return {
      error: {
        file: 'inputSchemaJson',
        messageKey: 'builder.files.validation.inputSchemaMustBeObject',
      },
    };
  }

  const stepNamesRaw = isRecord(doc['x-orchestrator-wizard-step-names'])
    ? doc['x-orchestrator-wizard-step-names']
    : {};
  const stepCountRaw = doc['x-orchestrator-wizard-step-count'];
  const requestedStepCount =
    typeof stepCountRaw === 'number' && stepCountRaw > 0
      ? Math.floor(stepCountRaw)
      : Math.max(1, Object.keys(stepNamesRaw).length || 1);
  // Clamp untrusted schema input so a huge count cannot freeze the tab while
  // building the wizard step list.
  const stepCount = Math.min(requestedStepCount, MAX_WIZARD_STEPS);

  const questionSteps: WorkflowBuilderQuestionStep[] = [];
  for (let index = 1; index <= stepCount; index += 1) {
    questionSteps.push({
      id: `step-${index}`,
      name: asString(stepNamesRaw[String(index)], `Step ${index}`),
    });
  }

  const properties = isRecord(doc.properties) ? doc.properties : {};
  const required = Array.isArray(doc.required)
    ? doc.required.filter((key): key is string => typeof key === 'string')
    : [];

  const questions: WorkflowBuilderQuestion[] = Object.entries(properties).map(
    ([key, propertyRaw]) => {
      const property = isRecord(propertyRaw) ? propertyRaw : {};
      const title = asString(property.title, key);
      const widget = asString(property['ui:widget']);
      const field = asString(property['ui:field']);
      const stepNumber =
        typeof property['x-orchestrator-wizard-step'] === 'number'
          ? property['x-orchestrator-wizard-step']
          : 1;
      const stepId =
        questionSteps[Math.max(0, stepNumber - 1)]?.id ?? questionSteps[0].id;

      let answerType: WorkflowBuilderQuestion['answerType'] = 'string';
      if (field === 'EntityPicker') {
        answerType = 'entity';
      } else if (widget === 'SchemaUpdater' || field === 'SchemaUpdater') {
        answerType = 'dynamic';
      } else if (widget || (field && field !== 'EntityPicker')) {
        answerType = 'custom';
      } else if (property.type === 'integer' || property.type === 'number') {
        answerType = 'integer';
      } else if (property.type === 'boolean') {
        answerType = 'boolean';
      }

      const uiOptions = isRecord(property['ui:options'])
        ? property['ui:options']
        : {};
      const catalogFilter = isRecord(uiOptions.catalogFilter)
        ? uiOptions.catalogFilter
        : {};

      return {
        id: newId('q'),
        title,
        stepId,
        answerType,
        helpText: asString(property.description),
        defaultAnswer: defaultAnswerToString(property.default),
        dropdownOptions: Array.isArray(property.enum)
          ? property.enum
              .filter((v): v is string => typeof v === 'string')
              .join(', ')
          : '',
        required: required.includes(key),
        hidden: property['ui:hidden'] === true,
        hiddenWidget: widget === 'hidden',
        readOnly: property['ui:readonly'] === true,
        autofocus: property['ui:autofocus'] === true,
        entityKind: asString(catalogFilter.kind) || undefined,
        widget:
          answerType === 'custom' || answerType === 'dynamic'
            ? widget || field || undefined
            : undefined,
        placeholder: asString(uiOptions.placeholder) || undefined,
        selectableValues: Array.isArray(uiOptions.items)
          ? uiOptions.items
              .filter((v): v is string => typeof v === 'string')
              .join(', ')
          : undefined,
        allowMultiple: uiOptions.allowMultiple === true,
        minimum:
          typeof property.minimum === 'number' ? property.minimum : undefined,
        maximum:
          typeof property.maximum === 'number' ? property.maximum : undefined,
      };
    },
  );

  return { questions, questionSteps };
};

const parseOutputSchema = (
  raw: string,
): {
  outputSchema?: WorkflowBuilderOutputSchema;
  error?: FileValidationError;
} => {
  const parsed = parseJsonDocument(raw, 'outputSchemaJson');
  if (parsed.error) {
    return { error: parsed.error };
  }
  if (parsed.data === undefined) {
    return { outputSchema: { ...DEFAULT_BUILDER_OUTPUT_SCHEMA } };
  }
  if (!isRecord(parsed.data)) {
    return {
      error: {
        file: 'outputSchemaJson',
        messageKey: 'builder.files.validation.rootMustBeJsonObject',
      },
    };
  }

  const outputsRaw = parsed.data['x-orchestrator-outputs'];
  const outputs = Array.isArray(outputsRaw)
    ? outputsRaw.filter(isRecord).map(field => ({
        id: newId('out'),
        key: asString(field.key),
        source: asString(field.source),
        format: (['text', 'number', 'link', 'markdown'].includes(
          asString(field.format),
        )
          ? asString(field.format)
          : 'text') as WorkflowBuilderOutputFormat,
      }))
    : [];

  const result = isRecord(parsed.data.properties)
    ? parsed.data.properties.result
    : undefined;
  const resultProps =
    isRecord(result) && isRecord(result.properties) ? result.properties : {};
  const message = isRecord(resultProps.message)
    ? resultProps.message
    : undefined;
  const nextWorkflowsProp = isRecord(resultProps.nextWorkflows)
    ? resultProps.nextWorkflows
    : undefined;
  const nextItems =
    isRecord(nextWorkflowsProp) &&
    isRecord(nextWorkflowsProp.items) &&
    isRecord(nextWorkflowsProp.items.properties)
      ? nextWorkflowsProp.items.properties
      : {};
  const idEnum =
    isRecord(nextItems.id) && Array.isArray(nextItems.id.enum)
      ? nextItems.id.enum
      : [];
  const nameEnum =
    isRecord(nextItems.name) && Array.isArray(nextItems.name.enum)
      ? nextItems.name.enum
      : [];
  const nextWorkflows = idEnum
    .map((id, index) => ({
      id: asString(id),
      name: asString(nameEnum[index], asString(id)),
    }))
    .filter(item => item.id);

  return {
    outputSchema: {
      enabled: true,
      includeSummary: Boolean(message),
      summaryMessage: asString(
        message?.default,
        DEFAULT_OUTPUT_SUMMARY_MESSAGE,
      ),
      includeNextWorkflows: nextWorkflows.length > 0,
      nextWorkflows,
      outputs,
    },
  };
};

export type FileAuthoringWarningKey =
  | 'builder.files.notReadyMissingFunction'
  | 'builder.files.notReadyMissingComponent'
  | 'builder.files.notReadyWizardStepsCapped';

export type FileAuthoringWarning = {
  file: BuilderFileKey;
  messageKey: FileAuthoringWarningKey;
};

const actionHasFunctionRef = (action: unknown): boolean => {
  if (!isRecord(action)) {
    return false;
  }
  const functionRef = action.functionRef;
  if (typeof functionRef === 'string') {
    return functionRef.trim() !== '';
  }
  if (isRecord(functionRef)) {
    return asString(functionRef.refName).trim() !== '';
  }
  return false;
};

/** True when the schema asks for more wizard steps than the builder allows. */
const hasCappedWizardStepCount = (raw: string): boolean => {
  try {
    const schema: unknown = JSON.parse(raw.trim() || '{}');
    if (!isRecord(schema)) {
      return false;
    }
    const count = schema['x-orchestrator-wizard-step-count'];
    return typeof count === 'number' && count > MAX_WIZARD_STEPS;
  } catch {
    return false;
  }
};

/**
 * Download-readiness warnings (do not block Apply). Attributed to file tabs so
 * Workflow / Catalog can show the “Not ready” banner + tab icons.
 */
export const collectFileAuthoringWarnings = (
  files: WorkflowBuilderFiles,
): FileAuthoringWarning[] => {
  const warnings: FileAuthoringWarning[] = [];

  try {
    const data = yaml.load(files.workflowYaml);
    if (isRecord(data) && Array.isArray(data.states)) {
      const missingFunction = data.states.some(state => {
        if (!isRecord(state) || asString(state.type).trim() !== 'operation') {
          return false;
        }
        const actions = Array.isArray(state.actions) ? state.actions : [];
        if (actions.length === 0) {
          return true;
        }
        return actions.some(action => !actionHasFunctionRef(action));
      });
      if (missingFunction) {
        warnings.push({
          file: 'workflowYaml',
          messageKey: 'builder.files.notReadyMissingFunction',
        });
      }
    }
  } catch {
    // Parse errors are handled by validateEditedWorkflowFiles / Apply.
  }

  const template = parseTemplateYaml(files.templateYaml);
  if (!template.error && !(template.catalog?.componentRef ?? '').trim()) {
    warnings.push({
      file: 'templateYaml',
      messageKey: 'builder.files.notReadyMissingComponent',
    });
  }

  if (hasCappedWizardStepCount(files.inputSchemaJson)) {
    warnings.push({
      file: 'inputSchemaJson',
      messageKey: 'builder.files.notReadyWizardStepsCapped',
    });
  }

  return warnings;
};

/**
 * Validate the four builder file drafts. Empty output schema is allowed.
 */
export const validateEditedWorkflowFiles = (
  files: WorkflowBuilderFiles,
): FileValidationError[] => {
  const errors: FileValidationError[] = [];

  const workflow = parseWorkflowYaml(files.workflowYaml);
  if (workflow.error) {
    errors.push(workflow.error);
  }

  const template = parseTemplateYaml(files.templateYaml);
  if (template.error) {
    errors.push(template.error);
  }

  const input = parseInputSchema(files.inputSchemaJson);
  if (input.error) {
    errors.push(input.error);
  }

  const output = parseOutputSchema(files.outputSchemaJson);
  if (output.error) {
    errors.push(output.error);
  }

  return errors;
};

/**
 * Validate + parse the four drafts into a live builder session.
 * On success, `files` is the exact draft text (comments preserved).
 */
export const applyEditedWorkflowFiles = (
  files: WorkflowBuilderFiles,
): ApplyEditedWorkflowFilesResult => {
  const errors = validateEditedWorkflowFiles(files);
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const workflow = parseWorkflowYaml(files.workflowYaml);
  const template = parseTemplateYaml(files.templateYaml);
  const input = parseInputSchema(files.inputSchemaJson);
  const output = parseOutputSchema(files.outputSchemaJson);

  return {
    ok: true,
    files: { ...files },
    session: {
      identity: workflow.session!.identity!,
      steps: workflow.session!.steps!,
      catalog: template.catalog ?? { ...DEFAULT_BUILDER_CATALOG },
      questions: input.questions ?? [],
      questionSteps: input.questionSteps ?? [{ id: 'step-1', name: 'Step 1' }],
      functions: workflow.session!.functions ?? [],
      advancedSettings: workflow.session!.advancedSettings ?? {
        ...DEFAULT_BUILDER_ADVANCED_SETTINGS,
      },
      outputSchema: output.outputSchema ?? { ...DEFAULT_BUILDER_OUTPUT_SCHEMA },
    },
  };
};
