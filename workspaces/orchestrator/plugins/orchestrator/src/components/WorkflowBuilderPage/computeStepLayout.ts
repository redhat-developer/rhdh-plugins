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

import { collectOutgoingTargets } from './steps';
import type { WorkflowBuilderStep } from './types';

export type StepLayoutPosition = { x: number; y: number };

/** Top-left origin for the start / root column. */
export const LAYOUT_ORIGIN = { x: 80, y: 80 } as const;
/**
 * Default horizontal spacing (error sinks, same-layer push-apart).
 * Branch fans use BRANCH_GAP_X so Switch/Parallel conditions clear each other.
 */
export const LAYOUT_GAP_X = 360;
/**
 * Horizontal spacing between Switch / Parallel branch targets.
 * Wider than LAYOUT_GAP_X so condition labels and Event circles do not collide
 * under the diamond, without stretching join edges across the whole canvas.
 */
export const BRANCH_GAP_X = 440;
/**
 * Vertical spacing between layers. Tallest cards (Event/Switch) are ~176px;
 * keep a short visible edge without long empty runs down the spine.
 */
export const LAYOUT_GAP_Y = 200;

const pushUnique = (ids: string[], id: string | undefined): void => {
  if (id && !ids.includes(id)) {
    ids.push(id);
  }
};

const collectErrorTargets = (step: WorkflowBuilderStep): string[] => {
  const ids: string[] = [];
  for (const handler of step.errorHandlers ?? []) {
    pushUnique(ids, handler.transitionStepId);
  }
  return ids;
};

type LayoutGraph = {
  byId: Map<string, WorkflowBuilderStep>;
  /** Happy-path + branch edges (drives rank + main column). */
  primaryOut: Map<string, string[]>;
  primaryIn: Map<string, string[]>;
  /** onErrors edges (side column). */
  errorOut: Map<string, string[]>;
  errorIn: Map<string, string[]>;
};

const buildLayoutGraph = (steps: WorkflowBuilderStep[]): LayoutGraph => {
  const byId = new Map(steps.map(step => [step.id, step]));
  const primaryOut = new Map<string, string[]>();
  const primaryIn = new Map<string, string[]>();
  const errorOut = new Map<string, string[]>();
  const errorIn = new Map<string, string[]>();

  for (const step of steps) {
    primaryIn.set(step.id, []);
    errorIn.set(step.id, []);
    primaryOut.set(step.id, []);
    errorOut.set(step.id, []);
  }

  for (const step of steps) {
    const primary = collectOutgoingTargets(step);
    primaryOut.set(step.id, primary);
    for (const targetId of primary) {
      if (!primaryIn.has(targetId)) {
        primaryIn.set(targetId, []);
      }
      primaryIn.get(targetId)!.push(step.id);
    }

    const errors = collectErrorTargets(step);
    errorOut.set(step.id, errors);
    for (const targetId of errors) {
      if (!errorIn.has(targetId)) {
        errorIn.set(targetId, []);
      }
      errorIn.get(targetId)!.push(step.id);
    }
  }

  return { byId, primaryOut, primaryIn, errorOut, errorIn };
};

/**
 * Longest-path rank from start along primary edges. Error-only nodes are
 * ranked from their error parents after the primary pass.
 */
const assignRanks = (
  steps: WorkflowBuilderStep[],
  graph: LayoutGraph,
): Map<string, number> => {
  const ranks = new Map<string, number>();
  const start =
    steps.find(step => step.isStart)?.id ?? steps[0]?.id ?? undefined;
  if (!start) {
    return ranks;
  }

  const queue: string[] = [start];
  ranks.set(start, 0);
  // Cap relaxation so A→B→A (allowed by the canvas) cannot grow forever.
  const rankCap = Math.max(1, steps.length);

  while (queue.length > 0) {
    const id = queue.shift()!;
    const rank = ranks.get(id) ?? 0;
    for (const childId of graph.primaryOut.get(id) ?? []) {
      const next = rank + 1;
      if (next > rankCap) {
        continue;
      }
      const previous = ranks.get(childId);
      if (previous === undefined || next > previous) {
        ranks.set(childId, next);
        queue.push(childId);
      }
    }
  }

  // Error sinks: sit one layer below their highest error source (or stay if
  // already reached via a primary path).
  for (const step of steps) {
    const sources = graph.errorIn.get(step.id) ?? [];
    if (sources.length === 0) {
      continue;
    }
    let maxSource = -1;
    for (const sourceId of sources) {
      const sourceRank = ranks.get(sourceId);
      if (sourceRank !== undefined) {
        maxSource = Math.max(maxSource, sourceRank);
      }
    }
    if (maxSource < 0) {
      continue;
    }
    const errorRank = maxSource + 1;
    const current = ranks.get(step.id);
    if (current === undefined || errorRank > current) {
      ranks.set(step.id, errorRank);
    }
  }

  // Orphans (no path from start): place after the deepest known layer.
  let maxRank = 0;
  for (const rank of ranks.values()) {
    maxRank = Math.max(maxRank, rank);
  }
  for (const step of steps) {
    if (!ranks.has(step.id)) {
      maxRank += 1;
      ranks.set(step.id, maxRank);
    }
  }

  return ranks;
};

