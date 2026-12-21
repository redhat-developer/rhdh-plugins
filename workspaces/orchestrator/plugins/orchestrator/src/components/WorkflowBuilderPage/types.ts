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

/** Default Serverless Workflow specification version. */
export const DEFAULT_WORKFLOW_SPEC_VERSION = '0.8';

/**
 * Default CloudEvent `source` for consumed event definitions (SW 0.8).
 * Used when the author leaves Event/Callback source empty.
 */
export const DEFAULT_EVENT_SOURCE = '/';

/** Default Event step name so new Event steps are not in an error/Needs-setup state. */
export const DEFAULT_EVENT_NAME = 'approval-completed';

/**
 * Canvas step types (CNCF Serverless Workflow 0.8).
 * Order matches Add-step / Details radio list (alphabetical by label).
 */
export const WORKFLOW_BUILDER_STEP_TYPES = [
  'callback',
  'event',
  'foreach',
  'inject',
  'operation',
  'parallel',
  'sleep',
  'switch',
] as const;

export type WorkflowBuilderStepType =
  (typeof WORKFLOW_BUILDER_STEP_TYPES)[number];

/** For-each action run mode (SW 0.8 `mode`). */
export type WorkflowBuilderForeachMode = 'sequential' | 'parallel';

export type WorkflowBuilderIdentity = {
  name: string;
  description: string;
  workflowId: string;
  version: string;
  /** CNCF Serverless Workflow spec version (default: 0.8). */
  specVersion: string;
};

/** How an action argument / data field gets its value. */
export type WorkflowBuilderValueSource = 'entity' | 'text' | 'literal';

export type WorkflowBuilderActionArgument = {
  id: string;
  name: string;
  source: WorkflowBuilderValueSource;
  literalValue?: string;
  /** When source is `entity`: catalog kind for the run-form EntityPicker. */
  entityKind?: string;
};

export type WorkflowBuilderStepAction = {
  id: string;
  name: string;
  functionRefName?: string;
  saveResponseAs?: string;
  arguments?: WorkflowBuilderActionArgument[];
};

/**
 * Workflow / step error codes (Advanced settings + Error Handling).
 * HTTP status codes + catch-all `.*` (SW error `code`).
 */
export const WORKFLOW_HTTP_ERROR_CODES = [
  '400',
  '401',
  '403',
  '404',
  '409',
  '429',
  '500',
  '502',
  '503',
  '504',
  '.*',
] as const;

export type WorkflowBuilderHttpErrorCode =
  (typeof WORKFLOW_HTTP_ERROR_CODES)[number];

/** Step Error Handling action (SW 0.8 `onErrors` → transition or end). */
export type WorkflowBuilderErrorAction = 'transition' | 'end';

/**
 * Per-step error handler (`onErrors`). Error type uses the same HTTP codes as
 * Advanced settings; action is end or go to another step.
 */
export type WorkflowBuilderErrorHandler = {
  id: string;
  /** HTTP status code string, or `.*` for any (same as Advanced settings). */
  errorType: WorkflowBuilderHttpErrorCode;
  /**
   * Raw SW `errorRef` when it is not an HTTP code (e.g. SonataFlow's
   * "Error on Action"). Takes precedence over `errorType` when serializing.
   */
  errorName?: string;
  action: WorkflowBuilderErrorAction;
  /** Target step when `action === 'transition'`. */
  transitionStepId?: string;
};

export type WorkflowBuilderSwitchConditionSource = 'runParameter' | 'custom';

export type WorkflowBuilderSwitchCondition = {
  id: string;
  source: WorkflowBuilderSwitchConditionSource;
  expression: string;
  transitionStepId?: string;
};

export type WorkflowBuilderDataField = {
  id: string;
  key: string;
  source: WorkflowBuilderValueSource;
  literalValue?: string;
  /**
   * Remembered free-form key while the row is in question/entity mode so
   * switching back to literal restores an arbitrary key (not only question keys).
   */
  savedLiteralKey?: string;
  /** Catalog kind for EntityPicker; kept across mode switches. */
  entityKind?: string;
};

export type WorkflowBuilderParallelBranch = {
  id: string;
  name: string;
  functionRefName?: string;
  transitionStepId?: string;
};

export type WorkflowBuilderParallelCompletion = 'allOf' | 'atLeast';

/**
 * Authoring model for one canvas step. Serialized into `states:` in sw.yaml.
 */
