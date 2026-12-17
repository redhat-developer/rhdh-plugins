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
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import ReactFlow, {
  Background,
  BackgroundVariant,
  BaseEdge,
  Controls,
  EdgeLabelRenderer,
  getSmoothStepPath,
  Handle,
  Position,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeChange,
  type NodeProps,
  type OnConnectStart,
  type ReactFlowInstance,
} from 'reactflow';

import { Button, Menu, MenuItem, MenuTrigger } from '@backstage/ui';

import {
  RiAddLine,
  RiArrowDownSLine,
  RiErrorWarningLine,
} from '@remixicon/react';

import { useTranslation } from '../../hooks/useTranslation';
import quietActionStyles from './builderQuietAction.module.css';
import {
  BRANCH_GAP_X,
  computeStepLayout,
  LAYOUT_GAP_Y,
} from './computeStepLayout';
import {
  addOperationOnConnectDrop,
  addParallelBranchInWorkflow,
  applyCanvasConnectResult,
  createStep,
  findStepParentLink,
  isCanvasConnectAllowed,
  type BranchAutoCreateLabels,
} from './steps';
import { getStepTypeCatalogEntry, STEP_TYPE_CATALOG } from './stepTypeCatalog';
import { StepTypeIcon } from './StepTypeIcon';
import { getCanvasBodyShape } from './stepTypeShapes';
import type { WorkflowBuilderStep, WorkflowBuilderStepType } from './types';
import styles from './WorkflowBuilderCanvas.module.css';

import 'reactflow/dist/style.css';

/** Step card width (~176×73 rectangle). */
const STEP_WIDTH = 176;
/** Default rectangle height — used to center drop-created nodes on the cursor. */
const STEP_HEIGHT = 72;

type StepNodeData = {
  label: string;
  stepType: WorkflowBuilderStepType;
  showStartBadge?: boolean;
  showEndBadge?: boolean;
  needsSetup?: boolean;
};

const shapeStroke = {
  vectorEffect: 'non-scaling-stroke' as const,
};

/** Body / selection-ring stroke widths in screen px (non-scaling strokes). */
const STEP_BODY_STROKE = 3;
const STEP_RING_STROKE = 3;

/**
 * Outer selection ring: the same silhouette stroked wider and painted behind
 * the body. The body fill + body stroke cover the ring's inner half, leaving a
 * constant 3px ring flush against the border at every zoom level. A scaled
 * silhouette instead leaves a gap that grows with zoom.
 */
const selectionRingBody = (
  geometry: NonNullable<ReturnType<typeof getCanvasBodyShape>>,
) => {
  const ring = {
    fill: 'none' as const,
    stroke: 'var(--step-selected-ring, #0066cc)',
    strokeWidth: STEP_BODY_STROKE + STEP_RING_STROKE * 2,
    ...shapeStroke,
  };

  if (geometry.element === 'circle') {
    return (
      <circle cx={geometry.cx} cy={geometry.cy} r={geometry.r} {...ring} />
    );
  }
  if (geometry.element === 'path') {
    return <path d={geometry.path} {...ring} />;
  }
  if (geometry.element === 'callback') {
    return <rect x="8" y="6" width="184" height="108" rx="6" {...ring} />;
  }
  return <polygon points={geometry.points} {...ring} />;
};

