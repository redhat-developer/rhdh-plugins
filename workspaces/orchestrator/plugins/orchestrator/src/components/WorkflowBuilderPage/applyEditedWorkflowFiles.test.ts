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
  applyEditedWorkflowFiles,
  collectFileAuthoringWarnings,
  validateEditedWorkflowFiles,
  type FileValidationError,
} from './applyEditedWorkflowFiles';
import { buildWorkflowFiles } from './buildWorkflowFiles';
import {
  createStarterWorkflowFiles,
  DEFAULT_BUILDER_IDENTITY,
} from './starterFiles';
import { createStep } from './steps';
import type { WorkflowBuilderFiles } from './types';

const validFiles = (): WorkflowBuilderFiles => createStarterWorkflowFiles();

const applyOrThrow = (files: WorkflowBuilderFiles) => {
  const result = applyEditedWorkflowFiles(files);
  if (!result.ok) {
    throw new Error(
      result.errors
        .map(
          error =>
            `${error.messageKey}:${JSON.stringify(error.messageParams ?? {})}`,
        )
        .join('; '),
    );
  }
  return result;
};

describe('collectFileAuthoringWarnings', () => {
  it('flags starter workflow missing function and missing componentRef', () => {
    const warnings = collectFileAuthoringWarnings(validFiles());
    expect(warnings).toEqual(
      expect.arrayContaining([
        {
          file: 'workflowYaml',
          messageKey: 'builder.files.notReadyMissingFunction',
        },
        {
          file: 'templateYaml',
          messageKey: 'builder.files.notReadyMissingComponent',
        },
      ]),
    );
  });

  it('clears missing-function when every operation action has functionRef', () => {
    const files = validFiles();
    const withFn = files.workflowYaml.replace(
      /- name: "action"/,
      '- name: "action"\n      functionRef: "sysout"',
    );
    // Starter uses unquoted action name in some builds — try both shapes.
    const workflowYaml = withFn.includes('functionRef: "sysout"')
      ? withFn
      : files.workflowYaml.replace(
          /- name: action\n/,
          '- name: action\n      functionRef: "sysout"\n',
        );
    const warnings = collectFileAuthoringWarnings({
      ...files,
      workflowYaml,
    });
    expect(warnings.some(warning => warning.file === 'workflowYaml')).toBe(
      false,
    );
    expect(warnings.some(warning => warning.file === 'templateYaml')).toBe(
      true,
    );
  });

  it('clears missing-component when template has componentRef default', () => {
    const files = validFiles();
    const templateYaml = files.templateYaml.replace(
      'properties: {}',
      `properties:
        componentRef:
          title: Component
          type: string
          default: component:default/example`,
    );
    const withProperties =
      templateYaml !== files.templateYaml
        ? templateYaml
        : files.templateYaml.replace(
            /properties:\s*\n/,
            `properties:
        componentRef:
          title: Component
          type: string
          default: component:default/example
`,
          );
    const warnings = collectFileAuthoringWarnings({
      ...files,
      templateYaml: withProperties,
    });
    expect(warnings.some(warning => warning.file === 'templateYaml')).toBe(
      false,
    );
  });
});

describe('validateEditedWorkflowFiles', () => {
  it('accepts starter files and empty output schema', () => {
    expect(validateEditedWorkflowFiles(validFiles())).toEqual([]);
  });

  it('reports invalid workflow YAML', () => {
    const files = {
      ...validFiles(),
      workflowYaml: 'id: [\n  broken',
    };
    const errors = validateEditedWorkflowFiles(files);
    expect(errors.some(error => error.file === 'workflowYaml')).toBe(true);
  });

  it('reports invalid input schema JSON', () => {
    const files = {
      ...validFiles(),
      inputSchemaJson: '{',
    };
    const errors = validateEditedWorkflowFiles(files);
    expect(errors.some(error => error.file === 'inputSchemaJson')).toBe(true);
  });

  it('reports invalid output schema JSON but allows empty', () => {
    expect(
      validateEditedWorkflowFiles({
        ...validFiles(),
        outputSchemaJson: '',
      }),
    ).toEqual([]);
    const errors = validateEditedWorkflowFiles({
      ...validFiles(),
      outputSchemaJson: '{bad',
    });
    expect(errors.some(error => error.file === 'outputSchemaJson')).toBe(true);
  });

  it('rejects unsupported workflow state types', () => {
    const files = {
      ...validFiles(),
      workflowYaml: `
id: "demo"
version: "1.0"
specVersion: "0.8"
name: "Demo"
start: "Start"
states:
  - name: "Start"
    type: operation
    actions:
      - name: "run"
    end:
      terminate: true
  - name: "Bad"
    type: unknownType
    end:
      terminate: true
`,
    };
    const errors = validateEditedWorkflowFiles(files);
    expect(errors[0]?.messageKey).toBe(
      'builder.files.validation.unsupportedStateType',
    );
  });
});

