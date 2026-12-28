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
  isCompleteInjectDataField,
  questionPropertyKeys,
  uniquePropertyKeyForQuestion,
} from './injectDataFields';
import { resolveWorkflowFileId } from './starterFiles';
import { stepsForWorkflowStates } from './steps';
import type {
  WorkflowBuilderActionArgument,
  WorkflowBuilderAdvancedSettings,
  WorkflowBuilderCatalog,
  WorkflowBuilderDataField,
  WorkflowBuilderErrorHandler,
  WorkflowBuilderFiles,
  WorkflowBuilderFunction,
  WorkflowBuilderIdentity,
  WorkflowBuilderOutputSchema,
  WorkflowBuilderQuestion,
  WorkflowBuilderQuestionStep,
  WorkflowBuilderStep,
  WorkflowBuilderStepAction,
  WorkflowBuilderWorkflowError,
} from './types';
import {
  ACTIVE_FETCH_WIDGETS,
  DEFAULT_BUILDER_ADVANCED_SETTINGS,
  DEFAULT_BUILDER_CATALOG,
  DEFAULT_BUILDER_OUTPUT_SCHEMA,
  DEFAULT_CUSTOM_WIDGET,
  DEFAULT_EVENT_SOURCE,
  DEFAULT_OUTPUT_SUMMARY_MESSAGE,
  isBackstagePickerWidget,
  isCatchAllWorkflowErrorCode,
  splitCommaList,
  WORKFLOW_TYPE_INFRASTRUCTURE_ANNOTATION,
  workflowErrorNameForCode,
} from './types';

export {
  dataFieldsToInjectJson,
  isCompleteInjectDataField,
  propertyKeyForQuestion,
  questionPropertyKeys,
  uniquePropertyKeyForQuestion,
} from './injectDataFields';

/** Escape a value for inclusion inside a YAML double-quoted scalar. */
const escapeYamlDoubleQuoted = (value: string): string =>
  value
    .replaceAll('\\', String.raw`\\`)
    .replaceAll('"', String.raw`\"`)
    .replaceAll('\r', String.raw`\r`)
    .replaceAll('\n', String.raw`\n`)
    .replaceAll('\t', String.raw`\t`);

const yamlDoubleQuoted = (value: string): string =>
  `"${escapeYamlDoubleQuoted(value)}"`;

const indent = (level: number, line: string): string =>
  `${'  '.repeat(level)}${line}`;

const stepById = (
  steps: WorkflowBuilderStep[],
  id: string | undefined,
): WorkflowBuilderStep | undefined =>
  id ? steps.find(step => step.id === id) : undefined;

/** Unique SW state names (transitions target names; duplicate labels get suffixes). */
const uniqueStateNamesById = (
  steps: WorkflowBuilderStep[],
): Map<string, string> => {
  const used = new Set<string>();
  const byId = new Map<string, string>();
  for (const step of steps) {
    const base = step.name.trim() || 'State';
    let name = base;
    let n = 2;
    while (used.has(name)) {
      name = `${base}_${n}`;
      n += 1;
    }
    used.add(name);
    byId.set(step.id, name);
  }
  return byId;
};

const stateName = (
  names: Map<string, string>,
  step: WorkflowBuilderStep,
): string => names.get(step.id) ?? step.name;

const emitTransitionOrEnd = (
  lines: string[],
  step: WorkflowBuilderStep,
  steps: WorkflowBuilderStep[],
  names: Map<string, string>,
  level: number,
): void => {
  const next =
    !step.end && step.transitionStepId
      ? stepById(steps, step.transitionStepId)
      : undefined;
  if (!step.end && next) {
    lines.push(
      indent(level, `transition: ${yamlDoubleQuoted(stateName(names, next))}`),
    );
    return;
  }
  // SW states need end or transition — fall back to terminate when neither is set.
  lines.push(indent(level, 'end:'), indent(level + 1, 'terminate: true'));
};

const parseInjectData = (injectDataJson: string | undefined): unknown => {
  if (!injectDataJson?.trim()) {
    return {};
  }
  try {
    return JSON.parse(injectDataJson) as unknown;
  } catch {
    return {};
  }
};

const emitInjectData = (
  lines: string[],
  data: unknown,
  level: number,
): void => {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    lines.push(indent(level, 'data: {}'));
    return;
  }
  const entries = Object.entries(data as Record<string, unknown>);
  if (entries.length === 0) {
    // Keep intent clear when every authored row was incomplete / skipped.
    lines.push(indent(level, 'data: {}'));
    return;
  }
  lines.push(indent(level, 'data:'));
  for (const [key, value] of entries) {
    if (typeof value === 'string') {
      lines.push(
        indent(
          level + 1,
          `${yamlDoubleQuoted(key)}: ${yamlDoubleQuoted(value)}`,
        ),
      );
    } else if (
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      value === null
    ) {
      lines.push(
        indent(level + 1, `${yamlDoubleQuoted(key)}: ${String(value)}`),
      );
    } else {
      lines.push(
        indent(
          level + 1,
          `${yamlDoubleQuoted(key)}: ${yamlDoubleQuoted(JSON.stringify(value))}`,
        ),
      );
    }
  }
};

/** /SW expression or literal for an action argument / data field. */
const valueFromSource = (
  source:
    | WorkflowBuilderActionArgument['source']
    | WorkflowBuilderDataField['source'],
  key: string,
  literalValue?: string,
): string => {
  if (source === 'literal') {
    return literalValue ?? '';
  }
  // entity / text → jq from state data (same shape as runParameter).
  return `\${ .${key.trim()} }`;
};

/**
 * Emit functionRef (+ arguments); short form when no args,
 * otherwise refName + arguments map with JSON-stringified values.
 */
const emitFunctionRef = (
  lines: string[],
  level: number,
  refName: string,
  args: WorkflowBuilderActionArgument[] | WorkflowBuilderDataField[] = [],
): void => {
  const usable = args.filter(arg => {
    const key = 'key' in arg ? arg.key.trim() : arg.name.trim();
    if (!key) {
      return false;
    }
    const value = valueFromSource(
      arg.source,
      key,
      'literalValue' in arg ? arg.literalValue : undefined,
    );
    return value !== '';
  });

  if (usable.length === 0) {
    lines.push(indent(level, `functionRef: ${yamlDoubleQuoted(refName)}`));
    return;
  }

  lines.push(
    indent(level, 'functionRef:'),
    indent(level + 1, `refName: ${yamlDoubleQuoted(refName)}`),
    indent(level + 1, 'arguments:'),
  );
  for (const arg of usable) {
    const key = 'key' in arg ? arg.key.trim() : arg.name.trim();
    const value = valueFromSource(
      arg.source,
      key,
      'literalValue' in arg ? arg.literalValue : undefined,
    );
    lines.push(
      indent(level + 2, `${yamlDoubleQuoted(key)}: ${yamlDoubleQuoted(value)}`),
    );
  }
};

