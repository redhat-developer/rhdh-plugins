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
  type MouseEvent,
} from 'react';
import ReactFlow, {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  Position,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  type NodeChange,
  type NodeProps,
} from 'reactflow';

import { Button, Menu, MenuItem, MenuTrigger } from '@backstage/ui';

import {
  RiAddLine,
  RiArrowDownSLine,
  RiErrorWarningLine,
} from '@remixicon/react';

import { useTranslation } from '../../hooks/useTranslation';
import quietActionStyles from './builderQuietAction.module.css';
import { createStep, withConfiguredFlag } from './steps';
import { getStepTypeCatalogEntry, STEP_TYPE_CATALOG } from './stepTypeCatalog';
import { StepTypeIcon } from './StepTypeIcon';
import type { WorkflowBuilderStep, WorkflowBuilderStepType } from './types';
import styles from './WorkflowBuilderCanvas.module.css';

import 'reactflow/dist/style.css';

/** Step card width (~176×73 rectangle). */
const STEP_WIDTH = 176;

type StepNodeData = {
  label: string;
  stepType: WorkflowBuilderStepType;
  showStartBadge?: boolean;
  showEndBadge?: boolean;
  needsSetup?: boolean;
};

const StepNode = ({ data, selected }: NodeProps<StepNodeData>) => {
  const { t } = useTranslation();
  const catalog = getStepTypeCatalogEntry(data.stepType);

  return (
    <div
      data-testid="builder-step-node"
      data-step-type={data.stepType}
      data-selected={selected ? 'true' : undefined}
      className={[
        styles.stepNode,
        selected ? styles.stepNodeSelected : undefined,
      ]
        .filter(Boolean)
        .join(' ')}
      style={
        {
          ['--step-type-color' as string]: catalog.color,
        } as CSSProperties
      }
    >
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
      <Handle
        type="target"
        position={Position.Top}
        style={{ width: 6, height: 6 }}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        style={{ width: 6, height: 6 }}
      />
    </div>
  );
};

const nodeTypes = { step: StepNode };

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

const stepsToEdges = (
  steps: WorkflowBuilderStep[],
  otherwiseLabel: string,
): Edge[] => {
  const edges: Edge[] = [];
  for (const step of steps) {
    if (step.type === 'switch') {
      for (const condition of step.switchConditions ?? []) {
        if (condition.transitionStepId) {
          edges.push({
            id: `${step.id}-${condition.id}-${condition.transitionStepId}`,
            source: step.id,
            target: condition.transitionStepId,
            label: condition.expression.trim() || undefined,
          });
        }
      }
      if (step.switchDefaultTransitionStepId) {
        edges.push({
          id: `${step.id}-default-${step.switchDefaultTransitionStepId}`,
          source: step.id,
          target: step.switchDefaultTransitionStepId,
          label: otherwiseLabel,
        });
      }
    } else if (!step.end && step.transitionStepId) {
      edges.push({
        id: `${step.id}-${step.transitionStepId}`,
        source: step.id,
        target: step.transitionStepId,
      });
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
export const WorkflowBuilderCanvas = ({
  steps,
  onStepsChange,
  selectedStepId,
  onSelectedStepIdChange,
}: WorkflowBuilderCanvasProps) => {
  const { t } = useTranslation();
  const otherwiseLabel = t('builder.canvas.otherwise');
  const stepsRef = useRef(steps);
  stepsRef.current = steps;
  const [nodes, setNodes, onNodesChange] = useNodesState(
    stepsToNodes(steps, selectedStepId),
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState(
    stepsToEdges(steps, otherwiseLabel),
  );

  // Rebuild graph + selection, but keep drag positions across edits/selection.
  useEffect(() => {
    setNodes(current => {
      const byId = new Map(current.map(node => [node.id, node]));
      return stepsToNodes(steps, selectedStepId).map(node => {
        const prev = byId.get(node.id);
        return prev ? { ...node, position: prev.position } : node;
      });
    });
    setEdges(stepsToEdges(steps, otherwiseLabel));
  }, [otherwiseLabel, selectedStepId, setEdges, setNodes, steps]);

  // Add step only places a new node — no auto edge. Connect via
  // drag handles or Next Step Link.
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
      const next = createStep(type, label);
      const nextSteps = [...currentSteps, next];
      stepsRef.current = nextSteps;
      onStepsChange(nextSteps);
      onSelectedStepIdChange(next.id);
    },
    [onSelectedStepIdChange, onStepsChange, t],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) {
        return;
      }
      const sourceId = connection.source;
      const targetId = connection.target;
      const nextSteps = stepsRef.current.map(step => {
        if (step.id !== sourceId) {
          return step;
        }
        // Switch edges are drawn from conditions / Otherwise only.
        if (step.type === 'switch') {
          return withConfiguredFlag({
            ...step,
            end: false,
            switchDefaultTransitionStepId: targetId,
          });
        }
        return withConfiguredFlag({
          ...step,
          end: false,
          transitionStepId: targetId,
        });
      });
      stepsRef.current = nextSteps;
      onStepsChange(nextSteps);
    },
    [onStepsChange],
  );

  const handleNodeClick = useCallback(
    (_event: MouseEvent, node: Node) => {
      onSelectedStepIdChange(node.id);
    },
    [onSelectedStepIdChange],
  );

  const handlePaneClick = useCallback(() => {
    onSelectedStepIdChange(null);
  }, [onSelectedStepIdChange]);

  // Selection is owned by selectedStepId; ignore RF select changes so they
  // cannot fight the controlled `selected` flag on nodes.
  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      onNodesChange(changes.filter(change => change.type !== 'select'));
    },
    [onNodesChange],
  );

  const defaultEdgeOptions = useMemo(() => ({ type: 'smoothstep' }), []);
  // Hide the graph until the first fitView completes so the starter step does
  // not paint at its layout origin (top-left) and then animate into place.
  const [viewReady, setViewReady] = useState(false);

  const onInit = useCallback(
    (instance: { fitView: (opts?: object) => void }) => {
      requestAnimationFrame(() => {
        instance.fitView({ padding: 0.35, maxZoom: 1, duration: 0 });
        setViewReady(true);
      });
    },
    [],
  );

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
        onNodeClick={handleNodeClick}
        onPaneClick={handlePaneClick}
        onInit={onInit}
        nodeTypes={nodeTypes}
        defaultEdgeOptions={defaultEdgeOptions}
        defaultViewport={{ x: 0, y: 0, zoom: 1 }}
        minZoom={0.4}
        maxZoom={1.5}
        elementsSelectable
        selectNodesOnDrag={false}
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