describe('applyEditedWorkflowFiles', () => {
  it('maps identity and steps from workflow YAML', () => {
    const files = {
      ...validFiles(),
      workflowYaml: `
id: "demo-flow"
version: "2.0"
specVersion: "0.8"
name: "Demo flow"
description: "From apply"
start: "Begin"
functions:
  - name: "sysout"
    type: custom
    operation: "sysout"
states:
  - name: "Begin"
    type: operation
    actions:
      - name: "run"
        functionRef:
          refName: "sysout"
    transition: "Done"
  - name: "Done"
    type: operation
    actions:
      - name: "finish"
    end:
      terminate: true
`,
    };

    const result = applyEditedWorkflowFiles(files);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.session.identity.workflowId).toBe('demo-flow');
    expect(result.session.identity.name).toBe('Demo flow');
    expect(result.session.identity.version).toBe('2.0');
    expect(result.session.steps).toHaveLength(2);
    expect(result.session.steps[0].name).toBe('Begin');
    expect(result.session.steps[0].isStart).toBe(true);
    expect(result.session.steps[0].actions?.[0].functionRefName).toBe('sysout');
    expect(result.session.steps[0].transitionStepId).toBe(
      result.session.steps[1].id,
    );
    expect(result.session.steps[1].end).toBe(true);
    expect(result.session.functions[0].name).toBe('sysout');
  });

  it('preserves exact draft text including comments', () => {
    const commented = `id: "new-workflow"
# keep me
version: "1.0"
specVersion: "0.8"
name: "New workflow"
description: ""
annotations:
  - 'workflow-type/infrastructure'
dataInputSchema: "schemas/new-workflow.schema.json"

start: "Start"
states:
  - name: "Start"
    type: operation
    actions:
      - name: "action"
    end:
      terminate: true
`;
    const files = {
      ...validFiles(),
      workflowYaml: commented,
    };
    const result = applyOrThrow(files);
    expect(result.files.workflowYaml).toBe(commented);
    expect(result.files.workflowYaml).toContain('# keep me');
  });

  it('maps input schema properties into Questions', () => {
    const files = {
      ...validFiles(),
      inputSchemaJson: JSON.stringify(
        {
          $schema: 'http://json-schema.org/draft-07/schema#',
          title: 'Demo parameters',
          type: 'object',
          'x-orchestrator-wizard-step-count': 2,
          'x-orchestrator-wizard-step-names': {
            '1': 'Basics',
            '2': 'Extras',
          },
          required: ['projectName'],
          properties: {
            projectName: {
              title: 'Project name',
              type: 'string',
              'x-orchestrator-wizard-step': 1,
            },
            notify: {
              title: 'Notify',
              type: 'boolean',
              'x-orchestrator-wizard-step': 2,
            },
          },
        },
        null,
        2,
      ),
    };

    const result = applyOrThrow(files);
    expect(result.session.questionSteps.map(step => step.name)).toEqual([
      'Basics',
      'Extras',
    ]);
    expect(result.session.questions).toHaveLength(2);
    expect(result.session.questions[0].title).toBe('Project name');
    expect(result.session.questions[0].required).toBe(true);
    expect(result.session.questions[0].answerType).toBe('string');
    expect(result.session.questions[1].answerType).toBe('boolean');
  });

  it('maps catalog owner from template YAML', () => {
    const files = {
      ...validFiles(),
      templateYaml: `
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: demo
  title: Demo
spec:
  type: workflow
  owner: group:default/team-a
  parameters: []
  steps:
    - id: run-workflow
      name: Run Demo
      action: orchestrator:run
      input:
        workflowId: demo
`,
    };
    const result = applyOrThrow(files);
    expect(result.session.catalog.ownerRef).toBe('group:default/team-a');
  });

  it('enables output schema when JSON is present; empty stays disabled', () => {
    const empty = applyOrThrow({
      ...validFiles(),
      outputSchemaJson: '',
    });
    expect(empty.session.outputSchema.enabled).toBe(false);

    const enabled = applyOrThrow({
      ...validFiles(),
      outputSchemaJson: JSON.stringify(
        {
          $schema: 'http://json-schema.org/draft-07/schema#',
          title: 'Demo result',
          type: 'object',
          properties: {
            result: {
              type: 'object',
              properties: {
                message: {
                  type: 'string',
                  default: 'All good',
                },
              },
            },
          },
          'x-orchestrator-outputs': [
            { key: 'status', format: 'text', source: '.status' },
          ],
        },
        null,
        2,
      ),
    });
    expect(enabled.session.outputSchema.enabled).toBe(true);
    expect(enabled.session.outputSchema.includeSummary).toBe(true);
    expect(enabled.session.outputSchema.summaryMessage).toBe('All good');
    expect(enabled.session.outputSchema.outputs[0].key).toBe('status');
  });

  it('accepts an empty input schema and clears Questions', () => {
    const files = {
      ...validFiles(),
      inputSchemaJson: '',
    };
    expect(validateEditedWorkflowFiles(files)).toEqual([]);

    const result = applyOrThrow(files);
    expect(result.session.questions).toEqual([]);
    expect(result.session.questionSteps).toEqual([
      { id: 'step-1', name: 'Step 1' },
    ]);
  });

  it('applies a questions-less JSON workflow (inject states, no input schema)', () => {
    const files = {
      ...validFiles(),
      workflowYaml: JSON.stringify(
        {
          id: 'hello_world',
          version: '1.0',
          specVersion: '0.8',
          name: 'Hello World Workflow',
          description: 'JSON based hello world workflow',
          start: 'Inject Hello World',
          states: [
            {
              name: 'Inject Hello World',
              type: 'inject',
              data: { greeting: 'Hello World' },
              transition: 'Inject Mantra',
            },
            {
              name: 'Inject Mantra',
              type: 'inject',
              data: { mantra: 'Serverless Workflow is awesome!' },
              end: true,
            },
          ],
        },
        null,
        2,
      ),
      inputSchemaJson: '',
      outputSchemaJson: '',
    };

    const result = applyOrThrow(files);
    expect(result.session.identity.workflowId).toBe('hello_world');
    expect(result.session.steps.map(step => step.type)).toEqual([
      'inject',
      'inject',
    ]);
    expect(result.session.questions).toEqual([]);
    expect(result.session.outputSchema.enabled).toBe(false);
  });

  it('returns validation errors without a session', () => {
    const result = applyEditedWorkflowFiles({
      ...validFiles(),
      workflowYaml: 'not: [valid',
    });
    expect(result.ok).toBe(false);
    if (result.ok) {
      throw new Error('Expected apply to fail');
    }
    expect(result.errors.length).toBeGreaterThan(0);
  });
});

