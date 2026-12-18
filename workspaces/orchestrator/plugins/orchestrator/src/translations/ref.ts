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

import { createTranslationRef } from '@backstage/core-plugin-api/alpha';

// CRITICAL: Export messages separately for testing
export const orchestratorMessages = {
  page: {
    title: 'Workflow Orchestrator',
    tabs: {
      workflows: 'Workflows',
      allRuns: 'All runs',
      workflowDetails: 'Workflow details',
      workflowRuns: 'Workflow runs',
    },
  },
  table: {
    title: {
      workflows: 'Workflows ({{count}})',
      allRuns: 'All runs ({{count}})',
      allWorkflowRuns: 'Workflow runs ({{count}})',
    },
    headers: {
      name: 'Name',
      runStatus: 'Run Status',
      started: 'Started',
      status: 'Status',
      workflowStatus: 'Workflow Status',
      duration: 'Duration',
      description: 'Description',
      lastRun: 'Last run',
      lastRunStatus: 'Last run status',
      runsLastMonth: 'Runs (last month)',
      successRatio: 'Success ratio',
      workflowName: 'Workflow name',
      version: 'Version',
      entity: 'Entity',
      runBy: 'Run by',
    },
    actions: {
      run: 'Run',
      runAsEvent: 'Run as Event',
      viewRuns: 'View runs',
      viewInputSchema: 'View input schema',
      viewRunVariables: 'View run variables',
    },
    status: {
      running: 'Running',
      failed: 'Failed',
      completed: 'Completed',
      aborted: 'Aborted',
      pending: 'Pending',
      active: 'Active',
    },
    filters: {
      status: 'Status',
      started: 'Started',
      entity: 'Entity',
      runBy: 'Run by',
      placeholder: 'Filter',
      clearAll: 'Clear all',
      startedOptions: {
        today: 'Today',
        yesterday: 'Yesterday',
        last7days: 'Last 7 days',
        thisMonth: 'This month',
      },
    },
  },
  workflow: {
    details: 'Details',
    definition: 'Workflow definition',
    inputSchema: 'Input schema',
    inputSchemaDescription:
      'Defines required data fields and validation for this workflow.',
    successRatio: 'Success ratio',
    successRatioDescription:
      'Share of completed runs versus failed runs for this workflow.',
    runSuccess: 'Run success',
    ofTotal: 'of {{totalCount}}',
    statsSuccess: 'Success',
    statsFailed: 'Failed',
    progress: 'Workflow progress',
    status: {
      available: 'Available',
      unavailable: 'Unavailable',
    },
    unavailable: {
      title: 'Unavailable workflow',
      runTooltip: 'Unavailable workflow',
      requestFailed: 'HTTP GET request to {{url}} failed.',
      statusCodeLine: 'Status Code: {{statusCode}}',
      statusTextLine: 'Status Text: {{reason}}',
    },
    fields: {
      entity: 'Entity',
      workflow: 'Workflow',
      workflowStatus: 'Workflow Status',
      runStatus: 'Run status',
      duration: 'Duration',
      averageDuration: 'Average duration',
      description: 'Description',
      started: 'Started',
      runBy: 'Run by',
      workflowId: 'Run ID',
      workflowIdCopy: 'Copy Run ID',
      workflowIdCopied: 'Run ID copied to clipboard',
      version: 'Version',
    },
    errors: {
      retriggerFailed: 'Retrigger failed: {{reason}}',
      abortFailed: 'Abort failed: Run has already been completed.',
      abortFailedWithReason: 'Abort failed: {{reason}}',
      failedToLoadDetails: 'Failed to load details for the workflow ID: {{id}}',
    },
    messages: {
      areYouSureYouWantToRunThisWorkflow:
        'Are you sure you want to run this workflow?',
      userNotAuthorizedExecute: 'User not authorized to execute workflow.',
      workflowDown:
        'The workflow is currently down or in an error state. Running it now may fail or produce unexpected results.',
    },
    buttons: {
      run: 'Run',
      runAsEvent: 'Run as Event',
      runWorkflow: 'Run workflow',
      runAgain: 'Run again',
      running: 'Running...',
      entireWorkflow: 'Entire workflow',
      fromFailurePoint: 'From failure point',
      runFailedAgain: 'Run failed again',
    },
  },
  run: {
    title: 'Run workflow',
    pageTitle: '{{processName}} run',
    variables: 'Run Variables',
    inputs: 'Inputs',
    results: 'Results',
    logs: {
      viewLogs: 'View logs',
      title: '{{processName}} workflow logs',
      noLogsAvailable: 'No logs available for this workflow run.',
    },
    abort: {
      title: 'Abort workflow run?',
      button: 'Abort',
      warning:
        'Aborting will stop all in-progress and pending steps immediately. Any work in progress will be lost.',
      completed: {
        title: 'Run completed',
        message:
          'It is not possible to abort the run as it has already been completed.',
      },
    },
    status: {
      completed: 'Run completed',
      failed: 'Run has failed at {{time}}',
      aborted: 'Run was aborted {{time}} ago.',
      abortedWithoutTime: 'Run was aborted.',
      completedWithMessage: 'Run completed at {{time}} with message',
      failedAt: 'Run has failed at {{time}}',
      completedAt: 'Run completed at {{time}}',
      running: 'Workflow is running. Started at {{time}}',
      runningWaitingAtNode:
        'Workflow is running - waiting at node {{node}} since {{formattedTime}}',
      workflowIsRunning: 'Workflow is running. Started at {{time}}',
      noAdditionalInfo:
        'The workflow provided no additional info about the status.',
      resultsWillBeDisplayedHereOnceTheRunIsComplete:
        'Results will be displayed here once the run is complete.',
    },
    messages: {
      eventTriggered:
        'An event was sent to trigger this workflow. It will appear once the run starts.',
    },
    retrigger: 'Retrigger',
    viewVariables: 'View variables',
    suggestedNextWorkflow: 'Suggested next workflow',
    suggestedNextWorkflows: 'Suggested next workflows',
  },
  tooltips: {
    completed: 'Completed',
    active: 'Active',
    aborted: 'Aborted',
    suspended: 'Suspended',
    pending: 'Pending',
    workflowDown: 'Workflow is currently down or in an error state',
    userNotAuthorizedAbort: 'user not authorized to abort workflow',
    userNotAuthorizedExecute: 'user not authorized to execute workflow',
  },
  messages: {
    noDataAvailable: 'No data available',
    noVariablesFound: 'No variables found for this run.',
    noInputSchemaWorkflow: 'No input schema is defined for this workflow.',
    workflowInstanceNoInputs: 'The workflow instance has no inputs',
    missingJsonSchema: {
      title: 'Missing JSON Schema for Input Form',
      message:
        'This workflow does not have a JSON schema defined for input validation. You can still execute the workflow, but input validation will be limited.',
    },
    additionalDetailsAboutThisErrorAreNotAvailable:
      'Additional details about this error are not available',
  },
  reviewStep: {
    hiddenFieldsNote: 'Some parameters are hidden on this page.',
    showHiddenParameters: 'Show hidden parameters',
  },
  common: {
    close: 'Close',
    cancel: 'Cancel',
    execute: 'Execute',
    details: 'Details',
    links: 'Links',
    values: 'Values',
    back: 'Back',
    run: 'Run',
    next: 'Next',
    review: 'Review',
    unavailable: '---',
    goBack: 'Go back',
    requiredField: 'Please fill in this field.',
  },
  permissions: {
    accessDenied: 'Access Denied',
    accessDeniedDescription:
      'You do not have permission to view this workflow run.',
    requiredPermission: 'Required permission',
    contactAdmin:
      'Please contact your administrator to request the necessary permissions.',
    missingOwnership:
      'This workflow run does not have ownership information recorded.',
    notYourRun: 'This workflow run was initiated by another user.',
  },
  duration: {
    aFewSeconds: 'a few seconds',
    aSecond: 'a second',
    seconds: '{{count}} seconds',
    aMinute: 'a minute',
    minutes: '{{count}} minutes',
    anHour: 'an hour',
    hours: '{{count}} hours',
    aDay: 'a day',
    days: '{{count}} days',
    aMonth: 'a month',
    months: '{{count}} months',
    aYear: 'a year',
    years: '{{count}} years',
  },
  alerts: {
    duplicateWorkflowIds: {
      message:
        'Multiple workflows with the same ID detected. Please ensure unique IDs are used across different versions.',
      learnMore: 'Learn more',
    },
  },
  builder: {
    create: {
      button: 'Create',
      startFromScratch: 'Start from scratch',
      importLocalFiles: 'Import Local Files',
    },
    page: {
      defaultTitle: 'New workflow',
      addDescriptionPlaceholder: 'Click to add description',
    },
    actions: {
      editWorkflowFiles: 'Edit workflow files',
    },
    canvas: {
      addStep: 'Add step',
      needsSetup: 'Needs setup',
      startBadge: 'Start',
      endBadge: 'End',
      startLabel: 'Start',
      stepLabel: 'Step {{count}}',
      otherwise: 'otherwise',
      whenTrue: 'when true',
      whenTrueStepName: 'When true',
      otherwiseStepName: 'Otherwise',
      branch1StepName: 'Branch 1',
      branch2StepName: 'Branch 2',
      branch1Name: 'branch1',
      branch2Name: 'branch2',
      branchNStepName: 'Branch {{count}}',
      branchNName: 'branch{{count}}',
      types: {
        inject: 'Inject',
        operation: 'Operation',
        switch: 'Switch',
        event: 'Event',
        parallel: 'Parallel',
        callback: 'Callback',
        foreach: 'For each',
        sleep: 'Sleep',
      },
    },
    sidePanel: {
      workflow: 'Workflow',
      resize: 'Resize side panel',
      tabs: {
        identity: 'Identity',
        catalog: 'Catalog',
        questions: 'Questions',
        functions: 'Functions',
        outputSchema: 'Output schema',
        advanced: 'Advanced settings',
      },
    },
    outputSchema: {
      emptyTitle: 'No output schema yet',
      emptyDescription:
        'Describe how the Orchestrator run page displays workflow results and suggests follow-up workflows.',
      create: 'Create output schema',
      title: 'What the workflow returns',
      description:
        'Describe how the Orchestrator run page displays workflow results and suggests follow-up workflows.',
      includeSummary: 'Include a summary message',
      includeSummaryHelper:
        'Adds a short message shown at the top of the run result.',
      summaryMessage: 'Summary message',
      summaryMessageHelper:
        'Shown at the top of the results page when the workflow finishes.',
      summaryMessagePlaceholder: 'Workflow run completed',
      includeNextWorkflows: 'Suggest next workflows',
      includeNextWorkflowsHelper:
        'Lets the workflow return a list of workflows to run next. The run page shows them as follow-up actions.',
      nextWorkflowsTitle: 'Workflows that can be suggested',
      nextWorkflowsEmpty: 'No other workflows are available to suggest yet.',
      outputs: 'Outputs',
      outputsHelper:
        'Values displayed on the run result page (such as a project name or repository link). Add a key for each value, choose its display format, and map its source. These fields are populated automatically by the workflow at the end of the run.',
      addOutput: 'Add output',
      outputsEmpty: 'No output fields yet.',
      outputCardTitle: 'Output {{index}}',
      remove: 'Remove',
      removeOutput: 'Remove output {{index}}',
      key: 'Key',
      keyHelper:
        'Name of a value the workflow returns, for example projectName. It is shown as the row label on the results page.',
      keyPlaceholder: 'e.g. projectName',
      source: 'Value expression',
      sourceHelper:
        'Workflow expression that returns this value at run time, for example .projectName or ${ .repository.url }.',
      sourcePlaceholder: 'e.g. .projectName',
      format: 'Format',
      formatHelperText: 'Shown as plain text on the results page.',
      formatHelperNumber: 'Shown as a number on the results page.',
      formatHelperLink: 'Shown as a clickable link.',
      formatHelperMarkdown: 'Shown as formatted markdown.',
      formatText: 'Text',
      formatNumber: 'Number',
      formatLink: 'Link',
      formatMarkdown: 'Markdown',
    },
    step: {
      title: 'Step',
      /** Shown when the workflow has no functions yet. */
      needsFunctionBanner:
        'This step needs a function, a named API or operation it can call. Go to the Actions tab.',
      /** Shown when functions exist but this step has no action→function yet. */
      needsActionBanner:
        'Add an action that uses a function. Go to the Actions tab.',
      needsStepNameBanner: 'Give this step a name.',
      needsEventNameBanner:
        'Name the event this step waits for. Go to the Event tab.',
      needsDataFieldBanner:
        'Add at least one data field for this step to set. Go to the Data tab.',
      needsConditionBanner:
        'Add a condition that routes to another step. Go to the Conditions tab.',
      needsBranchBanner:
        'Add at least one branch with a function to run. Go to the Branches tab.',
      needsSleepDurationBanner:
        'Set how long this step should wait. Go to the Wait tab.',
      needsCallbackFunctionBanner:
        'Choose the function this step runs before waiting. Go to the Callback tab.',
      needsForeachCollectionBanner:
        'Set the collection this step repeats over. Go to the Repeat tab.',
      needsForeachActionBanner:
        'Add at least one action to run for each item. Go to the Repeat tab.',
      name: 'Step name',
      nameHelper: 'Shown on the canvas and used as the step identifier',
      nameRequired: 'Step name is required.',
      description: 'Description',
      descriptionHelper: 'Optional. Helps others understand this step.',
      whatItDoes: 'What this step does',
      types: {
        operation: 'Operation',
        switch: 'Switch',
        event: 'Event',
        inject: 'Inject',
        parallel: 'Parallel',
        callback: 'Callback',
        foreach: 'For each',
        sleep: 'Sleep',
      },
      /** Shown under each option in the “What this step does” radios. */
      typeOptionDesc: {
        operation: 'Invoke a function or API, then continue to the next step.',
        switch:
          'Evaluate conditions and route the workflow to different branches.',
        event: 'Wait for an external event before the workflow continues.',
        inject:
          'Add or update workflow data without calling an external function.',
        parallel:
          'Run multiple branches concurrently, then join before continuing.',
        callback:
          'Run an action, then wait for an event before the workflow continues.',
        foreach: 'Repeat the same actions for every item in a collection.',
        sleep: 'Pause the workflow for a fixed duration.',
      },
      tabs: {
        details: 'Details',
        actions: 'Actions ({{count}})',
        conditions: 'Conditions ({{count}})',
        event: 'Event',
        data: 'Data',
        branches: 'Branches ({{count}})',
        branchesEmpty: 'Branches',
        errors: 'Error Handling ({{count}})',
        next: 'Next Step Link',
        wait: 'Wait',
        callback: 'Callback',
        repeat: 'Repeat',
      },
      sleepIntro: 'Pause the workflow',
      sleepDuration: 'Duration',
      sleepDurationHelper: 'ISO 8601 duration, for example PT5S.',
      sleepDurationPlaceholder: 'PT5S',
      sleepRuntimeWarning:
        'Sleep is not implemented by the current runtime. Confirm support before publishing a workflow that uses it.',
      callbackIntro: 'Run a function, then wait for the event',
      callbackFunctionHelper:
        'The API or operation this step runs before waiting. Manage functions in the workflow Functions tab.',
      callbackEventSourceHelper:
        'CloudEvent source for the event this step waits for after the action. Defaults to / when empty.',
      callbackEventTypeHelper:
        'CloudEvent type for the event this step waits for after the action. Defaults to the derived event name when empty.',
      callbackEventNameHint: 'Resumes when event {{eventName}} is received.',
      callbackEventTimeout: 'Event timeout',
      callbackEventTimeoutHelper:
        'Optional. Maximum time to wait for the event.',
      callbackEventTimeoutPlaceholder: 'PT30S',
      foreachIntro: 'Repeat these actions for each item',
      foreachCollection: 'Collection',
      foreachCollectionHelper:
        'Expression that returns the list to iterate over.',
      foreachCollectionPlaceholder: '${ .items }',
      foreachMode: 'Run',
      foreachModeHelper: 'Run the actions one at a time or in parallel.',
      foreachModeSequential: 'One at a time',
      foreachModeParallel: 'In parallel',
      foreachActionsHeading: 'Actions for each item',
      foreachActionsHeadingCount: 'Actions for each item ({{count}})',
      foreachActionsEmpty: 'Add at least one action to run for each item.',
      isFirst: 'This is the first step',
      isFirstHelper:
        'Only one step can start the workflow. The Start chip on the canvas stays in sync.',
      isLast: 'This is the last step',
      isLastHelper:
        'A workflow can finish at more than one step. The End chip on the canvas stays in sync.',
      actionsHeading: 'ACTIONS ({{count}})',
      actionsIntro:
        'Each action runs a function. Use sequential when order matters, parallel when they can run at the same time. Arguments can come from questions or fixed values. Responses can be stored for later steps.',
      actionsEmptyTitle: 'No actions yet',
      actionsEmptyDescription:
        'An action is what this step runs. Add an action, then choose a function for it to call.',
      addAction: 'Add action',
      actionN: 'Action {{count}}',
      actionName: 'Action name',
      function: 'Function',
      functionHelper:
        'The API or operation this action runs. Manage functions in the workflow Functions tab.',
      selectFunction: 'Select function',
      noFunctionsHintTitle: 'No functions created yet.',
      noFunctionsHintBefore: 'Create one in the',
      noFunctionsHintLink: 'Functions tab',
      noFunctionsHintAfter: 'to use it in a step.',
      selectQuestion: 'Select question',
      noQuestionsHintTitle: 'No questions created yet.',
      noQuestionsHintBefore: 'Create one in the',
      noQuestionsHintLink: 'Questions tab',
      noQuestionsHintAfter: 'to use it in a step.',
      questionRequired: 'Select a question.',
      questionNotFound:
        'This question is not in the Questions tab. Pick one from the list.',
      saveResponseAs: 'Save response as',
      saveResponseAsHelper:
        'Optional: store the function response, or a response field, for later steps.',
      saveResponseAsPlaceholder: 'vmResult or vmResult.id',
      argumentsHeading: 'Arguments ({{count}})',
      addArgument: 'Add argument',
      question: 'Question',
      questionDefault: 'What should we use?',
      howTheyAnswer: 'How they answer',
      valueSource: {
        entity: 'They pick a catalog entity',
        text: 'They type an answer',
        literal: "Don't ask, always use this",
      },
      catalogKind: 'Catalog kind',
      catalogKindHelper:
        'The run form shows a picker of this kind from the catalog.',
      literalValue: 'Value to always use',
      literalValueHelper:
        'This exact text is used on every run. It does not appear on the run form.',
      literalValuePlaceholder: 'e.g. production',
      literalValueRequired: 'Value required.',
      whatThisIs: 'What this is',
      whatThisIsHelper:
        'The name this step stores or sends, like namespace or cluster.',
      whatThisIsPlaceholder: 'e.g. namespace',
      dataHeading: 'Data to set ({{count}})',
      dataFieldFixedValue: 'Fixed value',
      dataFieldQuestionN: 'Question {{count}}',
      conditionsHeading: 'Conditions',
      conditionsIntro:
        'Two next steps are added on the canvas so you can see both paths. Route to a different step when a run form field matches a value. Canvas edge labels come from each condition.',
      addCondition: 'Add condition',
      conditionN: 'Condition {{count}}',
      when: 'When',
      whenRunParameter: 'Run form field',
      whenCustom: 'Custom value already in the workflow',
      expression: 'Expression',
      expressionHelper:
        'Use a run form field when you can. Custom is for values earlier steps already set.',
      expressionPlaceholder: 'e.g. approved is true',
      connectedTo: 'Connected to',
      connectedToHelper: 'A line is drawn to this step on the canvas.',
      branchConnectedToHelper:
        'Canvas fan-out only: a line is drawn to this branch step. The workflow continues after all branches join via Next Step Link on this Parallel step (Serverless Workflow 0.8).',
      otherwiseConnectedTo: 'Otherwise connected to',
      otherwiseHelper:
        'Used when no condition matches. A line is drawn to this step.',
      addField: 'Add field',
      waitForEvent: 'WAIT FOR AN EVENT',
      eventName: 'Event name',
      eventNameHelper:
        'The CloudEvent this step waits for. Steps that share a name wait for the same event.',
      eventNamePlaceholder: 'e.g. approval-completed',
      eventNameRequired: 'Event name is required.',
      eventNameShared:
        'Shared with other event steps — they wait for the same event.',
      eventSource: 'Event source',
      eventSourceHelper:
        'CloudEvent source for this consumed event. Defaults to / when empty.',
      eventSourcePlaceholder: '/',
      eventType: 'Event type',
      eventTypeHelper:
        'CloudEvent type for this consumed event. Defaults to the event name when empty.',
      eventTypePlaceholder: 'e.g. com.example.approval.completed',
      eventFunctionHelper: 'Optional. Run a function when the event arrives.',
      dataEmptyTitle: 'No fields yet',
      dataEmptyDescription:
        'Data fields are written into workflow data when this step runs. Add a field to set a value for later steps.',
      branchesHeading: 'BRANCHES ({{count}})',
      branchesIntro:
        'Two branch steps are added on the canvas so you can see the split. Each branch runs its own function at the same time.',
      branchesEmptyTitle: 'No branches yet',
      branchesEmptyDescription:
        'Branches run at the same time. Add a branch and choose a function for that path.',
      addBranch: 'Add branch',
      branchN: 'Branch {{count}}',
      branchName: 'Branch name',
      branchFunctionHelper: 'Function this branch runs',
      waitUntil: 'Wait until',
      waitUntilHelper: 'When this step should continue',
      waitAll: 'All branches finish',
      waitAtLeast: 'At least some branches finish',
      minBranches: 'Minimum branches',
      minBranchesHelper:
        'How many branches must finish before this step continues.',
      errorsHeading: 'If this step fails ({{count}})',
      errorsIntro:
        'Choose which workflow error this handler catches, then whether the run moves to another step or ends.',
      errorsEmptyTitle: 'No error handlers yet',
      errorsEmptyDescription:
        'Error handlers decide what happens if this step fails. Add a handler to go to another step or end the workflow.',
      addErrorHandler: 'Add error handler',
      handlerN: 'Handler {{count}}',
      errorType: 'Error type',
      whenThisHappens: 'When this happens',
      errorGoTo: 'Go to step',
      errorEnd: 'End workflow',
      goTo: 'Go to',
      nextStep: 'Next step',
      nextStepHelper: 'A line is drawn to this step on the canvas.',
      nextNone: 'None. This is the last step',
      connectedNone: 'None',
      remove: 'Remove',
      removeAction: 'Remove action {{count}}',
      removeArgument: 'Remove argument {{count}}',
      removeCondition: 'Remove condition {{count}}',
      removeDataField: 'Remove field {{count}}',
      removeBranch: 'Remove branch {{count}}',
      removeErrorHandler: 'Remove handler {{count}}',
      deleteStep: 'Delete step',
      deleteConfirmTitle: 'Delete step?',
      deleteConfirmBody:
        '"{{name}}" is removed from the canvas, along with its links to other steps. This can’t be undone.',
      deleteConfirmCancel: 'Cancel',
      deleteConfirmDelete: 'Delete',
    },
    identity: {
      name: 'Name',
      nameHelper: 'sw.yaml name + template title',
      description: 'Description',
      descriptionHelper: 'sw.yaml description + template description',
      workflowId: 'Workflow ID',
      workflowIdHelper:
        'Unique id. Used in filenames and orchestrator:run workflowId',
      version: 'Version',
      versionHelper: 'sw.yaml version (e.g. 1.0)',
      specVersion: 'Workflow specification version',
      specVersionHelper: 'CNCF Serverless Workflow specification version',
    },
    catalog: {
      searchPlaceholder: 'Search...',
      component: 'Catalog component',
      componentHelper: 'Search and choose the component this workflow targets.',
      componentPlaceholder: 'Select an option',
      owner: 'Catalog owner',
      ownerHelper:
        'Search and choose a Catalog group or user responsible for this workflow.',
      ownerPlaceholder: 'Select an option',
    },
    questions: {
      emptyTitle: 'No questions yet',
      emptyDescription:
        'Questions appear on the run form before the workflow starts. Add a question when someone needs to provide a name, size, or other value at run time.',
      emptyStep: 'No questions in this step yet.',
      add: 'Add question',
      edit: 'Edit questions',
      dialogTitle: 'Questions',
      searchPlaceholder: 'Search questions',
      noSearchMatch: 'No questions match your search.',
      columnStep: 'Step',
      columnQuestion: 'Question',
      columnType: 'Type',
      columnDynamic: 'Dynamic',
      columnDynamicHelper:
        'Yes when the question loads options (or a dynamic section) at run time.',
      columnRequired: 'Required',
      typeLabelEntity: 'Entity',
      typeLabelCustom: 'Custom',
      typeLabelDynamic: 'Dynamic section',
      typeLabelText: 'Text',
      typeLabelInteger: 'Number',
      typeLabelBoolean: 'Yes/No',
      requiredYes: 'Yes',
      requiredNo: 'No',
      dynamicYes: 'Yes',
      dynamicNo: 'No',
      stepsHeading: 'Steps',
      addStep: 'Add step',
      stepLabel: 'Step {{count}}',
      stepQuestionsHeading: '{{step}} questions ({{count}})',
      questionLabel: 'Question',
      questionInStep: 'Question in step',
      questionInStepHelper:
        'Choose which input step should show this question in the run wizard.',
      answerType: 'Answer type',
      answerTypeEntity: 'They pick a catalog entity',
      answerTypeCustom: 'Use a custom Scaffolder widget',
      answerTypeDynamic: 'Dynamic section (no field)',
      answerTypeDynamicHelper:
        'This entry renders no field. It runs before the form is shown and can set or update answers based on an API response.',
      dynamicUpdateConfiguration: 'Dynamic update configuration',
      dynamicUpdateConfigurationHelper:
        'JSON object of widget options, for example a request URL and the expression that reads the response.',
      answerTypeText: 'They type an answer',
      answerTypeInteger: 'They enter a number',
      answerTypeBoolean: 'Yes or no',
      catalogKind: 'Catalog kind',
      catalogKindHelper:
        'Optional: the run form shows a picker of this catalog kind.',
      widgetType: 'Widget type',
      widgetTypeHelper:
        'Optional: ui:widget value — Orchestrator Active* widgets or Backstage pickers (e.g. ActiveMultiSelect, EntityPicker).',
      widgetProperties: 'Widget properties',
      fetchHeading: 'Fetch configuration',
      fetchHint:
        'Optional run-form fetch settings (ui:props). Separate from canvas step Error Handling.',
      fetchUrl: 'Fetch URL',
      fetchUrlHelper:
        'Optional: fetch:url — HTTP endpoint the widget calls (supports $${{…}} templates).',
      fetchMethod: 'HTTP method',
      fetchMethodHelper: 'Optional: fetch:method (default GET).',
      fetchHeaders: 'Request headers (JSON)',
      fetchHeadersHelper:
        'Optional: fetch:headers JSON object (GET or POST). Example: { "Authorization": "Bearer $${{identityApi.token}}" }',
      fetchBody: 'Request body (JSON)',
      fetchBodyHelper:
        'Required for most POST calls: fetch:body JSON object. Not used with GET. Supports $${{…}} templates in string values.',
      fetchResponseValue: 'Response value selector',
      fetchResponseValueHelper:
        'Optional: fetch:response:value — JSONata selector to extract the field value.',
      fetchResponseDefault: 'Response default',
      fetchResponseDefaultHelper:
        'Optional: fetch:response:default — static fallback when fetch fails or is empty.',
      fetchRetrigger: 'Retrigger fields',
      fetchRetriggerHelper:
        'Optional: fetch:retrigger — comma-separated paths (e.g. current.otherField).',
      fetchClearOnRetrigger:
        'Clear value before refetching (fetch:clearOnRetrigger)',
      fetchSkipInitialValue:
        'Skip applying the fetched value on first load (fetch:skipInitialValue)',
      fetchRetryMaxAttempts: 'Fetch retry max attempts',
      fetchRetryDelay: 'Fetch retry delay (ms)',
      fetchRetryDelayHelper: 'Optional: fetch:retry:delay in milliseconds.',
      fetchRetryBackoff: 'Fetch retry backoff',
      fetchRetryBackoffHelper:
        'Optional: fetch:retry:backoff multiplier (e.g. 2 for exponential).',
      fetchRetryStatusCodes: 'Fetch retry status codes',
      fetchRetryStatusCodesHelper:
        'Optional: fetch:retry:statusCodes — comma-separated HTTP codes (e.g. 408, 429, 500). Empty retries any non-OK.',
      fetchErrorSilent: 'Silent fetch errors (fetch:error:silent)',
      fetchErrorIgnoreUnready:
        'Ignore unready fetch errors (fetch:error:ignoreUnready)',
      validateHeading: 'Validate configuration',
      validateHint:
        'Optional HTTP validation on submit / Next (ui:props validate:*). Supported for ActiveTextInput, ActiveDropdown, and ActiveMultiSelect.',
      validateUrl: 'Validate URL',
      validateUrlHelper:
        'Optional: validate:url — endpoint called to validate this field (supports $${{…}} templates).',
      validateMethod: 'Validate HTTP method',
      validateMethodHelper: 'Optional: validate:method (default GET).',
      validateHeaders: 'Validate request headers (JSON)',
      validateHeadersHelper:
        'Optional: validate:headers JSON object. Example: { "Authorization": "Bearer $${{identityApi.token}}" }',
      validateBody: 'Validate request body (JSON)',
      validateBodyHelper:
        'Optional: validate:body JSON object for POST. Not used with GET.',
      validateRetrigger: 'Validate retrigger fields',
      validateRetriggerHelper:
        'Optional: validate:retrigger — comma-separated paths that re-run validation when they change.',
      allowedCatalogKinds: 'Allowed catalog kinds',
      allowedCatalogKindsHelper:
        'Optional: choose which catalog entity kinds the widget can select.',
      catalogFilter: 'Catalog filter',
      catalogFilterHelper: 'Optional: limit the picker to one catalog kind.',
      catalogFilterAll: 'All kinds',
      selectableValues: 'Selectable values',
      selectableValuesHelper:
        'Optional: comma-separated values shown in the widget.',
      allowMultiple: 'Allow multiple selections',
      placeholder: 'Placeholder',
      placeholderHelper:
        'Optional: placeholder shown before a value is selected.',
      helpText: 'Help text',
      helpTextHelper: 'Optional: ui:help text shown on the Scaffolder form.',
      defaultAnswer: 'Default answer',
      defaultAnswerHelper: 'Optional: pre-filled on the run form',
      defaultAnswerBoolean:
        'Default answer: checked (true) when this box is selected',
      defaultAnswerMultiHelper:
        'Optional: comma-separated pre-selected values (schema default array).',
      displayText: 'Display text (markdown)',
      displayTextHelper:
        'ActiveText ui:text — markdown shown on the run form (supports $${{…}} templates).',
      allowNewItems:
        'Allow new items not in the fetched list (ui:allowNewItems)',
      fetchResponseLabel: 'Response label selector',
      fetchResponseLabelHelper:
        'Optional: fetch:response:label — ActiveDropdown labels (array selector).',
      fetchResponseAutocomplete: 'Autocomplete selector',
      fetchResponseAutocompleteHelper:
        'Optional: fetch:response:autocomplete — options list selector.',
      fetchResponseMandatory: 'Mandatory selections selector',
      fetchResponseMandatoryHelper:
        'Optional: fetch:response:mandatory — locked ActiveMultiSelect values.',
      previewSchemaUpdater:
        'SchemaUpdater has no run-form input — it patches the schema via fetch.',
      previewActiveTextEmpty:
        'Add Display text (markdown) to preview ActiveText content.',
      dropdownOptions: 'Dropdown options',
      dropdownOptionsHelper:
        'Optional: comma-separated. Leave empty for a text field.',
      minimum: 'Minimum',
      maximum: 'Maximum',
      optional: 'Optional',
      required:
        'Required: The person running the workflow must provide a value.',
      hidden:
        'ui:hidden: hide on the run form but keep Widget type (e.g. ActiveTextInput still fetches).',
      hiddenWidget:
        'ui:widget hidden: use a plain hidden input instead of a visible/Active widget. For simple default-only values — not for Active* fetch widgets.',
      readOnly:
        'Read-only: Show the value but prevent the person running the workflow from changing it.',
      defaultTitle: 'Question {{count}}',
      requiredShort: 'Required',
      delete: 'Remove {{title}}',
      deleteTooltip: 'Remove question',
      collapse: 'Collapse {{title}}',
      collapseTooltip: 'Collapse question',
      expand: 'Expand {{title}}',
      expandTooltip: 'Expand question',
      moveUp: 'Move {{title}} up',
      moveUpTooltip: 'Move question up',
      moveDown: 'Move {{title}} down',
      moveDownTooltip: 'Move question down',
      setAutofocus: 'Set autofocus for {{title}}',
      setAutofocusTooltip: 'Set as autofocus for this step',
      removeAutofocus: 'Remove autofocus for {{title}}',
      removeAutofocusTooltip: 'Remove autofocus',
      preview: 'Preview',
      previewTitle: 'Preview',
      previewClose: 'Close preview',
      previewSimulator: 'Simulator',
      previewTagOrchestrator: 'orchestrator',
      previewTagInfrastructure: 'infrastructure',
      previewTagOwner: 'owner: {{owner}}',
      previewProgressLabel: 'Workflow setup progress',
      previewReviewStep: 'Review',
      previewCreateStep: 'Create',
      previewInputs: 'Workflow inputs',
      previewInputsEmpty:
        'No questions yet. Add them from the workflow panel or a step, then they will show here.',
      previewReviewHeading: 'Review',
      previewReviewEmpty: 'No questions to review yet.',
      previewRequiredLabel: 'Required',
      previewFieldRequired: '{{title}} is required',
      previewNext: 'Next',
      previewBack: 'Back',
      previewCreate: 'Create',
      previewCreateHelperLead: 'Creating will call',
      previewCreateHelperMid: 'with workflowId',
      previewCreateAction: 'orchestrator:run',
      previewReadyTitle: 'Ready to create',
      previewReadyDetail:
        'This mirrors the Create page final step. In production RHDH, confirming runs the scaffolder task that triggers the Orchestrator workflow.',
      previewScaffolderStep: 'Scaffolder step',
      previewCanvasStepsNone: '(none)',
      previewRunStarted: 'Workflow run started',
      previewRunStartedDetail:
        'Simulated success. In Create, users would land on the scaffolder task / Orchestrator run detail for {{name}}.',
      previewRunStatus: 'Running (simulated)',
      previewRunAgain: 'Run again',
      close: 'Close questions',
      save: 'Save',
      closeConfirmTitle: 'Close questions?',
      closeConfirmBody: 'Do you want to save your changes before closing?',
      closeConfirmDiscard: 'Discard changes and close',
      closeConfirmSave: 'Save changes and close',
    },
    functions: {
      emptyTitle: 'No functions yet',
      emptyDescription:
        "Functions are the APIs and operations this workflow can call. Add a function here, then choose it from a step's Actions tab.",
      add: 'Add function',
      addTitle: 'Add function',
      editTitle: 'Edit function',
      addConfirm: 'Add',
      save: 'Save',
      searchPlaceholder: 'Search functions',
      noSearchMatch: 'No functions match your search.',
      columnName: 'Name',
      columnType: 'Type',
      columnOperation: 'Operation',
      columnActions: 'Actions',
      edit: 'Edit',
      delete: 'Delete',
      deleteConfirmTitle: 'Delete this function?',
      deleteConfirmBody:
        'This removes "{{name}}" from the workflow. Steps that reference this function will need a new function chosen.',
      name: 'Function name',
      nameHelper: 'Referenced by steps as functionRef',
      nameDuplicate: 'A function with this name already exists.',
      nameRequired: 'Function name is required.',
      type: 'Type',
      typeCustom: 'Custom',
      typeRest: 'REST',
      operation: 'Operation',
      operationPlaceholder:
        'e.g. hitl:request or https://api.example.com/v1/resource',
      operationRequired: 'Operation is required.',
      description: 'Description',
      cancel: 'Cancel',
      notSet: 'Not set',
    },
    advanced: {
      errors: 'Errors',
      errorsHelper:
        'Pick the errors this workflow handles and what should happen. Steps can override the action in their Error Handling tab.',
      errorsEmpty: 'No errors defined yet.',
      addError: 'Add error',
      errorCardTitle: 'Error {{index}}',
      errorLabel: 'Error',
      errorHelper: 'Pick the error this workflow handles.',
      errorWhenOccurs: 'When this error occurs',
      errorWhenOccursHelper:
        'Applied to every step unless the step overrides it.',
      errorEnd: 'End workflow',
      errorGoTo: 'Go to step',
      errorGoToChoose: 'Choose a step',
      errorCodes: {
        '400': '400 Bad Request',
        '401': '401 Unauthorized',
        '403': '403 Forbidden',
        '404': '404 Not Found',
        '409': '409 Conflict',
        '429': '429 Too Many Requests',
        '500': '500 Internal Server Error',
        '502': '502 Bad Gateway',
        '503': '503 Service Unavailable',
        '504': '504 Gateway Timeout',
        any: 'Any error (.*)',
      },
      constants: 'Constants',
      constantsHelper:
        'Fixed values available to expressions as $CONST.<name>.',
      constantsEmpty: 'No constants defined yet.',
      addConstant: 'Add constant',
      constantCardTitle: 'Constant {{index}}',
      constantName: 'Name',
      constantNameRequired: 'Constant name is required.',
      constantValue: 'Value',
      constantValueHelper:
        'JSON value: "text", 42, true, {"k": "v"}, or ["a", "b"].',
      secrets: 'Secrets',
      secretsHelper:
        'Secret names only. Values are set in the deployment secret, not in the workflow files.',
      secretsEmpty: 'No secrets referenced yet.',
      addSecret: 'Add secret',
      secretCardTitle: 'Secret {{index}}',
      secretName: 'Secret name',
      secretNameHelper: 'Used in expressions as ${ $SECRETS.<name> }.',
      secretNameRequired: 'Secret name is required.',
      runtime: 'Runtime',
      expressionLang: 'Expression language',
      expressionLangHelper: 'jq is the default and recommended language.',
      expressionLangJq: 'jq (default)',
      expressionLangJsonpath: 'jsonpath',
      executionTimeout: 'Execution timeout',
      executionTimeoutHelper:
        'Maximum workflow run time, ISO 8601 duration (e.g. PT1H).',
      executionTimeoutPlaceholder: 'PT1H',
      interruptOnTimeout:
        'Stop the run immediately when the timeout is reached',
      runBefore: 'Run this step before termination',
      runBeforeHelper:
        'Optional. Runs this step before the workflow is terminated by the timeout. Choose from the steps on the canvas.',
      runBeforeNone: 'None',
      remove: 'Remove',
      removeError: 'Remove error {{index}}',
      removeConstant: 'Remove constant {{index}}',
      removeSecret: 'Remove secret {{index}}',
    },
    files: {
      dialogTitle: 'Edit workflow files',
      editFileAriaLabel: 'Edit {{fileName}}',
      workflow: 'Workflow',
      template: 'Catalog template',
      inputSchema: 'Input schema',
      inputSchemaAlertTitle: 'Input schema',
      inputSchemaAlertDescription:
        "This JSON Schema defines the workflow's run-time questions. Apply changes to update the Questions tab. Edits in Questions are reflected here.",
      outputSchema: 'Output schema',
      outputSchemaAlertTitle: 'Output schema (optional)',
      outputSchemaAlertDescription:
        'Describe the data this workflow returns. The workflow can still be built and run without an output schema.',
      notReadyTitle: 'Not ready to download yet',
      notReadyAriaLabel: 'Not ready',
      notReadyMissingFunction:
        'Choose a function for each operation action, or create one. Go to the Actions tab on a step.',
      notReadyMissingComponent:
        'Catalog component (componentRef) is needed. Go to the Catalog tab.',
      notReadyWizardStepsCapped:
        'Wizard step count is capped at 100; extra steps are ignored.',
      readyWorkflow: 'Workflow YAML looks ready to apply.',
      readyTemplate: 'Template YAML looks ready to apply.',
      readyInputSchema: 'Input schema JSON looks ready to apply.',
      readyOutputSchema: 'Output schema JSON looks ready to apply.',
      copy: 'Copy',
      copied: 'Copied',
      download: 'Download',
      downloadZip: 'Download ZIP',
      applyChanges: 'Apply changes',
      validationErrorTitle: '{{count}} validation error',
      validationErrorTitlePlural: '{{count}} validation errors',
      validation: {
        invalidYaml: 'Invalid YAML',
        invalidYamlReason: 'Invalid YAML: {{reason}}',
        invalidYamlAtLine: 'Invalid YAML: {{reason}} (line {{line}}{{column}})',
        invalidJson: 'Invalid JSON',
        invalidJsonReason: 'Invalid JSON: {{reason}}',
        circularYaml:
          'Circular references are not supported in YAML (check anchors and aliases)',
        rootMustBeYamlObject: 'Root value must be a YAML object',
        rootMustBeJsonObject: 'Root value must be a JSON object',
        inputSchemaMustBeObject: 'Input schema type must be "object"',
        unsupportedSpecVersion:
          'Unsupported specVersion "{{version}}" (expected {{expected}})',
        statesArrayRequired:
          'Workflow must include a states array (use states: [] for empty)',
        statesMustBeArray: 'Workflow states must be an array',
        stateMustBeObject: 'Each workflow state must be an object',
        stateNeedsName: 'Each workflow state needs a name',
        duplicateStateName: 'Duplicate state name "{{name}}"',
        unsupportedStateType: 'Unsupported state type "{{type}}" on "{{name}}"',
        endAndTransition:
          'State "{{name}}" cannot have both end and transition',
        operationRequiresActions: 'Operation state "{{name}}" requires actions',
        foreachRequiresActions: 'ForEach state "{{name}}" requires actions',
        foreachRequiresInputCollection:
          'ForEach state "{{name}}" requires inputCollection',
        injectRequiresData: 'Inject state "{{name}}" requires a data object',
        injectStringValuesOnly:
          'Inject state "{{name}}" only supports string values in the builder',
        eventSwitchUnsupported:
          'Event-based switches are not supported by the builder ("{{name}}")',
        switchRequiresDataConditions:
          'Switch state "{{name}}" requires dataConditions',
        switchConditionNeedsTarget:
          'Switch state "{{name}}" requires a transition or end on each data condition',
        switchDefaultNeedsTarget:
          'Switch state "{{name}}" defaultCondition requires a transition or end',
        eventRequiresOnEvents: 'Event state "{{name}}" requires onEvents',
        eventMultipleOnEvents:
          'Event state "{{name}}" has multiple onEvents entries; the builder supports one',
        eventNeedsSingleRef:
          'Event state "{{name}}" must reference exactly one event',
        eventNeedsName: 'Event state "{{name}}" requires an event name',
        eventNotDefined: 'Event "{{event}}" is not defined in events',
        functionNotDefined:
          'State "{{name}}" uses function "{{function}}" which is not defined in functions',
        parallelRequiresBranches: 'Parallel state "{{name}}" requires branches',
        parallelInvalidBranch:
          'Parallel state "{{name}}" has an invalid branch',
        parallelBranchAtMostOneAction:
          'Parallel branch "{{branch}}" must have at most one action in the builder',
        callbackRequiresAction: 'Callback state "{{name}}" requires an action',
        callbackRequiresEventRef: 'Callback state "{{name}}" requires eventRef',
        sleepRequiresDuration: 'Sleep state "{{name}}" requires a duration',
        onErrorsInvalidEntry: 'State "{{name}}" has an invalid onErrors entry',
        onErrorsUnsupportedError:
          'State "{{name}}" references an unsupported error "{{error}}"',
        onErrorsNeedsTarget:
          'State "{{name}}" onErrors "{{error}}" requires end or transition',
        unknownTargetTransition:
          'Unknown transition target "{{target}}" (from "{{state}}")',
        unknownTargetOtherwise:
          'Unknown transition target "{{target}}" (otherwise of "{{state}}")',
        unknownTargetCondition:
          'Unknown transition target "{{target}}" (condition of "{{state}}")',
        unknownTargetOnErrors:
          'Unknown transition target "{{target}}" (onErrors of "{{state}}")',
        startNotAState: 'start "{{name}}" does not match a state name',
      },
    },
    unsavedChanges: {
      title: 'Close workflow builder?',
      warning: 'Your unsaved changes will be lost if you close the builder.',
      confirm: 'Close the builder and discard your changes?',
      exportZip: 'Export ZIP',
      keepEditing: 'Keep editing',
      discard: 'Close and discard changes',
    },
  },
  emptyState: {
    illustrationAlt: 'No workflows or runs illustration',
    workflows: {
      title: 'No workflows added yet',
      description: 'To get started, add a new workflow.',
      viewDocumentation: 'View documentation',
    },
    runs: {
      title: 'No runs yet',
      description:
        'Workflow runs will appear here once workflows have been executed.',
      runWorkflow: 'Run a workflow',
    },
  },
  stepperObjectField: {
    error:
      "Stepper object field is not supported for schema that doesn't contain properties",
  },
  formDecorator: {
    error: 'Form decorator must provide context data.',
  },
  samlSso: {
    title: 'GitHub SAML SSO Session Expired',
    reauthorizeButton: 'Re-authorize SSO',
    body: 'Your GitHub SAML SSO session has expired. Your organization requires an active SAML session to access its resources.',
    reauthorizeHint:
      "Click 'Re-authorize SSO' to re-authenticate with your organization's identity provider.",
    fallbackHint:
      'Please sign out and sign back in from Settings > Auth Providers to re-establish your SAML session.',
  },
  aria: {
    close: 'close',
  },
};

/**
 * Translation reference for the Orchestrator plugin.
 * Use with `useTranslationRef(orchestratorTranslationRef)` to get the `t` function for plugin messages.
 *
 * @public
 */
export const orchestratorTranslationRef = createTranslationRef({
  id: 'plugin.orchestrator',
  messages: orchestratorMessages,
});
