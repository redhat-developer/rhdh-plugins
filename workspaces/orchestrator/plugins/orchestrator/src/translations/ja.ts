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

import { createTranslationMessages } from '@backstage/core-plugin-api/alpha';

import { orchestratorTranslationRef } from './ref';

/**
 * Japanese translation for plugin.orchestrator.
 * @public
 */
const orchestratorTranslationJa = createTranslationMessages({
  ref: orchestratorTranslationRef,
  full: true,
  messages: {
    'alerts.duplicateWorkflowIds.learnMore': '詳細',
    'alerts.duplicateWorkflowIds.message':
      '同じ ID を持つ複数のワークフローが検出されました。各バージョンに必ず一意の ID を使用してください。',
    'aria.close': '閉じる',
    'builder.actions.editWorkflowFiles': 'Edit workflow files',
    'builder.advanced.addConstant': 'Add constant',
    'builder.advanced.addError': 'Add error',
    'builder.advanced.addSecret': 'Add secret',
    'builder.advanced.constantCardTitle': 'Constant {{index}}',
    'builder.advanced.constantName': 'Name',
    'builder.advanced.constantNameRequired': 'Constant name is required.',
    'builder.advanced.constants': 'Constants',
    'builder.advanced.constantsEmpty': 'No constants defined yet.',
    'builder.advanced.constantsHelper':
      'Fixed values available to expressions as $CONST.<name>.',
    'builder.advanced.constantValue': 'Value',
    'builder.advanced.constantValueHelper':
      'JSON value: "text", 42, true, {"k": "v"}, or ["a", "b"].',
    'builder.advanced.errorCardTitle': 'Error {{index}}',
    'builder.advanced.errorCodes.400': '400 Bad Request',
    'builder.advanced.errorCodes.401': '401 Unauthorized',
    'builder.advanced.errorCodes.403': '403 Forbidden',
    'builder.advanced.errorCodes.404': '404 Not Found',
    'builder.advanced.errorCodes.409': '409 Conflict',
    'builder.advanced.errorCodes.429': '429 Too Many Requests',
    'builder.advanced.errorCodes.500': '500 Internal Server Error',
    'builder.advanced.errorCodes.502': '502 Bad Gateway',
    'builder.advanced.errorCodes.503': '503 Service Unavailable',
    'builder.advanced.errorCodes.504': '504 Gateway Timeout',
    'builder.advanced.errorCodes.any': 'Any error (.*)',
    'builder.advanced.errorEnd': 'End workflow',
    'builder.advanced.errorGoTo': 'Go to step',
    'builder.advanced.errorGoToChoose': 'Choose a step',
    'builder.advanced.errorHelper': 'Pick the error this workflow handles.',
    'builder.advanced.errorLabel': 'Error',
    'builder.advanced.errors': 'Errors',
    'builder.advanced.errorsEmpty': 'No errors defined yet.',
    'builder.advanced.errorsHelper':
      'Pick the errors this workflow handles and what should happen. Steps can override the action in their Error Handling tab.',
    'builder.advanced.errorWhenOccurs': 'When this error occurs',
    'builder.advanced.errorWhenOccursHelper':
      'Applied to every step unless the step overrides it.',
    'builder.advanced.executionTimeout': 'Execution timeout',
    'builder.advanced.executionTimeoutHelper':
      'Maximum workflow run time, ISO 8601 duration (e.g. PT1H).',
    'builder.advanced.executionTimeoutPlaceholder': 'PT1H',
    'builder.advanced.expressionLang': 'Expression language',
    'builder.advanced.expressionLangHelper':
      'jq is the default and recommended language.',
    'builder.advanced.expressionLangJq': 'jq (default)',
    'builder.advanced.expressionLangJsonpath': 'jsonpath',
    'builder.advanced.interruptOnTimeout':
      'Stop the run immediately when the timeout is reached',
    'builder.advanced.remove': 'Remove',
    'builder.advanced.removeConstant': 'Remove constant {{index}}',
    'builder.advanced.removeError': 'Remove error {{index}}',
    'builder.advanced.removeSecret': 'Remove secret {{index}}',
    'builder.advanced.runBefore': 'Run this step before termination',
    'builder.advanced.runBeforeHelper':
      'Optional. Runs this step before the workflow is terminated by the timeout. Choose from the steps on the canvas.',
    'builder.advanced.runBeforeNone': 'None',
    'builder.advanced.runtime': 'Runtime',
    'builder.advanced.secretCardTitle': 'Secret {{index}}',
    'builder.advanced.secretName': 'Secret name',
    'builder.advanced.secretNameHelper':
      'Used in expressions as ${ $SECRETS.<name> }.',
    'builder.advanced.secretNameRequired': 'Secret name is required.',
    'builder.advanced.secrets': 'Secrets',
    'builder.advanced.secretsEmpty': 'No secrets referenced yet.',
    'builder.advanced.secretsHelper':
      'Secret names only. Values are set in the deployment secret, not in the workflow files.',
    'builder.canvas.addStep': 'Add step',
    'builder.canvas.needsSetup': 'Needs setup',
    'builder.canvas.otherwise': 'otherwise',
    'builder.canvas.whenTrue': 'when true',
    'builder.canvas.whenTrueStepName': 'When true',
    'builder.canvas.otherwiseStepName': 'Otherwise',
    'builder.canvas.branch1StepName': 'Branch 1',
    'builder.canvas.branch2StepName': 'Branch 2',
    'builder.canvas.branch1Name': 'branch1',
    'builder.canvas.branch2Name': 'branch2',
    'builder.canvas.branchNStepName': 'Branch {{count}}',
    'builder.canvas.branchNName': 'branch{{count}}',
    'builder.canvas.startBadge': 'Start',
    'builder.canvas.endBadge': 'End',
    'builder.canvas.startLabel': 'Start',
    'builder.canvas.stepLabel': 'Step {{count}}',
    'builder.canvas.types.callback': 'Callback',
    'builder.canvas.types.event': 'Event',
    'builder.canvas.types.foreach': 'For each',
    'builder.canvas.types.inject': 'Inject',
    'builder.canvas.types.operation': 'Operation',
    'builder.canvas.types.parallel': 'Parallel',
    'builder.canvas.types.sleep': 'Sleep',
    'builder.canvas.types.switch': 'Switch',
    'builder.catalog.searchPlaceholder': 'Search...',
    'builder.catalog.component': 'Catalog component',
    'builder.catalog.componentHelper':
      'Search and choose the component this workflow targets.',
    'builder.catalog.componentPlaceholder': 'Select an option',
    'builder.catalog.owner': 'Catalog owner',
    'builder.catalog.ownerHelper':
      'Search and choose a Catalog group or user responsible for this workflow.',
    'builder.catalog.ownerPlaceholder': 'Select an option',
    'builder.create.button': 'Create',
    'builder.create.importLocalFiles': 'Import Local Files',
    'builder.create.startFromScratch': 'Start from scratch',
    'builder.files.applyChanges': 'Apply changes',
    'builder.files.validationErrorTitle': '{{count}} validation error',
    'builder.files.validationErrorTitlePlural': '{{count}} validation errors',
    'builder.files.validation.invalidYaml': 'Invalid YAML',
    'builder.files.validation.invalidYamlReason': 'Invalid YAML: {{reason}}',
    'builder.files.validation.invalidYamlAtLine':
      'Invalid YAML: {{reason}} (line {{line}}{{column}})',
    'builder.files.validation.invalidJson': 'Invalid JSON',
    'builder.files.validation.invalidJsonReason': 'Invalid JSON: {{reason}}',
    'builder.files.validation.circularYaml':
      'Circular references are not supported in YAML (check anchors and aliases)',
    'builder.files.validation.rootMustBeYamlObject':
      'Root value must be a YAML object',
    'builder.files.validation.rootMustBeJsonObject':
      'Root value must be a JSON object',
    'builder.files.validation.inputSchemaMustBeObject':
      'Input schema type must be "object"',
    'builder.files.validation.unsupportedSpecVersion':
      'Unsupported specVersion "{{version}}" (expected {{expected}})',
    'builder.files.validation.statesArrayRequired':
      'Workflow must include a states array (use states: [] for empty)',
    'builder.files.validation.statesMustBeArray':
      'Workflow states must be an array',
    'builder.files.validation.stateMustBeObject':
      'Each workflow state must be an object',
    'builder.files.validation.stateNeedsName':
      'Each workflow state needs a name',
    'builder.files.validation.duplicateStateName':
      'Duplicate state name "{{name}}"',
    'builder.files.validation.unsupportedStateType':
      'Unsupported state type "{{type}}" on "{{name}}"',
    'builder.files.validation.endAndTransition':
      'State "{{name}}" cannot have both end and transition',
    'builder.files.validation.operationRequiresActions':
      'Operation state "{{name}}" requires actions',
    'builder.files.validation.foreachRequiresActions':
      'ForEach state "{{name}}" requires actions',
    'builder.files.validation.foreachRequiresInputCollection':
      'ForEach state "{{name}}" requires inputCollection',
    'builder.files.validation.injectRequiresData':
      'Inject state "{{name}}" requires a data object',
    'builder.files.validation.injectStringValuesOnly':
      'Inject state "{{name}}" only supports string values in the builder',
    'builder.files.validation.eventSwitchUnsupported':
      'Event-based switches are not supported by the builder ("{{name}}")',
    'builder.files.validation.switchRequiresDataConditions':
      'Switch state "{{name}}" requires dataConditions',
    'builder.files.validation.switchConditionNeedsTarget':
      'Switch state "{{name}}" requires a transition or end on each data condition',
    'builder.files.validation.switchDefaultNeedsTarget':
      'Switch state "{{name}}" defaultCondition requires a transition or end',
    'builder.files.validation.eventRequiresOnEvents':
      'Event state "{{name}}" requires onEvents',
    'builder.files.validation.eventMultipleOnEvents':
      'Event state "{{name}}" has multiple onEvents entries; the builder supports one',
    'builder.files.validation.eventNeedsSingleRef':
      'Event state "{{name}}" must reference exactly one event',
    'builder.files.validation.eventNeedsName':
      'Event state "{{name}}" requires an event name',
    'builder.files.validation.eventNotDefined':
      'Event "{{event}}" is not defined in events',
    'builder.files.validation.functionNotDefined':
      'State "{{name}}" uses function "{{function}}" which is not defined in functions',
    'builder.files.validation.parallelRequiresBranches':
      'Parallel state "{{name}}" requires branches',
    'builder.files.validation.parallelInvalidBranch':
      'Parallel state "{{name}}" has an invalid branch',
    'builder.files.validation.parallelBranchAtMostOneAction':
      'Parallel branch "{{branch}}" must have at most one action in the builder',
    'builder.files.validation.callbackRequiresAction':
      'Callback state "{{name}}" requires an action',
    'builder.files.validation.callbackRequiresEventRef':
      'Callback state "{{name}}" requires eventRef',
    'builder.files.validation.sleepRequiresDuration':
      'Sleep state "{{name}}" requires a duration',
    'builder.files.validation.onErrorsInvalidEntry':
      'State "{{name}}" has an invalid onErrors entry',
    'builder.files.validation.onErrorsUnsupportedError':
      'State "{{name}}" references an unsupported error "{{error}}"',
    'builder.files.validation.onErrorsNeedsTarget':
      'State "{{name}}" onErrors "{{error}}" requires end or transition',
    'builder.files.validation.unknownTargetTransition':
      'Unknown transition target "{{target}}" (from "{{state}}")',
    'builder.files.validation.unknownTargetOtherwise':
      'Unknown transition target "{{target}}" (otherwise of "{{state}}")',
    'builder.files.validation.unknownTargetCondition':
      'Unknown transition target "{{target}}" (condition of "{{state}}")',
    'builder.files.validation.unknownTargetOnErrors':
      'Unknown transition target "{{target}}" (onErrors of "{{state}}")',
    'builder.files.validation.startNotAState':
      'start "{{name}}" does not match a state name',
    'builder.files.copied': 'Copied',
    'builder.files.copy': 'Copy',
    'builder.files.dialogTitle': 'Edit workflow files',
    'builder.files.editFileAriaLabel': 'Edit {{fileName}}',
    'builder.files.download': 'Download',
    'builder.files.downloadZip': 'Download ZIP',
    'builder.files.inputSchema': 'Input schema',
    'builder.files.inputSchemaAlertTitle': 'Input schema',
    'builder.files.inputSchemaAlertDescription':
      "This JSON Schema defines the workflow's run-time questions. Apply changes to update the Questions tab. Edits in Questions are reflected here.",
    'builder.files.outputSchema': 'Output schema',
    'builder.files.outputSchemaAlertTitle': 'Output schema (optional)',
    'builder.files.outputSchemaAlertDescription':
      'Describe the data this workflow returns. The workflow can still be built and run without an output schema.',
    'builder.files.notReadyTitle': 'Not ready to download yet',
    'builder.files.notReadyAriaLabel': 'Not ready',
    'builder.files.notReadyMissingFunction':
      'Choose a function for each operation action, or create one. Go to the Actions tab on a step.',
    'builder.files.notReadyMissingComponent':
      'Catalog component (componentRef) is needed. Go to the Catalog tab.',
    'builder.files.notReadyWizardStepsCapped':
      'Wizard step count is capped at 100; extra steps are ignored.',
    'builder.files.readyWorkflow': 'Workflow YAML looks ready to apply.',
    'builder.files.readyTemplate': 'Template YAML looks ready to apply.',
    'builder.files.readyInputSchema': 'Input schema JSON looks ready to apply.',
    'builder.files.readyOutputSchema':
      'Output schema JSON looks ready to apply.',
    'builder.files.template': 'Catalog template',
    'builder.files.workflow': 'Workflow',
    'builder.functions.add': 'Add function',
    'builder.functions.addConfirm': 'Add',
    'builder.functions.addTitle': 'Add function',
    'builder.functions.cancel': 'Cancel',
    'builder.functions.columnActions': 'Actions',
    'builder.functions.columnName': 'Name',
    'builder.functions.columnOperation': 'Operation',
    'builder.functions.columnType': 'Type',
    'builder.functions.delete': 'Delete',
    'builder.functions.deleteConfirmTitle': 'Delete this function?',
    'builder.functions.deleteConfirmBody':
      'This removes "{{name}}" from the workflow. Steps that reference this function will need a new function chosen.',
    'builder.functions.description': 'Description',
    'builder.functions.edit': 'Edit',
    'builder.functions.editTitle': 'Edit function',
    'builder.functions.emptyDescription':
      "Functions are the APIs and operations this workflow can call. Add a function here, then choose it from a step's Actions tab.",
    'builder.functions.emptyTitle': 'No functions yet',
    'builder.functions.name': 'Function name',
    'builder.functions.nameHelper': 'Referenced by steps as functionRef',
    'builder.functions.nameDuplicate':
      'A function with this name already exists.',
    'builder.functions.nameRequired': 'Function name is required.',
    'builder.functions.noSearchMatch': 'No functions match your search.',
    'builder.functions.notSet': 'Not set',
    'builder.functions.operation': 'Operation',
    'builder.functions.operationPlaceholder':
      'e.g. hitl:request or https://api.example.com/v1/resource',
    'builder.functions.operationRequired': 'Operation is required.',
    'builder.functions.save': 'Save',
    'builder.functions.searchPlaceholder': 'Search functions',
    'builder.functions.type': 'Type',
    'builder.functions.typeCustom': 'Custom',
    'builder.functions.typeRest': 'REST',
    'builder.identity.description': 'Description',
    'builder.identity.descriptionHelper':
      'sw.yaml description + template description',
    'builder.identity.name': 'Name',
    'builder.identity.nameHelper': 'sw.yaml name + template title',
    'builder.identity.specVersion': 'Workflow specification version',
    'builder.identity.specVersionHelper':
      'CNCF Serverless Workflow specification version',
    'builder.identity.version': 'Version',
    'builder.identity.versionHelper': 'sw.yaml version (e.g. 1.0)',
    'builder.identity.workflowId': 'Workflow ID',
    'builder.identity.workflowIdHelper':
      'Unique id. Used in filenames and orchestrator:run workflowId',
    'builder.outputSchema.addOutput': 'Add output',
    'builder.outputSchema.create': 'Create output schema',
    'builder.outputSchema.description':
      'Describe how the Orchestrator run page displays workflow results and suggests follow-up workflows.',
    'builder.outputSchema.emptyDescription':
      'Describe how the Orchestrator run page displays workflow results and suggests follow-up workflows.',
    'builder.outputSchema.emptyTitle': 'No output schema yet',
    'builder.outputSchema.format': 'Format',
    'builder.outputSchema.formatHelperLink': 'Shown as a clickable link.',
    'builder.outputSchema.formatHelperMarkdown': 'Shown as formatted markdown.',
    'builder.outputSchema.formatHelperNumber':
      'Shown as a number on the results page.',
    'builder.outputSchema.formatHelperText':
      'Shown as plain text on the results page.',
    'builder.outputSchema.formatLink': 'Link',
    'builder.outputSchema.formatMarkdown': 'Markdown',
    'builder.outputSchema.formatNumber': 'Number',
    'builder.outputSchema.formatText': 'Text',
    'builder.outputSchema.includeNextWorkflows': 'Suggest next workflows',
    'builder.outputSchema.includeNextWorkflowsHelper':
      'Lets the workflow return a list of workflows to run next. The run page shows them as follow-up actions.',
    'builder.outputSchema.includeSummary': 'Include a summary message',
    'builder.outputSchema.includeSummaryHelper':
      'Adds a short message shown at the top of the run result.',
    'builder.outputSchema.key': 'Key',
    'builder.outputSchema.keyHelper':
      'Name of a value the workflow returns, for example projectName. It is shown as the row label on the results page.',
    'builder.outputSchema.keyPlaceholder': 'e.g. projectName',
    'builder.outputSchema.nextWorkflowsEmpty':
      'No other workflows are available to suggest yet.',
    'builder.outputSchema.nextWorkflowsTitle':
      'Workflows that can be suggested',
    'builder.outputSchema.outputCardTitle': 'Output {{index}}',
    'builder.outputSchema.outputs': 'Outputs',
    'builder.outputSchema.outputsEmpty': 'No output fields yet.',
    'builder.outputSchema.outputsHelper':
      'Values displayed on the run result page (such as a project name or repository link). Add a key for each value, choose its display format, and map its source. These fields are populated automatically by the workflow at the end of the run.',
    'builder.outputSchema.remove': 'Remove',
    'builder.outputSchema.removeOutput': 'Remove output {{index}}',
    'builder.outputSchema.source': 'Value expression',
    'builder.outputSchema.sourceHelper':
      'Workflow expression that returns this value at run time, for example .projectName or ${ .repository.url }.',
    'builder.outputSchema.sourcePlaceholder': 'e.g. .projectName',
    'builder.outputSchema.summaryMessage': 'Summary message',
    'builder.outputSchema.summaryMessageHelper':
      'Shown at the top of the results page when the workflow finishes.',
    'builder.outputSchema.summaryMessagePlaceholder': 'Workflow run completed',
    'builder.outputSchema.title': 'What the workflow returns',
    'builder.page.addDescriptionPlaceholder': 'Click to add description',
    'builder.page.defaultTitle': 'New workflow',
    'builder.questions.add': 'Add question',
    'builder.questions.addStep': 'Add step',
    'builder.questions.allowedCatalogKinds': 'Allowed catalog kinds',
    'builder.questions.allowedCatalogKindsHelper':
      'Optional: choose which catalog entity kinds the widget can select.',
    'builder.questions.allowMultiple': 'Allow multiple selections',
    'builder.questions.allowNewItems':
      'Allow new items not in the fetched list (ui:allowNewItems)',
    'builder.questions.answerType': 'Answer type',
    'builder.questions.answerTypeBoolean': 'Yes or no',
    'builder.questions.answerTypeCustom': 'Use a custom Scaffolder widget',
    'builder.questions.answerTypeDynamic': 'Dynamic section (no field)',
    'builder.questions.answerTypeDynamicHelper':
      'This entry renders no field. It runs before the form is shown and can set or update answers based on an API response.',
    'builder.questions.dynamicUpdateConfiguration':
      'Dynamic update configuration',
    'builder.questions.dynamicUpdateConfigurationHelper':
      'JSON object of widget options, for example a request URL and the expression that reads the response.',
    'builder.questions.answerTypeEntity': 'They pick a catalog entity',
    'builder.questions.answerTypeInteger': 'They enter a number',
    'builder.questions.answerTypeText': 'They type an answer',
    'builder.questions.catalogFilter': 'Catalog filter',
    'builder.questions.catalogFilterAll': 'All kinds',
    'builder.questions.catalogFilterHelper':
      'Optional: limit the picker to one catalog kind.',
    'builder.questions.catalogKind': 'Catalog kind',
    'builder.questions.catalogKindHelper':
      'Optional: the run form shows a picker of this catalog kind.',
    'builder.questions.close': 'Close questions',
    'builder.questions.closeConfirmBody':
      'Do you want to save your changes before closing?',
    'builder.questions.closeConfirmDiscard': 'Discard changes and close',
    'builder.questions.closeConfirmSave': 'Save changes and close',
    'builder.questions.closeConfirmTitle': 'Close questions?',
    'builder.questions.collapse': 'Collapse {{title}}',
    'builder.questions.collapseTooltip': 'Collapse question',
    'builder.questions.columnQuestion': 'Question',
    'builder.questions.columnRequired': 'Required',
    'builder.questions.columnStep': 'Step',
    'builder.questions.columnType': 'Type',
    'builder.questions.columnDynamic': 'Dynamic',
    'builder.questions.columnDynamicHelper':
      'Yes when the question loads options (or a dynamic section) at run time.',
    'builder.questions.defaultAnswer': 'Default answer',
    'builder.questions.defaultAnswerBoolean':
      'Default answer: checked (true) when this box is selected',
    'builder.questions.defaultAnswerHelper':
      'Optional: pre-filled on the run form',
    'builder.questions.defaultAnswerMultiHelper':
      'Optional: comma-separated pre-selected values (schema default array).',
    'builder.questions.defaultTitle': 'Question {{count}}',
    'builder.questions.delete': 'Remove {{title}}',
    'builder.questions.deleteTooltip': 'Remove question',
    'builder.questions.dialogTitle': 'Questions',
    'builder.questions.displayText': 'Display text (markdown)',
    'builder.questions.displayTextHelper':
      'ActiveText ui:text — markdown shown on the run form (supports $${{…}} templates).',
    'builder.questions.dropdownOptions': 'Dropdown options',
    'builder.questions.dropdownOptionsHelper':
      'Optional: comma-separated. Leave empty for a text field.',
    'builder.questions.edit': 'Edit questions',
    'builder.questions.emptyDescription':
      'Questions appear on the run form before the workflow starts. Add a question when someone needs to provide a name, size, or other value at run time.',
    'builder.questions.emptyStep': 'No questions in this step yet.',
    'builder.questions.emptyTitle': 'No questions yet',
    'builder.questions.expand': 'Expand {{title}}',
    'builder.questions.expandTooltip': 'Expand question',
    'builder.questions.fetchBody': 'Request body (JSON)',
    'builder.questions.fetchBodyHelper':
      'Required for most POST calls: fetch:body JSON object. Not used with GET. Supports $${{…}} templates in string values.',
    'builder.questions.fetchClearOnRetrigger':
      'Clear value before refetching (fetch:clearOnRetrigger)',
    'builder.questions.fetchErrorIgnoreUnready':
      'Ignore unready fetch errors (fetch:error:ignoreUnready)',
    'builder.questions.fetchErrorSilent':
      'Silent fetch errors (fetch:error:silent)',
    'builder.questions.fetchHeaders': 'Request headers (JSON)',
    'builder.questions.fetchHeadersHelper':
      'Optional: fetch:headers JSON object (GET or POST). Example: { "Authorization": "Bearer $${{identityApi.token}}" }',
    'builder.questions.fetchHeading': 'Fetch configuration',
    'builder.questions.fetchHint':
      'Optional run-form fetch settings (ui:props). Separate from canvas step Error Handling.',
    'builder.questions.fetchMethod': 'HTTP method',
    'builder.questions.fetchMethodHelper':
      'Optional: fetch:method (default GET).',
    'builder.questions.fetchResponseAutocomplete': 'Autocomplete selector',
    'builder.questions.fetchResponseAutocompleteHelper':
      'Optional: fetch:response:autocomplete — options list selector.',
    'builder.questions.fetchResponseDefault': 'Response default',
    'builder.questions.fetchResponseDefaultHelper':
      'Optional: fetch:response:default — static fallback when fetch fails or is empty.',
    'builder.questions.fetchResponseLabel': 'Response label selector',
    'builder.questions.fetchResponseLabelHelper':
      'Optional: fetch:response:label — ActiveDropdown labels (array selector).',
    'builder.questions.fetchResponseMandatory': 'Mandatory selections selector',
    'builder.questions.fetchResponseMandatoryHelper':
      'Optional: fetch:response:mandatory — locked ActiveMultiSelect values.',
    'builder.questions.fetchResponseValue': 'Response value selector',
    'builder.questions.fetchResponseValueHelper':
      'Optional: fetch:response:value — JSONata selector to extract the field value.',
    'builder.questions.fetchRetrigger': 'Retrigger fields',
    'builder.questions.fetchRetriggerHelper':
      'Optional: fetch:retrigger — comma-separated paths (e.g. current.otherField).',
    'builder.questions.fetchRetryBackoff': 'Fetch retry backoff',
    'builder.questions.fetchRetryBackoffHelper':
      'Optional: fetch:retry:backoff multiplier (e.g. 2 for exponential).',
    'builder.questions.fetchRetryDelay': 'Fetch retry delay (ms)',
    'builder.questions.fetchRetryDelayHelper':
      'Optional: fetch:retry:delay in milliseconds.',
    'builder.questions.fetchRetryMaxAttempts': 'Fetch retry max attempts',
    'builder.questions.fetchRetryStatusCodes': 'Fetch retry status codes',
    'builder.questions.fetchRetryStatusCodesHelper':
      'Optional: fetch:retry:statusCodes — comma-separated HTTP codes (e.g. 408, 429, 500). Empty retries any non-OK.',
    'builder.questions.fetchSkipInitialValue':
      'Skip applying the fetched value on first load (fetch:skipInitialValue)',
    'builder.questions.fetchUrl': 'Fetch URL',
    'builder.questions.fetchUrlHelper':
      'Optional: fetch:url — HTTP endpoint the widget calls (supports $${{…}} templates).',
    'builder.questions.helpText': 'Help text',
    'builder.questions.helpTextHelper':
      'Optional: ui:help text shown on the Scaffolder form.',
    'builder.questions.hidden':
      'ui:hidden: hide on the run form but keep Widget type (e.g. ActiveTextInput still fetches).',
    'builder.questions.hiddenWidget':
      'ui:widget hidden: use a plain hidden input instead of a visible/Active widget. For simple default-only values — not for Active* fetch widgets.',
    'builder.questions.maximum': 'Maximum',
    'builder.questions.minimum': 'Minimum',
    'builder.questions.moveDown': 'Move {{title}} down',
    'builder.questions.moveDownTooltip': 'Move question down',
    'builder.questions.moveUp': 'Move {{title}} up',
    'builder.questions.moveUpTooltip': 'Move question up',
    'builder.questions.noSearchMatch': 'No questions match your search.',
    'builder.questions.optional': 'Optional',
    'builder.questions.placeholder': 'Placeholder',
    'builder.questions.placeholderHelper':
      'Optional: placeholder shown before a value is selected.',
    'builder.questions.preview': 'Preview',
    'builder.questions.previewActiveTextEmpty':
      'Add Display text (markdown) to preview ActiveText content.',
    'builder.questions.previewBack': 'Back',
    'builder.questions.previewCanvasStepsNone': '(none)',
    'builder.questions.previewClose': 'Close preview',
    'builder.questions.previewCreate': 'Create',
    'builder.questions.previewCreateAction': 'orchestrator:run',
    'builder.questions.previewCreateHelperLead': 'Creating will call',
    'builder.questions.previewCreateHelperMid': 'with workflowId',
    'builder.questions.previewCreateStep': 'Create',
    'builder.questions.previewFieldRequired': '{{title}} is required',
    'builder.questions.previewInputs': 'Workflow inputs',
    'builder.questions.previewInputsEmpty':
      'No questions yet. Add them from the workflow panel or a step, then they will show here.',
    'builder.questions.previewNext': 'Next',
    'builder.questions.previewProgressLabel': 'Workflow setup progress',
    'builder.questions.previewReadyDetail':
      'This mirrors the Create page final step. In production RHDH, confirming runs the scaffolder task that triggers the Orchestrator workflow.',
    'builder.questions.previewReadyTitle': 'Ready to create',
    'builder.questions.previewRequiredLabel': 'Required',
    'builder.questions.previewReviewEmpty': 'No questions to review yet.',
    'builder.questions.previewReviewHeading': 'Review',
    'builder.questions.previewReviewStep': 'Review',
    'builder.questions.previewRunAgain': 'Run again',
    'builder.questions.previewRunStarted': 'Workflow run started',
    'builder.questions.previewRunStartedDetail':
      'Simulated success. In Create, users would land on the scaffolder task / Orchestrator run detail for {{name}}.',
    'builder.questions.previewRunStatus': 'Running (simulated)',
    'builder.questions.previewScaffolderStep': 'Scaffolder step',
    'builder.questions.previewSchemaUpdater':
      'SchemaUpdater has no run-form input — it patches the schema via fetch.',
    'builder.questions.previewSimulator': 'Simulator',
    'builder.questions.previewTagInfrastructure': 'infrastructure',
    'builder.questions.previewTagOrchestrator': 'orchestrator',
    'builder.questions.previewTagOwner': 'owner: {{owner}}',
    'builder.questions.previewTitle': 'Preview',
    'builder.questions.questionInStep': 'Question in step',
    'builder.questions.questionInStepHelper':
      'Choose which input step should show this question in the run wizard.',
    'builder.questions.questionLabel': 'Question',
    'builder.questions.readOnly':
      'Read-only: Show the value but prevent the person running the workflow from changing it.',
    'builder.questions.removeAutofocus': 'Remove autofocus for {{title}}',
    'builder.questions.removeAutofocusTooltip': 'Remove autofocus',
    'builder.questions.required':
      'Required: The person running the workflow must provide a value.',
    'builder.questions.requiredNo': 'No',
    'builder.questions.dynamicYes': 'Yes',
    'builder.questions.dynamicNo': 'No',
    'builder.questions.requiredShort': 'Required',
    'builder.questions.requiredYes': 'Yes',
    'builder.questions.save': 'Save',
    'builder.questions.searchPlaceholder': 'Search questions',
    'builder.questions.selectableValues': 'Selectable values',
    'builder.questions.selectableValuesHelper':
      'Optional: comma-separated values shown in the widget.',
    'builder.questions.setAutofocus': 'Set autofocus for {{title}}',
    'builder.questions.setAutofocusTooltip': 'Set as autofocus for this step',
    'builder.questions.stepLabel': 'Step {{count}}',
    'builder.questions.stepQuestionsHeading': '{{step}} questions ({{count}})',
    'builder.questions.stepsHeading': 'Steps',
    'builder.questions.typeLabelBoolean': 'Yes/No',
    'builder.questions.typeLabelCustom': 'Custom',
    'builder.questions.typeLabelDynamic': 'Dynamic section',
    'builder.questions.typeLabelEntity': 'Entity',
    'builder.questions.typeLabelInteger': 'Number',
    'builder.questions.typeLabelText': 'Text',
    'builder.questions.validateBody': 'Validate request body (JSON)',
    'builder.questions.validateBodyHelper':
      'Optional: validate:body JSON object for POST. Not used with GET.',
    'builder.questions.validateHeaders': 'Validate request headers (JSON)',
    'builder.questions.validateHeadersHelper':
      'Optional: validate:headers JSON object. Example: { "Authorization": "Bearer $${{identityApi.token}}" }',
    'builder.questions.validateHeading': 'Validate configuration',
    'builder.questions.validateHint':
      'Optional HTTP validation on submit / Next (ui:props validate:*). Supported for ActiveTextInput, ActiveDropdown, and ActiveMultiSelect.',
    'builder.questions.validateMethod': 'Validate HTTP method',
    'builder.questions.validateMethodHelper':
      'Optional: validate:method (default GET).',
    'builder.questions.validateRetrigger': 'Validate retrigger fields',
    'builder.questions.validateRetriggerHelper':
      'Optional: validate:retrigger — comma-separated paths that re-run validation when they change.',
    'builder.questions.validateUrl': 'Validate URL',
    'builder.questions.validateUrlHelper':
      'Optional: validate:url — endpoint called to validate this field (supports $${{…}} templates).',
    'builder.questions.widgetProperties': 'Widget properties',
    'builder.questions.widgetType': 'Widget type',
    'builder.questions.widgetTypeHelper':
      'Optional: ui:widget value — Orchestrator Active* widgets or Backstage pickers (e.g. ActiveMultiSelect, EntityPicker).',
    'builder.sidePanel.resize': 'Resize side panel',
    'builder.sidePanel.tabs.advanced': 'Advanced settings',
    'builder.sidePanel.tabs.catalog': 'Catalog',
    'builder.sidePanel.tabs.functions': 'Functions',
    'builder.sidePanel.tabs.identity': 'Identity',
    'builder.sidePanel.tabs.outputSchema': 'Output schema',
    'builder.sidePanel.tabs.questions': 'Questions',
    'builder.sidePanel.workflow': 'Workflow',
    'builder.step.actionN': 'Action {{count}}',
    'builder.step.actionName': 'Action name',
    'builder.step.actionsEmptyDescription':
      'An action is what this step runs. Add an action, then choose a function for it to call.',
    'builder.step.actionsEmptyTitle': 'No actions yet',
    'builder.step.actionsHeading': 'ACTIONS ({{count}})',
    'builder.step.actionsIntro':
      'Each action runs a function. Use sequential when order matters, parallel when they can run at the same time. Arguments can come from questions or fixed values. Responses can be stored for later steps.',
    'builder.step.addAction': 'Add action',
    'builder.step.addArgument': 'Add argument',
    'builder.step.addBranch': 'Add branch',
    'builder.step.addCondition': 'Add condition',
    'builder.step.addErrorHandler': 'Add error handler',
    'builder.step.addField': 'Add field',
    'builder.step.argumentsHeading': 'Arguments ({{count}})',
    'builder.step.branchesHeading': 'BRANCHES ({{count}})',
    'builder.step.branchesIntro':
      'Two branch steps are added on the canvas so you can see the split. Each branch runs its own function at the same time.',
    'builder.step.branchesEmptyTitle': 'No branches yet',
    'builder.step.branchesEmptyDescription':
      'Branches run at the same time. Add a branch and choose a function for that path.',
    'builder.step.branchFunctionHelper': 'Function this branch runs',
    'builder.step.branchN': 'Branch {{count}}',
    'builder.step.branchName': 'Branch name',
    'builder.step.callbackEventSourceHelper':
      'CloudEvent source for the event this step waits for after the action. Defaults to / when empty.',
    'builder.step.callbackEventTypeHelper':
      'CloudEvent type for the event this step waits for after the action. Defaults to the derived event name when empty.',
    'builder.step.callbackEventNameHint':
      'Resumes when event {{eventName}} is received.',
    'builder.step.callbackEventTimeout': 'Event timeout',
    'builder.step.callbackEventTimeoutHelper':
      'Optional. Maximum time to wait for the event.',
    'builder.step.callbackEventTimeoutPlaceholder': 'PT30S',
    'builder.step.callbackFunctionHelper':
      'The API or operation this step runs before waiting. Manage functions in the workflow Functions tab.',
    'builder.step.callbackIntro': 'Run a function, then wait for the event',
    'builder.step.catalogKind': 'Catalog kind',
    'builder.step.catalogKindHelper':
      'The run form shows a picker of this kind from the catalog.',
    'builder.step.conditionN': 'Condition {{count}}',
    'builder.step.conditionsHeading': 'Conditions',
    'builder.step.conditionsIntro':
      'Two next steps are added on the canvas so you can see both paths. Route to a different step when a run form field matches a value. Canvas edge labels come from each condition.',
    'builder.step.connectedNone': 'None',
    'builder.step.connectedTo': 'Connected to',
    'builder.step.connectedToHelper':
      'A line is drawn to this step on the canvas.',
    'builder.step.branchConnectedToHelper':
      'Canvas fan-out only: a line is drawn to this branch step. The workflow continues after all branches join via Next Step Link on this Parallel step (Serverless Workflow 0.8).',
    'builder.step.dataEmptyDescription':
      'Data fields are written into workflow data when this step runs. Add a field to set a value for later steps.',
    'builder.step.dataEmptyTitle': 'No fields yet',
    'builder.step.dataFieldFixedValue': 'Fixed value',
    'builder.step.dataFieldQuestionN': 'Question {{count}}',
    'builder.step.dataHeading': 'Data to set ({{count}})',
    'builder.step.description': 'Description',
    'builder.step.descriptionHelper':
      'Optional. Helps others understand this step.',
    'builder.step.errorEnd': 'End workflow',
    'builder.step.errorGoTo': 'Go to step',
    'builder.step.errorsEmptyDescription':
      'Error handlers decide what happens if this step fails. Add a handler to go to another step or end the workflow.',
    'builder.step.errorsEmptyTitle': 'No error handlers yet',
    'builder.step.errorsHeading': 'If this step fails ({{count}})',
    'builder.step.errorsIntro':
      'Choose which workflow error this handler catches, then whether the run moves to another step or ends.',
    'builder.step.errorType': 'Error type',
    'builder.step.eventFunctionHelper':
      'Optional. Run a function when the event arrives.',
    'builder.step.eventName': 'Event name',
    'builder.step.eventNameHelper':
      'The CloudEvent this step waits for. Steps that share a name wait for the same event.',
    'builder.step.eventNamePlaceholder': 'e.g. approval-completed',
    'builder.step.eventNameRequired': 'Event name is required.',
    'builder.step.eventNameShared':
      'Shared with other event steps — they wait for the same event.',
    'builder.step.eventSource': 'Event source',
    'builder.step.eventSourceHelper':
      'CloudEvent source for this consumed event. Defaults to / when empty.',
    'builder.step.eventSourcePlaceholder': '/',
    'builder.step.eventType': 'Event type',
    'builder.step.eventTypeHelper':
      'CloudEvent type for this consumed event. Defaults to the event name when empty.',
    'builder.step.eventTypePlaceholder': 'e.g. com.example.approval.completed',
    'builder.step.expression': 'Expression',
    'builder.step.expressionHelper':
      'Use a run form field when you can. Custom is for values earlier steps already set.',
    'builder.step.expressionPlaceholder': 'e.g. approved is true',
    'builder.step.foreachActionsEmpty':
      'Add at least one action to run for each item.',
    'builder.step.foreachActionsHeading': 'Actions for each item',
    'builder.step.foreachActionsHeadingCount':
      'Actions for each item ({{count}})',
    'builder.step.foreachCollection': 'Collection',
    'builder.step.foreachCollectionHelper':
      'Expression that returns the list to iterate over.',
    'builder.step.foreachCollectionPlaceholder': '${ .items }',
    'builder.step.foreachIntro': 'Repeat these actions for each item',
    'builder.step.foreachMode': 'Run',
    'builder.step.foreachModeHelper':
      'Run the actions one at a time or in parallel.',
    'builder.step.foreachModeParallel': 'In parallel',
    'builder.step.foreachModeSequential': 'One at a time',
    'builder.step.function': 'Function',
    'builder.step.functionHelper':
      'The API or operation this action runs. Manage functions in the workflow Functions tab.',
    'builder.step.goTo': 'Go to',
    'builder.step.handlerN': 'Handler {{count}}',
    'builder.step.howTheyAnswer': 'How they answer',
    'builder.step.isFirst': 'This is the first step',
    'builder.step.isFirstHelper':
      'Only one step can start the workflow. The Start chip on the canvas stays in sync.',
    'builder.step.isLast': 'This is the last step',
    'builder.step.isLastHelper':
      'A workflow can finish at more than one step. The End chip on the canvas stays in sync.',
    'builder.step.literalValue': 'Value to always use',
    'builder.step.literalValueHelper':
      'This exact text is used on every run. It does not appear on the run form.',
    'builder.step.literalValuePlaceholder': 'e.g. production',
    'builder.step.minBranches': 'Minimum branches',
    'builder.step.minBranchesHelper':
      'How many branches must finish before this step continues.',
    'builder.step.name': 'Step name',
    'builder.step.nameHelper':
      'Shown on the canvas and used as the step identifier',
    'builder.step.nameRequired': 'Step name is required.',
    'builder.step.needsActionBanner':
      'Add an action that uses a function. Go to the Actions tab.',
    'builder.step.needsBranchBanner':
      'Add at least one branch with a function to run. Go to the Branches tab.',
    'builder.step.needsCallbackFunctionBanner':
      'Choose the function this step runs before waiting. Go to the Callback tab.',
    'builder.step.needsConditionBanner':
      'Add a condition that routes to another step. Go to the Conditions tab.',
    'builder.step.needsDataFieldBanner':
      'Add at least one data field for this step to set. Go to the Data tab.',
    'builder.step.needsEventNameBanner':
      'Name the event this step waits for. Go to the Event tab.',
    'builder.step.needsForeachActionBanner':
      'Add at least one action to run for each item. Go to the Repeat tab.',
    'builder.step.needsForeachCollectionBanner':
      'Set the collection this step repeats over. Go to the Repeat tab.',
    'builder.step.needsFunctionBanner':
      'This step needs a function, a named API or operation it can call. Go to the Actions tab.',
    'builder.step.needsSleepDurationBanner':
      'Set how long this step should wait. Go to the Wait tab.',
    'builder.step.needsStepNameBanner': 'Give this step a name.',
    'builder.step.nextNone': 'None. This is the last step',
    'builder.step.nextStep': 'Next step',
    'builder.step.nextStepHelper':
      'A line is drawn to this step on the canvas.',
    'builder.step.noFunctionsHintAfter': 'to use it in a step.',
    'builder.step.noFunctionsHintBefore': 'Create one in the',
    'builder.step.noFunctionsHintLink': 'Functions tab',
    'builder.step.noFunctionsHintTitle': 'No functions created yet.',
    'builder.step.selectQuestion': 'Select question',
    'builder.step.noQuestionsHintTitle': 'No questions created yet.',
    'builder.step.noQuestionsHintBefore': 'Create one in the',
    'builder.step.noQuestionsHintLink': 'Questions tab',
    'builder.step.noQuestionsHintAfter': 'to use it in a step.',
    'builder.step.questionRequired': 'Select a question.',
    'builder.step.questionNotFound':
      'This question is not in the Questions tab. Pick one from the list.',
    'builder.step.literalValueRequired': 'Value required.',
    'builder.step.otherwiseConnectedTo': 'Otherwise connected to',
    'builder.step.otherwiseHelper':
      'Used when no condition matches. A line is drawn to this step.',
    'builder.step.question': 'Question',
    'builder.step.questionDefault': 'What should we use?',
    'builder.step.remove': 'Remove',
    'builder.step.removeAction': 'Remove action {{count}}',
    'builder.step.removeArgument': 'Remove argument {{count}}',
    'builder.step.removeBranch': 'Remove branch {{count}}',
    'builder.step.removeCondition': 'Remove condition {{count}}',
    'builder.step.removeDataField': 'Remove field {{count}}',
    'builder.step.removeErrorHandler': 'Remove handler {{count}}',
    'builder.step.saveResponseAs': 'Save response as',
    'builder.step.saveResponseAsHelper':
      'Optional: store the function response, or a response field, for later steps.',
    'builder.step.saveResponseAsPlaceholder': 'vmResult or vmResult.id',
    'builder.step.selectFunction': 'Select function',
    'builder.step.sleepDuration': 'Duration',
    'builder.step.sleepDurationHelper': 'ISO 8601 duration, for example PT5S.',
    'builder.step.sleepDurationPlaceholder': 'PT5S',
    'builder.step.sleepIntro': 'Pause the workflow',
    'builder.step.sleepRuntimeWarning':
      'Sleep is not implemented by the current runtime. Confirm support before publishing a workflow that uses it.',
    'builder.step.tabs.actions': 'Actions ({{count}})',
    'builder.step.tabs.branches': 'Branches ({{count}})',
    'builder.step.tabs.branchesEmpty': 'Branches',
    'builder.step.tabs.callback': 'Callback',
    'builder.step.tabs.conditions': 'Conditions ({{count}})',
    'builder.step.tabs.data': 'Data',
    'builder.step.tabs.details': 'Details',
    'builder.step.tabs.errors': 'Error Handling ({{count}})',
    'builder.step.tabs.event': 'Event',
    'builder.step.tabs.next': 'Next Step Link',
    'builder.step.tabs.repeat': 'Repeat',
    'builder.step.tabs.wait': 'Wait',
    'builder.step.title': 'Step',
    'builder.step.deleteStep': 'Delete step',
    'builder.step.deleteConfirmTitle': 'Delete step?',
    'builder.step.deleteConfirmBody':
      '"{{name}}" is removed from the canvas, along with its links to other steps. This can’t be undone.',
    'builder.step.deleteConfirmCancel': 'Cancel',
    'builder.step.deleteConfirmDelete': 'Delete',
    'builder.step.typeOptionDesc.callback':
      'Run an action, then wait for an event before the workflow continues.',
    'builder.step.typeOptionDesc.event':
      'Wait for an external event before the workflow continues.',
    'builder.step.typeOptionDesc.foreach':
      'Repeat the same actions for every item in a collection.',
    'builder.step.typeOptionDesc.inject':
      'Add or update workflow data without calling an external function.',
    'builder.step.typeOptionDesc.operation':
      'Invoke a function or API, then continue to the next step.',
    'builder.step.typeOptionDesc.parallel':
      'Run multiple branches concurrently, then join before continuing.',
    'builder.step.typeOptionDesc.sleep':
      'Pause the workflow for a fixed duration.',
    'builder.step.typeOptionDesc.switch':
      'Evaluate conditions and route the workflow to different branches.',
    'builder.step.types.callback': 'Callback',
    'builder.step.types.event': 'Event',
    'builder.step.types.foreach': 'For each',
    'builder.step.types.inject': 'Inject',
    'builder.step.types.operation': 'Operation',
    'builder.step.types.parallel': 'Parallel',
    'builder.step.types.sleep': 'Sleep',
    'builder.step.types.switch': 'Switch',
    'builder.step.valueSource.entity': 'They pick a catalog entity',
    'builder.step.valueSource.literal': "Don't ask, always use this",
    'builder.step.valueSource.text': 'They type an answer',
    'builder.step.waitAll': 'All branches finish',
    'builder.step.waitAtLeast': 'At least some branches finish',
    'builder.step.waitForEvent': 'WAIT FOR AN EVENT',
    'builder.step.waitUntil': 'Wait until',
    'builder.step.waitUntilHelper': 'When this step should continue',
    'builder.step.whatItDoes': 'What this step does',
    'builder.step.whatThisIs': 'What this is',
    'builder.step.whatThisIsHelper':
      'The name this step stores or sends, like namespace or cluster.',
    'builder.step.whatThisIsPlaceholder': 'e.g. namespace',
    'builder.step.when': 'When',
    'builder.step.whenCustom': 'Custom value already in the workflow',
    'builder.step.whenRunParameter': 'Run form field',
    'builder.step.whenThisHappens': 'When this happens',
    'builder.unsavedChanges.confirm':
      'Close the builder and discard your changes?',
    'builder.unsavedChanges.discard': 'Close and discard changes',
    'builder.unsavedChanges.exportZip': 'Export ZIP',
    'builder.unsavedChanges.keepEditing': 'Keep editing',
    'builder.unsavedChanges.title': 'Close workflow builder?',
    'builder.unsavedChanges.warning':
      'Your unsaved changes will be lost if you close the builder.',
    'common.back': '戻る',
    'common.cancel': 'キャンセル',
    'common.close': '閉じる',
    'common.details': '詳細',
    'common.execute': '実行',
    'common.goBack': '戻る',
    'common.requiredField': 'Please fill in this field.',
    'common.links': 'リンク',
    'common.next': '次へ',
    'common.review': 'レビュー',
    'common.run': '実行',
    'common.unavailable': '---',
    'common.values': '値',
    'duration.aDay': '1 日',
    'duration.aFewSeconds': '数秒',
    'duration.aMinute': '1 分',
    'duration.aMonth': '1 カ月',
    'duration.aSecond': '1 秒',
    'duration.aYear': '1 年',
    'duration.anHour': '1 時間',
    'duration.days': '{{count}} 日',
    'duration.hours': '{{count}} 時間',
    'duration.minutes': '{{count}} 分',
    'duration.months': '{{count}} カ月',
    'duration.seconds': '{{count}} 秒',
    'duration.years': '{{count}} 年',
    'emptyState.illustrationAlt':
      'ワークフローまたは実行結果のイラストはありません',
    'emptyState.runs.description':
      'ワークフローの実行結果は、ワークフローが実行されるとここに表示されます。',
    'emptyState.runs.runWorkflow': 'ワークフローを実行する',
    'emptyState.runs.title': 'まだ実行されていません',
    'emptyState.workflows.description':
      '開始するには、新しいワークフローを追加します。',
    'emptyState.workflows.title': 'ワークフローはまだ追加されていません',
    'emptyState.workflows.viewDocumentation': 'ドキュメントの表示',
    'formDecorator.error':
      'フォームデコレーターはコンテキストデータを提供する必要があります。',
    'messages.additionalDetailsAboutThisErrorAreNotAvailable':
      'このエラーに関する追加情報はありません',
    'messages.missingJsonSchema.message':
      'このワークフローには、入力検証用に定義された JSON スキーマがありません。ワークフローの実行は可能ですが、入力の検証は限定的になります。',
    'messages.missingJsonSchema.title':
      '入力フォームの JSON スキーマがありません',
    'messages.noDataAvailable': '利用可能なデータはありません',
    'messages.noInputSchemaWorkflow':
      'このワークフローには入力スキーマが定義されていません。',
    'messages.noVariablesFound': 'この実行の変数が見つかりません。',
    'messages.workflowInstanceNoInputs':
      'このワークフローインスタンスには入力がありません',
    'page.tabs.allRuns': 'すべての実行',
    'page.tabs.workflowDetails': 'ワークフロー詳細',
    'page.tabs.workflowRuns': 'ワークフロー実行',
    'page.tabs.workflows': 'ワークフロー',
    'page.title': 'ワークフローオーケストレーター',
    'permissions.accessDenied': 'アクセス拒否',
    'permissions.accessDeniedDescription':
      'このワークフローの実行結果を表示する権限がありません。',
    'permissions.contactAdmin':
      '管理者に連絡して必要な権限を要求してください。',
    'permissions.missingOwnership':
      'このワークフロー実行には、所有者情報が記録されていません。',
    'permissions.notYourRun':
      'このワークフロー実行は、別のユーザーによって開始されました。',
    'permissions.requiredPermission': '必要な権限',
    'reviewStep.hiddenFieldsNote':
      'このページでは一部のパラメーターが非表示になっています。',
    'reviewStep.showHiddenParameters': '非表示のパラメーターの表示',
    'run.abort.button': '中止',
    'run.abort.completed.message':
      '実行はすでに完了しているため、中止することはできません。',
    'run.abort.completed.title': '実行完了',
    'run.abort.title': 'ワークフローの実行を中止しますか?',
    'run.abort.warning':
      '中止すると、進行中および保留中のすべてのステップが直ちに停止されます。進行中の作業がすべて失われます。',
    'run.inputs': '入力',
    'run.logs.noLogsAvailable':
      'このワークフロー実行に関するログは利用できません。',
    'run.logs.title': '{{processName}} ワークフローログ',
    'run.logs.viewLogs': 'ログの表示',
    'run.messages.eventTriggered':
      'このワークフローをトリガーするイベントが送信されました。実行が開始すると表示されます。',
    'run.pageTitle': '{{processName}} の実行',
    'run.results': '結果',
    'run.retrigger': '再トリガー',
    'run.status.aborted': '実行は {{time}} 前に中止されました。',
    'run.status.abortedWithoutTime': '実行が中断されました。',
    'run.status.completed': '実行完了',
    'run.status.completedAt': '実行は {{time}} に完了しました',
    'run.status.completedWithMessage':
      '実行は {{time}} メッセージを伴って完了しました',
    'run.status.failed': '実行は {{time}} に失敗しました',
    'run.status.failedAt': '実行は {{time}} に失敗しました',
    'run.status.noAdditionalInfo':
      'このワークフローにはステータスに関する追加情報はありません。',
    'run.status.resultsWillBeDisplayedHereOnceTheRunIsComplete':
      '実行が完了すると、結果がここに表示されます。',
    'run.status.running': 'ワークフローは実行中です。{{time}} に開始しました',
    'run.status.runningWaitingAtNode':
      'ワークフローは実行中です - ノード {{node}} で {{formattedTime}} から待機しています',
    'run.status.workflowIsRunning':
      'ワークフローは実行中です。{{time}} に開始しました',
    'run.suggestedNextWorkflow': '推奨される次のワークフロー',
    'run.suggestedNextWorkflows': '推奨される次のワークフロー',
    'run.title': 'ワークフローの実行',
    'run.variables': '実行変数',
    'run.viewVariables': '変数の表示',
    'stepperObjectField.error':
      'ステッパーオブジェクトフィールドは、プロパティーを含まないスキーマではサポートされていません',
    'table.actions.run': '実行',
    'table.actions.runAsEvent': 'イベントとして実行',
    'table.actions.viewInputSchema': '入力スキーマの表示',
    'table.actions.viewRuns': '実行の表示',
    'table.actions.viewRunVariables': '実行変数を表示する',
    'table.filters.started': '開始済み',
    'table.filters.entity': 'エンティティー',
    'table.filters.runBy': '実行者',
    'table.filters.startedOptions.last7days': '過去 7 日間',
    'table.filters.startedOptions.thisMonth': '今月',
    'table.filters.startedOptions.today': '今日',
    'table.filters.startedOptions.yesterday': '昨日',
    'table.filters.status': 'ステータス',
    'table.filters.placeholder': 'フィルター',
    'table.filters.clearAll': 'すべてクリア',
    'table.headers.description': '説明',
    'table.headers.duration': '期間',
    'table.headers.lastRun': '最終実行',
    'table.headers.lastRunStatus': '最終実行のステータス',
    'table.headers.runsLastMonth': '実行数 (先月)',
    'table.headers.successRatio': '成功率',
    'table.headers.name': '名前',
    'table.headers.runStatus': '実行ステータス',
    'table.headers.started': '開始済み',
    'table.headers.status': 'ステータス',
    'table.headers.version': 'バージョン',
    'table.headers.entity': 'エンティティー',
    'table.headers.runBy': '実行者',
    'table.headers.workflowName': 'ワークフロー名',
    'table.headers.workflowStatus': 'ワークフローステータス',
    'table.status.aborted': '中止',
    'table.status.active': 'アクティブ',
    'table.status.completed': '完了済み',
    'table.status.failed': '失敗',
    'table.status.pending': '保留中',
    'table.status.running': '実行中',
    'table.title.allRuns': 'すべての実行 ({{count}})',
    'table.title.allWorkflowRuns': 'ワークフロー実行 ({{count}})',
    'table.title.workflows': 'ワークフロー ({{count}})',
    'tooltips.aborted': '中止',
    'tooltips.active': 'アクティブ',
    'tooltips.completed': '完了済み',
    'tooltips.pending': '保留中',
    'tooltips.suspended': '一時停止中',
    'tooltips.userNotAuthorizedAbort':
      'ユーザーにワークフローの中止権限がありません',
    'tooltips.userNotAuthorizedExecute':
      'ユーザーにワークフローの実行権限がありません',
    'tooltips.workflowDown': 'ワークフローは現在停止しているかエラー状態です',
    'workflow.buttons.entireWorkflow': 'ワークフロー全体',
    'workflow.buttons.fromFailurePoint': '失敗箇所から',
    'workflow.buttons.run': '実行',
    'workflow.buttons.runAgain': '再実行',
    'workflow.buttons.runAsEvent': 'イベントとして実行',
    'workflow.buttons.runFailedAgain': '実行が再び失敗しました',
    'workflow.buttons.runWorkflow': 'ワークフローの実行',
    'workflow.buttons.running': '実行中...',
    'workflow.definition': 'ワークフロー定義',
    'workflow.inputSchema': '入力スキーマ',
    'workflow.inputSchemaDescription':
      'このワークフローに必要なデータフィールドと検証ルールを定義します。',
    'workflow.successRatio': '成功率',
    'workflow.successRatioDescription':
      'このワークフローにおける、完了した実行数と失敗した実行数の割合。',
    'workflow.runSuccess': '実行成功',
    'workflow.ofTotal': '{{totalCount}} 件中',
    'workflow.statsSuccess': '成功',
    'workflow.statsFailed': '失敗',
    'workflow.details': '詳細',
    'workflow.errors.abortFailed':
      '中止に失敗しました: すでに実行が完了しています。',
    'workflow.errors.abortFailedWithReason': '中止に失敗しました: {{reason}}',
    'workflow.errors.failedToLoadDetails':
      'ワークフロー ID: {{id}} の詳細の読み込みに失敗しました',
    'workflow.errors.retriggerFailed': '再トリガーに失敗しました: {{reason}}',
    'workflow.fields.description': '説明',
    'workflow.fields.duration': '期間',
    'workflow.fields.averageDuration': '平均期間',
    'workflow.fields.entity': 'エンティティー',
    'workflow.fields.runStatus': '実行ステータス',
    'workflow.fields.started': '開始済み',
    'workflow.fields.runBy': '実行者',
    'workflow.fields.version': 'バージョン',
    'workflow.fields.workflow': 'ワークフロー',
    'workflow.fields.workflowId': '実行 ID',
    'workflow.fields.workflowIdCopy': '実行 ID をコピーする',
    'workflow.fields.workflowIdCopied':
      '実行 ID がクリップボードにコピーされました',
    'workflow.fields.workflowStatus': 'ワークフローステータス',
    'workflow.messages.areYouSureYouWantToRunThisWorkflow':
      'このワークフローを実行してもよろしいですか?',
    'workflow.messages.userNotAuthorizedExecute':
      'ユーザーにワークフローの実行権限がありません。',
    'workflow.messages.workflowDown':
      'ワークフローは現在停止しているかエラー状態です。今実行すると、失敗や予期しない結果が生じる可能性があります。',
    'workflow.progress': 'ワークフロー進捗',
    'workflow.status.available': '利用可能',
    'workflow.status.unavailable': '利用不可',
    'workflow.unavailable.title': '利用できないワークフロー',
    'workflow.unavailable.runTooltip': '利用できないワークフロー',
    'workflow.unavailable.requestFailed':
      '{{url}} への HTTP GET リクエストが失敗しました。',
    'workflow.unavailable.statusCodeLine': 'ステータスコード: {{statusCode}}',
    'workflow.unavailable.statusTextLine': 'ステータステキスト: {{reason}}',
    'samlSso.title': 'GitHub SAML SSO セッションの有効期限が切れました',
    'samlSso.reauthorizeButton': 'SSO を再認可する',
    'samlSso.body':
      'GitHub SAML SSO セッションの有効期限が切れました。組織のリソースにアクセスするには、アクティブな SAML セッションが必要です。',
    'samlSso.reauthorizeHint':
      '組織のアイデンティティプロバイダーで再認証を行うには、「SSO を再認可する」をクリックします。',
    'samlSso.fallbackHint':
      'SAML セッションを再確立するには、設定 > 認証プロバイダーから一度サインアウトし、再度サインインしてください。',
  },
});

export default orchestratorTranslationJa;