describe('custom error references', () => {
  const customErrorFiles = (): WorkflowBuilderFiles => ({
    ...validFiles(),
    workflowYaml: `id: "spring-boot-backend"
version: "1.0"
specVersion: "0.8"
name: "Spring Boot backend"
start: "Generating the Source Code Component"
errors:
  - name: "Error on Action"
    code: "500"
functions:
  - name: "generate-source"
    type: custom
    operation: "generateSource"
  - name: "handle-error"
    type: custom
    operation: "handleError"
states:
  - name: "Generating the Source Code Component"
    type: operation
    actions:
      - name: "generate"
        functionRef:
          refName: "generate-source"
    onErrors:
      - errorRef: "Error on Action"
        transition: "Handle Error"
    end: true
  - name: "Handle Error"
    type: operation
    actions:
      - name: "handle"
        functionRef:
          refName: "handle-error"
    end: true
`,
  });

  it('accepts errorRefs to custom (non-HTTP) error definitions', () => {
    const result = applyOrThrow(customErrorFiles());
    const [generate, handle] = result.session.steps;

    expect(result.session.advancedSettings.errors).toEqual([
      expect.objectContaining({
        code: '.*',
        name: 'Error on Action',
        rawCode: '500',
      }),
    ]);
    expect(generate.errorHandlers).toEqual([
      expect.objectContaining({
        errorType: '.*',
        errorName: 'Error on Action',
        action: 'transition',
        transitionStepId: handle.id,
      }),
    ]);
  });

  it('keeps custom error names when rebuilding files', () => {
    const result = applyOrThrow(customErrorFiles());
    const rebuilt = buildWorkflowFiles(result.session);

    expect(rebuilt.workflowYaml).toContain('name: "Error on Action"');
    expect(rebuilt.workflowYaml).toContain('code: "500"');
    expect(rebuilt.workflowYaml).toContain('errorRef: "Error on Action"');
  });

  it('rejects errorRefs that are not defined in errors', () => {
    const errors = validateEditedWorkflowFiles({
      ...validFiles(),
      workflowYaml: `id: "demo"
version: "1.0"
specVersion: "0.8"
name: "Demo"
start: "Start"
states:
  - name: "Start"
    type: operation
    actions:
      - name: "run"
    onErrors:
      - errorRef: "Undefined Error"
        end: true
    end:
      terminate: true
`,
    });
    expect(errors[0]).toMatchObject({
      messageKey: 'builder.files.validation.onErrorsUnsupportedError',
      messageParams: { name: 'Start', error: 'Undefined Error' },
    });
  });
});

