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
  WorkflowBuilderDataField,
  WorkflowBuilderQuestion,
  WorkflowBuilderValueSource,
} from './types';

export const propertyKeyForQuestion = (title: string, id: string): string => {
  const slug = title
    .trim()
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .join('_');
  return slug || `question_${id.slice(0, 8)}`;
};

/** Ensure schema/template property keys stay unique when titles collide. */
export const uniquePropertyKeyForQuestion = (
  title: string,
  id: string,
  used: Set<string>,
): string => {
  const base = propertyKeyForQuestion(title, id);
  if (!used.has(base)) {
    used.add(base);
    return base;
  }
  const suffix = id.replace(/[^a-z0-9]/gi, '').slice(0, 8) || 'dup';
  let key = `${base}_${suffix}`;
  let n = 2;
  while (used.has(key)) {
    key = `${base}_${suffix}_${n}`;
    n += 1;
  }
  used.add(key);
  return key;
};

/** Schema property keys for the current Questions list (same order as schema). */
export const questionPropertyKeys = (
  questions: WorkflowBuilderQuestion[],
): Set<string> => {
  const used = new Set<string>();
  const keys = new Set<string>();
  for (const question of questions) {
    keys.add(uniquePropertyKeyForQuestion(question.title, question.id, used));
  }
  return keys;
};

/**
 * Inject data rows that are complete enough to emit under `data:`.
 * Skips empty keys, empty literal values, and question/entity/text rows whose
 * key is not a defined Questions-tab property key.
 */
export const isCompleteInjectDataField = (
  field: WorkflowBuilderDataField,
  questionKeys: Set<string>,
): boolean => {
  const key = field.key.trim();
  if (!key) {
    return false;
  }
  if (field.source === 'literal') {
    return (field.literalValue ?? '').trim() !== '';
  }
  return questionKeys.has(key);
};

/** Mirror of inject `data` for authoring — only complete rows. */
export const dataFieldsToInjectJson = (
  fields: WorkflowBuilderDataField[] | undefined,
  questionKeys: Set<string> = new Set(),
): string => {
  const data: Record<string, string> = {};
  for (const field of fields ?? []) {
    if (!isCompleteInjectDataField(field, questionKeys)) {
      continue;
    }
    const key = field.key.trim();
    // Keep literal values raw (same as YAML valueFromSource) — do not trim.
    data[key] =
      field.source === 'literal' ? (field.literalValue ?? '') : `\${ .${key} }`;
  }
  return JSON.stringify(data);
};

/**
 * Preserve authoring values when switching How they answer:
 * - `literalValue` and `entityKind` stay on the row across modes
 * - free-form literal keys are remembered in `savedLiteralKey` so
 *   customThing → question → literal restores `customThing`
 * - question/entity mode still remaps the active `key` to a known question
 *   property when needed (Select requires a valid option)
 */
export const applyInjectDataFieldSourceChange = (
  field: WorkflowBuilderDataField,
  nextSource: WorkflowBuilderValueSource,
  options: {
    questionKeys: Set<string>;
    firstQuestionKey: string;
    /** 0-based index — used only when inventing an empty literal key. */
    fieldIndex: number;
  },
): WorkflowBuilderDataField => {
  const trimmedKey = field.key.trim();
  const prevSource = field.source;
  let key = field.key;
  let savedLiteralKey = field.savedLiteralKey;

  if (nextSource === 'literal') {
    const restored = (field.savedLiteralKey ?? '').trim();
    if (restored) {
      key = field.savedLiteralKey as string;
    } else if (!trimmedKey) {
      key = `field${options.fieldIndex + 1}`;
    }
  } else {
    if (prevSource === 'literal' && trimmedKey) {
      savedLiteralKey = field.key;
    }
    if (!trimmedKey || !options.questionKeys.has(trimmedKey)) {
      key = options.firstQuestionKey;
    }
  }

  return {
    ...field,
    source: nextSource,
    key,
    savedLiteralKey,
    literalValue: field.literalValue,
    entityKind:
      nextSource === 'entity'
        ? field.entityKind || 'Component'
        : field.entityKind,
  };
};

export type InjectDataFieldSourceChangeOptions = {
  questionKeys: Set<string>;
  firstQuestionKey: string;
};

/**
 * List-level How-they-answer switch. Resolves the target row from `fields`
 * (not a possibly-stale React prop) so rapid edits + mode switches keep
 * `savedLiteralKey` / `literalValue` / `entityKind`.
 */
export const changeInjectDataFieldSource = (
  fields: WorkflowBuilderDataField[],
  fieldId: string,
  nextSource: WorkflowBuilderValueSource,
  options: InjectDataFieldSourceChangeOptions,
): WorkflowBuilderDataField[] => {
  const fieldIndex = fields.findIndex(field => field.id === fieldId);
  if (fieldIndex < 0) {
    return fields;
  }
  return fields.map(field =>
    field.id === fieldId
      ? applyInjectDataFieldSourceChange(field, nextSource, {
          ...options,
          fieldIndex,
        })
      : field,
  );
};