const StepShapeSvg = ({
  type,
  selected,
}: {
  type: WorkflowBuilderStepType;
  selected: boolean;
}) => {
  const geometry = getCanvasBodyShape(type);
  if (!geometry) {
    return null;
  }
  const stroke = 'var(--step-type-color)';
  const fill = 'var(--step-node-fill)';
  const common = {
    fill,
    stroke,
    strokeWidth: STEP_BODY_STROKE,
    ...shapeStroke,
  };
  let body = null;
  if (geometry.element === 'circle') {
    body = (
      <circle cx={geometry.cx} cy={geometry.cy} r={geometry.r} {...common} />
    );
  } else if (geometry.element === 'path') {
    body = <path d={geometry.path} {...common} />;
  } else if (geometry.element === 'callback') {
    body = (
      <g>
        <rect x="8" y="6" width="184" height="108" rx="6" {...common} />
        <line
          x1="32"
          y1="6"
          x2="32"
          y2="114"
          stroke={stroke}
          strokeWidth={STEP_BODY_STROKE}
          {...shapeStroke}
        />
        <line
          x1="168"
          y1="6"
          x2="168"
          y2="114"
          stroke={stroke}
          strokeWidth={STEP_BODY_STROKE}
          {...shapeStroke}
        />
      </g>
    );
  } else {
    body = <polygon points={geometry.points} {...common} />;
  }
  return (
    <svg
      className={styles.stepShapeSvg}
      viewBox={geometry.viewBox}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden
    >
      {selected ? (
        <g className={styles.stepShapeSelectionRing}>
          {selectionRingBody(geometry)}
        </g>
      ) : null}
      {body}
    </svg>
  );
};

const shapeBoxStyle = (
  type: WorkflowBuilderStepType,
): CSSProperties | undefined => {
  const geometry = getCanvasBodyShape(type);
  if (!geometry) {
    return undefined;
  }
  const [, , vbW, vbH] = geometry.viewBox.split(/\s+/).map(Number);
  if (!vbW || !vbH) {
    return undefined;
  }
  // Keep width fixed; height follows viewBox so meet does not squash shapes.
  const height = Math.round(STEP_WIDTH * (vbH / vbW));
  return { width: STEP_WIDTH, height, minHeight: height };
};

const StepNode = ({ data, selected }: NodeProps<StepNodeData>) => {
  const { t } = useTranslation();
  const catalog = getStepTypeCatalogEntry(data.stepType);
  const shaped = Boolean(getCanvasBodyShape(data.stepType));
  const boxStyle = shapeBoxStyle(data.stepType);

  return (
    <div
      data-testid="builder-step-node"
      data-step-type={data.stepType}
      data-selected={selected ? 'true' : undefined}
      className={[
        styles.stepNode,
        shaped ? styles.stepNodeShaped : undefined,
        selected ? styles.stepNodeSelected : undefined,
      ]
        .filter(Boolean)
        .join(' ')}
      style={
        {
          ['--step-type-color' as string]: catalog.color,
          ...boxStyle,
        } as CSSProperties
      }
    >
      {shaped ? (
        <StepShapeSvg type={data.stepType} selected={!!selected} />
      ) : null}
      <div className={shaped ? styles.stepNodeContent : undefined}>
        <div className={styles.badgeRow}>
          {data.needsSetup ? (
            <span className={`${styles.badge} ${styles.needsSetupBadge}`}>
              <RiErrorWarningLine className={styles.badgeIcon} size="1em" />
              {t('builder.canvas.needsSetup')}
            </span>
          ) : null}
          {data.showStartBadge ? (
            <span className={`${styles.badge} ${styles.startBadge}`}>
              {t('builder.canvas.startBadge')}
            </span>
          ) : null}
          {data.showEndBadge ? (
            <span className={`${styles.badge} ${styles.endBadge}`}>
              {t('builder.canvas.endBadge')}
            </span>
          ) : null}
        </div>
        <div className={styles.stepLabel}>{data.label}</div>
        <div className={styles.stepType}>{t(catalog.canvasLabelKey)}</div>
      </div>
      <Handle
        type="target"
        position={Position.Top}
        className={styles.stepHandle}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className={styles.stepHandle}
      />
    </div>
  );
};

/** Smooth-step edge with an optional mid-path label (no insert control). */
const LabeledEdge = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  markerEnd,
  label,
}: EdgeProps) => {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <BaseEdge id={id} path={edgePath} markerEnd={markerEnd} style={style} />
      {label ? (
        <EdgeLabelRenderer>
          <div
            className={styles.edgeLabelWrap}
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            }}
          >
            <span className={styles.edgeLabel}>{label}</span>
          </div>
        </EdgeLabelRenderer>
      ) : null}
    </>
  );
};

const nodeTypes = { step: StepNode };
const edgeTypes = { labeled: LabeledEdge };

