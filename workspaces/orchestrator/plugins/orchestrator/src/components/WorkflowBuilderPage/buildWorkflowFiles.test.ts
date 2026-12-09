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
  buildWorkflowFiles,
  derivedCallbackEventName,
  propertyKeyForQuestion,
} from './buildWorkflowFiles';
import { DEFAULT_BUILDER_IDENTITY } from './starterFiles';
import { appendStep, createDefaultStartStep, createStep } from './steps';
import {
  DEFAULT_BUILDER_ADVANCED_SETTINGS,
  DEFAULT_BUILDER_OUTPUT_SCHEMA,
  DEFAULT_OUTPUT_SUMMARY_MESSAGE,
  DEFAULT_WORKFLOW_SPEC_VERSION,
  type WorkflowBuilderFunction,
  type WorkflowBuilderOutputSchema,
  type WorkflowBuilderStep,
} from './types';

describe('buildWorkflowFiles', () => {
  it('serializes the five MVP step types under spec 0.8', () => {
    let steps = [createDefaultStartStep()];
    steps = appendStep(steps, createStep('inject', 'Inject data'));
    steps = appendStep(steps, createStep('switch', 'Choose path'));
    steps = appendStep(steps, createStep('event', 'Wait event'));
    steps = appendStep(steps, createStep('parallel', 'Fan out'));

    // Force deterministic ids for transition targets already set by appendStep.
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps,
    });

    expect(files.workflowYaml).toContain(
      `specVersion: "${DEFAULT_WORKFLOW_SPEC_VERSION}"`,
    );
    expect(files.workflowYaml).toContain('type: operation');
    expect(files.workflowYaml).toContain('type: inject');
    expect(files.workflowYaml).toContain('type: switch');
    expect(files.workflowYaml).toContain('type: event');
    expect(files.workflowYaml).toContain('type: parallel');
    expect(files.workflowYaml).toContain('dataConditions:');
    expect(files.workflowYaml).toContain('onEvents:');
    expect(files.workflowYaml).toContain('completionType: allOf');
  });

  it('serializes action arguments, error handlers, events, and isStart', () => {
    const start: WorkflowBuilderStep = {
      ...createDefaultStartStep('Begin'),
      isStart: true,
      end: false,
      transitionStepId: 'ev-1',
      actions: [
        {
          id: 'a1',
          name: 'callApi',
          functionRefName: 'function1',
          saveResponseAs: 'result',
          arguments: [
            {
              id: 'arg1',
              name: 'vmName',
              source: 'text',
            },
            {
              id: 'arg2',
              name: 'region',
              source: 'literal',
              literalValue: 'us-east-1',
            },
          ],
        },
      ],
      errorHandlers: [
        {
          id: 'e1',
          errorType: '400',
          action: 'end',
        },
      ],
    };
    const wait: WorkflowBuilderStep = {
      ...createStep('event', 'WaitSignal'),
      id: 'ev-1',
      isStart: false,
      eventRefName: 'ApprovalReceived',
      eventFunctionRefName: 'function1',
      end: true,
    };

    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [start, wait],
      functions: [
        {
          id: 'fn1',
          name: 'function1',
          type: 'rest',
          operation: 'https://api.example.com/v1',
          description: '',
        },
      ],
    });

    expect(files.workflowYaml).toContain('start: "Begin"');
    expect(files.workflowYaml).toContain('events:');
    expect(files.workflowYaml).toContain('name: "ApprovalReceived"');
    expect(files.workflowYaml).toContain('source: "/"');
    expect(files.workflowYaml).toContain('kind: consumed');
    expect(files.workflowYaml).toContain('arguments:');
    expect(files.workflowYaml).toContain('"vmName":');
    expect(files.workflowYaml).toContain('"region": "us-east-1"');
    expect(files.workflowYaml).toContain('toStateData: ".result"');
    expect(files.workflowYaml).toContain('errors:');
    expect(files.workflowYaml).toContain('name: "HTTP_400"');
    expect(files.workflowYaml).toContain('code: "400"');
    expect(files.workflowYaml).not.toContain('retries:');
    expect(files.workflowYaml).toContain('onErrors:');
    expect(files.workflowYaml).toContain('errorRef: "HTTP_400"');
    const onErrorsBlock = files.workflowYaml.slice(
      files.workflowYaml.indexOf('onErrors:'),
    );
    expect(onErrorsBlock).toContain('end: true');
    expect(onErrorsBlock).not.toContain('retryRef:');
    expect(files.workflowYaml).toContain('onEvents:');
    expect(files.workflowYaml).toContain('ApprovalReceived');
  });

  it('emits states: [] without a phantom start when the canvas is empty', () => {
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [],
    });

    expect(files.workflowYaml).toContain('states: []');
    expect(files.workflowYaml).not.toMatch(/start:\s*"/);
  });

  it('maps question answer types into the input schema', () => {
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [createDefaultStartStep()],
      questionSteps: [{ id: 'step-1', name: 'Step 1' }],
      questions: [
        {
          id: 'q1',
          title: 'Owner',
          stepId: 'step-1',
          answerType: 'entity',
          helpText: 'Pick the owning entity',
          defaultAnswer: '',
          dropdownOptions: '',
          required: true,
          hidden: false,
          readOnly: false,
          entityKind: 'Component',
        },
        {
          id: 'q2',
          title: 'Count',
          stepId: 'step-1',
          answerType: 'integer',
          helpText: '',
          defaultAnswer: '3',
          dropdownOptions: '',
          required: false,
          hidden: false,
          readOnly: false,
          minimum: 1,
          maximum: 10,
        },
        {
          id: 'q3',
          title: 'Teams',
          stepId: 'step-1',
          answerType: 'custom',
          helpText: '',
          defaultAnswer: 'Platform, SRE',
          dropdownOptions: '',
          required: false,
          hidden: false,
          readOnly: false,
          widget: 'ActiveMultiSelect',
          allowNewItems: true,
          fetch: {
            url: 'https://api.example.com/teams',
            method: 'GET',
            responseValue: 'data.teams',
            responseDefault: 'Platform, SRE',
            responseAutocomplete: 'data.allTeams',
            retrigger: 'current.owner, current.env',
            clearOnRetrigger: true,
            retryMaxAttempts: 2,
            retryDelay: 500,
            errorSilent: true,
          },
        },
      ],
      functions: [
        {
          id: 'fn1',
          name: 'function1',
          type: 'rest',
          operation: 'https://api.example.com/v1',
          description: 'demo',
        },
      ],
    });

    expect(files.inputSchemaJson).toContain('"ui:field": "EntityPicker"');
    expect(files.inputSchemaJson).toContain('"kind": "Component"');
    expect(files.inputSchemaJson).toContain('"catalogFilter"');
    expect(files.inputSchemaJson).toContain(
      '"ui:help": "Pick the owning entity"',
    );
    expect(files.inputSchemaJson).toContain('"type": "integer"');
    expect(files.inputSchemaJson).toContain('"default": 3');
    expect(files.inputSchemaJson).toContain('"minimum": 1');
    expect(files.inputSchemaJson).toContain('"maximum": 10');
    expect(files.inputSchemaJson).toContain('"ui:widget": "ActiveMultiSelect"');
    expect(files.inputSchemaJson).toContain('"type": "array"');
    expect(files.inputSchemaJson).toContain(
      '"items": {\n        "type": "string"\n      }',
    );
    expect(files.inputSchemaJson).toContain(
      '"default": [\n        "Platform",\n        "SRE"\n      ]',
    );
    expect(files.inputSchemaJson).toContain('"ui:allowNewItems": true');
    expect(files.inputSchemaJson).toContain('"ui:props"');
    expect(files.inputSchemaJson).toContain(
      '"fetch:url": "https://api.example.com/teams"',
    );
    expect(files.inputSchemaJson).toContain(
      '"fetch:response:value": "data.teams"',
    );
    expect(files.inputSchemaJson).toContain(
      '"fetch:response:autocomplete": "data.allTeams"',
    );
    expect(files.inputSchemaJson).toContain('"fetch:clearOnRetrigger": true');
    expect(files.inputSchemaJson).toContain('"fetch:retry:maxAttempts": 2');
    expect(files.inputSchemaJson).not.toContain('"allowMultiple": true');
    expect(files.inputSchemaJson).toContain('"x-orchestrator-wizard-step": 1');
    expect(files.workflowYaml).toContain('type: "rest"');
    expect(files.workflowYaml).toContain('function1');

    // Questions also mirror into catalog template.yaml parameters.
    expect(files.templateYaml).toContain('type: workflow');
    expect(files.templateYaml).toContain('title: Workflow inputs');
    expect(files.templateYaml).toContain('action: orchestrator:run');
    expect(files.templateYaml).toContain('ui:field: EntityPicker');
    expect(files.templateYaml).toContain('ui:help: Pick the owning entity');
    expect(files.templateYaml).toContain('x-orchestrator-wizard-step: 1');
    expect(files.templateYaml).toContain('type: integer');
  });

  it('serializes every answer type and custom widget into schema + template', () => {
    const stepId = 'step-1';
    const fetchFull = {
      url: 'https://api.example.com/items',
      method: 'POST' as const,
      headersJson: '{"Authorization":"Bearer token"}',
      bodyJson: '{"q":"test"}',
      responseValue: 'data.value',
      responseDefault: 'fallback',
      responseLabel: 'data.label',
      responseAutocomplete: 'data.auto',
      responseMandatory: 'data.must',
      retrigger: 'current.a, current.b',
      clearOnRetrigger: true,
      skipInitialValue: true,
      retryMaxAttempts: 3,
      retryDelay: 250,
      retryBackoff: 2,
      retryStatusCodes: '408, 429, 500',
      errorSilent: true,
      errorIgnoreUnready: true,
    };
    const validateFull = {
      url: 'https://api.example.com/validate',
      method: 'POST' as const,
      headersJson: '{"X-Check":"1"}',
      bodyJson: '{"value":"$${{current.field}}"}',
      retrigger: 'current.field',
    };
    const base = (
      id: string,
      title: string,
      answerType: 'string' | 'integer' | 'boolean' | 'entity' | 'custom',
      extra: Record<string, unknown> = {},
    ) => ({
      id,
      title,
      stepId,
      answerType,
      helpText: `Help for ${title}`,
      defaultAnswer: '',
      dropdownOptions: '',
      required: true,
      hidden: false,
      readOnly: false,
      ...extra,
    });

    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [createDefaultStartStep()],
      questionSteps: [{ id: stepId, name: 'Step 1' }],
      questions: [
        base('q-string', 'String question', 'string', {
          defaultAnswer: 'default-string',
          dropdownOptions: 'alpha, beta, gamma',
        }),
        base('q-integer', 'Integer question', 'integer', {
          defaultAnswer: '7',
          minimum: 1,
          maximum: 99,
        }),
        base('q-boolean', 'Boolean question', 'boolean'),
        base('q-entity', 'Entity question', 'entity', {
          entityKind: 'Component',
        }),
        base('q-ati', 'ActiveTextInput question', 'custom', {
          widget: 'ActiveTextInput',
          defaultAnswer: 'ati-default',
          placeholder: 'Type here',
          fetch: { ...fetchFull, method: 'GET', bodyJson: undefined },
          validate: validateFull,
        }),
        base('q-at', 'ActiveText question', 'custom', {
          widget: 'ActiveText',
          displayText: '**Hello** {{workflow}}',
          fetch: { ...fetchFull, method: 'GET' },
        }),
        base('q-ad', 'ActiveDropdown question', 'custom', {
          widget: 'ActiveDropdown',
          defaultAnswer: 'opt1',
          fetch: fetchFull,
          validate: {
            url: 'https://api.example.com/validate-opt',
            method: 'GET',
            retrigger: 'current.opt',
          },
        }),
        base('q-ams', 'ActiveMultiSelect question', 'custom', {
          widget: 'ActiveMultiSelect',
          defaultAnswer: 'a, b',
          allowNewItems: true,
          fetch: { ...fetchFull, responseDefault: 'a, b' },
          // URL only — emit should default validate:method to GET.
          validate: { url: 'https://api.example.com/validate' },
        }),
        base('q-ab', 'ActiveBoolean question', 'custom', {
          widget: 'ActiveBoolean',
          defaultAnswer: 'true',
          fetch: { ...fetchFull, responseDefault: 'true' },
        }),
        base('q-su', 'SchemaUpdater question', 'custom', {
          widget: 'SchemaUpdater',
          fetch: { ...fetchFull, method: 'GET' },
        }),
        base('q-ep', 'EntityPicker question', 'custom', {
          widget: 'EntityPicker',
          allowedKinds: ['Component', 'System'],
          catalogFilterKind: 'Component',
        }),
        base('q-rup', 'RepoUrlPicker question', 'custom', {
          widget: 'RepoUrlPicker',
          allowedKinds: ['Component'],
        }),
        base('q-op', 'OwnerPicker question', 'custom', {
          widget: 'OwnerPicker',
          allowedKinds: ['Group', 'User'],
          catalogFilterKind: 'Group',
        }),
        base('q-sel', 'Select question', 'custom', {
          widget: 'Select',
          selectableValues: 'red, green, blue',
          allowMultiple: true,
          defaultAnswer: 'red, green',
          placeholder: 'Pick colors',
        }),
      ],
    });

    const schema = JSON.parse(files.inputSchemaJson);
    expect(schema.required).toHaveLength(14);
    expect(schema.properties.string_question.enum).toEqual([
      'alpha',
      'beta',
      'gamma',
    ]);
    expect(schema.properties.integer_question).toMatchObject({
      type: 'integer',
      default: 7,
      minimum: 1,
      maximum: 99,
    });
    expect(schema.properties.boolean_question.type).toBe('boolean');
    expect(schema.properties.entity_question['ui:field']).toBe('EntityPicker');
    expect(schema.properties.activetextinput_question).toMatchObject({
      'ui:widget': 'ActiveTextInput',
      'ui:options': { placeholder: 'Type here' },
      default: 'ati-default',
    });
    expect(
      schema.properties.activetextinput_question['ui:props']['fetch:body'],
    ).toBeUndefined();
    expect(
      schema.properties.activetextinput_question['ui:props'],
    ).toMatchObject({
      'fetch:retry:backoff': 2,
      'fetch:retry:statusCodes': [408, 429, 500],
      'validate:url': 'https://api.example.com/validate',
      'validate:method': 'POST',
      'validate:headers': { 'X-Check': '1' },
      'validate:body': { value: '$${{current.field}}' },
      'validate:retrigger': ['current.field'],
    });
    expect(schema.properties.activetext_question['ui:props']['ui:text']).toBe(
      '**Hello** {{workflow}}',
    );
    expect(schema.properties.activetext_question.default).toBeUndefined();
    expect(schema.properties.activedropdown_question['ui:props']).toMatchObject(
      {
        'fetch:method': 'POST',
        'fetch:body': { q: 'test' },
        'fetch:response:label': 'data.label',
        'validate:url': 'https://api.example.com/validate-opt',
        'validate:method': 'GET',
        'validate:retrigger': ['current.opt'],
      },
    );
    expect(
      schema.properties.activedropdown_question['ui:props']['validate:body'],
    ).toBeUndefined();
    expect(schema.properties.activemultiselect_question).toMatchObject({
      type: 'array',
      'ui:widget': 'ActiveMultiSelect',
      default: ['a', 'b'],
    });
    expect(
      schema.properties.activemultiselect_question['ui:props'][
        'ui:allowNewItems'
      ],
    ).toBe(true);
    expect(
      schema.properties.activemultiselect_question['ui:props'],
    ).toMatchObject({
      'validate:url': 'https://api.example.com/validate',
      'validate:method': 'GET',
    });
    expect(schema.properties.activeboolean_question).toMatchObject({
      type: 'boolean',
      default: true,
      'ui:widget': 'ActiveBoolean',
    });
    expect(schema.properties.schemaupdater_question['ui:widget']).toBe(
      'SchemaUpdater',
    );
    expect(schema.properties.entitypicker_question['ui:field']).toBe(
      'EntityPicker',
    );
    expect(schema.properties.repourlpicker_question['ui:field']).toBe(
      'RepoUrlPicker',
    );
    expect(schema.properties.ownerpicker_question['ui:field']).toBe(
      'OwnerPicker',
    );
    expect(schema.properties.select_question).toMatchObject({
      type: 'array',
      'ui:widget': 'Select',
      'ui:options': {
        items: ['red', 'green', 'blue'],
        allowMultiple: true,
        placeholder: 'Pick colors',
      },
      default: ['red', 'green'],
    });

    expect(files.templateYaml).toContain('kind: Template');
    expect(files.templateYaml).toContain('action: orchestrator:run');
    expect(files.templateYaml).toContain('ui:widget: ActiveMultiSelect');
    expect(files.templateYaml).toContain('ui:allowNewItems: true');
    expect(files.templateYaml).toContain('allowMultiple: true');
    expect(files.templateYaml).toContain('fetch:method: POST');
    expect(files.templateYaml).toContain('q: test');
    expect(files.templateYaml).toContain('type: integer');
    expect(files.templateYaml).toContain('minimum: 1');
  });

  it('keeps unique schema keys when question titles collide', () => {
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [createDefaultStartStep()],
      questionSteps: [{ id: 'step-1', name: 'Step 1' }],
      questions: [
        {
          id: 'question-aaa11111-bbbb-cccc-dddd-eeeeeeeeeeee',
          title: 'Question 3',
          stepId: 'step-1',
          answerType: 'string',
          helpText: '',
          defaultAnswer: '',
          dropdownOptions: '',
          required: true,
          hidden: false,
          readOnly: false,
        },
        {
          id: 'question-ffff2222-bbbb-cccc-dddd-eeeeeeeeeeee',
          title: 'Question 3',
          stepId: 'step-1',
          answerType: 'integer',
          helpText: '',
          defaultAnswer: '2',
          dropdownOptions: '',
          required: false,
          hidden: false,
          readOnly: false,
        },
      ],
    });

    const schema = JSON.parse(files.inputSchemaJson) as {
      properties: Record<string, { type?: string; title?: string }>;
    };
    const keys = Object.keys(schema.properties);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe('question_3');
    expect(keys[1]).toMatch(/^question_3_/);
    expect(schema.properties[keys[0]].type).toBe('string');
    expect(schema.properties[keys[1]].type).toBe('integer');
    expect(files.templateYaml).toContain(keys[0]);
    expect(files.templateYaml).toContain(keys[1]);
  });

  it('always serializes function operation (required in SW 0.8)', () => {
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [createDefaultStartStep()],
      functions: [
        {
          id: 'fn1',
          name: 'sysout',
          type: 'custom',
          operation: 'sysout',
          description: '',
        },
        {
          id: 'fn2',
          name: 'legacyEmpty',
          type: 'rest',
          operation: '  ',
          description: '',
        },
      ],
    });

    expect(files.workflowYaml).toContain('name: "sysout"');
    expect(files.workflowYaml).toContain('operation: "sysout"');
    expect(files.workflowYaml).toContain('name: "legacyEmpty"');
    // Even blank in-memory values still emit the required field.
    expect(files.workflowYaml).toMatch(
      /name: "legacyEmpty"[\s\S]*?operation: ""/,
    );
  });

  it('emits terminate when a step has neither end nor transition', () => {
    const dangling = {
      ...createStep('operation', 'Dangling'),
      id: 'd1',
      isStart: true,
      end: false,
      transitionStepId: undefined,
      actions: [],
    };
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [dangling],
    });
    expect(files.workflowYaml).toContain('end:');
    expect(files.workflowYaml).toContain('terminate: true');
  });

  it('emits end on switch conditions without a target', () => {
    const sw = {
      ...createStep('switch', 'Choose'),
      id: 'sw1',
      isStart: true,
      end: false,
      switchConditions: [
        {
          id: 'c1',
          source: 'custom' as const,
          expression: '${ .ok }',
          transitionStepId: undefined,
        },
      ],
    };
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [sw],
    });
    expect(files.workflowYaml).toMatch(
      /condition: "\$\{ \.ok \}"[\s\S]*?end: true/,
    );
  });

  it('emits step error handlers as onErrors with HTTP error refs', () => {
    const inject = {
      ...createStep('inject', 'Inject'),
      id: 'i1',
      isStart: true,
      end: true,
      errorHandlers: [
        {
          id: 'e1',
          errorType: '500' as const,
          action: 'end' as const,
        },
      ],
    };
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [inject],
    });
    expect(files.workflowYaml).not.toContain('retries:');
    expect(files.workflowYaml).toContain('onErrors:');
    expect(files.workflowYaml).toContain('errorRef: "HTTP_500"');
    expect(files.workflowYaml).toContain('name: "HTTP_500"');
    expect(files.workflowYaml).toContain('code: "500"');
  });

  it('uniquifies duplicate state names in transitions', () => {
    const a = {
      ...createStep('operation', 'Same'),
      id: 'a1',
      isStart: true,
      end: false,
      transitionStepId: 'b1',
      actions: [],
    };
    const b = {
      ...createStep('operation', 'Same'),
      id: 'b1',
      isStart: false,
      end: true,
      actions: [],
    };
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [a, b],
    });
    expect(files.workflowYaml).toContain('name: "Same"');
    expect(files.workflowYaml).toContain('name: "Same_2"');
    expect(files.workflowYaml).toContain('transition: "Same_2"');
  });

  it('supports ui:hidden and ui:widget hidden as separate controls', () => {
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [createDefaultStartStep()],
      questionSteps: [{ id: 'step-1', name: 'Step 1' }],
      questions: [
        {
          id: 'q-ui-hidden',
          title: 'Question 1',
          stepId: 'step-1',
          answerType: 'string',
          helpText: '',
          defaultAnswer: 'test',
          dropdownOptions: '',
          required: false,
          hidden: true,
          hiddenWidget: false,
          readOnly: false,
        },
        {
          id: 'q-widget-hidden',
          title: 'Question 2',
          stepId: 'step-1',
          answerType: 'string',
          helpText: '',
          defaultAnswer: 'secret',
          dropdownOptions: '',
          required: false,
          hidden: false,
          hiddenWidget: true,
          readOnly: false,
        },
        {
          id: 'q-ati-hidden',
          title: 'Question 3',
          stepId: 'step-1',
          answerType: 'custom',
          helpText: '',
          defaultAnswer: '',
          dropdownOptions: '',
          required: false,
          hidden: true,
          hiddenWidget: false,
          readOnly: false,
          widget: 'ActiveTextInput',
        },
        {
          id: 'q-both',
          title: 'Question 4',
          stepId: 'step-1',
          answerType: 'custom',
          helpText: '',
          defaultAnswer: 'x',
          dropdownOptions: '',
          required: false,
          hidden: true,
          hiddenWidget: true,
          readOnly: false,
          widget: 'ActiveTextInput',
        },
      ],
    });
    const schema = JSON.parse(files.inputSchemaJson) as {
      properties: {
        question_1: Record<string, unknown>;
        question_2: Record<string, unknown>;
        question_3: Record<string, unknown>;
        question_4: Record<string, unknown>;
      };
    };
    // ui:hidden only — default text widget kept
    expect(schema.properties.question_1['ui:hidden']).toBe(true);
    expect(schema.properties.question_1['ui:widget']).toBeUndefined();
    // ui:widget hidden only
    expect(schema.properties.question_2['ui:widget']).toBe('hidden');
    expect(schema.properties.question_2['ui:hidden']).toBeUndefined();
    // Active* + ui:hidden
    expect(schema.properties.question_3['ui:widget']).toBe('ActiveTextInput');
    expect(schema.properties.question_3['ui:hidden']).toBe(true);
    // Both: hidden widget wins over ActiveTextInput; ui:hidden still set
    expect(schema.properties.question_4['ui:widget']).toBe('hidden');
    expect(schema.properties.question_4['ui:hidden']).toBe(true);
  });

  it('does not emit EntityPicker when entity question uses hidden widget', () => {
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [createDefaultStartStep()],
      questionSteps: [{ id: 'step-1', name: 'Step 1' }],
      questions: [
        {
          id: 'q-entity-hidden',
          title: 'Hidden entity',
          stepId: 'step-1',
          answerType: 'entity',
          helpText: '',
          defaultAnswer: 'component:default/demo',
          dropdownOptions: '',
          required: false,
          hidden: false,
          hiddenWidget: true,
          readOnly: false,
          entityKind: 'Component',
        },
      ],
    });
    const schema = JSON.parse(files.inputSchemaJson) as {
      properties: { hidden_entity: Record<string, unknown> };
    };
    expect(schema.properties.hidden_entity['ui:widget']).toBe('hidden');
    expect(schema.properties.hidden_entity['ui:field']).toBeUndefined();
  });

  it('omits wizard-step for orphan question stepId', () => {
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [createDefaultStartStep()],
      questionSteps: [{ id: 'step-1', name: 'Step 1' }],
      questions: [
        {
          id: 'q-orphan',
          title: 'Orphan',
          stepId: 'missing-step',
          answerType: 'string',
          helpText: '',
          defaultAnswer: '',
          dropdownOptions: '',
          required: false,
          hidden: false,
          readOnly: false,
        },
      ],
    });
    const schema = JSON.parse(files.inputSchemaJson) as {
      properties: { orphan: Record<string, unknown> };
    };
    expect(schema.properties.orphan).toBeDefined();
    expect(
      schema.properties.orphan['x-orchestrator-wizard-step'],
    ).toBeUndefined();
  });

  it('emits Advanced settings constants, secrets, errors, and timeouts', () => {
    const start = createDefaultStartStep();
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [start],
      advancedSettings: {
        ...DEFAULT_BUILDER_ADVANCED_SETTINGS,
        errors: [
          {
            id: 'e1',
            code: '500',
            action: 'end',
          },
          {
            id: 'e2',
            code: '.*',
            action: 'end',
          },
        ],
        constants: [
          { id: 'c1', name: 'region', value: 'us-east-1' },
          { id: 'c2', name: 'retries', value: '3' },
          {
            id: 'c3',
            name: 'AGE',
            value: '{"MIN_ADULT":18}',
          },
        ],
        secrets: [{ id: 's1', name: 'apiToken' }],
        runtime: {
          expressionLang: 'jsonpath',
          executionTimeout: 'PT30M',
          interruptOnTimeout: true,
          runBeforeStepId: undefined,
        },
      },
    });

    expect(files.workflowYaml).toContain('expressionLang: "jsonpath"');
    expect(files.workflowYaml).toContain('constants:');
    expect(files.workflowYaml).toContain('"region": "us-east-1"');
    expect(files.workflowYaml).toContain('"retries": 3');
    expect(files.workflowYaml).toContain('"AGE":');
    expect(files.workflowYaml).toContain('MIN_ADULT: 18');
    expect(files.workflowYaml).toContain('secrets:');
    expect(files.workflowYaml).toContain('- "apiToken"');
    expect(files.workflowYaml).toContain('name: "HTTP_500"');
    expect(files.workflowYaml).toContain('code: "500"');
    // SW 0.8: catch-all is name "*" with no code
    expect(files.workflowYaml).toContain('name: "*"');
    expect(files.workflowYaml).not.toMatch(/name: "\*"\n\s+code:/);
    expect(files.workflowYaml).toContain('timeouts:');
    expect(files.workflowYaml).toContain('duration: "PT30M"');
    expect(files.workflowYaml).toContain('interrupt: true');
    expect(files.workflowYaml).toContain('onErrors:');
    expect(files.workflowYaml).toContain('errorRef: "HTTP_500"');
    expect(files.workflowYaml).toContain('errorRef: "*"');
  });

  it('deduplicates constant and secret names in YAML', () => {
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [createDefaultStartStep()],
      advancedSettings: {
        ...DEFAULT_BUILDER_ADVANCED_SETTINGS,
        constants: [
          { id: 'c1', name: 'region', value: 'us-east-1' },
          { id: 'c2', name: 'region', value: 'eu-west-1' },
        ],
        secrets: [
          { id: 's1', name: 'apiToken' },
          { id: 's2', name: 'apiToken' },
        ],
      },
    });

    expect(files.workflowYaml.match(/"region":/g)).toHaveLength(1);
    expect(files.workflowYaml).toContain('"region": "eu-west-1"');
    expect(files.workflowYaml.match(/- "apiToken"/g)).toHaveLength(1);
  });

  it('omits interrupt when false (SW 0.8 default)', () => {
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [createDefaultStartStep()],
      advancedSettings: {
        ...DEFAULT_BUILDER_ADVANCED_SETTINGS,
        runtime: {
          ...DEFAULT_BUILDER_ADVANCED_SETTINGS.runtime,
          executionTimeout: 'PT1H',
          interruptOnTimeout: false,
        },
      },
    });
    expect(files.workflowYaml).toContain('duration: "PT1H"');
    expect(files.workflowYaml).not.toContain('interrupt:');
  });

  it('serializes sleep, callback, and foreach (SW 0.8)', () => {
    const sleepStep: WorkflowBuilderStep = {
      ...createStep('sleep', 'Pause briefly'),
      id: 'sleep-1',
      isStart: true,
      end: false,
      transitionStepId: 'cb-1',
      sleepDuration: 'PT10S',
    };
    const callbackStep: WorkflowBuilderStep = {
      ...createStep('callback', 'Await reply'),
      id: 'cb-1',
      isStart: false,
      end: false,
      transitionStepId: 'fe-1',
      callbackFunctionRefName: 'notify',
      callbackEventTimeout: 'PT30S',
    };
    const foreachStep: WorkflowBuilderStep = {
      ...createStep('foreach', 'Process items'),
      id: 'fe-1',
      isStart: false,
      end: true,
      foreachCollection: '${ .items }',
      foreachMode: 'parallel',
      actions: [
        {
          id: 'fa1',
          name: 'handleItem',
          functionRefName: 'processItem',
          saveResponseAs: 'itemResult',
        },
      ],
    };

    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [sleepStep, callbackStep, foreachStep],
      functions: [
        {
          id: 'fn-notify',
          name: 'notify',
          type: 'custom',
          operation: 'sysout',
          description: '',
        },
        {
          id: 'fn-process',
          name: 'processItem',
          type: 'custom',
          operation: 'https://api.example.com/item',
          description: '',
        },
      ],
    });

    expect(files.workflowYaml).toContain('type: sleep');
    expect(files.workflowYaml).toContain('duration: "PT10S"');
    expect(files.workflowYaml).toContain('type: callback');
    expect(files.workflowYaml).toContain('action:');
    expect(files.workflowYaml).toContain('functionRef: "notify"');
    expect(files.workflowYaml).toContain('eventRef: "Await replyCompleted"');
    expect(files.workflowYaml).toContain('eventTimeout: "PT30S"');
    expect(files.workflowYaml).toMatch(
      /events:[\s\S]*name: "Await replyCompleted"[\s\S]*source: "\/"[\s\S]*kind: consumed/,
    );
    expect(files.workflowYaml).toContain('type: foreach');
    expect(files.workflowYaml).toContain('inputCollection: "${ .items }"');
    expect(files.workflowYaml).toContain('mode: parallel');
    expect(files.workflowYaml).toContain('name: "handleItem"');
    expect(files.workflowYaml).toContain('functionRef: "processItem"');
    expect(files.workflowYaml).toContain('toStateData: ".itemResult"');
  });

  it('serializes all eight step types with expected SW 0.8 shapes', () => {
    const fns: WorkflowBuilderFunction[] = [
      {
        id: 'fn1',
        name: 'function1',
        type: 'custom',
        operation: 'sysout',
        description: '',
      },
    ];
    const steps: WorkflowBuilderStep[] = [
      {
        ...createStep('operation', 'Op'),
        id: 'op',
        isStart: true,
        end: false,
        transitionStepId: 'inj',
        actions: [
          {
            id: 'a1',
            name: 'call',
            functionRefName: 'function1',
          },
        ],
      },
      {
        ...createStep('inject', 'Inj'),
        id: 'inj',
        end: false,
        transitionStepId: 'sw',
        dataFields: [
          {
            id: 'd1',
            key: 'region',
            source: 'literal',
            literalValue: 'us-east-1',
          },
        ],
      },
      {
        ...createStep('switch', 'Sw'),
        id: 'sw',
        end: false,
        switchConditions: [
          {
            id: 'c1',
            expression: 'approved',
            source: 'runParameter',
            transitionStepId: 'ev',
          },
        ],
        switchDefaultTransitionStepId: 'par',
      },
      {
        ...createStep('event', 'Ev'),
        id: 'ev',
        end: false,
        transitionStepId: 'par',
        eventRefName: 'ApprovalDone',
      },
      {
        ...createStep('parallel', 'Par'),
        id: 'par',
        end: false,
        transitionStepId: 'sl',
        parallelBranches: [
          {
            id: 'b1',
            name: 'branch1',
            functionRefName: 'function1',
          },
        ],
      },
      {
        ...createStep('sleep', 'Sl'),
        id: 'sl',
        end: false,
        transitionStepId: 'cb',
        sleepDuration: 'PT5S',
      },
      {
        ...createStep('callback', 'Cb'),
        id: 'cb',
        end: false,
        transitionStepId: 'fe',
        callbackFunctionRefName: 'function1',
        callbackEventTimeout: 'PT30S',
      },
      {
        ...createStep('foreach', 'Fe'),
        id: 'fe',
        end: true,
        foreachCollection: '${ .items }',
        foreachMode: 'sequential',
        actions: [
          {
            id: 'fa1',
            name: 'each',
            functionRefName: 'function1',
          },
        ],
      },
    ];

    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps,
      functions: fns,
      questions: [
        {
          id: 'q1',
          title: 'Region',
          stepId: 'step-1',
          answerType: 'string',
          helpText: '',
          defaultAnswer: '',
          dropdownOptions: '',
          required: true,
          hidden: false,
          readOnly: false,
        },
      ],
    });

    expect(files.workflowYaml).toContain('type: operation');
    expect(files.workflowYaml).toContain('type: inject');
    expect(files.workflowYaml).toContain('type: switch');
    expect(files.workflowYaml).toContain('type: event');
    expect(files.workflowYaml).toContain('type: parallel');
    expect(files.workflowYaml).toContain('type: sleep');
    expect(files.workflowYaml).toContain('type: callback');
    expect(files.workflowYaml).toContain('type: foreach');
    expect(files.workflowYaml).toContain('duration: "PT5S"');
    expect(files.workflowYaml).toContain('eventRef: "CbCompleted"');
    expect(files.workflowYaml).toContain('eventTimeout: "PT30S"');
    expect(files.workflowYaml).toContain('inputCollection: "${ .items }"');
    expect(files.workflowYaml).toContain('mode: sequential');
    expect(files.workflowYaml).toContain('transition: "Inj"');
    expect(files.inputSchemaJson).toContain('"region"');
    expect(files.inputSchemaJson).toContain('"type": "string"');
  });

  it('emits custom CloudEvent source and type for consumed events', () => {
    const wait: WorkflowBuilderStep = {
      ...createStep('event', 'WaitSignal'),
      id: 'ev-1',
      isStart: true,
      eventRefName: 'order.created',
      eventSource: 'https://orders.example.com',
      eventType: 'com.example.order.created',
      end: true,
    };
    const callback: WorkflowBuilderStep = {
      ...createStep('callback', 'Ask human'),
      id: 'cb-1',
      callbackFunctionRefName: 'function1',
      callbackEventSource: '/approvals',
      callbackEventType: 'com.example.approval.done',
      end: true,
    };

    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [wait, callback],
      functions: [
        {
          id: 'fn1',
          name: 'function1',
          type: 'custom',
          operation: 'sysout',
          description: '',
        },
      ],
    });

    expect(files.workflowYaml).toContain('name: "order.created"');
    expect(files.workflowYaml).toContain(
      'source: "https://orders.example.com"',
    );
    expect(files.workflowYaml).toContain('type: "com.example.order.created"');
    expect(files.workflowYaml).toContain('name: "Ask humanCompleted"');
    expect(files.workflowYaml).toContain('source: "/approvals"');
    expect(files.workflowYaml).toContain('type: "com.example.approval.done"');
    expect(files.workflowYaml).toContain('kind: consumed');
  });

  it('uses parallel state-level next only (does not lift branch Connected-to)', () => {
    const joinNext: WorkflowBuilderStep = {
      ...createStep('operation', 'AfterJoin'),
      id: 'after',
      end: true,
      actions: [{ id: 'a0', name: 'action', functionRefName: 'function1' }],
    };
    const branch1: WorkflowBuilderStep = {
      ...createStep('operation', 'Branch 1'),
      id: 'b1',
      end: true,
      actions: [{ id: 'a1', name: 'action', functionRefName: 'function1' }],
    };
    const branch2: WorkflowBuilderStep = {
      ...createStep('operation', 'Branch 2'),
      id: 'b2',
      end: true,
      actions: [{ id: 'a2', name: 'action', functionRefName: 'function1' }],
    };
    const parallel: WorkflowBuilderStep = {
      ...createStep('parallel', 'Fan out'),
      id: 'p1',
      isStart: true,
      end: false,
      // State-level join next (SW 0.8)
      transitionStepId: 'after',
      parallelBranches: [
        {
          id: 'br1',
          name: 'branch1',
          functionRefName: 'function1',
          // Canvas fan-out only — must not become parallel.transition
          transitionStepId: 'b1',
        },
        {
          id: 'br2',
          name: 'branch2',
          functionRefName: 'function1',
          transitionStepId: 'b2',
        },
      ],
      parallelCompletionType: 'allOf',
    };

    const withJoin = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [parallel, branch1, branch2, joinNext],
      functions: [
        {
          id: 'fn1',
          name: 'function1',
          type: 'custom',
          operation: 'sysout',
          description: '',
        },
      ],
    });

    expect(withJoin.workflowYaml).toMatch(
      /name: "Fan out"[\s\S]*?transition: "AfterJoin"/,
    );
    expect(withJoin.workflowYaml).not.toMatch(
      /name: "Fan out"[\s\S]*?transition: "Branch 1"/,
    );
    // Canvas fan-out children are not SW states (avoids unreachable duplicates)
    expect(withJoin.workflowYaml).not.toContain('name: "Branch 1"');
    expect(withJoin.workflowYaml).not.toContain('name: "Branch 2"');
    expect(withJoin.workflowYaml).toContain('name: "AfterJoin"');

    const noJoin: WorkflowBuilderStep = {
      ...parallel,
      transitionStepId: undefined,
      end: false,
    };
    const withoutJoin = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [noJoin, branch1, branch2],
      functions: [
        {
          id: 'fn1',
          name: 'function1',
          type: 'custom',
          operation: 'sysout',
          description: '',
        },
      ],
    });

    // No state-level next → end (not Branch 1 from canvas Connected-to)
    expect(withoutJoin.workflowYaml).toMatch(
      /name: "Fan out"[\s\S]*?end:\s*\n\s*terminate: true/,
    );
    expect(withoutJoin.workflowYaml).not.toMatch(
      /name: "Fan out"[\s\S]*?transition: "Branch/,
    );
    expect(withoutJoin.workflowYaml).not.toContain('name: "Branch 1"');
    expect(withoutJoin.workflowYaml).not.toContain('name: "Branch 2"');
  });

  it('skips incomplete inject data fields when serializing', () => {
    const regionKey = propertyKeyForQuestion('Region', 'q-region');
    const inject: WorkflowBuilderStep = {
      ...createStep('inject', 'Seed'),
      id: 'inj',
      isStart: true,
      end: true,
      dataFields: [
        {
          id: 'd1',
          key: 'emptyLiteral',
          source: 'literal',
          literalValue: '',
        },
        {
          id: 'd2',
          key: 'zone',
          source: 'literal',
          literalValue: 'us-east-1',
        },
        {
          id: 'd3',
          key: 'missing_question',
          source: 'text',
        },
        {
          id: 'd4',
          key: regionKey,
          source: 'text',
        },
        {
          id: 'd5',
          key: '',
          source: 'literal',
          literalValue: 'ignored',
        },
      ],
    };

    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [inject],
      questions: [
        {
          id: 'q-region',
          title: 'Region',
          stepId: 'step-1',
          answerType: 'string',
          helpText: '',
          defaultAnswer: '',
          dropdownOptions: '',
          required: false,
          hidden: false,
          readOnly: false,
        },
      ],
    });

    expect(files.workflowYaml).toContain('"zone": "us-east-1"');
    expect(files.workflowYaml).toContain(
      `"${regionKey}": "\${ .${regionKey} }"`,
    );
    expect(files.workflowYaml).not.toContain('emptyLiteral');
    expect(files.workflowYaml).not.toContain('missing_question');
  });

  it('emits data: {} when every inject data field is incomplete', () => {
    const inject: WorkflowBuilderStep = {
      ...createStep('inject', 'Seed'),
      id: 'inj',
      isStart: true,
      end: true,
      dataFields: [
        {
          id: 'd1',
          key: 'emptyLiteral',
          source: 'literal',
          literalValue: '',
        },
        {
          id: 'd2',
          key: 'missing',
          source: 'text',
        },
      ],
    };
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [inject],
    });
    expect(files.workflowYaml).toContain('data: {}');
    expect(files.workflowYaml).not.toMatch(/data:\s*\n\s*end:/);
  });

  it('derives callback event names from the uniquified state name', () => {
    const callback: WorkflowBuilderStep = {
      ...createStep('callback', 'Await approval'),
      id: 'cb',
      isStart: true,
      end: true,
      callbackFunctionRefName: 'function1',
    };
    expect(derivedCallbackEventName(callback, [callback])).toBe(
      'Await approvalCompleted',
    );

    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [callback],
      functions: [
        {
          id: 'fn1',
          name: 'function1',
          type: 'custom',
          operation: 'sysout',
          description: '',
        },
      ],
    });
    expect(files.workflowYaml).toContain('eventRef: "Await approvalCompleted"');
    expect(files.workflowYaml).toContain('name: "Await approvalCompleted"');
  });

  it('serializes a cyclic transition loop as SW 0.8 state transitions', () => {
    const start: WorkflowBuilderStep = {
      ...createDefaultStartStep('Start'),
      id: 'start',
      isStart: true,
      end: false,
      transitionStepId: 'step-2',
      actions: [
        {
          id: 'a1',
          name: 'action',
          functionRefName: 'function1',
        },
      ],
    };
    const step2: WorkflowBuilderStep = {
      ...createStep('operation', 'Step 2'),
      id: 'step-2',
      end: false,
      transitionStepId: 'start',
      actions: [
        {
          id: 'a2',
          name: 'action',
          functionRefName: 'function1',
        },
      ],
    };

    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [start, step2],
      functions: [
        {
          id: 'fn-1',
          name: 'function1',
          operation: 'sysout',
          type: 'custom',
          description: '',
        },
      ],
    });

    expect(files.workflowYaml).toContain('specVersion: "0.8"');
    expect(files.workflowYaml).toContain('start: "Start"');
    // Start → Step 2 → Start (no end on either; both are transitions)
    expect(files.workflowYaml).toMatch(
      /name: "Start"[\s\S]*?transition: "Step 2"/,
    );
    expect(files.workflowYaml).toMatch(
      /name: "Step 2"[\s\S]*?transition: "Start"/,
    );
    expect(files.workflowYaml).not.toMatch(
      /name: "Step 2"[\s\S]*?end:\s*\n\s*terminate/,
    );
    expect(files.inputSchemaJson).toContain(
      `"title": "${DEFAULT_BUILDER_IDENTITY.name} parameters"`,
    );
  });

  it('keeps output schema empty until enabled', () => {
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [createDefaultStartStep()],
      outputSchema: DEFAULT_BUILDER_OUTPUT_SCHEMA,
    });

    expect(files.outputSchemaJson).toBe('');
    expect(files.workflowYaml).not.toContain('workflow-output-schema');
  });

  it('emits output schema extension, summary, next workflows, and outputs', () => {
    const outputSchema: WorkflowBuilderOutputSchema = {
      enabled: true,
      includeSummary: true,
      summaryMessage: DEFAULT_OUTPUT_SUMMARY_MESSAGE,
      includeNextWorkflows: true,
      nextWorkflows: [
        { id: 'greeting-workflow', name: 'Greeting Workflow' },
        { id: 'flowmaster', name: 'FlowMaster' },
      ],
      outputs: [
        {
          id: 'out-1',
          key: 'projectName',
          source: '.projectName',
          format: 'text',
        },
        {
          id: 'out-2',
          key: 'repoUrl',
          source: '.repo.url',
          format: 'link',
        },
      ],
    };

    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [createDefaultStartStep()],
      outputSchema,
    });

    expect(files.workflowYaml).toContain('extensions:');
    expect(files.workflowYaml).toContain('extensionid: workflow-output-schema');
    expect(files.workflowYaml).toContain(
      'outputSchema: "schemas/new-workflow.output.schema.json"',
    );

    const schema = JSON.parse(files.outputSchemaJson);
    expect(schema.title).toBe('New workflow result');
    expect(schema.properties.result.properties.message.default).toBe(
      DEFAULT_OUTPUT_SUMMARY_MESSAGE,
    );
    expect(
      schema.properties.result.properties.nextWorkflows.items.properties.id
        .enum,
    ).toEqual(['greeting-workflow', 'flowmaster']);
    expect(
      schema.properties.result.properties.nextWorkflows.items.properties.name
        .enum,
    ).toEqual(['Greeting Workflow', 'FlowMaster']);
    expect(schema['x-orchestrator-outputs']).toEqual([
      { key: 'projectName', format: 'text', source: '.projectName' },
      { key: 'repoUrl', format: 'link', source: '.repo.url' },
    ]);
  });

  it('omits message and nextWorkflows when those options are off', () => {
    const files = buildWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [createDefaultStartStep()],
      outputSchema: {
        enabled: true,
        includeSummary: false,
        summaryMessage: DEFAULT_OUTPUT_SUMMARY_MESSAGE,
        includeNextWorkflows: false,
        nextWorkflows: [],
        outputs: [],
      },
    });

    const schema = JSON.parse(files.outputSchemaJson);
    expect(schema.properties.result.properties.outputs).toBeDefined();
    expect(schema.properties.result.properties.message).toBeUndefined();
    expect(schema.properties.result.properties.nextWorkflows).toBeUndefined();
    expect(schema['x-orchestrator-outputs']).toEqual([]);
  });
});