describe('0.8 workflow validation', () => {
  const withWorkflow = (workflowYaml: string): WorkflowBuilderFiles => ({
    ...validFiles(),
    workflowYaml,
  });

  const workflowError = (
    workflowYaml: string,
  ): FileValidationError | undefined =>
    validateEditedWorkflowFiles(withWorkflow(workflowYaml))[0];

  const header = `id: "demo"
version: "1.0"
specVersion: "0.8"
name: "Demo"
start: "Start"
`;

  it('rejects duplicate state names', () => {
    expect(
      workflowError(`${header}states:
  - name: "Start"
    type: operation
    actions:
      - name: "run"
    end:
      terminate: true
  - name: "Start"
    type: operation
    actions:
      - name: "run"
    end:
      terminate: true
`),
    ).toMatchObject({
      messageKey: 'builder.files.validation.duplicateStateName',
      messageParams: { name: 'Start' },
    });
  });

  it('rejects unknown transition targets', () => {
    expect(
      workflowError(`${header}states:
  - name: "Start"
    type: operation
    actions:
      - name: "run"
    transition: "Missing"
`),
    ).toMatchObject({
      messageKey: 'builder.files.validation.unknownTargetTransition',
      messageParams: { target: 'Missing', state: 'Start' },
    });
  });

  it('rejects a start name that is not a state', () => {
    expect(
      workflowError(`id: "demo"
version: "1.0"
specVersion: "0.8"
name: "Demo"
start: "Missing"
states:
  - name: "Start"
    type: operation
    actions:
      - name: "run"
    end:
      terminate: true
`),
    ).toMatchObject({
      messageKey: 'builder.files.validation.startNotAState',
      messageParams: { name: 'Missing' },
    });
  });

  it('rejects unsupported spec versions', () => {
    expect(
      workflowError(`${header.replace('"0.8"', '"0.7"')}states: []
`),
    ).toMatchObject({
      messageKey: 'builder.files.validation.unsupportedSpecVersion',
      messageParams: { version: '0.7', expected: '0.8' },
    });
  });

  it('rejects operation states without actions', () => {
    expect(
      workflowError(`${header}states:
  - name: "Start"
    type: operation
    actions: []
    end:
      terminate: true
`),
    ).toMatchObject({
      messageKey: 'builder.files.validation.operationRequiresActions',
      messageParams: { name: 'Start' },
    });
  });

  it('rejects event states that reference an undefined event', () => {
    expect(
      workflowError(`${header}states:
  - name: "Start"
    type: event
    onEvents:
      - eventRefs:
          - "missing-event"
    end:
      terminate: true
`),
    ).toMatchObject({
      messageKey: 'builder.files.validation.eventNotDefined',
      messageParams: { event: 'missing-event' },
    });
  });

  it('rejects callback states without eventRef', () => {
    expect(
      workflowError(`${header}events:
  - name: "callback-done"
    source: "/"
    type: "callback-done"
    kind: consumed
states:
  - name: "Start"
    type: callback
    action:
      name: "send"
    end:
      terminate: true
`),
    ).toMatchObject({
      messageKey: 'builder.files.validation.callbackRequiresEventRef',
      messageParams: { name: 'Start' },
    });
  });

  it('rejects event-based switches', () => {
    expect(
      workflowError(`${header}states:
  - name: "Start"
    type: switch
    eventConditions:
      - eventRef: "some-event"
        transition: "Start"
`),
    ).toMatchObject({
      messageKey: 'builder.files.validation.eventSwitchUnsupported',
      messageParams: { name: 'Start' },
    });
  });

  it('accepts switch defaultCondition.end (builder round-trip shape)', () => {
    expect(
      workflowError(`${header}states:
  - name: "Start"
    type: switch
    dataConditions:
      - condition: ".a == 1"
        end: true
    defaultCondition:
      end: true
`),
    ).toBeUndefined();
  });

  it('rejects parallel branches with more than one action', () => {
    expect(
      workflowError(`${header}states:
  - name: "Start"
    type: parallel
    branches:
      - name: "one"
        actions:
          - name: "a"
          - name: "b"
    end:
      terminate: true
`),
    ).toMatchObject({
      messageKey: 'builder.files.validation.parallelBranchAtMostOneAction',
      messageParams: { branch: 'one' },
    });
  });

  it('rejects inject states with non-string values', () => {
    expect(
      workflowError(`${header}states:
  - name: "Start"
    type: inject
    data:
      count: 1
    end:
      terminate: true
`),
    ).toMatchObject({
      messageKey: 'builder.files.validation.injectStringValuesOnly',
      messageParams: { name: 'Start' },
    });
  });

  it('rejects states that declare both end and transition', () => {
    expect(
      workflowError(`${header}states:
  - name: "Start"
    type: operation
    actions:
      - name: "run"
    transition: "Start"
    end:
      terminate: true
`),
    ).toMatchObject({
      messageKey: 'builder.files.validation.endAndTransition',
      messageParams: { name: 'Start' },
    });
  });
});