/** Derived consumed-event name for a callback state (SW eventRef + events:). */
export const callbackEventNameForState = (stateNameValue: string): string =>
  `${stateNameValue}Completed`;

/**
 * Callback wait-event name as serialized for this step (matches uniquified
 * state name + Completed). Use in the Callback tab so integrators see the
 * contract without opening YAML.
 */
export const derivedCallbackEventName = (
  step: WorkflowBuilderStep,
  steps: WorkflowBuilderStep[],
): string => {
  const stateSteps = stepsForWorkflowStates(steps);
  const names = uniqueStateNamesById(stateSteps);
  const stored = (step.callbackEventName ?? '').trim();
  if (stored) {
    return stored;
  }
  const name = names.get(step.id) ?? (step.name.trim() || 'State');
  return callbackEventNameForState(name);
};

const emitAction = (
  lines: string[],
  level: number,
  action: Pick<
    WorkflowBuilderStepAction,
    'name' | 'functionRefName' | 'saveResponseAs' | 'arguments'
  >,
): void => {
  lines.push(
    indent(
      level,
      `- name: ${yamlDoubleQuoted(action.name.trim() || 'action')}`,
    ),
  );
  if (action.functionRefName?.trim()) {
    emitFunctionRef(
      lines,
      level + 1,
      action.functionRefName.trim(),
      action.arguments ?? [],
    );
  }
  if (action.saveResponseAs?.trim()) {
    lines.push(
      indent(level + 1, 'actionDataFilter:'),
      indent(
        level + 2,
        `toStateData: ${yamlDoubleQuoted(`.${action.saveResponseAs.trim()}`)}`,
      ),
    );
  }
};

type WorkflowErrorDefinition = {
  name: string;
  /** Omitted for catch-all `*` (SW 0.8 errors.json). */
  code?: string;
};

/** SW `errorRef` for a handler: raw custom name, else the HTTP code name. */
const errorRefForHandler = (handler: WorkflowBuilderErrorHandler): string =>
  handler.errorName?.trim() || workflowErrorNameForCode(handler.errorType);

/** SW `errors[].name` for an advanced-settings error entry. */
const errorDefinitionName = (error: WorkflowBuilderWorkflowError): string =>
  error.name?.trim() ||
  (error.code === '.*' ? '*' : workflowErrorNameForCode(error.code));

/** Definition for an `onErrors` handler (custom names keep no code). */
const errorDefinitionForHandler = (
  handler: WorkflowBuilderErrorHandler,
): WorkflowErrorDefinition => {
  const name = errorRefForHandler(handler);
  if (
    handler.errorName?.trim() ||
    isCatchAllWorkflowErrorCode(handler.errorType)
  ) {
    return { name };
  }
  return { name, code: handler.errorType };
};

/** Definition for an advanced-settings error entry. */
const errorDefinitionForWorkflowError = (
  error: WorkflowBuilderWorkflowError,
): WorkflowErrorDefinition => {
  const name = errorDefinitionName(error);
  if (error.name?.trim()) {
    return error.rawCode !== undefined
      ? { name, code: error.rawCode }
      : { name };
  }
  return isCatchAllWorkflowErrorCode(error.code)
    ? { name }
    : { name, code: error.code };
};

/**
 * Named workflow errors referenced by handlers (SW 0.8 top-level `errors:`).
 * Catch-all `.*` → name `*` with no `code` (schema: should not define code for `*`).
 * Custom (non-HTTP) errors keep their authored name/code.
 */
const collectErrorDefinitions = (
  steps: WorkflowBuilderStep[],
  workflowErrors: WorkflowBuilderWorkflowError[],
): WorkflowErrorDefinition[] => {
  const byName = new Map<string, WorkflowErrorDefinition>();
  for (const step of steps) {
    for (const handler of step.errorHandlers ?? []) {
      const definition = errorDefinitionForHandler(handler);
      byName.set(definition.name, definition);
    }
  }
  for (const error of workflowErrors) {
    const definition = errorDefinitionForWorkflowError(error);
    byName.set(definition.name, definition);
  }
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
};

/** Top-level `errors:` (SW 0.8: name required; code omitted for `*`). */
const serializeErrors = (errors: WorkflowErrorDefinition[]): string[] => {
  if (errors.length === 0) {
    return [];
  }
  const lines = ['errors:'];
  for (const error of errors) {
    lines.push(indent(1, `- name: ${yamlDoubleQuoted(error.name)}`));
    if (error.code !== undefined && error.name !== '*') {
      lines.push(indent(2, `code: ${yamlDoubleQuoted(error.code)}`));
    }
  }
  lines.push('');
  return lines;
};

/**
 * Emit a constant value per SW 0.8 (object / number / boolean / string).
 * Authoring stores a string; JSON literals become native YAML values.
 * Returns either an inline scalar (`"us-east-1"`, `18`) or block body lines
 * already indented for nesting under `constants.<key>:`.
 */
const serializeConstantValue = (
  raw: string,
): { inline: string } | { block: string[] } => {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { inline: yamlDoubleQuoted('') };
  }

  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (parsed !== null && typeof parsed === 'object') {
      const dumped = yaml
        .dump(parsed, {
          indent: 2,
          lineWidth: -1,
          noRefs: true,
          quotingType: '"',
        })
        .replace(/\n$/, '');
      return {
        block: dumped.split('\n').map(line => indent(2, line)),
      };
    }
    if (typeof parsed === 'number' || typeof parsed === 'boolean') {
      return { inline: String(parsed) };
    }
    if (parsed === null) {
      return { inline: 'null' };
    }
    if (typeof parsed === 'string') {
      return { inline: yamlDoubleQuoted(parsed) };
    }
  } catch {
    // not JSON
  }

  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(trimmed)) {
    return { inline: trimmed };
  }
  if (trimmed === 'true' || trimmed === 'false' || trimmed === 'null') {
    return { inline: trimmed };
  }
  return { inline: yamlDoubleQuoted(raw) };
};