/** 2px subtle edges (RF default is 1px). */
const EDGE_STYLE = {
  strokeWidth: 2,
  stroke: 'var(--pf-t--global--text--color--subtle, #b1b1b7)',
} as const;

const stepsToNodes = (
  steps: WorkflowBuilderStep[],
  selectedStepId: string | null,
): Node<StepNodeData>[] => {
  const startId = steps.find(step => step.isStart)?.id ?? steps[0]?.id ?? null;
  return steps.map((step, index) => ({
    id: step.id,
    type: 'step',
    position: {
      x: 80 + (index % 3) * (STEP_WIDTH + 48),
      y: 80 + Math.floor(index / 3) * 120,
    },
    selected: step.id === selectedStepId,
    data: {
      label: step.name,
      stepType: step.type,
      showStartBadge: Boolean(step.isStart) || step.id === startId,
      showEndBadge: Boolean(step.end),
      needsSetup: !step.configured,
    },
  }));
};

type PushCanvasEdge = (
  id: string,
  source: string,
  target: string,
  label?: string,
) => void;

const appendSwitchEdges = (
  step: WorkflowBuilderStep,
  pushEdge: PushCanvasEdge,
  otherwiseLabel: string,
  whenTrueLabel: string,
): void => {
  for (const condition of step.switchConditions ?? []) {
    if (!condition.transitionStepId) {
      continue;
    }
    // Empty expression edges read "when true".
    const label = condition.expression.trim() || whenTrueLabel;
    pushEdge(
      `${step.id}-${condition.id}-${condition.transitionStepId}`,
      step.id,
      condition.transitionStepId,
      label,
    );
  }
  if (step.switchDefaultTransitionStepId) {
    pushEdge(
      `${step.id}-default-${step.switchDefaultTransitionStepId}`,
      step.id,
      step.switchDefaultTransitionStepId,
      otherwiseLabel,
    );
  }
};

const appendParallelEdges = (
  step: WorkflowBuilderStep,
  pushEdge: PushCanvasEdge,
): void => {
  for (const branch of step.parallelBranches ?? []) {
    if (!branch.transitionStepId) {
      continue;
    }
    pushEdge(
      `${step.id}-${branch.id}-${branch.transitionStepId}`,
      step.id,
      branch.transitionStepId,
      branch.name || undefined,
    );
  }
  if (step.end || !step.transitionStepId) {
    return;
  }
  const already = (step.parallelBranches ?? []).some(
    branch => branch.transitionStepId === step.transitionStepId,
  );
  if (!already) {
    pushEdge(
      `${step.id}-${step.transitionStepId}`,
      step.id,
      step.transitionStepId,
    );
  }
};

const stepsToEdges = (
  steps: WorkflowBuilderStep[],
  otherwiseLabel: string,
  whenTrueLabel: string,
): Edge[] => {
  const edges: Edge[] = [];
  const pushEdge: PushCanvasEdge = (id, source, target, label) => {
    edges.push({
      id,
      source,
      target,
      type: 'labeled',
      label,
      style: EDGE_STYLE,
    });
  };

  for (const step of steps) {
    if (step.type === 'switch') {
      appendSwitchEdges(step, pushEdge, otherwiseLabel, whenTrueLabel);
      continue;
    }
    if (step.type === 'parallel') {
      appendParallelEdges(step, pushEdge);
      continue;
    }
    if (!step.end && step.transitionStepId) {
      pushEdge(
        `${step.id}-${step.transitionStepId}`,
        step.id,
        step.transitionStepId,
      );
    }
  }
  return edges;
};

export type WorkflowBuilderCanvasProps = {
  steps: WorkflowBuilderStep[];
  onStepsChange: (steps: WorkflowBuilderStep[]) => void;
  selectedStepId: string | null;
  onSelectedStepIdChange: (stepId: string | null) => void;
};

/**
 * React Flow canvas with typed Add-step menu (SW 0.8 types).
 */
type NodePosition = { x: number; y: number };

type ResolvedPositions = {
  positions: Map<string, NodePosition>;
  /** True when most/all nodes were auto-laid out (Edit-files Apply). */
  didFullLayout: boolean;
};