describe('event and callback round-trip', () => {
  const eventFiles = (): WorkflowBuilderFiles => ({
    ...validFiles(),
    workflowYaml: `id: "events-flow"
version: "1.0"
specVersion: "0.8"
name: "Events flow"
start: "WaitForApproval"
events:
  - name: "custom-approval"
    source: "custom-source"
    type: "custom-type"
    kind: consumed
  - name: "callback-done"
    source: "callback-source"
    type: "callback-type"
    kind: consumed
functions:
  - name: "notify"
    type: custom
    operation: "notify"
states:
  - name: "WaitForApproval"
    type: event
    onEvents:
      - eventRefs:
          - "custom-approval"
    transition: "Notify"
  - name: "Notify"
    type: callback
    action:
      name: "send"
      functionRef:
        refName: "notify"
    eventRef: "callback-done"
    transition: "Finish"
  - name: "Finish"
    type: operation
    actions:
      - name: "done"
    end:
      terminate: true
`,
  });

  it('parses event source/type from events definitions', () => {
    const result = applyOrThrow(eventFiles());
    const [eventStep, callbackStep] = result.session.steps;
    expect(eventStep.eventSource).toBe('custom-source');
    expect(eventStep.eventType).toBe('custom-type');
    expect(callbackStep.callbackEventName).toBe('callback-done');
    expect(callbackStep.callbackEventSource).toBe('callback-source');
    expect(callbackStep.callbackEventType).toBe('callback-type');
  });

  it('keeps event and callback definitions when rebuilding files', () => {
    const result = applyOrThrow(eventFiles());
    const rebuilt = buildWorkflowFiles(result.session);
    expect(rebuilt.workflowYaml).toContain('name: "custom-approval"');
    expect(rebuilt.workflowYaml).toContain('source: "custom-source"');
    expect(rebuilt.workflowYaml).toContain('type: "custom-type"');
    expect(rebuilt.workflowYaml).toContain('name: "callback-done"');
    expect(rebuilt.workflowYaml).toContain('source: "callback-source"');
    expect(rebuilt.workflowYaml).toContain('eventRef: "callback-done"');
  });
});