/** Top-level `constants:` object map (SW 0.8). */
const serializeConstants = (
  advanced: WorkflowBuilderAdvancedSettings,
): string[] => {
  // Last definition wins when names collide (avoid duplicate YAML keys).
  const byName = new Map<
    string,
    WorkflowBuilderAdvancedSettings['constants'][number]
  >();
  for (const entry of advanced.constants) {
    const name = entry.name.trim();
    if (name) {
      byName.set(name, entry);
    }
  }
  if (byName.size === 0) {
    return [];
  }
  const lines = ['constants:'];
  for (const entry of byName.values()) {
    const key = yamlDoubleQuoted(entry.name.trim());
    const serialized = serializeConstantValue(entry.value);
    if ('inline' in serialized) {
      lines.push(indent(1, `${key}: ${serialized.inline}`));
    } else {
      lines.push(indent(1, `${key}:`), ...serialized.block);
    }
  }
  lines.push('');
  return lines;
};

/** Top-level `secrets:` name list (SW 0.8). */
const serializeSecrets = (
  advanced: WorkflowBuilderAdvancedSettings,
): string[] => {
  const names = [
    ...new Set(
      advanced.secrets.map(secret => secret.name.trim()).filter(Boolean),
    ),
  ];
  if (names.length === 0) {
    return [];
  }
  const lines = ['secrets:'];
  for (const name of names) {
    lines.push(indent(1, `- ${yamlDoubleQuoted(name)}`));
  }
  lines.push('');
  return lines;
};

/** Top-level `timeouts.workflowExecTimeout` when duration is set. */
const serializeTimeouts = (
  advanced: WorkflowBuilderAdvancedSettings,
  steps: WorkflowBuilderStep[],
  names: Map<string, string>,
): string[] => {
  const duration = advanced.runtime.executionTimeout.trim();
  if (!duration) {
    return [];
  }
  const lines = ['timeouts:', indent(1, 'workflowExecTimeout:')];
  lines.push(indent(2, `duration: ${yamlDoubleQuoted(duration)}`));
  // SW 0.8 spec default is false — only emit when author opts into interrupt.
  if (advanced.runtime.interruptOnTimeout) {
    lines.push(indent(2, 'interrupt: true'));
  }
  const runBefore = stepById(steps, advanced.runtime.runBeforeStepId);
  if (runBefore) {
    lines.push(
      indent(2, `runBefore: ${yamlDoubleQuoted(stateName(names, runBefore))}`),
    );
  }
  lines.push('');
  return lines;
};

const emitOnErrorsTransitionOrEnd = (
  lines: string[],
  steps: WorkflowBuilderStep[],
  names: Map<string, string>,
  transitionStepId: string | undefined,
): void => {
  const target = stepById(steps, transitionStepId);
  if (target) {
    lines.push(
      indent(4, `transition: ${yamlDoubleQuoted(stateName(names, target))}`),
    );
  } else {
    lines.push(indent(4, 'end: true'));
  }
};

/**
 * State `onErrors` (SW 0.8): each entry needs errorRef/errorRefs and
 * transition or end.
 *
 * When the step has no Error Handling rows, Advanced settings workflow errors
 * apply unless the step overrides them.
 */
const emitErrorHandlers = (
  lines: string[],
  step: WorkflowBuilderStep,
  steps: WorkflowBuilderStep[],
  names: Map<string, string>,
  workflowErrors: WorkflowBuilderWorkflowError[],
): void => {
  const handlers = step.errorHandlers ?? [];
  if (handlers.length > 0) {
    lines.push(indent(2, 'onErrors:'));
    for (const handler of handlers) {
      const errorRef = errorRefForHandler(handler);
      lines.push(indent(3, `- errorRef: ${yamlDoubleQuoted(errorRef)}`));
      if (handler.action === 'transition') {
        emitOnErrorsTransitionOrEnd(
          lines,
          steps,
          names,
          handler.transitionStepId,
        );
      } else {
        lines.push(indent(4, 'end: true'));
      }
    }
    return;
  }

  if (workflowErrors.length === 0) {
    return;
  }
  lines.push(indent(2, 'onErrors:'));
  for (const error of workflowErrors) {
    const errorRef = errorDefinitionName(error);
    lines.push(indent(3, `- errorRef: ${yamlDoubleQuoted(errorRef)}`));
    if (error.action === 'transition') {
      emitOnErrorsTransitionOrEnd(lines, steps, names, error.transitionStepId);
    } else {
      lines.push(indent(4, 'end: true'));
    }
  }
};

/** Switch condition expression: runParameter → jq path; custom → as-is. */
const emitSwitchConditionExpression = (condition: {
  source: string;
  expression: string;
}): string => {
  const raw = condition.expression.trim();
  if (condition.source === 'runParameter') {
    if (!raw) {
      return '${ true }';
    }
    // Already a jq expression — pass through.
    if (raw.startsWith('${') || raw.startsWith('{{')) {
      return raw;
    }
    return `\${ .${raw} }`;
  }
  return raw || '${ true }';
};

/** Resolve CloudEvent source for a consumed event (SW 0.8 required). */
const resolveConsumedEventSource = (raw: string | undefined): string => {
  const trimmed = (raw ?? '').trim();
  return trimmed || DEFAULT_EVENT_SOURCE;
};

/** Resolve CloudEvent type; empty falls back to the event definition name. */
const resolveConsumedEventType = (
  raw: string | undefined,
  eventName: string,
): string => {
  const trimmed = (raw ?? '').trim();
  return trimmed || eventName;
};

type SerializedEventDef = { source: string; type: string };