/**
 * Full DAG layout only when every node is new (Edit-files Apply replaces the
 * graph). Add-step keeps drag positions and places new roots
 * via the stepsToNodes index grid, fan branch children under the parent —
 * never auto fitView.
 */
/** Positions for a replaced graph (Apply): DAG layout, drop points win. */
const fullLayoutPositions = (
  baseNodes: Node<StepNodeData>[],
  steps: WorkflowBuilderStep[],
  dropPositions: Map<string, NodePosition>,
): Map<string, NodePosition> => {
  const layout = computeStepLayout(steps);
  const positions = new Map<string, NodePosition>();
  for (const node of baseNodes) {
    const dropPosition = dropPositions.get(node.id);
    if (dropPosition) {
      dropPositions.delete(node.id);
      positions.set(node.id, dropPosition);
      continue;
    }
    positions.set(node.id, layout.get(node.id) ?? node.position);
  }
  return positions;
};

/** Second pass: place nodes linked to a parent (parent may be new too). */
const applyParentPositions = (
  baseNodes: Node<StepNodeData>[],
  steps: WorkflowBuilderStep[],
  positions: Map<string, NodePosition>,
  previousById: Map<string, Node<StepNodeData>>,
): Map<string, NodePosition> => {
  const next = new Map(positions);
  for (const node of baseNodes) {
    if (next.has(node.id)) {
      continue;
    }
    const parentLink = findStepParentLink(steps, node.id);
    const parentPosition = parentLink
      ? (next.get(parentLink.parentId) ??
        previousById.get(parentLink.parentId)?.position)
      : undefined;
    if (!parentLink || !parentPosition) {
      next.set(node.id, node.position);
      continue;
    }
    const slot = parentLink.slotIndex - (parentLink.slotCount - 1) / 2;
    next.set(node.id, {
      x: parentPosition.x + slot * BRANCH_GAP_X,
      y: parentPosition.y + LAYOUT_GAP_Y,
    });
  }
  return next;
};

/** Positions for incremental edits: keep drag positions, fan out new children. */
const incrementalPositions = (
  baseNodes: Node<StepNodeData>[],
  steps: WorkflowBuilderStep[],
  current: Node<StepNodeData>[],
  dropPositions: Map<string, NodePosition>,
): Map<string, NodePosition> => {
  const previousById = new Map(current.map(node => [node.id, node]));
  const positions = new Map<string, NodePosition>();
  for (const node of baseNodes) {
    const previous = previousById.get(node.id);
    if (previous) {
      positions.set(node.id, previous.position);
      continue;
    }
    const dropPosition = dropPositions.get(node.id);
    if (dropPosition) {
      dropPositions.delete(node.id);
      positions.set(node.id, dropPosition);
      continue;
    }
    // Parent-linked nodes wait for the branch pass (parent may be new too).
    if (!findStepParentLink(steps, node.id)) {
      positions.set(node.id, node.position);
    }
  }
  return applyParentPositions(baseNodes, steps, positions, previousById);
};

const resolveNodePositions = (
  baseNodes: Node<StepNodeData>[],
  steps: WorkflowBuilderStep[],
  current: Node<StepNodeData>[],
  dropPositions: Map<string, NodePosition>,
): ResolvedPositions => {
  const previousIds = new Set(current.map(node => node.id));
  const newCount = baseNodes.filter(node => !previousIds.has(node.id)).length;
  // Apply creates all-new ids. Adding Parallel (parent + 2 kids) must NOT
  // count as a full replace even on a tiny canvas.
  const useFullLayout = baseNodes.length > 1 && newCount === baseNodes.length;

  if (useFullLayout) {
    return {
      positions: fullLayoutPositions(baseNodes, steps, dropPositions),
      didFullLayout: true,
    };
  }
  return {
    positions: incrementalPositions(baseNodes, steps, current, dropPositions),
    didFullLayout: false,
  };
};