/**
 * Preferred left→right order inside a layer: follow first parent's outgoing
 * order, then remaining by steps array order.
 */
const orderLayer = (
  layerIds: string[],
  steps: WorkflowBuilderStep[],
  graph: LayoutGraph,
): string[] => {
  if (layerIds.length <= 1) {
    return layerIds;
  }

  const remaining = new Set(layerIds);
  const ordered: string[] = [];

  for (const step of steps) {
    for (const childId of graph.primaryOut.get(step.id) ?? []) {
      if (remaining.has(childId)) {
        ordered.push(childId);
        remaining.delete(childId);
      }
    }
  }

  for (const step of steps) {
    if (remaining.has(step.id)) {
      ordered.push(step.id);
      remaining.delete(step.id);
    }
  }

  return ordered;
};

/**
 * Fan-out X for a child of Switch / Parallel based on slot index.
 * Join / linear children use the barycenter of primary parents instead.
 */
const branchSlotX = (
  parent: WorkflowBuilderStep,
  childId: string,
  parentX: number,
): number | undefined => {
  if (parent.type === 'switch') {
    const conditions = parent.switchConditions ?? [];
    const hasDefault = Boolean(parent.switchDefaultTransitionStepId);
    const slotCount = conditions.length + (hasDefault ? 1 : 0);
    if (slotCount <= 0) {
      return undefined;
    }
    const conditionIndex = conditions.findIndex(
      condition => condition.transitionStepId === childId,
    );
    let slotIndex = conditionIndex;
    if (slotIndex < 0 && parent.switchDefaultTransitionStepId === childId) {
      slotIndex = conditions.length;
    }
    if (slotIndex < 0) {
      return undefined;
    }
    // Deduplicate slots that share the same target (multi-condition → one step).
    const uniqueTargets: string[] = [];
    for (const condition of conditions) {
      pushUnique(uniqueTargets, condition.transitionStepId);
    }
    pushUnique(uniqueTargets, parent.switchDefaultTransitionStepId);
    if (uniqueTargets.length <= 1) {
      return parentX;
    }
    const uniqueIndex = uniqueTargets.indexOf(childId);
    if (uniqueIndex < 0) {
      return undefined;
    }
    const slot = uniqueIndex - (uniqueTargets.length - 1) / 2;
    return parentX + slot * BRANCH_GAP_X;
  }

  if (parent.type === 'parallel') {
    const branches = parent.parallelBranches ?? [];
    const targets: string[] = [];
    for (const branch of branches) {
      pushUnique(targets, branch.transitionStepId);
    }
    const branchIndex = targets.indexOf(childId);
    if (branchIndex < 0 || targets.length <= 1) {
      return targets.length === 1 && targets[0] === childId
        ? parentX
        : undefined;
    }
    const slot = branchIndex - (targets.length - 1) / 2;
    return parentX + slot * BRANCH_GAP_X;
  }

  return undefined;
};

/** Nodes with no path from Start (disconnected chains / leftover steps). */
const findUnreachableIds = (
  steps: WorkflowBuilderStep[],
  graph: LayoutGraph,
  startId: string,
): Set<string> => {
  const reachable = new Set<string>([startId]);
  const queue = [startId];
  while (queue.length > 0) {
    const id = queue.shift()!;
    for (const target of [
      ...(graph.primaryOut.get(id) ?? []),
      ...(graph.errorOut.get(id) ?? []),
    ]) {
      if (!reachable.has(target)) {
        reachable.add(target);
        queue.push(target);
      }
    }
  }
  return new Set(steps.filter(step => !reachable.has(step.id)).map(s => s.id));
};

