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
  createStarterWorkflowFiles,
  DEFAULT_BUILDER_IDENTITY,
  getBuilderFileName,
  resolveWorkflowFileId,
  slugifyWorkflowId,
} from './starterFiles';
import { DEFAULT_WORKFLOW_SPEC_VERSION } from './types';

describe('slugifyWorkflowId', () => {
  it('kebab-cases the workflow display name', () => {
    expect(slugifyWorkflowId('test name new')).toBe('test-name-new');
    expect(slugifyWorkflowId('New workflow')).toBe('new-workflow');
    expect(slugifyWorkflowId('---Hello---')).toBe('hello');
  });
});

describe('resolveWorkflowFileId', () => {
  it('falls back when the workflow id is empty or whitespace', () => {
    expect(resolveWorkflowFileId('')).toBe(DEFAULT_BUILDER_IDENTITY.workflowId);
    expect(resolveWorkflowFileId('   ')).toBe(
      DEFAULT_BUILDER_IDENTITY.workflowId,
    );
    expect(resolveWorkflowFileId('my-flow')).toBe('my-flow');
  });
});

describe('createStarterWorkflowFiles', () => {
  it('creates four starter files with spec 0.8 and empty output schema', () => {
    const files = createStarterWorkflowFiles(DEFAULT_BUILDER_IDENTITY);

    expect(files.workflowYaml).toContain(
      `specVersion: "${DEFAULT_WORKFLOW_SPEC_VERSION}"`,
    );
    expect(files.workflowYaml).toContain('id: "new-workflow"');
    expect(files.workflowYaml).toContain(
      'dataInputSchema: "schemas/new-workflow.schema.json"',
    );
    expect(files.workflowYaml).toContain('start: "Start"');
    expect(files.workflowYaml).toContain('type: operation');
    expect(files.workflowYaml).toContain('end:');
    expect(files.templateYaml).toContain('kind: Template');
    expect(files.inputSchemaJson).toContain('"type": "object"');
    expect(files.outputSchemaJson).toBe('');
  });

  it('uses the workflow id in YAML and starter filenames', () => {
    const identity = {
      ...DEFAULT_BUILDER_IDENTITY,
      name: 'test name new',
      description: 'test description',
      workflowId: 'test-name-new',
    };
    const files = createStarterWorkflowFiles(identity);

    expect(files.workflowYaml).toContain('id: "test-name-new"');
    expect(files.workflowYaml).toContain('name: "test name new"');
    expect(files.workflowYaml).toContain('description: "test description"');
    expect(files.workflowYaml).toContain(
      'dataInputSchema: "schemas/test-name-new.schema.json"',
    );
    const template = yaml.load(files.templateYaml) as {
      metadata: { name: string; title: string; description: string };
    };
    expect(template.metadata.name).toBe('test-name-new');
    expect(template.metadata.title).toBe('test name new');
    expect(template.metadata.description).toBe('test description');
    expect(getBuilderFileName('workflowYaml', identity.workflowId)).toBe(
      'test-name-new.sw.yaml',
    );
    expect(getBuilderFileName('inputSchemaJson', identity.workflowId)).toBe(
      'test-name-new.schema.json',
    );
    expect(getBuilderFileName('outputSchemaJson', identity.workflowId)).toBe(
      'test-name-new.output.schema.json',
    );
  });

  it('preserves an explicit empty canvas instead of reinjecting Start', () => {
    const files = createStarterWorkflowFiles({
      identity: DEFAULT_BUILDER_IDENTITY,
      steps: [],
    });

    expect(files.workflowYaml).toContain('states: []');
    expect(files.workflowYaml).not.toMatch(/start:\s*"/);
  });

  it('falls back to the default id when workflowId is empty', () => {
    const files = createStarterWorkflowFiles({
      ...DEFAULT_BUILDER_IDENTITY,
      workflowId: '  ',
    });

    expect(files.workflowYaml).toContain(
      `id: "${DEFAULT_BUILDER_IDENTITY.workflowId}"`,
    );
    expect(files.workflowYaml).toContain(
      `dataInputSchema: "schemas/${DEFAULT_BUILDER_IDENTITY.workflowId}.schema.json"`,
    );
    expect(getBuilderFileName('workflowYaml', '')).toBe(
      `${DEFAULT_BUILDER_IDENTITY.workflowId}.sw.yaml`,
    );
  });

  it('escapes quotes and newlines in starter YAML scalars', () => {
    const files = createStarterWorkflowFiles({
      ...DEFAULT_BUILDER_IDENTITY,
      name: 'Say "hello"',
      description: 'Line 1\nLine with "quotes"',
      workflowId: 'say-hello',
      version: '1.0"beta',
    });

    const template = yaml.load(files.templateYaml) as {
      metadata: { title: string; description: string };
      spec: { type: string; steps: Array<{ action: string }> };
    };
    expect(template.metadata.title).toBe('Say "hello"');
    expect(template.metadata.description).toBe('Line 1\nLine with "quotes"');
    expect(template.spec.type).toBe('workflow');
    expect(template.spec.steps[0]?.action).toBe('orchestrator:run');

    expect(files.workflowYaml).toContain('name: "Say \\"hello\\""');
    expect(files.workflowYaml).toContain(
      'description: "Line 1\\nLine with \\"quotes\\""',
    );
    expect(files.workflowYaml).toContain('version: "1.0\\"beta"');
    expect(files.workflowYaml).toContain('id: "say-hello"');
  });
});