/** Top-level `events:` from event/callback state refs (SW 0.8 consumed events). */
const serializeEvents = (
  steps: WorkflowBuilderStep[],
  stateNames: Map<string, string>,
): string[] => {
  // name → { source, type } (first wins when the same event is referenced twice)
  const events = new Map<string, SerializedEventDef>();
  for (const step of steps) {
    if (step.type === 'event') {
      // Same fallback as the state's `onEvents` ref so the definition always
      // exists for the emitted state (an unnamed event is incomplete, not
      // invalid YAML).
      const name = step.eventRefName?.trim() || 'Event';
      if (!events.has(name)) {
        events.set(name, {
          source: resolveConsumedEventSource(step.eventSource),
          type: resolveConsumedEventType(step.eventType, name),
        });
      }
    } else if (step.type === 'callback') {
      const name =
        (step.callbackEventName ?? '').trim() ||
        callbackEventNameForState(stateName(stateNames, step));
      if (!events.has(name)) {
        events.set(name, {
          source: resolveConsumedEventSource(step.callbackEventSource),
          type: resolveConsumedEventType(step.callbackEventType, name),
        });
      }
    }
  }
  if (events.size === 0) {
    return [];
  }
  const lines = ['events:'];
  for (const [name, def] of events) {
    lines.push(
      indent(1, `- name: ${yamlDoubleQuoted(name)}`),
      indent(2, `source: ${yamlDoubleQuoted(def.source)}`),
      indent(2, `type: ${yamlDoubleQuoted(def.type)}`),
      indent(2, 'kind: consumed'),
    );
  }
  lines.push('');
  return lines;
};

const resolveStartName = (
  steps: WorkflowBuilderStep[],
  names: Map<string, string>,
): string | undefined => {
  const start = steps.find(step => step.isStart) ?? steps[0];
  return start ? stateName(names, start) : undefined;
};

const serializeState = (
  step: WorkflowBuilderStep,
  steps: WorkflowBuilderStep[],
  names: Map<string, string>,
  workflowErrors: WorkflowBuilderWorkflowError[] = [],
  questionKeys: Set<string> = new Set(),
): string[] => {
  const lines: string[] = [
    indent(1, `- name: ${yamlDoubleQuoted(stateName(names, step))}`),
    indent(2, `type: ${step.type}`),
  ];
  if (step.description?.trim()) {
    lines.push(
      indent(2, `metadata:`),
      indent(3, `description: ${yamlDoubleQuoted(step.description.trim())}`),
    );
  }

  switch (step.type) {
    case 'inject': {
      const rawFields = step.dataFields ?? [];
      if (rawFields.length > 0) {
        // Prefer structured fields whenever present so incomplete rows are not
        // reintroduced via the injectDataJson mirror.
        const data: Record<string, string> = {};
        for (const field of rawFields) {
          if (!isCompleteInjectDataField(field, questionKeys)) {
            continue;
          }
          const key = field.key.trim();
          data[key] = valueFromSource(field.source, key, field.literalValue);
        }
        emitInjectData(lines, data, 2);
      } else {
        emitInjectData(lines, parseInjectData(step.injectDataJson), 2);
      }
      emitErrorHandlers(lines, step, steps, names, workflowErrors);
      emitTransitionOrEnd(lines, step, steps, names, 2);
      break;
    }
    case 'operation': {
      const actions = step.actions ?? [];
      lines.push(indent(2, 'actions:'));
      if (actions.length === 0) {
        emitAction(lines, 3, { name: 'action', functionRefName: undefined });
      } else {
        for (const action of actions) {
          emitAction(lines, 3, action);
        }
      }
      emitErrorHandlers(lines, step, steps, names, workflowErrors);
      emitTransitionOrEnd(lines, step, steps, names, 2);
      break;
    }
    case 'switch': {
      lines.push(indent(2, 'dataConditions:'));
      const conditions = step.switchConditions ?? [];
      if (conditions.length === 0) {
        lines.push(indent(3, '[]'));
      } else {
        for (const condition of conditions) {
          const target = stepById(steps, condition.transitionStepId);
          lines.push(
            indent(
              3,
              `- condition: ${yamlDoubleQuoted(emitSwitchConditionExpression(condition))}`,
            ),
          );
          if (target) {
            lines.push(
              indent(
                4,
                `transition: ${yamlDoubleQuoted(stateName(names, target))}`,
              ),
            );
          } else {
            lines.push(indent(4, 'end: true'));
          }
        }
      }
      const defaultTarget = stepById(
        steps,
        step.switchDefaultTransitionStepId ?? step.transitionStepId,
      );
      lines.push(indent(2, 'defaultCondition:'));
      if (defaultTarget) {
        lines.push(
          indent(
            3,
            `transition: ${yamlDoubleQuoted(stateName(names, defaultTarget))}`,
          ),
        );
      } else {
        lines.push(indent(3, 'end: true'));
      }
      emitErrorHandlers(lines, step, steps, names, workflowErrors);
      break;
    }
    case 'event': {
      const eventName = step.eventRefName?.trim() || 'Event';
      lines.push(
        indent(2, 'onEvents:'),
        indent(3, '- eventRefs:'),
        indent(5, `- ${yamlDoubleQuoted(eventName)}`),
      );
      if (step.eventFunctionRefName?.trim()) {
        lines.push(indent(4, 'actions:'));
        emitAction(lines, 5, {
          name: 'onEvent',
          functionRefName: step.eventFunctionRefName.trim(),
          arguments: [],
        });
      }
      emitErrorHandlers(lines, step, steps, names, workflowErrors);
      emitTransitionOrEnd(lines, step, steps, names, 2);
      break;
    }
    case 'parallel': {
      const branches = step.parallelBranches ?? [];
      const completion = step.parallelCompletionType ?? 'allOf';
      lines.push(indent(2, `completionType: ${completion}`));
      if (completion === 'atLeast' && step.parallelMinBranches) {
        lines.push(indent(2, `numCompleted: ${step.parallelMinBranches}`));
      }
      lines.push(indent(2, 'branches:'));
      if (branches.length === 0) {
        lines.push(
          indent(3, `- name: ${yamlDoubleQuoted('branch1')}`),
          indent(4, 'actions: []'),
        );
      } else {
        for (const branch of branches) {
          lines.push(
            indent(3, `- name: ${yamlDoubleQuoted(branch.name || 'branch')}`),
          );
          if (branch.functionRefName?.trim()) {
            lines.push(indent(4, 'actions:'));
            emitAction(lines, 5, {
              name: branch.name || 'branchAction',
              functionRefName: branch.functionRefName.trim(),
            });
          } else {
            lines.push(indent(4, 'actions: []'));
          }
        }
      }
      // SW 0.8: next/end is only on the parallel state (post-join). Branch
      // Connected-to values are canvas fan-out only — never lift them here.
      emitErrorHandlers(lines, step, steps, names, workflowErrors);
      emitTransitionOrEnd(lines, step, steps, names, 2);
      break;
    }
    case 'sleep': {
      const duration = (step.sleepDuration ?? '').trim() || 'PT5S';
      lines.push(indent(2, `duration: ${yamlDoubleQuoted(duration)}`));
      emitErrorHandlers(lines, step, steps, names, workflowErrors);
      emitTransitionOrEnd(lines, step, steps, names, 2);
      break;
    }
    case 'callback': {
      const fnName = step.callbackFunctionRefName?.trim();
      lines.push(
        indent(2, 'action:'),
        indent(3, `name: ${yamlDoubleQuoted(fnName || 'callbackAction')}`),
      );
      if (fnName) {
        emitFunctionRef(lines, 3, fnName, []);
      }
      const eventRef =
        (step.callbackEventName ?? '').trim() ||
        callbackEventNameForState(stateName(names, step));
      lines.push(indent(2, `eventRef: ${yamlDoubleQuoted(eventRef)}`));
      const eventTimeout = (step.callbackEventTimeout ?? '').trim();
      if (eventTimeout) {
        lines.push(
          indent(2, 'timeouts:'),
          indent(3, `eventTimeout: ${yamlDoubleQuoted(eventTimeout)}`),
        );
      }
      emitErrorHandlers(lines, step, steps, names, workflowErrors);
      emitTransitionOrEnd(lines, step, steps, names, 2);
      break;
    }
    case 'foreach': {
      const collection = (step.foreachCollection ?? '').trim() || '${ .items }';
      const mode = step.foreachMode === 'parallel' ? 'parallel' : 'sequential';
      const actions = step.actions ?? [];
      lines.push(
        indent(2, `inputCollection: ${yamlDoubleQuoted(collection)}`),
        indent(2, `mode: ${mode}`),
        indent(2, 'actions:'),
      );
      if (actions.length === 0) {
        emitAction(lines, 3, { name: 'action', functionRefName: undefined });
      } else {
        for (const action of actions) {
          emitAction(lines, 3, action);
        }
      }
      emitErrorHandlers(lines, step, steps, names, workflowErrors);
      emitTransitionOrEnd(lines, step, steps, names, 2);
      break;
    }
    default:
      break;
  }

  return lines;
};

