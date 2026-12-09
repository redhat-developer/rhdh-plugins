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

/** Canvas / icon geometry shared with StepTypeIcon outline glyphs. */
export type StepShapeKind =
  'inject' | 'event' | 'switch' | 'parallel' | 'foreach' | 'sleep' | 'callback';

export type StepShapeGeometry = {
  kind: StepShapeKind;
  viewBox: string;
  /** SVG child kind. */
  element: 'polygon' | 'circle' | 'path' | 'callback';
  points?: string;
  path?: string;
  cx?: number;
  cy?: number;
  r?: number;
};

export const STEP_SHAPE_GEOMETRY: Record<StepShapeKind, StepShapeGeometry> = {
  inject: {
    kind: 'inject',
    viewBox: '0 0 200 100',
    element: 'polygon',
    points: '30,6 196,6 170,94 4,94',
  },
  event: {
    kind: 'event',
    viewBox: '0 0 200 200',
    element: 'circle',
    cx: 100,
    cy: 100,
    r: 90,
  },
  switch: {
    kind: 'switch',
    viewBox: '0 0 200 200',
    element: 'polygon',
    points: '100,8 192,100 100,192 8,100',
  },
  parallel: {
    kind: 'parallel',
    viewBox: '0 0 200 120',
    element: 'polygon',
    points: '48,6 152,6 194,60 152,114 48,114 6,60',
  },
  foreach: {
    kind: 'foreach',
    viewBox: '0 0 200 120',
    element: 'polygon',
    points: '48,6 152,6 194,60 152,114 48,114 6,60',
  },
  /** Flat left + rounded right (prototype Sleep). */
  sleep: {
    kind: 'sleep',
    viewBox: '0 0 200 120',
    element: 'path',
    path: 'M 8,6 H 116 A 54,54 0 0 1 116,114 H 8 Z',
  },
  /** Rounded rect with side rails (prototype Callback). */
  callback: {
    kind: 'callback',
    viewBox: '0 0 200 120',
    element: 'callback',
  },
};

/**
 * Types that use SVG body chrome on the canvas.
 * Operation stays a CSS rounded rect (prototype parity).
 */
export const CANVAS_BODY_SHAPE_TYPES: ReadonlySet<WorkflowBuilderStepType> =
  new Set([
    'inject',
    'event',
    'switch',
    'parallel',
    'foreach',
    'sleep',
    'callback',
  ]);

export const getCanvasBodyShape = (
  type: WorkflowBuilderStepType,
): StepShapeGeometry | undefined => {
  if (!CANVAS_BODY_SHAPE_TYPES.has(type)) {
    return undefined;
  }
  return STEP_SHAPE_GEOMETRY[type as StepShapeKind];
};