describe('builder shape round-trip', () => {
  it('accepts switch and parallel shapes the builder itself emits', () => {
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [
        createStep('switch', 'Choose'),
        createStep('parallel', 'Fan out'),
      ],
    });
    expect(files.workflowYaml).toContain('end: true');

    const result = applyOrThrow(files);
    const [switchStep, parallelStep] = result.session.steps;
    expect(switchStep.switchConditions).toHaveLength(1);
    expect(switchStep.switchConditions?.[0].transitionStepId).toBeUndefined();
    expect(parallelStep.parallelBranches).toHaveLength(1);

    const rebuilt = buildWorkflowFiles(result.session);
    expect(rebuilt.workflowYaml).toContain('defaultCondition:');
    expect(rebuilt.workflowYaml).toContain('end: true');
    expect(rebuilt.workflowYaml).toContain('name: "branch1"');
  });

  it('accepts an event state whose name is still empty', () => {
    const eventStep = createStep('event', 'Wait');
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [{ ...eventStep, eventRefName: '' }],
    });
    expect(files.workflowYaml).toContain('eventRefs:');
    expect(files.workflowYaml).toContain('name: "Event"');

    const result = applyOrThrow(files);
    expect(result.session.steps[0].eventRefName).toBe('Event');
  });
});

describe('error definitions', () => {
  const errorFiles = (): WorkflowBuilderFiles => ({
    ...validFiles(),
    workflowYaml: `id: "errors-flow"
version: "1.0"
specVersion: "0.8"
name: "Errors flow"
start: "Start"
errors:
  - name: "HTTP_503"
    code: "503"
  - name: "*"
states:
  - name: "Start"
    type: operation
    actions:
      - name: "run"
    onErrors:
      - errorRef: "HTTP_503"
        end: true
      - errorRef: "*"
        transition: "Recover"
  - name: "Recover"
    type: operation
    actions:
      - name: "recover"
    end:
      terminate: true
`,
  });

  it('parses top-level errors and per-state onErrors', () => {
    const result = applyOrThrow(errorFiles());
    expect(
      result.session.advancedSettings.errors.map(error => error.code),
    ).toEqual(['503', '.*']);
    const [start, recover] = result.session.steps;
    expect(start.errorHandlers).toEqual([
      expect.objectContaining({ errorType: '503', action: 'end' }),
      expect.objectContaining({
        errorType: '.*',
        action: 'transition',
        transitionStepId: recover.id,
      }),
    ]);
  });

  it('keeps error definitions and handlers when rebuilding files', () => {
    const result = applyOrThrow(errorFiles());
    const rebuilt = buildWorkflowFiles(result.session);
    expect(rebuilt.workflowYaml).toContain('name: "HTTP_503"');
    expect(rebuilt.workflowYaml).toContain('name: "*"');
    expect(rebuilt.workflowYaml).toContain('onErrors:');
    expect(rebuilt.workflowYaml).toContain('errorRef: "HTTP_503"');
    expect(rebuilt.workflowYaml).toContain('errorRef: "*"');
  });

  it('rejects unsupported onErrors error references', () => {
    const errors = validateEditedWorkflowFiles({
      ...validFiles(),
      workflowYaml: `id: "demo"
version: "1.0"
specVersion: "0.8"
name: "Demo"
start: "Start"
states:
  - name: "Start"
    type: operation
    actions:
      - name: "run"
    onErrors:
      - errorRef: "HTTP_999"
        end: true
    end:
      terminate: true
`,
    });
    expect(errors[0]).toMatchObject({
      messageKey: 'builder.files.validation.onErrorsUnsupportedError',
      messageParams: { name: 'Start', error: 'HTTP_999' },
    });
  });

  it('rejects onErrors entries without end or transition', () => {
    const errors = validateEditedWorkflowFiles({
      ...validFiles(),
      workflowYaml: `id: "demo"
version: "1.0"
specVersion: "0.8"
name: "Demo"
start: "Start"
states:
  - name: "Start"
    type: operation
    actions:
      - name: "run"
    onErrors:
      - errorRef: "HTTP_503"
    end:
      terminate: true
`,
    });
    expect(errors[0]).toMatchObject({
      messageKey: 'builder.files.validation.onErrorsNeedsTarget',
      messageParams: { name: 'Start', error: 'HTTP_503' },
    });
  });
});

