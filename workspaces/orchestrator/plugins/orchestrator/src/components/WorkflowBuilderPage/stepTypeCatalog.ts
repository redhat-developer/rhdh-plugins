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

import type { WorkflowBuilderStepType } from './types';

/**
 * SWF outline glyph per step type (not generic filled shapes).
 */
export type StepTypeIconShape =
  | 'callback'
  | 'event'
  | 'foreach'
  | 'inject'
  | 'operation'
  | 'parallel'
  | 'sleep'
  | 'switch';

export type StepTypeCatalogEntry = {
  id: WorkflowBuilderStepType;
  labelKey:
    | 'builder.step.types.callback'
    | 'builder.step.types.event'
    | 'builder.step.types.foreach'
    | 'builder.step.types.inject'
    | 'builder.step.types.operation'
    | 'builder.step.types.parallel'
    | 'builder.step.types.sleep'
    | 'builder.step.types.switch';
  optionDescKey:
    | 'builder.step.typeOptionDesc.callback'
    | 'builder.step.typeOptionDesc.event'
    | 'builder.step.typeOptionDesc.foreach'
    | 'builder.step.typeOptionDesc.inject'
    | 'builder.step.typeOptionDesc.operation'
    | 'builder.step.typeOptionDesc.parallel'
    | 'builder.step.typeOptionDesc.sleep'
    | 'builder.step.typeOptionDesc.switch';
  canvasLabelKey:
    | 'builder.canvas.types.callback'
    | 'builder.canvas.types.event'
    | 'builder.canvas.types.foreach'
    | 'builder.canvas.types.inject'
    | 'builder.canvas.types.operation'
    | 'builder.canvas.types.parallel'
    | 'builder.canvas.types.sleep'
    | 'builder.canvas.types.switch';
  icon: StepTypeIconShape;
  /** Stroke color. */
  color: string;
};

/**
 * Stroke colors: PF tokens when present. Fallbacks are theme-aware CSS vars
 * from WorkflowBuilderPage.module.css (prototype light/dark resolved values)
 * because local Backstage often leaves PF tokens empty.
 */
const STROKE_SUCCESS =
  'var(--pf-t--global--text--color--status--success--default, var(--builder-step-stroke-success, #3d7317))';
const STROKE_BRAND =
  'var(--pf-t--global--color--brand--default, var(--builder-step-stroke-brand, #0066cc))';
/** Info/status stroke for foreach / inject / operation. */
const STROKE_INFO =
  'var(--pf-t--global--text--color--status--info--default, var(--builder-step-stroke-info, #5e40be))';
const STROKE_WARNING =
  'var(--pf-t--global--text--color--status--warning--default, var(--builder-step-stroke-warning, #dca614))';

/**
 * Catalog order: Callback → Switch, with outlined SWF glyphs and status strokes.
 */
export const STEP_TYPE_CATALOG: StepTypeCatalogEntry[] = [
  {
    id: 'callback',
    labelKey: 'builder.step.types.callback',
    optionDescKey: 'builder.step.typeOptionDesc.callback',
    canvasLabelKey: 'builder.canvas.types.callback',
    icon: 'callback',
    color: STROKE_SUCCESS,
  },
  {
    id: 'event',
    labelKey: 'builder.step.types.event',
    optionDescKey: 'builder.step.typeOptionDesc.event',
    canvasLabelKey: 'builder.canvas.types.event',
    icon: 'event',
    color: STROKE_BRAND,
  },
  {
    id: 'foreach',
    labelKey: 'builder.step.types.foreach',
    optionDescKey: 'builder.step.typeOptionDesc.foreach',
    canvasLabelKey: 'builder.canvas.types.foreach',
    icon: 'foreach',
    color: STROKE_INFO,
  },
  {
    id: 'inject',
    labelKey: 'builder.step.types.inject',
    optionDescKey: 'builder.step.typeOptionDesc.inject',
    canvasLabelKey: 'builder.canvas.types.inject',
    icon: 'inject',
    color: STROKE_INFO,
  },
  {
    id: 'operation',
    labelKey: 'builder.step.types.operation',
    optionDescKey: 'builder.step.typeOptionDesc.operation',
    canvasLabelKey: 'builder.canvas.types.operation',
    icon: 'operation',
    color: STROKE_INFO,
  },
  {
    id: 'parallel',
    labelKey: 'builder.step.types.parallel',
    optionDescKey: 'builder.step.typeOptionDesc.parallel',
    canvasLabelKey: 'builder.canvas.types.parallel',
    icon: 'parallel',
    color: STROKE_WARNING,
  },
  {
    id: 'sleep',
    labelKey: 'builder.step.types.sleep',
    optionDescKey: 'builder.step.typeOptionDesc.sleep',
    canvasLabelKey: 'builder.canvas.types.sleep',
    icon: 'sleep',
    color: STROKE_WARNING,
  },
  {
    id: 'switch',
    labelKey: 'builder.step.types.switch',
    optionDescKey: 'builder.step.typeOptionDesc.switch',
    canvasLabelKey: 'builder.canvas.types.switch',
    icon: 'switch',
    color: STROKE_WARNING,
  },
];

export const getStepTypeCatalogEntry = (
  type: WorkflowBuilderStepType,
): StepTypeCatalogEntry =>
  STEP_TYPE_CATALOG.find(entry => entry.id === type) ??
  STEP_TYPE_CATALOG.find(entry => entry.id === 'operation') ??
  STEP_TYPE_CATALOG[0];