const serializeFunctions = (fns: WorkflowBuilderFunction[]): string[] => {
  if (fns.length === 0) {
    return [];
  }
  const lines = ['functions:'];
  for (const fn of fns) {
    // SW 0.8: operation is required on every function.
    lines.push(
      indent(1, `- name: ${yamlDoubleQuoted(fn.name)}`),
      indent(2, `type: ${yamlDoubleQuoted(fn.type || 'custom')}`),
      indent(2, `operation: ${yamlDoubleQuoted(fn.operation.trim())}`),
    );
    if (fn.description.trim()) {
      lines.push(
        indent(2, `metadata:`),
        indent(3, `description: ${yamlDoubleQuoted(fn.description)}`),
      );
    }
  }
  lines.push('');
  return lines;
};

const ACTIVE_FETCH_WIDGETS_FOR_SCHEMA = new Set<string>(ACTIVE_FETCH_WIDGETS);

/** Parse authoring JSON object strings for fetch:headers / fetch:body. */
const parseJsonObject = (
  raw: string | undefined,
): Record<string, unknown> | undefined => {
  if (!raw?.trim()) {
    return undefined;
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Leave invalid JSON out of schema; author can fix in Edit files later.
  }
  return undefined;
};

/** Build schema `ui:props` from Questions fetch + widget-specific props. */
const buildUiPropsForWidget = (
  question: WorkflowBuilderQuestion,
  widget: string,
): Record<string, unknown> => {
  const uiProps: Record<string, unknown> = {};
  const fetch = question.fetch;

  if (widget === 'ActiveText' && question.displayText?.trim()) {
    uiProps['ui:text'] = question.displayText.trim();
  }
  if (widget === 'ActiveMultiSelect' && question.allowNewItems) {
    uiProps['ui:allowNewItems'] = true;
  }

  if (!fetch) {
    return uiProps;
  }

  if (fetch.url?.trim()) {
    uiProps['fetch:url'] = fetch.url.trim();
  }
  if (fetch.method) {
    uiProps['fetch:method'] = fetch.method;
  }
  const headers = parseJsonObject(fetch.headersJson);
  if (headers) {
    uiProps['fetch:headers'] = headers;
  }
  // fetch:body is only meaningful for POST (per form-widgets docs).
  if ((fetch.method || 'GET') === 'POST') {
    const body = parseJsonObject(fetch.bodyJson);
    if (body) {
      uiProps['fetch:body'] = body;
    }
  }
  if (fetch.responseValue?.trim()) {
    uiProps['fetch:response:value'] = fetch.responseValue.trim();
  }
  if (fetch.responseDefault?.trim()) {
    if (widget === 'ActiveBoolean') {
      const lower = fetch.responseDefault.trim().toLowerCase();
      uiProps['fetch:response:default'] = lower === 'true' || lower === '1';
    } else if (widget === 'ActiveMultiSelect') {
      uiProps['fetch:response:default'] = splitCommaList(fetch.responseDefault);
    } else {
      uiProps['fetch:response:default'] = fetch.responseDefault.trim();
    }
  }
  if (widget === 'ActiveDropdown' && fetch.responseLabel?.trim()) {
    uiProps['fetch:response:label'] = fetch.responseLabel.trim();
  }
  if (
    (widget === 'ActiveTextInput' || widget === 'ActiveMultiSelect') &&
    fetch.responseAutocomplete?.trim()
  ) {
    uiProps['fetch:response:autocomplete'] = fetch.responseAutocomplete.trim();
  }
  if (widget === 'ActiveMultiSelect' && fetch.responseMandatory?.trim()) {
    uiProps['fetch:response:mandatory'] = fetch.responseMandatory.trim();
  }
  const retrigger = splitCommaList(fetch.retrigger);
  if (retrigger.length > 0) {
    uiProps['fetch:retrigger'] = retrigger;
  }
  if (fetch.clearOnRetrigger) {
    uiProps['fetch:clearOnRetrigger'] = true;
  }
  if (fetch.skipInitialValue) {
    uiProps['fetch:skipInitialValue'] = true;
  }
  if (
    fetch.retryMaxAttempts !== undefined &&
    Number.isFinite(fetch.retryMaxAttempts)
  ) {
    uiProps['fetch:retry:maxAttempts'] = fetch.retryMaxAttempts;
  }
  if (fetch.retryDelay !== undefined && Number.isFinite(fetch.retryDelay)) {
    uiProps['fetch:retry:delay'] = fetch.retryDelay;
  }
  if (fetch.retryBackoff !== undefined && Number.isFinite(fetch.retryBackoff)) {
    uiProps['fetch:retry:backoff'] = fetch.retryBackoff;
  }
  const statusCodes = (fetch.retryStatusCodes ?? '')
    .split(',')
    .map(part => Number.parseInt(part.trim(), 10))
    .filter(code => Number.isFinite(code));
  if (statusCodes.length > 0) {
    uiProps['fetch:retry:statusCodes'] = statusCodes;
  }
  if (fetch.errorSilent) {
    uiProps['fetch:error:silent'] = true;
  }
  if (fetch.errorIgnoreUnready) {
    uiProps['fetch:error:ignoreUnready'] = true;
  }

  // validate:* (ActiveTextInput / ActiveDropdown / ActiveMultiSelect)
  const validate = question.validate;
  if (validate) {
    if (validate.url?.trim()) {
      uiProps['validate:url'] = validate.url.trim();
      // Match Questions UI default (GET) when method was never touched.
      uiProps['validate:method'] = validate.method || 'GET';
    }
    const validateHeaders = parseJsonObject(validate.headersJson);
    if (validateHeaders) {
      uiProps['validate:headers'] = validateHeaders;
    }
    if ((validate.method || 'GET') === 'POST') {
      const validateBody = parseJsonObject(validate.bodyJson);
      if (validateBody) {
        uiProps['validate:body'] = validateBody;
      }
    }
    const validateRetrigger = splitCommaList(validate.retrigger);
    if (validateRetrigger.length > 0) {
      uiProps['validate:retrigger'] = validateRetrigger;
    }
  }

  return uiProps;
};