export type WorkflowBuilderStep = {
  id: string;
  name: string;
  description?: string;
  type: WorkflowBuilderStepType;
  /** False until the author fills the required fields for this type. */
  configured: boolean;
  /** Canvas Start chip — only one step should be start. */
  isStart?: boolean;
  /** Simple linear next step (inject / operation / event). */
  transitionStepId?: string;
  /** When true, emit `end: { terminate: true }` instead of transition. */
  end?: boolean;
  /** Operation actions. */
  actions?: WorkflowBuilderStepAction[];
  /** Shared error handlers (onErrors). */
  errorHandlers?: WorkflowBuilderErrorHandler[];
  /** inject: structured data fields (also mirrors injectDataJson). */
  dataFields?: WorkflowBuilderDataField[];
  /** inject.data as a JSON object string (derived/serialized). */
  injectDataJson?: string;
  /** switch conditions. */
  switchConditions?: WorkflowBuilderSwitchCondition[];
  switchDefaultTransitionStepId?: string;
  /** event. */
  eventRefName?: string;
  /**
   * CloudEvent `source` for the consumed event definition (SW 0.8 required
   * when kind is consumed). Empty falls back to DEFAULT_EVENT_SOURCE.
   */
  eventSource?: string;
  /**
   * CloudEvent `type` for the consumed event (SW 0.8 required).
   * Empty falls back to the event name when serializing.
   */
  eventType?: string;
  eventFunctionRefName?: string;
  /** parallel branches. */
  parallelBranches?: WorkflowBuilderParallelBranch[];
  parallelCompletionType?: WorkflowBuilderParallelCompletion;
  parallelMinBranches?: number;
  /** sleep: ISO-8601 duration. */
  sleepDuration?: string;
  /** callback: function to run before waiting. */
  callbackFunctionRefName?: string;
  /**
   * callback: consumed-event name to wait for. Empty falls back to the derived
   * `${stateName}Completed` name.
   */
  callbackEventName?: string;
  /**
   * CloudEvent `source` for the callback-derived consumed event.
   * Empty falls back to DEFAULT_EVENT_SOURCE.
   */
  callbackEventSource?: string;
  /**
   * CloudEvent `type` for the callback-derived consumed event.
   * Empty falls back to the derived event name when serializing.
   */
  callbackEventType?: string;
  /** callback: optional `timeouts.eventTimeout`. */
  callbackEventTimeout?: string;
  /** foreach: expression selecting the array to iterate. */
  foreachCollection?: string;
  /** foreach: sequential | parallel. */
  foreachMode?: WorkflowBuilderForeachMode;
};

/**
 * Catalog tab (component + owner).
 * Workflow-type annotation is fixed to infrastructure — assessment is removed.
 */
export type WorkflowBuilderCatalog = {
  /** Optional catalog component entity ref. */
  componentRef: string;
  /** Catalog group or user entity ref (template.spec.owner). */
  ownerRef: string;
};

export const DEFAULT_BUILDER_CATALOG: WorkflowBuilderCatalog = {
  componentRef: '',
  ownerRef: '',
};

/** Fixed sw.yaml annotation; assessment workflow type is deprecated/removed. */
export const WORKFLOW_TYPE_INFRASTRUCTURE_ANNOTATION =
  'workflow-type/infrastructure';

/** Questions tab — becomes input-schema properties / wizard steps. */
export type WorkflowBuilderQuestionStep = {
  id: string;
  name: string;
};

/** Matches Answer type select values. */
export type WorkflowBuilderAnswerType =
  | 'entity'
  | 'custom'
  /** SchemaUpdater — no run-form field; patches schema via fetch before show. */
  | 'dynamic'
  | 'string'
  | 'integer'
  | 'boolean';

/** Catalog kinds for entity / EntityPicker-style widgets. */
export const CATALOG_ENTITY_KINDS = [
  'Component',
  'API',
  'Resource',
  'System',
  'Group',
  'User',
] as const;

export type WorkflowBuilderCatalogKind = (typeof CATALOG_ENTITY_KINDS)[number];

/**
 * Custom `ui:widget` options in the Questions editor.
 * Orchestrator Active* widgets (registered in form-widgets) + common
 * Backstage scaffolder pickers.
 */
