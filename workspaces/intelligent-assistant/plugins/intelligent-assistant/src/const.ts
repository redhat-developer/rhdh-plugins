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
  NotebookPromptKey,
  SamplePromptKey,
  SamplePrompts,
} from './types';

/**
 * Local mirror of PatternFly ChatbotDisplayMode string values.
 * Keeps the always-loaded FAB / drawer-provider graph free of
 * `@patternfly/chatbot` for these constants alone.
 */
export enum ChatbotDisplayMode {
  default = 'default',
  embedded = 'embedded',
  docked = 'docked',
  fullscreen = 'fullscreen',
  drawer = 'drawer',
}

export const TEMP_CONVERSATION_ID = 'temp-conversation-id';

export const LIGHTSPEED_APP_DRAWER_ID = 'intelligent-assistant';

/**
 * Default docked drawer width in px.
 * Matches PatternFly Chatbot’s default panel width (`width: 30rem` ≈ 480px at 16px root).
 */
export const LIGHTSPEED_DOCKED_DRAWER_WIDTH_PX = 480;

// Translation keys for disclaimers
export const FUNCTION_DISCLAIMER_WITHOUT_QUESTION_VALIDATION_KEY =
  'disclaimer.withoutValidation';
export const FUNCTION_DISCLAIMER_KEY = 'disclaimer';

const createPrompt = (
  titleKey: SamplePromptKey,
  messageKey: SamplePromptKey,
) => {
  return { titleKey, messageKey };
};

export const supportedFileTypes = {
  'text/plain': ['.txt'],
  'application/json': ['.json'],
  'application/yaml': ['.yaml', '.yml'],
};

export const NOTEBOOK_MAX_FILES = 10;
export const NOTEBOOK_MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
export const NOTEBOOK_MAX_TITLE_LENGTH = 255;
export const UNTITLED_NOTEBOOK_NAME = 'Untitled Notebook';

export const NOTEBOOK_ALLOWED_EXTENSIONS: Record<string, string[]> = {
  'text/plain': ['.txt', '.log'],
  'text/markdown': ['.md'],
  'application/pdf': ['.pdf'],
  'application/json': ['.json'],
  'application/x-yaml': ['.yaml', '.yml'],
};

export const NOTEBOOK_EXTENSION_TO_FILE_TYPE: Record<string, string> = {
  '.txt': 'txt',
  '.md': 'md',
  '.pdf': 'pdf',
  '.json': 'json',
  '.yaml': 'yaml',
  '.yml': 'yaml',
  '.log': 'log',
};

export const DEFAULT_SAMPLE_PROMPTS: SamplePrompts = [
  createPrompt(
    'prompts.codeReadability.title',
    'prompts.codeReadability.message',
  ),
  createPrompt('prompts.debugging.title', 'prompts.debugging.message'),
  createPrompt(
    'prompts.developmentConcept.title',
    'prompts.developmentConcept.message',
  ),
  createPrompt(
    'prompts.codeOptimization.title',
    'prompts.codeOptimization.message',
  ),
  createPrompt('prompts.documentation.title', 'prompts.documentation.message'),
  createPrompt('prompts.gitWorkflows.title', 'prompts.gitWorkflows.message'),
  createPrompt(
    'prompts.testingStrategies.title',
    'prompts.testingStrategies.message',
  ),
  createPrompt(
    'prompts.sortingAlgorithms.title',
    'prompts.sortingAlgorithms.message',
  ),
  createPrompt('prompts.eventDriven.title', 'prompts.eventDriven.message'),
];

export const RHDH_SAMPLE_PROMPTS: SamplePrompts = [
  createPrompt('prompts.tekton.title', 'prompts.tekton.message'),
  createPrompt('prompts.openshift.title', 'prompts.openshift.message'),
  createPrompt('prompts.rhdh.title', 'prompts.rhdh.message'),
];

export const NOTEBOOK_PROMPT_KEYS = [
  'notebooks.prompts.coreConcepts.title',
  'notebooks.prompts.vulnerabilities.title',
  'notebooks.prompts.accessIssue.title',
] as const satisfies readonly NotebookPromptKey[];

// Topic restriction valid provider IDs
export const VALID_TOPIC_RESTRICTION_PROVIDER_IDS = [
  'lightspeed_question_validity-shield',
];

export const LIGHTSPEED_FAB_ELEMENT_ID = 'lightspeed-fab';
export const LIGHTSPEED_OVERLAY_CHATBOT_MODAL_CLASS =
  'ia-overlay-chatbot-modal';

/** CSS variables published by LightspeedFABContent — single source for overlay layout. */
export const LIGHTSPEED_FAB_ANCHOR_VARS = {
  insetBlockEnd: '--ia-fab-inset-block-end',
  insetInlineEnd: '--ia-fab-inset-inline-end',
  height: '--ia-fab-height',
  overlayGap: '--ia-overlay-gap',
  dockedDrawerGutter: '--ia-docked-drawer-gutter',
} as const;

const zero = '0px';

/** Shift FAB/overlay left when the app drawer is docked (drawer width + theme gutter). */
export const DOCKED_CONTENT_OFFSET = `calc(var(--docked-drawer-width, ${zero}) + var(${LIGHTSPEED_FAB_ANCHOR_VARS.dockedDrawerGutter}, ${zero}))`;

/** Overlay bottom: measured FAB bottom inset + FAB height + theme gap. */
export const LIGHTSPEED_OVERLAY_BOTTOM = `calc(var(${LIGHTSPEED_FAB_ANCHOR_VARS.insetBlockEnd}, ${zero}) + var(${LIGHTSPEED_FAB_ANCHOR_VARS.height}, ${zero}) + var(${LIGHTSPEED_FAB_ANCHOR_VARS.overlayGap}, ${zero}))`;

/** Overlay right: measured FAB right inset (tracks docked margin via getBoundingClientRect). */
export const LIGHTSPEED_OVERLAY_RIGHT = `var(${LIGHTSPEED_FAB_ANCHOR_VARS.insetInlineEnd}, ${zero})`;

/** Overlay max width: PatternFly default capped by viewport minus theme gutters. */
export const LIGHTSPEED_OVERLAY_MAX_WIDTH = `min(30rem, calc(100vw - 2 * var(${LIGHTSPEED_FAB_ANCHOR_VARS.overlayGap}, ${zero})))`;

export const LIGHTSPEED_PATH = '/intelligent-assistant';
export const LIGHTSPEED_LEGACY_PATH = '/lightspeed';