type QuestionSchemaParts = {
  properties: Record<string, Record<string, unknown>>;
  required: string[];
  stepNames: Record<string, string>;
  stepCount: number;
};

/** Shared Questions → JSON Schema properties (input schema + template parameters). */
const buildQuestionSchemaParts = (
  questions: WorkflowBuilderQuestion[],
  questionSteps: WorkflowBuilderQuestionStep[],
  reservedKeys: string[] = [],
): QuestionSchemaParts => {
  const stepNames: Record<string, string> = {};
  questionSteps.forEach((step, index) => {
    stepNames[String(index + 1)] = step.name;
  });

  const properties: Record<string, Record<string, unknown>> = {};
  const required: string[] = [];
  const usedKeys = new Set<string>(reservedKeys.map(key => key.toLowerCase()));

  for (const question of questions) {
    const key = uniquePropertyKeyForQuestion(
      question.title,
      question.id,
      usedKeys,
    );
    const stepIndex = questionSteps.findIndex(
      step => step.id === question.stepId,
    );
    let customWidget: string | undefined;
    if (question.answerType === 'dynamic') {
      customWidget = 'SchemaUpdater';
    } else if (question.answerType === 'custom') {
      customWidget = question.widget?.trim() || DEFAULT_CUSTOM_WIDGET;
    }

    let schemaType: 'integer' | 'boolean' | 'array' | 'string' = 'string';
    if (question.answerType === 'integer') {
      schemaType = 'integer';
    } else if (
      question.answerType === 'boolean' ||
      customWidget === 'ActiveBoolean'
    ) {
      schemaType = 'boolean';
    } else if (customWidget === 'ActiveMultiSelect') {
      schemaType = 'array';
    }

    const property: Record<string, unknown> = {
      title: question.title,
      type: schemaType,
    };
    // Only annotate questions that still point at a known wizard step.
    if (stepIndex >= 0) {
      property['x-orchestrator-wizard-step'] = stepIndex + 1;
    }
    if (customWidget === 'ActiveMultiSelect') {
      property.items = { type: 'string' };
    }

    const uiOptions: Record<string, unknown> = {};

    // RJSF prefers ui:field over ui:widget, so skip EntityPicker / custom
    // fields when rendering a plain hidden input.
    const useHiddenWidget = Boolean(question.hiddenWidget);

    if (question.answerType === 'entity' && !useHiddenWidget) {
      property['ui:field'] = 'EntityPicker';
      uiOptions.catalogFilter = {
        kind: question.entityKind?.trim() || 'Component',
      };
    }

    if (useHiddenWidget) {
      property['ui:widget'] = 'hidden';
      delete property['ui:field'];
    } else if (
      (question.answerType === 'custom' || question.answerType === 'dynamic') &&
      customWidget
    ) {
      // Backstage pickers are fields; Orchestrator Active* are widgets.
      if (isBackstagePickerWidget(customWidget)) {
        property['ui:field'] = customWidget;
      } else {
        property['ui:widget'] = customWidget;
      }

      if (isBackstagePickerWidget(customWidget)) {
        if (question.allowedKinds && question.allowedKinds.length > 0) {
          uiOptions.allowedKinds = question.allowedKinds;
        }
        if (question.catalogFilterKind?.trim()) {
          uiOptions.catalogFilter = {
            kind: question.catalogFilterKind.trim(),
          };
        }
      }

      // Only Backstage Select uses static items / allowMultiple in ui:options.
      if (customWidget === 'Select') {
        const items = splitCommaList(question.selectableValues);
        if (items.length > 0) {
          uiOptions.items = items;
          property.enum = items;
        }
        if (question.allowMultiple) {
          uiOptions.allowMultiple = true;
          property.type = 'array';
          property.items = { type: 'string' };
          delete property.enum;
        }
      }

      if (
        (customWidget === 'ActiveTextInput' || customWidget === 'Select') &&
        question.placeholder?.trim()
      ) {
        uiOptions.placeholder = question.placeholder.trim();
      }

      if (ACTIVE_FETCH_WIDGETS_FOR_SCHEMA.has(customWidget)) {
        // Dynamic section: prefer the authored ui:props JSON textarea.
        const fromJson =
          customWidget === 'SchemaUpdater'
            ? parseJsonObject(question.uiPropsJson)
            : undefined;
        const uiProps =
          fromJson && Object.keys(fromJson).length > 0
            ? fromJson
            : buildUiPropsForWidget(question, customWidget);
        if (Object.keys(uiProps).length > 0) {
          property['ui:props'] = uiProps;
        }
      }
    }

    if (Object.keys(uiOptions).length > 0) {
      property['ui:options'] = uiOptions;
    }

    if (question.helpText.trim()) {
      // Scaffolder shows this under the field (not schema `description`).
      property['ui:help'] = question.helpText;
    }

    // ActiveText / SchemaUpdater are not user value fields with schema defaults.
    const skipSchemaDefault =
      question.answerType === 'entity' ||
      question.answerType === 'boolean' ||
      customWidget === 'ActiveText' ||
      customWidget === 'SchemaUpdater';

    if (!skipSchemaDefault && question.defaultAnswer.trim()) {
      if (question.answerType === 'integer') {
        const asNumber = Number(question.defaultAnswer);
        property.default = Number.isFinite(asNumber)
          ? asNumber
          : question.defaultAnswer;
      } else if (customWidget === 'ActiveBoolean') {
        property.default =
          question.defaultAnswer.toLowerCase() === 'true' ||
          question.defaultAnswer === '1';
      } else if (
        customWidget === 'ActiveMultiSelect' ||
        (customWidget === 'Select' && question.allowMultiple)
      ) {
        property.default = splitCommaList(question.defaultAnswer);
      } else if (customWidget === 'Select') {
        const [first] = splitCommaList(question.defaultAnswer);
        if (first) {
          property.default = first;
        }
      } else {
        property.default = question.defaultAnswer;
      }
    }
    // Orchestrator visual hide — independent of ui:widget (see docs table).
    if (question.hidden) {
      property['ui:hidden'] = true;
    }
    if (question.readOnly) {
      property['ui:readonly'] = true;
    }
    if (question.autofocus) {
      property['ui:autofocus'] = true;
    }
    if (question.answerType === 'integer') {
      if (question.minimum !== undefined && Number.isFinite(question.minimum)) {
        property.minimum = question.minimum;
      }
      if (question.maximum !== undefined && Number.isFinite(question.maximum)) {
        property.maximum = question.maximum;
      }
    }
    if (question.answerType === 'string' && question.dropdownOptions.trim()) {
      const enums = question.dropdownOptions
        .split(',')
        .map(option => option.trim())
        .filter(Boolean);
      if (enums.length > 0) {
        property.enum = enums;
      }
    }
    properties[key] = property;
    if (question.required) {
      required.push(key);
    }
  }

  return {
    properties,
    required,
    stepNames,
    stepCount: Math.max(1, questionSteps.length),
  };
};