export const CUSTOM_SCAFFOLDER_WIDGETS = [
  'ActiveTextInput',
  'ActiveText',
  'ActiveDropdown',
  'ActiveMultiSelect',
  'ActiveBoolean',
  'SchemaUpdater',
  'EntityPicker',
  'RepoUrlPicker',
  'OwnerPicker',
  'Select',
] as const;

export type WorkflowBuilderCustomWidget =
  (typeof CUSTOM_SCAFFOLDER_WIDGETS)[number];

/** Default custom widget when Answer type is “Use a custom Scaffolder widget”. */
export const DEFAULT_CUSTOM_WIDGET: WorkflowBuilderCustomWidget =
  'ActiveMultiSelect';

/**
 * Orchestrator Active* / SchemaUpdater widgets that read `ui:props` fetch config
 * at run time (orchestrator-form-widgets).
 */
export const ACTIVE_FETCH_WIDGETS = [
  'ActiveTextInput',
  'ActiveText',
  'ActiveDropdown',
  'ActiveMultiSelect',
  'ActiveBoolean',
  'SchemaUpdater',
] as const;

export type WorkflowBuilderActiveFetchWidget =
  (typeof ACTIVE_FETCH_WIDGETS)[number];

/** Authoring model for Active widget `ui:props` fetch configuration. */
export type WorkflowBuilderQuestionFetch = {
  url?: string;
  method?: 'GET' | 'POST';
  /**
   * Optional JSON object string → `fetch:headers`
   * (e.g. `{ "Authorization": "Bearer $${{identityApi.token}}" }`).
   */
  headersJson?: string;
  /**
   * POST body JSON object string → `fetch:body`
   * (not used for GET).
   */
  bodyJson?: string;
  /** JSONata / selector → `fetch:response:value`. */
  responseValue?: string;
  /** Static fallback → `fetch:response:default`. */
  responseDefault?: string;
  /** ActiveDropdown: `fetch:response:label` (parallel label array). */
  responseLabel?: string;
  /** ActiveTextInput / ActiveMultiSelect: `fetch:response:autocomplete`. */
  responseAutocomplete?: string;
  /** ActiveMultiSelect: `fetch:response:mandatory` (locked selections). */
  responseMandatory?: string;
  /** Comma-separated field paths → `fetch:retrigger`. */
  retrigger?: string;
  clearOnRetrigger?: boolean;
  skipInitialValue?: boolean;
  retryMaxAttempts?: number;
  /** Delay in ms → `fetch:retry:delay`. */
  retryDelay?: number;
  /** Multiplier → `fetch:retry:backoff` (e.g. 2 for exponential). */
  retryBackoff?: number;
  /**
   * Comma-separated HTTP status codes → `fetch:retry:statusCodes`
   * (e.g. `408, 429, 500`). Empty = retry any non-OK.
   */
  retryStatusCodes?: string;
  errorSilent?: boolean;
  errorIgnoreUnready?: boolean;
};

/**
 * Authoring model for Active widget `ui:props` validate configuration
 * (ActiveTextInput / ActiveDropdown / ActiveMultiSelect).
 */
export type WorkflowBuilderQuestionValidate = {
  url?: string;
  method?: 'GET' | 'POST';
  /** Optional JSON object string → `validate:headers`. */
  headersJson?: string;
  /** POST body JSON object string → `validate:body` (not used for GET). */
  bodyJson?: string;
  /** Comma-separated field paths → `validate:retrigger`. */
  retrigger?: string;
};

/** Backstage scaffolder pickers (use `ui:field`, not `ui:widget`). */
export const BACKSTAGE_PICKER_WIDGETS = [
  'EntityPicker',
  'OwnerPicker',
  'RepoUrlPicker',
] as const;

export const isBackstagePickerWidget = (widget?: string): boolean =>
  !!widget && (BACKSTAGE_PICKER_WIDGETS as readonly string[]).includes(widget);

export const isActiveFetchWidget = (widget?: string): boolean =>
  !!widget && (ACTIVE_FETCH_WIDGETS as readonly string[]).includes(widget);

/** Widgets that load selectable options via `fetch:*` at run time. */
export const OPTION_FETCH_WIDGETS = [
  'ActiveDropdown',
  'ActiveMultiSelect',
] as const;

