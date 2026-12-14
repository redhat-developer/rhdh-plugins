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

import { buildWorkflowFiles } from './buildWorkflowFiles';
import { createDefaultStartStep } from './steps';
import {
  DEFAULT_BUILDER_ADVANCED_SETTINGS,
  DEFAULT_BUILDER_CATALOG,
  DEFAULT_BUILDER_OUTPUT_SCHEMA,
  DEFAULT_WORKFLOW_SPEC_VERSION,
  type WorkflowBuilderAdvancedSettings,
  type WorkflowBuilderCatalog,
  type WorkflowBuilderFiles,
  type WorkflowBuilderFunction,
  type WorkflowBuilderIdentity,
  type WorkflowBuilderOutputSchema,
  type WorkflowBuilderQuestion,
  type WorkflowBuilderQuestionStep,
  type WorkflowBuilderStep,
} from './types';

export const DEFAULT_BUILDER_IDENTITY: WorkflowBuilderIdentity = {
  name: 'New workflow',
  description: '',
  workflowId: 'new-workflow',
  version: '1.0',
  specVersion: DEFAULT_WORKFLOW_SPEC_VERSION,
};

/**
 * Derives workflow id / filenames from the display name (kebab-case).
 * e.g. "test name new" → "test-name-new"
 */
export const slugifyWorkflowId = (name: string): string => {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');

  let start = 0;
  let end = slug.length;
  while (start < end && slug.charAt(start) === '-') {
    start += 1;
  }
  while (end > start && slug.charAt(end - 1) === '-') {
    end -= 1;
  }
  return slug.slice(start, end);
};

/** Prefer a non-empty id so starter filenames/YAML stay valid. */
export const resolveWorkflowFileId = (workflowId: string): string => {
  const trimmed = workflowId.trim();
  return trimmed !== '' ? trimmed : DEFAULT_BUILDER_IDENTITY.workflowId;
};

export type CreateStarterWorkflowFilesArgs = {
  identity?: WorkflowBuilderIdentity;
  steps?: WorkflowBuilderStep[];
  catalog?: WorkflowBuilderCatalog;
  functions?: WorkflowBuilderFunction[];
  questions?: WorkflowBuilderQuestion[];
  questionSteps?: WorkflowBuilderQuestionStep[];
  advancedSettings?: WorkflowBuilderAdvancedSettings;
  outputSchema?: WorkflowBuilderOutputSchema;
};

/**
 * Builds the starter set of 4 builder files for a from-scratch session.
 */
export const createStarterWorkflowFiles = (
  identityOrArgs:
    | WorkflowBuilderIdentity
    | CreateStarterWorkflowFilesArgs = DEFAULT_BUILDER_IDENTITY,
  stepsArg?: WorkflowBuilderStep[],
): WorkflowBuilderFiles => {
  // Back-compat: createStarterWorkflowFiles(identity, steps?)
  // Preserve an explicit empty canvas (`[]`); only default Start when steps
  // are omitted (undefined).
  if (
    identityOrArgs &&
    typeof identityOrArgs === 'object' &&
    'workflowId' in identityOrArgs &&
    !('identity' in identityOrArgs)
  ) {
    return buildWorkflowFiles({
      identity: identityOrArgs,
      steps: stepsArg !== undefined ? stepsArg : [createDefaultStartStep()],
      catalog: DEFAULT_BUILDER_CATALOG,
    });
  }

  const args = identityOrArgs as CreateStarterWorkflowFilesArgs;
  return buildWorkflowFiles({
    identity: args.identity ?? DEFAULT_BUILDER_IDENTITY,
    steps: args.steps !== undefined ? args.steps : [createDefaultStartStep()],
    catalog: args.catalog ?? DEFAULT_BUILDER_CATALOG,
    functions: args.functions ?? [],
    questions: args.questions ?? [],
    questionSteps: args.questionSteps,
    advancedSettings:
      args.advancedSettings ?? DEFAULT_BUILDER_ADVANCED_SETTINGS,
    outputSchema: args.outputSchema ?? DEFAULT_BUILDER_OUTPUT_SCHEMA,
  });
};

export const getBuilderFileName = (
  key: keyof WorkflowBuilderFiles,
  workflowId: string,
): string => {
  const fileId = resolveWorkflowFileId(workflowId);
  switch (key) {
    case 'workflowYaml':
      return `${fileId}.sw.yaml`;
    case 'templateYaml':
      return 'template.yaml';
    case 'inputSchemaJson':
      return `${fileId}.schema.json`;
    case 'outputSchemaJson':
      return `${fileId}.output.schema.json`;
    default:
      return fileId;
  }
};