const buildInputSchemaFromQuestions = (
  workflowName: string,
  questions: WorkflowBuilderQuestion[],
  questionSteps: WorkflowBuilderQuestionStep[],
): string => {
  const { properties, required, stepNames, stepCount } =
    buildQuestionSchemaParts(questions, questionSteps);

  return `${JSON.stringify(
    {
      $schema: 'http://json-schema.org/draft-07/schema#',
      title: `${workflowName} parameters`,
      'x-orchestrator-wizard-step-count': stepCount,
      'x-orchestrator-wizard-step-names': stepNames,
      type: 'object',
      required,
      properties,
    },
    null,
    2,
  )}\n`;
};

const OUTPUTS_SCHEMA_ITEMS = {
  type: 'object',
  properties: {
    key: {
      type: 'string',
      description:
        'Unique identifier of the option. Preferably human-readable.',
    },
    value: {
      description: 'Free form value of the option.',
      anyOf: [{ type: 'string' }, { type: 'number' }],
    },
    format: {
      type: 'string',
      enum: ['text', 'number', 'link', 'markdown'],
      default: 'text',
      description:
        "More detailed type of the 'value' property. Defaults to 'text'.",
    },
  },
  required: ['key', 'value'],
} as const;

/**
 * Builds `schemas/<id>.output.schema.json` from the Output schema tab.
 * Returns '' when the schema has not been created yet.
 */
export const buildOutputSchemaJson = (
  workflowName: string,
  outputSchema: WorkflowBuilderOutputSchema,
): string => {
  if (!outputSchema.enabled) {
    return '';
  }

  const resultProperties: Record<string, unknown> = {
    outputs: {
      type: 'array',
      description: 'Additional structured output of workflow processing.',
      items: OUTPUTS_SCHEMA_ITEMS,
    },
  };

  if (outputSchema.includeSummary) {
    resultProperties.message = {
      type: 'string',
      description:
        'High-level summary of the current status, free-form text, human readable.',
      default:
        outputSchema.summaryMessage.trim() || DEFAULT_OUTPUT_SUMMARY_MESSAGE,
    };
  }

  if (
    outputSchema.includeNextWorkflows &&
    outputSchema.nextWorkflows.length > 0
  ) {
    resultProperties.nextWorkflows = {
      type: 'array',
      description:
        'List of workflows suggested to run next. Items at lower indexes are of higher priority.',
      items: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            description: 'Workflow identifier',
            enum: outputSchema.nextWorkflows.map(item => item.id),
          },
          name: {
            type: 'string',
            description: 'Human readable title describing the workflow.',
            enum: outputSchema.nextWorkflows.map(item => item.name),
          },
        },
        required: ['id', 'name'],
      },
    };
  }

  return `${JSON.stringify(
    {
      $schema: 'http://json-schema.org/draft-07/schema#',
      title: `${workflowName} result`,
      description: 'Result of a workflow execution',
      type: 'object',
      properties: {
        result: {
          type: 'object',
          description: 'Result of a workflow execution',
          properties: resultProperties,
        },
      },
      'x-orchestrator-outputs': outputSchema.outputs.map(field => ({
        key: field.key,
        format: field.format,
        source: field.source,
      })),
    },
    null,
    2,
  )}\n`;
};

/** SW `extensions` entry pointing at the output schema file. */
const serializeOutputSchemaExtension = (
  outputSchema: WorkflowBuilderOutputSchema,
  outputSchemaPath: string,
): string[] => {
  if (!outputSchema.enabled) {
    return [];
  }
  return [
    '',
    'extensions:',
    '  - extensionid: workflow-output-schema',
    `    outputSchema: ${yamlDoubleQuoted(outputSchemaPath)}`,
  ];
};