describe('input robustness', () => {
  it('rejects circular YAML anchors without throwing', () => {
    const files = {
      ...validFiles(),
      workflowYaml: `id: "circular"
constants:
  loop: &x
    self: *x
`,
    };

    const errors = validateEditedWorkflowFiles(files);
    expect(errors[0]).toMatchObject({
      file: 'workflowYaml',
      messageKey: 'builder.files.validation.circularYaml',
    });
    expect(() => applyEditedWorkflowFiles(files)).not.toThrow();
  });

  it('rejects functionRefs that are not defined in functions', () => {
    const files = {
      ...validFiles(),
      workflowYaml: `id: "functions"
version: "1.0"
specVersion: "0.8"
name: "Functions"
start: "Start"
functions:
  - name: "known"
    type: custom
    operation: "known"
states:
  - name: "Start"
    type: operation
    actions:
      - name: "run"
        functionRef:
          refName: "missing"
    end: true
`,
    };

    expect(validateEditedWorkflowFiles(files)[0]).toMatchObject({
      messageKey: 'builder.files.validation.functionNotDefined',
      messageParams: { name: 'Start', function: 'missing' },
    });
  });

  it('accepts functionRefs that match a defined function', () => {
    const files = {
      ...validFiles(),
      workflowYaml: `id: "functions"
version: "1.0"
specVersion: "0.8"
name: "Functions"
start: "Start"
functions:
  - name: "known"
    type: custom
    operation: "known"
states:
  - name: "Start"
    type: operation
    actions:
      - name: "run"
        functionRef:
          refName: "known"
    end: true
`,
    };

    expect(validateEditedWorkflowFiles(files)).toEqual([]);
  });

  it('clamps a huge wizard step count instead of freezing', () => {
    const files = {
      ...validFiles(),
      inputSchemaJson: JSON.stringify(
        {
          type: 'object',
          'x-orchestrator-wizard-step-count': 100000000,
          properties: {},
        },
        null,
        2,
      ),
    };

    const result = applyOrThrow(files);
    expect(result.session.questionSteps).toHaveLength(100);
    expect(collectFileAuthoringWarnings(files)).toEqual(
      expect.arrayContaining([
        {
          file: 'inputSchemaJson',
          messageKey: 'builder.files.notReadyWizardStepsCapped',
        },
      ]),
    );
  });

  it('does not warn for a normal wizard step count', () => {
    const files = {
      ...validFiles(),
      inputSchemaJson: JSON.stringify({
        type: 'object',
        'x-orchestrator-wizard-step-count': 3,
        properties: {},
      }),
    };

    expect(
      collectFileAuthoringWarnings(files).some(
        warning => warning.file === 'inputSchemaJson',
      ),
    ).toBe(false);
  });
});