/** Split a comma-separated authoring string into trimmed non-empty tokens. */
export const splitCommaList = (raw: string | undefined): string[] =>
  (raw ?? '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

export type WorkflowBuilderQuestion = {
  id: string;
  title: string;
  stepId: string;
  answerType: WorkflowBuilderAnswerType;
  helpText: string;
  defaultAnswer: string;
  /** string answer type: comma-separated enum values. */
  dropdownOptions: string;
  required: boolean;
  /**
   * Orchestrator `ui:hidden: true` — hide visually but keep Widget type
   * (Active* still mounts/fetches). Can combine with any answer/widget.
   */
  hidden: boolean;
  /**
   * RJSF `ui:widget: "hidden"` — replace the control with a plain hidden
   * input (no Active* / picker). Use for simple default-only values.
   */
  hiddenWidget?: boolean;
  readOnly: boolean;
  /**
   * When true, emits `ui:autofocus` so the run-form field is focused when its
   * wizard step opens. At most one question per step should be autofocused.
   */
  autofocus?: boolean;
  /** entity: catalog kind for EntityPicker (`ui:options.catalogFilter.kind`). */
  entityKind?: string;
  /** custom: Scaffolder `ui:widget` name. */
  widget?: string;
  /** custom EntityPicker/OwnerPicker/RepoUrlPicker: `ui:options.allowedKinds`. */
  allowedKinds?: string[];
  /** custom picker: single-kind `ui:options.catalogFilter.kind` (empty = all). */
  catalogFilterKind?: string;
  /**
   * Backstage `Select` widget only: comma-separated enum / ui:options.items.
   * ActiveDropdown / ActiveMultiSelect load options via fetch, not this field.
   */
  selectableValues?: string;
  /** Backstage `Select` only: `ui:options.allowMultiple`. */
  allowMultiple?: boolean;
  /** ActiveTextInput / Select: `ui:options.placeholder`. */
  placeholder?: string;
  /** ActiveText: markdown template → `ui:props['ui:text']`. */
  displayText?: string;
  /** ActiveMultiSelect: `ui:props['ui:allowNewItems']`. */
  allowNewItems?: boolean;
  /** integer: JSON Schema minimum. */
  minimum?: number;
  /** integer: JSON Schema maximum. */
  maximum?: number;
  /**
   * Active* / SchemaUpdater: serialized to schema `ui:props` (`fetch:*`).
   * Separate from canvas step Error Handling (`onErrors`).
   */
  fetch?: WorkflowBuilderQuestionFetch;
  /**
   * Dynamic section (SchemaUpdater): raw `ui:props` JSON object authored in
   * the “Dynamic update configuration” textarea.
   */
  uiPropsJson?: string;
  /**
   * ActiveTextInput / ActiveDropdown / ActiveMultiSelect:
   * serialized to schema `ui:props` (`validate:*`).
   */
  validate?: WorkflowBuilderQuestionValidate;
};

/**
 * Questions-tab “Dynamic” column: Yes when the run form loads options (or a
 * no-field SchemaUpdater section) via runtime fetch — not static dropdown text.
 */
export const questionIsDynamic = (
  question: Pick<
    WorkflowBuilderQuestion,
    'answerType' | 'widget' | 'fetch' | 'uiPropsJson'
  >,
): boolean => {
  if (
    question.answerType === 'dynamic' ||
    (question.answerType === 'custom' && question.widget === 'SchemaUpdater')
  ) {
    return true;
  }
  const widget = question.widget;
  const loadsOptions =
    !!widget && (OPTION_FETCH_WIDGETS as readonly string[]).includes(widget);
  return loadsOptions && Boolean(question.fetch?.url?.trim());
};

export type WorkflowBuilderFunctionType = 'custom' | 'rest';

/** Root-level `functions:` entries (Functions side-panel tab). */
export type WorkflowBuilderFunction = {
  id: string;
  name: string;
  operation: string;
  type: WorkflowBuilderFunctionType;
  description: string;
};

/** Default action when a workflow-level error occurs (steps can override). */
export type WorkflowBuilderWorkflowErrorAction = 'end' | 'transition';

/** Advanced settings → top-level `errors:` (+ default onErrors for steps). */
export type WorkflowBuilderWorkflowError = {
  id: string;
  /** HTTP status code string, or `.*` for any. */
  code: WorkflowBuilderHttpErrorCode;
  /**
   * Raw `errors[].name` when the definition is not an HTTP code (custom
   * errors from generated workflows). Takes precedence when serializing.
   */
  name?: string;
  /** Raw `errors[].code` text for a custom error definition. */
  rawCode?: string;
  action: WorkflowBuilderWorkflowErrorAction;
  /** When `action === 'transition'`. */
  transitionStepId?: string;
};

/** Advanced settings → top-level `constants:` map entry. */
export type WorkflowBuilderConstant = {
  id: string;
  name: string;
  value: string;
};

/** Advanced settings → top-level `secrets:` name (values live in deployment). */
export type WorkflowBuilderSecret = {
  id: string;
  name: string;
};

export type WorkflowBuilderExpressionLang = 'jq' | 'jsonpath';

/** Advanced settings → Runtime (`expressionLang` + `timeouts.workflowExecTimeout`). */
export type WorkflowBuilderRuntime = {
  expressionLang: WorkflowBuilderExpressionLang;
  /** ISO-8601 duration (e.g. PT1H). Empty = omit timeouts. */
  executionTimeout: string;
  /**
   * SW `workflowExecTimeout.interrupt`. Spec default is `false` (finish
   * current flow before terminate). When `true`, stop immediately.
   */
  interruptOnTimeout: boolean;
  /** SW `workflowExecTimeout.runBefore` — canvas step id. */
  runBeforeStepId?: string;
};

export type WorkflowBuilderAdvancedSettings = {
  errors: WorkflowBuilderWorkflowError[];
  constants: WorkflowBuilderConstant[];
  secrets: WorkflowBuilderSecret[];
  runtime: WorkflowBuilderRuntime;
};

export const DEFAULT_BUILDER_RUNTIME: WorkflowBuilderRuntime = {
  expressionLang: 'jq',
  executionTimeout: '',
  /** SW 0.8 spec default for workflowExecTimeout.interrupt. */
  interruptOnTimeout: false,
  runBeforeStepId: undefined,
};

export const DEFAULT_BUILDER_ADVANCED_SETTINGS: WorkflowBuilderAdvancedSettings =
  {
    errors: [],
    constants: [],
    secrets: [],
    runtime: DEFAULT_BUILDER_RUNTIME,
  };

/** Display format for a run-result output field. */
export const WORKFLOW_BUILDER_OUTPUT_FORMATS = [
  'text',
  'number',
  'link',
  'markdown',
] as const;

export type WorkflowBuilderOutputFormat =
  (typeof WORKFLOW_BUILDER_OUTPUT_FORMATS)[number];

/** One structured output shown on the Orchestrator run result page. */
export type WorkflowBuilderOutputField = {
  id: string;
  key: string;
  /** Expression that resolves the value (e.g. `.projectName`). */
  source: string;
  format: WorkflowBuilderOutputFormat;
};

/** Suggested follow-up workflow for the run result page. */
export type WorkflowBuilderNextWorkflow = {
  id: string;
  name: string;
};

/**
 * Output schema authoring state.
 * `enabled` is false until the user creates a schema; emit stays empty until then.
 */
export type WorkflowBuilderOutputSchema = {
  enabled: boolean;
  includeSummary: boolean;
  summaryMessage: string;
  includeNextWorkflows: boolean;
  /** Selected next workflows; order is priority (lower index = higher). */
  nextWorkflows: WorkflowBuilderNextWorkflow[];
  outputs: WorkflowBuilderOutputField[];
};

export const DEFAULT_OUTPUT_SUMMARY_MESSAGE = 'Workflow run completed';

export const DEFAULT_BUILDER_OUTPUT_SCHEMA: WorkflowBuilderOutputSchema = {
  enabled: false,
  includeSummary: false,
  summaryMessage: DEFAULT_OUTPUT_SUMMARY_MESSAGE,
  includeNextWorkflows: false,
  nextWorkflows: [],
  outputs: [],
};

/**
 * SW error `name` for an HTTP code.
 * Catch-all `.*` → `*` (SW 0.8: no `code` on that definition).
 */
export const workflowErrorNameForCode = (
  code: WorkflowBuilderHttpErrorCode,
): string => (code === '.*' ? '*' : `HTTP_${code}`);

/** True when the authored error is the SW catch-all (`*`). */
export const isCatchAllWorkflowErrorCode = (
  code: WorkflowBuilderHttpErrorCode,
): boolean => code === '.*';

/**
 * The four builder files for a session.
 * Output schema stays empty until the user creates one in the side panel.
 */
export type WorkflowBuilderFiles = {
  workflowYaml: string;
  templateYaml: string;
  inputSchemaJson: string;
  /** Empty string when output schema is not enabled. */
  outputSchemaJson: string;
};