export const WorkflowBuilderCanvas = ({
  steps,
  onStepsChange,
  selectedStepId,
  onSelectedStepIdChange,
}: WorkflowBuilderCanvasProps) => {
  const { t } = useTranslation();
  const otherwiseLabel = t('builder.canvas.otherwise');
  const whenTrueLabel = t('builder.canvas.whenTrue');
  const branchAutoCreateLabels = useMemo(
    (): BranchAutoCreateLabels => ({
      whenTrueStepName: t('builder.canvas.whenTrueStepName'),
      otherwiseStepName: t('builder.canvas.otherwiseStepName'),
      branch1StepName: t('builder.canvas.branch1StepName'),
      branch2StepName: t('builder.canvas.branch2StepName'),
      branch1Name: t('builder.canvas.branch1Name'),
      branch2Name: t('builder.canvas.branch2Name'),
      branchNStepName: t('builder.canvas.branchNStepName'),
      branchNName: t('builder.canvas.branchNName'),
    }),
    [t],
  );
  const stepsRef = useRef(steps);
  stepsRef.current = steps;
  const rfInstanceRef = useRef<ReactFlowInstance | null>(null);
  /** Source node id while a handle drag is in progress. */
  const connectingNodeIdRef = useRef<string | null>(null);
  /** True when onConnect already wired to an existing handle. */
  const connectSucceededRef = useRef(false);
  /** Drop positions for nodes created via connect-end on empty pane. */
  const dropPositionByIdRef = useRef<Map<string, { x: number; y: number }>>(
    new Map(),
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(
    stepsToNodes(steps, selectedStepId),
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState(
    stepsToEdges(steps, otherwiseLabel, whenTrueLabel),
  );
  /** Latest RF nodes — used to decide Apply full-layout without reading inside setNodes. */
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  /** Bumped after a full DAG layout (Edit-files Apply) so we can fitView. */
  const [fitAfterLayoutToken, setFitAfterLayoutToken] = useState(0);
  /** True only until the one-shot fit after Apply has run. */
  const pendingFitRef = useRef(false);

  // Rebuild graph + selection, but keep drag positions across edits/selection.
  // Full DAG layout + fitView only on Apply (all nodes new). Add-step never
  // refits the viewport. Decide didFullLayout from nodesRef (pre-update) so we
  // do not rely on React running the setNodes updater eagerly.
  useEffect(() => {
    const baseNodes = stepsToNodes(steps, selectedStepId);
    const previous = nodesRef.current;
    const newCount = baseNodes.filter(
      node => !previous.some(p => p.id === node.id),
    ).length;
    const didFullLayout = baseNodes.length > 1 && newCount === baseNodes.length;

    setNodes(current => {
      const resolved = resolveNodePositions(
        baseNodes,
        steps,
        current,
        dropPositionByIdRef.current,
      );
      return baseNodes.map(node => ({
        ...node,
        position: resolved.positions.get(node.id) ?? node.position,
      }));
    });
    setEdges(stepsToEdges(steps, otherwiseLabel, whenTrueLabel));
    if (didFullLayout) {
      setFitAfterLayoutToken(token => token + 1);
    }
  }, [
    otherwiseLabel,
    selectedStepId,
    setEdges,
    setNodes,
    steps,
    whenTrueLabel,
  ]);

  // After Apply replaces the graph, zoom to show every node. Tall workflows
  // need a low minZoom — otherwise only the top of the DAG is visible. Only a
  // pending Apply fit runs here; later node changes (drags/selection) keep the
  // user's viewport.
  useEffect(() => {
    if (fitAfterLayoutToken > 0) {
      pendingFitRef.current = true;
    }
  }, [fitAfterLayoutToken]);

  useEffect(() => {
    if (!pendingFitRef.current || !rfInstanceRef.current) {
      return undefined;
    }
    const instance = rfInstanceRef.current;
    const timer = window.setTimeout(() => {
      pendingFitRef.current = false;
      instance.fitView({
        padding: 0.2,
        minZoom: 0.15,
        maxZoom: 1,
        duration: 0,
      });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [nodes]);

  // Add step only places a new node — no auto edge. Connect via
  // drag handles or Next Step Link. First step after an empty canvas
  // becomes Start. Parallel seeds two branch children.
  // Position comes from the stepsToNodes index grid — no forced drop / pan / fit.
  const onAddStepOfType = useCallback(
    (type: WorkflowBuilderStepType) => {
      const currentSteps = stepsRef.current;
      const existingLabels = new Set(currentSteps.map(step => step.name));
      let n = currentSteps.length + 1;
      while (
        existingLabels.has(
          t('builder.canvas.stepLabel').replace('{{count}}', String(n)),
        )
      ) {
        n += 1;
      }
      const label = t('builder.canvas.stepLabel').replace(
        '{{count}}',
        String(n),
      );
      const created = createStep(type, label);
      const next =
        currentSteps.length === 0 ? { ...created, isStart: true } : created;

      let nextSteps = [...currentSteps, next];
      if (type === 'parallel') {
        nextSteps = addParallelBranchInWorkflow(
          nextSteps,
          next.id,
          branchAutoCreateLabels,
        );
      }
      stepsRef.current = nextSteps;
      onStepsChange(nextSteps);
      onSelectedStepIdChange(next.id);
    },
    [branchAutoCreateLabels, onSelectedStepIdChange, onStepsChange, t],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) {
        return;
      }
      const { steps: nextSteps, connected } = applyCanvasConnectResult(
        stepsRef.current,
        connection.source,
        connection.target,
      );
      // Only mark success when the model actually accepted the edge — a full
      // Switch can refuse even though RF momentarily snaps a preview edge.
      connectSucceededRef.current = connected;
      if (!connected) {
        return;
      }
      stepsRef.current = nextSteps;
      onStepsChange(nextSteps);
    },
    [onStepsChange],
  );

  // Block full-Switch / full-Parallel outgoings before the preview snaps.
  // Cyclic links (A→B→A) are allowed — SW 0.8 transitions.
  const isValidConnection = useCallback((connection: Connection | Edge) => {
    if (!connection.source || !connection.target) {
      return false;
    }
    return isCanvasConnectAllowed(
      stepsRef.current,
      connection.source,
      connection.target,
    );
  }, []);

  const onConnectStart: OnConnectStart = useCallback((_event, params) => {
    // Only bottom/source drags can spawn a pane-drop Operation. Top/target
    // drags are inbound-only — treating them as source creates reverse links.
    connectingNodeIdRef.current =
      params.handleType === 'source' ? params.nodeId : null;
    connectSucceededRef.current = false;
  }, []);

  // Drop connection on empty pane → create End Operation.
  const onConnectEnd = useCallback(
    (event: MouseEvent | TouchEvent) => {
      const sourceId = connectingNodeIdRef.current;
      connectingNodeIdRef.current = null;
      if (connectSucceededRef.current || !sourceId) {
        return;
      }
      // Escape / non-pointer cancel: RF may still call onConnectEnd.
      if (!('clientX' in event) && !('changedTouches' in event)) {
        return;
      }
      const eventTarget = event.target;
      if (!(eventTarget instanceof Element)) {
        return;
      }
      // Only create on empty pane — not over nodes, handles, edges, or chrome.
      if (
        eventTarget.closest(
          '.react-flow__node, .react-flow__handle, .react-flow__edge, .react-flow__controls, .react-flow__minimap',
        ) ||
        !eventTarget.closest('.react-flow__pane')
      ) {
        return;
      }
      const instance = rfInstanceRef.current;
      if (!instance) {
        return;
      }
      const { clientX, clientY } =
        'changedTouches' in event ? event.changedTouches[0] : event;
      const pointer = instance.screenToFlowPosition({
        x: clientX,
        y: clientY,
      });
      // RF positions by top-left; center the new card on the drop point.
      const position = {
        x: pointer.x - STEP_WIDTH / 2,
        y: pointer.y - STEP_HEIGHT / 2,
      };

      const currentSteps = stepsRef.current;
      const existingLabels = new Set(currentSteps.map(step => step.name));
      let n = currentSteps.length + 1;
      while (
        existingLabels.has(
          t('builder.canvas.stepLabel').replace('{{count}}', String(n)),
        )
      ) {
        n += 1;
      }
      const label = t('builder.canvas.stepLabel').replace(
        '{{count}}',
        String(n),
      );
      const {
        steps: nextSteps,
        created,
        connected,
      } = addOperationOnConnectDrop(currentSteps, sourceId, label);
      if (!connected) {
        return;
      }
      dropPositionByIdRef.current.set(created.id, position);
      stepsRef.current = nextSteps;
      onStepsChange(nextSteps);
      onSelectedStepIdChange(created.id);
    },
    [onSelectedStepIdChange, onStepsChange, t],
  );

  useEffect(
    () => () => {
      dropPositionByIdRef.current.clear();
    },
    [],
  );

  const handleNodeClick = useCallback(
    (_event: ReactMouseEvent, node: Node) => {
      onSelectedStepIdChange(node.id);
    },
    [onSelectedStepIdChange],
  );

  const handlePaneClick = useCallback(() => {
    onSelectedStepIdChange(null);
  }, [onSelectedStepIdChange]);

  // Selection / delete are owned by selectedStepId + StepEditor confirm dialog.
  // Ignore RF select/remove so keyboard Delete cannot silently drop a node
  // (which would reappear on the next steps→nodes sync).
  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      onNodesChange(
        changes.filter(
          change => change.type !== 'select' && change.type !== 'remove',
        ),
      );
    },
    [onNodesChange],
  );

  const defaultEdgeOptions = useMemo(
    () => ({ type: 'labeled' as const, style: EDGE_STYLE }),
    [],
  );
  // Hide the graph until the first fitView completes so the starter step does
  // not paint at its layout origin (top-left) and then animate into place.
  const [viewReady, setViewReady] = useState(false);

  const onInit = useCallback((instance: ReactFlowInstance) => {
    rfInstanceRef.current = instance;
    requestAnimationFrame(() => {
      instance.fitView({
        padding: 0.35,
        minZoom: 0.15,
        maxZoom: 1,
        duration: 0,
      });
      // The initial fit already frames the graph; never leave a stale pending
      // fit that a later drag could trigger.
      pendingFitRef.current = false;
      setViewReady(true);
    });
  }, []);

  return (
    <div className={styles.canvas} data-testid="workflow-builder-canvas">
      <div className={styles.addStepWrap}>
        <MenuTrigger>
          <Button
            variant="secondary"
            size="small"
            className={`${quietActionStyles.quietAction} ${quietActionStyles.quietActionFilled}`}
            iconStart={<RiAddLine size={16} />}
            iconEnd={<RiArrowDownSLine size={16} />}
            data-testid="builder-add-step"
          >
            {t('builder.canvas.addStep')}
          </Button>
          <Menu
            className={styles.addStepMenu}
            data-testid="builder-add-step-menu"
          >
            {STEP_TYPE_CATALOG.map(entry => (
              <MenuItem
                key={entry.id}
                id={entry.id}
                textValue={t(entry.labelKey)}
                onAction={() => onAddStepOfType(entry.id)}
                data-testid={`builder-add-step-${entry.id}`}
                iconStart={
                  <StepTypeIcon
                    shape={entry.icon}
                    color={entry.color}
                    label={t(entry.labelKey)}
                    size={14}
                  />
                }
              >
                {t(entry.labelKey)}
              </MenuItem>
            ))}
          </Menu>
        </MenuTrigger>
      </div>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        onConnectStart={onConnectStart}
        onConnectEnd={onConnectEnd}
        onNodeClick={handleNodeClick}
        onPaneClick={handlePaneClick}
        onInit={onInit}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultEdgeOptions={defaultEdgeOptions}
        connectionLineStyle={EDGE_STYLE}
        defaultViewport={{ x: 0, y: 0, zoom: 1 }}
        minZoom={0.15}
        maxZoom={1.5}
        elementsSelectable
        selectNodesOnDrag={false}
        // Disable RF’s built-in Delete/Backspace removal — StepEditor owns the
        // confirm-and-delete flow (same as the Delete step button).
        deleteKeyCode={null}
        proOptions={{ hideAttribution: true }}
        className={viewReady ? undefined : styles.canvasPending}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={16}
          size={1}
          color="var(--bui-border-1, #d2d2d2)"
        />
        <Controls showInteractive={false} position="bottom-left" />
      </ReactFlow>
    </div>
  );
};