/**
 * Catalog Template YAML: Questions mirror into `spec.parameters`,
 * plus a single `orchestrator:run` step.
 */
const buildTemplateYaml = ({
  workflowId,
  name,
  description,
  owner,
  componentRef,
  questions,
  questionSteps,
}: {
  workflowId: string;
  name: string;
  description: string;
  owner: string;
  componentRef: string;
  questions: WorkflowBuilderQuestion[];
  questionSteps: WorkflowBuilderQuestionStep[];
}): string => {
  const { properties, required, stepNames, stepCount } =
    buildQuestionSchemaParts(
      questions,
      questionSteps,
      componentRef.trim() ? ['componentref', 'componentRef'] : [],
    );

  const schemaProperties = { ...properties };
  const schemaRequired = [...required];

  // Inject Catalog component into parameters when set.
  if (componentRef.trim()) {
    schemaProperties.componentRef = {
      title: 'Component',
      type: 'string',
      description:
        'The catalog component this workflow will be associated with',
      'ui:field': 'EntityPicker',
      'ui:options': { catalogFilter: { kind: 'Component' } },
      default: componentRef.trim(),
    };
    if (!schemaRequired.includes('componentRef')) {
      schemaRequired.unshift('componentRef');
    }
  }

  const template = {
    apiVersion: 'scaffolder.backstage.io/v1beta3',
    kind: 'Template',
    metadata: {
      name: workflowId,
      title: name,
      description: description || name,
      tags: ['orchestrator', 'infrastructure'],
    },
    spec: {
      type: 'workflow',
      owner,
      'x-orchestrator-wizard-step-count': stepCount,
      'x-orchestrator-wizard-step-names': stepNames,
      parameters: [
        {
          title: 'Workflow inputs',
          required: schemaRequired,
          properties: schemaProperties,
        },
      ],
      steps: [
        {
          id: 'run-workflow',
          name: `Run ${name}`,
          action: 'orchestrator:run',
          input: {
            workflowId,
          },
        },
      ],
    },
  };

  return yaml.dump(template, {
    lineWidth: -1,
    noRefs: true,
    quotingType: '"',
  });
};

export type BuildWorkflowFilesArgs = {
  identity: WorkflowBuilderIdentity;
  steps: WorkflowBuilderStep[];
  catalog?: WorkflowBuilderCatalog;
  functions?: WorkflowBuilderFunction[];
  questions?: WorkflowBuilderQuestion[];
  questionSteps?: WorkflowBuilderQuestionStep[];
  advancedSettings?: WorkflowBuilderAdvancedSettings;
  outputSchema?: WorkflowBuilderOutputSchema;
};

/**
 * Builds the four builder files from authoring state (SW 0.8).
 */
export const buildWorkflowFiles = ({
  identity,
  steps,
  catalog = DEFAULT_BUILDER_CATALOG,
  functions = [],
  questions = [],
  questionSteps = [{ id: 'step-1', name: 'Step 1' }],
  advancedSettings = DEFAULT_BUILDER_ADVANCED_SETTINGS,
  outputSchema = DEFAULT_BUILDER_OUTPUT_SCHEMA,
}: BuildWorkflowFilesArgs): WorkflowBuilderFiles => {
  const { name, description, version, specVersion } = identity;
  const workflowId = resolveWorkflowFileId(identity.workflowId);
  const inputSchemaPath = `schemas/${workflowId}.schema.json`;
  const outputSchemaPath = `schemas/${workflowId}.output.schema.json`;
  // Canvas-only parallel branch children stay on the graph for authoring but
  // must not become unreachable `states:` entries (SW join is state-level).
  const stateSteps = stepsForWorkflowStates(steps);
  const stateNames = uniqueStateNamesById(stateSteps);
  const startName = resolveStartName(stateSteps, stateNames);
  const questionKeys = questionPropertyKeys(questions);
  // Template owner is required; fall back only when the Catalog tab is unset.
  const owner = catalog.ownerRef.trim() || 'group:default/example';
  const expressionLangLine =
    advancedSettings.runtime.expressionLang !== 'jq'
      ? [
          `expressionLang: ${yamlDoubleQuoted(
            advancedSettings.runtime.expressionLang,
          )}`,
        ]
      : [];

  // Empty canvas is intentional. Do not emit a phantom
  // start: "Start" with states: [] — that is an invalid Serverless Workflow.
  const startAndStates =
    stateSteps.length === 0 || !startName
      ? ['states: []']
      : [
          `start: ${yamlDoubleQuoted(startName)}`,
          'states:',
          ...stateSteps.flatMap(step =>
            serializeState(
              step,
              stateSteps,
              stateNames,
              advancedSettings.errors,
              questionKeys,
            ),
          ),
        ];

  const workflowYaml = [
    `id: ${yamlDoubleQuoted(workflowId)}`,
    `version: ${yamlDoubleQuoted(version)}`,
    `specVersion: ${yamlDoubleQuoted(specVersion)}`,
    `name: ${yamlDoubleQuoted(name)}`,
    `description: ${yamlDoubleQuoted(description)}`,
    'annotations:',
    `  - '${WORKFLOW_TYPE_INFRASTRUCTURE_ANNOTATION}'`,
    `dataInputSchema: ${yamlDoubleQuoted(inputSchemaPath)}`,
    ...expressionLangLine,
    ...serializeOutputSchemaExtension(outputSchema, outputSchemaPath),
    '',
    ...serializeFunctions(functions),
    ...serializeEvents(stateSteps, stateNames),
    ...serializeConstants(advancedSettings),
    ...serializeSecrets(advancedSettings),
    ...serializeErrors(
      collectErrorDefinitions(stateSteps, advancedSettings.errors),
    ),
    ...serializeTimeouts(advancedSettings, stateSteps, stateNames),
    ...startAndStates,
    '',
  ].join('\n');

  const inputSchemaJson = buildInputSchemaFromQuestions(
    name,
    questions,
    questionSteps,
  );

  const templateYaml = buildTemplateYaml({
    workflowId,
    name,
    description,
    owner,
    componentRef: catalog.componentRef,
    questions,
    questionSteps,
  });

  return {
    workflowYaml,
    templateYaml,
    inputSchemaJson,
    outputSchemaJson: buildOutputSchemaJson(name, outputSchema),
  };
};