const resolveLayerXs = (
  orderedIds: string[],
  graph: LayoutGraph,
  positions: Map<string, StepLayoutPosition>,
  ranks: Map<string, number>,
  unreachableIds: Set<string>,
): Map<string, number> => {
  const xs = new Map<string, number>();

  for (const id of orderedIds) {
    const primaryParents = graph.primaryIn.get(id) ?? [];
    const errorParents = graph.errorIn.get(id) ?? [];
    const isErrorOnly = primaryParents.length === 0 && errorParents.length > 0;

    if (unreachableIds.has(id)) {
      // Disconnected steps get their own column to the right of the connected
      // graph, instead of extending the main spine with empty rows.
      let maxX: number = LAYOUT_ORIGIN.x;
      for (const [placedId, position] of positions) {
        if (!unreachableIds.has(placedId)) {
          maxX = Math.max(maxX, position.x);
        }
      }
      xs.set(id, maxX + LAYOUT_GAP_X);
      continue;
    }

    if (isErrorOnly) {
      // Park error-only sinks to the right of their sources.
      let maxX: number = LAYOUT_ORIGIN.x;
      for (const parentId of errorParents) {
        const parentPos = positions.get(parentId);
        if (parentPos) {
          maxX = Math.max(maxX, parentPos.x);
        }
      }
      xs.set(id, maxX + LAYOUT_GAP_X);
      continue;
    }

    if (primaryParents.length === 0) {
      xs.set(id, LAYOUT_ORIGIN.x);
      continue;
    }

    // Prefer branch slot from a Switch/Parallel parent when this node is a
    // direct branch target (not the join `transition:`).
    let slotX: number | undefined;
    for (const parentId of primaryParents) {
      const parent = graph.byId.get(parentId);
      const parentPos = positions.get(parentId);
      if (!parent || !parentPos) {
        continue;
      }
      const candidate = branchSlotX(parent, id, parentPos.x);
      if (candidate !== undefined) {
        slotX = candidate;
        break;
      }
    }
    if (slotX !== undefined) {
      xs.set(id, slotX);
      continue;
    }

    // Join / linear: barycenter of primary parents that already have coords.
    let sum = 0;
    let count = 0;
    for (const parentId of primaryParents) {
      const parentPos = positions.get(parentId);
      if (!parentPos) {
        continue;
      }
      // Parents in a shallower layer only — same-layer edges are rare.
      if ((ranks.get(parentId) ?? 0) < (ranks.get(id) ?? 0)) {
        sum += parentPos.x;
        count += 1;
      }
    }
    xs.set(id, count > 0 ? sum / count : LAYOUT_ORIGIN.x);
  }

  // Push overlapping nodes apart left→right while preserving relative order.
  const minGap = LAYOUT_GAP_X;
  const sorted = [...orderedIds].sort(
    (a, b) => (xs.get(a) ?? 0) - (xs.get(b) ?? 0),
  );
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = sorted[i - 1]!;
    const curr = sorted[i]!;
    const prevX = xs.get(prev) ?? 0;
    const currX = xs.get(curr) ?? 0;
    if (currX - prevX < minGap) {
      xs.set(curr, prevX + minGap);
    }
  }

  return xs;
};

/**
 * Place every step in a layered DAG so Switch/Parallel branches fan out,
 * join nodes sit under the center of their parents, and error-only sinks sit
 * to the right of the main column. Used when the canvas replaces most/all
 * nodes (Edit-files Apply); incremental Add-step keeps drag positions.
 */
export const computeStepLayout = (
  steps: WorkflowBuilderStep[],
): Map<string, StepLayoutPosition> => {
  const positions = new Map<string, StepLayoutPosition>();
  if (steps.length === 0) {
    return positions;
  }

  const graph = buildLayoutGraph(steps);
  const ranks = assignRanks(steps, graph);
  const startId = steps.find(step => step.isStart)?.id ?? steps[0]?.id;
  const unreachableIds = startId
    ? findUnreachableIds(steps, graph, startId)
    : new Set<string>();
  // Disconnected steps are ranked after the connected graph; shift their rows
  // so the right-hand column starts at the top of the canvas instead of below
  // the main flow.
  const firstUnreachableRank = Math.min(
    ...steps
      .filter(step => unreachableIds.has(step.id))
      .map(step => ranks.get(step.id) ?? 0),
  );

  const layers = new Map<number, string[]>();
  for (const step of steps) {
    const rank = ranks.get(step.id) ?? 0;
    const layer = layers.get(rank) ?? [];
    layer.push(step.id);
    layers.set(rank, layer);
  }

  const sortedRanks = [...layers.keys()].sort((a, b) => a - b);
  for (const rank of sortedRanks) {
    const ordered = orderLayer(layers.get(rank) ?? [], steps, graph);
    const xs = resolveLayerXs(ordered, graph, positions, ranks, unreachableIds);
    for (const id of ordered) {
      const yRank = unreachableIds.has(id) ? rank - firstUnreachableRank : rank;
      positions.set(id, {
        x: xs.get(id) ?? LAYOUT_ORIGIN.x,
        y: LAYOUT_ORIGIN.y + yRank * LAYOUT_GAP_Y,
      });
    }
  }

  return positions;
};
