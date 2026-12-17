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
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';

import { TranslationFunction } from '@backstage/core-plugin-api/alpha';
import {
  Box,
  Button,
  ButtonIcon,
  Cell,
  CellText,
  Checkbox,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Flex,
  SearchField,
  Select,
  Tab,
  Table,
  TabList,
  TabPanel,
  Tabs,
  Text,
  TextAreaField,
  TextField,
  Tooltip,
  TooltipTrigger,
  useTable,
} from '@backstage/ui';

import {
  RiAddCircleLine,
  RiAddLine,
  RiDeleteBinLine,
  RiEditLine,
  RiQuestionLine,
} from '@remixicon/react';

import { useEntityFilterItems } from '../../hooks/useEntityFilterItems';
import { useTranslation } from '../../hooks/useTranslation';
import { useAllWorkflowOverviews } from '../../hooks/useWorkflowsCount';
import { orchestratorTranslationRef } from '../../translations';
import { AddFunctionDialog, nextFunctionName } from './AddFunctionDialog';
import quietActionStyles from './builderQuietAction.module.css';
import { EditQuestionsDialog } from './EditQuestionsDialog';
import {
  customErrorNameFromOption,
  isCustomErrorOption,
  selectedErrorOptionId,
  withCustomErrorOption,
} from './errorOptions';
import { StepEditor } from './StepEditor';
import {
  newId,
  removeStep,
  rewriteFunctionRefsInSteps,
  setStartStep,
  withConfiguredFlag,
} from './steps';
import {
  DEFAULT_OUTPUT_SUMMARY_MESSAGE,
  DEFAULT_WORKFLOW_SPEC_VERSION,
  questionIsDynamic,
  WORKFLOW_BUILDER_OUTPUT_FORMATS,
  WORKFLOW_HTTP_ERROR_CODES,
  type WorkflowBuilderAdvancedSettings,
  type WorkflowBuilderCatalog,
  type WorkflowBuilderConstant,
  type WorkflowBuilderExpressionLang,
  type WorkflowBuilderFunction,
  type WorkflowBuilderHttpErrorCode,
  type WorkflowBuilderIdentity,
  type WorkflowBuilderOutputField,
  type WorkflowBuilderOutputFormat,
  type WorkflowBuilderOutputSchema,
  type WorkflowBuilderQuestion,
  type WorkflowBuilderQuestionStep,
  type WorkflowBuilderSecret,
  type WorkflowBuilderStep,
  type WorkflowBuilderWorkflowError,
  type WorkflowBuilderWorkflowErrorAction,
} from './types';
import styles from './WorkflowBuilderSidePanel.module.css';

const CATALOG_COMPONENT_KINDS = ['Component'];
const CATALOG_OWNER_KINDS = ['Group', 'User'];

/** EntityPicker-style label: "Title (kind:namespace/name)". */
const toCatalogSelectOptions = (
  items: Array<{ label: string; value: string | number }>,
  current: string,
): Array<{ id: string; label: string }> => {
  const options = items.map(item => {
    const value = String(item.value);
    return {
      id: value,
      label: `${item.label} (${value})`,
    };
  });
  const trimmed = current.trim();
  if (trimmed && !options.some(option => option.id === trimmed)) {
    options.unshift({ id: trimmed, label: trimmed });
  }
  return options;
};

type QuestionTableRow = {
  id: string;
  step: string;
  question: string;
  type: string;
  dynamic: string;
  required: string;
};

type FunctionTableRow = {
  id: string;
  name: string;
  type: string;
  operation: string;
};

/*
 * CellText already truncates and sets the HTML `title` attribute (native
 * tooltip) for the full value — avoid TooltipTrigger here; it breaks BUI
 * Table’s React Aria column collection ({id,label,cell} render error).
 */
const questionStepCell = (item: QuestionTableRow) => (
  <CellText title={item.step} />
);
const questionTitleCell = (item: QuestionTableRow) => (
  <CellText title={item.question} />
);
const questionTypeCell = (item: QuestionTableRow) => (
  <CellText title={item.type} />
);
const questionDynamicCell = (item: QuestionTableRow) => (
  <CellText title={item.dynamic} />
);
const questionRequiredCell = (item: QuestionTableRow) => (
  <CellText title={item.required} />
);

const functionNameCell = (item: FunctionTableRow) => (
  <CellText title={item.name} />
);
const functionTypeCell = (item: FunctionTableRow) => (
  <CellText title={item.type} />
);
const functionOperationCell = (item: FunctionTableRow) => (
  <CellText title={item.operation} />
);

type FunctionActionsCellProps = {
  item: FunctionTableRow;
  editLabel: string;
  deleteLabel: string;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
};

const FunctionActionsCell = ({
  item,
  editLabel,
  deleteLabel,
  onEdit,
  onDelete,
}: FunctionActionsCellProps) => (
  <Cell>
    <Flex
      gap="1"
      onClick={event => {
        // Keep Actions buttons from also firing rowConfig.onClick.
        event.stopPropagation();
      }}
    >
      <TooltipTrigger>
        <ButtonIcon
          variant="tertiary"
          size="small"
          icon={<RiEditLine size={16} />}
          aria-label={editLabel}
          onClick={() => onEdit(item.id)}
        />
        <Tooltip>{editLabel}</Tooltip>
      </TooltipTrigger>
      <TooltipTrigger>
        <ButtonIcon
          variant="tertiary"
          size="small"
          icon={<RiDeleteBinLine size={16} />}
          aria-label={deleteLabel}
          onClick={() => onDelete(item.id)}
        />
        <Tooltip>{deleteLabel}</Tooltip>
      </TooltipTrigger>
    </Flex>
  </Cell>
);

const createFunctionActionsCell =
  (props: Omit<FunctionActionsCellProps, 'item'>) =>
  (item: FunctionTableRow) => <FunctionActionsCell item={item} {...props} />;

/** Table Type column — longer labels so truncation + tooltip remain readable. */
const questionTypeLabel = (
  question: WorkflowBuilderQuestion,
  t: TranslationFunction<typeof orchestratorTranslationRef.T>,
): string => {
  if (
    question.answerType === 'dynamic' ||
    (question.answerType === 'custom' && question.widget === 'SchemaUpdater')
  ) {
    return t('builder.questions.answerTypeDynamic');
  }
  switch (question.answerType) {
    case 'entity':
      return t('builder.questions.answerTypeEntity');
    case 'custom':
      return question.widget?.trim() || t('builder.questions.answerTypeCustom');
    case 'integer':
      return t('builder.questions.answerTypeInteger');
    case 'boolean':
      return t('builder.questions.answerTypeBoolean');
    case 'string':
    default:
      return t('builder.questions.answerTypeText');
  }
};

/** Default side-panel width. */
export const SIDE_PANEL_MIN_WIDTH = 470;
export const SIDE_PANEL_DEFAULT_WIDTH = 470;
export const SIDE_PANEL_MAX_WIDTH = 760;
const SIDE_PANEL_RESIZE_STEP = 16;

export type WorkflowBuilderSidePanelProps = {
  identity: WorkflowBuilderIdentity;
  onIdentityChange: (next: WorkflowBuilderIdentity) => void;
  catalog: WorkflowBuilderCatalog;
  onCatalogChange: (next: WorkflowBuilderCatalog) => void;
  /** Canvas steps — used in Questions Preview Create scaffolder YAML. */
  steps: WorkflowBuilderStep[];
  onStepsChange: (next: WorkflowBuilderStep[]) => void;
  selectedStepId: string | null;
  onSelectedStepIdChange: (stepId: string | null) => void;
  questions: WorkflowBuilderQuestion[];
  questionSteps: WorkflowBuilderQuestionStep[];
  onQuestionsChange: (next: WorkflowBuilderQuestion[]) => void;
  onQuestionStepsChange: (next: WorkflowBuilderQuestionStep[]) => void;
  functions: WorkflowBuilderFunction[];
  onFunctionsChange: (next: WorkflowBuilderFunction[]) => void;
  outputSchema: WorkflowBuilderOutputSchema;
  onOutputSchemaChange: (next: WorkflowBuilderOutputSchema) => void;
  advancedSettings: WorkflowBuilderAdvancedSettings;
  onAdvancedSettingsChange: (next: WorkflowBuilderAdvancedSettings) => void;
  width: number;
  onWidthChange: (width: number) => void;
};

/**
 * Workflow side panel: Identity, Catalog, Questions, Functions, Output schema,
 * Advanced settings — or the step editor when a canvas step is selected.
 */
export const WorkflowBuilderSidePanel = ({
  identity,
  onIdentityChange,
  catalog,
  onCatalogChange,
  steps,
  onStepsChange,
  selectedStepId,
  onSelectedStepIdChange,
  questions,
  questionSteps,
  onQuestionsChange,
  onQuestionStepsChange,
  functions,
  onFunctionsChange,
  outputSchema,
  onOutputSchemaChange,
  advancedSettings,
  onAdvancedSettingsChange,
  width,
  onWidthChange,
}: WorkflowBuilderSidePanelProps) => {
  const { t } = useTranslation();
  const dragRef = useRef<{ startX: number; startWidth: number } | null>(null);
  const stepsRef = useRef(steps);
  stepsRef.current = steps;
  const functionsRef = useRef(functions);
  functionsRef.current = functions;
  const [selectedTab, setSelectedTab] = useState('identity');
  const [touchedRequiredFields, setTouchedRequiredFields] = useState<
    Set<string>
  >(() => new Set());

  const markIdentityFieldTouched = (field: string) =>
    setTouchedRequiredFields(previous => {
      if (previous.has(field)) {
        return previous;
      }
      const next = new Set(previous);
      next.add(field);
      return next;
    });

  const validateRequiredIdentityField = (field: string) => (value: string) =>
    touchedRequiredFields.has(field) && !value.trim()
      ? t('common.requiredField')
      : null;
  const [questionsDialogOpen, setQuestionsDialogOpen] = useState(false);
  /** Row click focuses this question; Edit questions leaves it null. */
  const [focusQuestionId, setFocusQuestionId] = useState<string | null>(null);
  const [functionDialogOpen, setFunctionDialogOpen] = useState(false);
  const [editingFunction, setEditingFunction] =
    useState<WorkflowBuilderFunction | null>(null);
  const [functionPendingDeleteId, setFunctionPendingDeleteId] = useState<
    string | null
  >(null);
  /** Show required errors only after the name field was blurred (not on Add). */
  const [touchedConstantIds, setTouchedConstantIds] = useState(
    () => new Set<string>(),
  );
  const [touchedSecretIds, setTouchedSecretIds] = useState(
    () => new Set<string>(),
  );

  const { items: componentItems } = useEntityFilterItems({
    kinds: CATALOG_COMPONENT_KINDS,
    defaultKind: 'component',
    enabled: selectedTab === 'catalog',
  });
  const { items: ownerItems } = useEntityFilterItems({
    kinds: CATALOG_OWNER_KINDS,
    defaultKind: 'group',
    enabled: selectedTab === 'catalog',
  });
  // Suggestions are only shown on the Output schema tab; don't poll for the
  // whole builder session.
  const { overviews: workflowOverviews } = useAllWorkflowOverviews({
    enabled: selectedTab === 'outputSchema',
  });

  const availableNextWorkflows = useMemo(() => {
    const currentId = identity.workflowId.trim();
    return (workflowOverviews ?? [])
      .filter(
        overview => overview.workflowId && overview.workflowId !== currentId,
      )
      .map(overview => ({
        id: overview.workflowId,
        name: overview.name?.trim() || overview.workflowId,
      }));
  }, [identity.workflowId, workflowOverviews]);

  const componentOptions = useMemo(
    () => toCatalogSelectOptions(componentItems, catalog.componentRef),
    [catalog.componentRef, componentItems],
  );
  const ownerOptions = useMemo(
    () => toCatalogSelectOptions(ownerItems, catalog.ownerRef),
    [catalog.ownerRef, ownerItems],
  );

  const updateIdentity = (patch: Partial<WorkflowBuilderIdentity>) => {
    onIdentityChange({ ...identity, ...patch });
  };

  const updateAdvanced = (patch: Partial<WorkflowBuilderAdvancedSettings>) => {
    onAdvancedSettingsChange({ ...advancedSettings, ...patch });
  };

  const updateOutputSchema = (patch: Partial<WorkflowBuilderOutputSchema>) => {
    onOutputSchemaChange({ ...outputSchema, ...patch });
  };

  const createOutputSchema = () => {
    onOutputSchemaChange({ ...outputSchema, enabled: true });
  };

  const addOutputField = () => {
    const next: WorkflowBuilderOutputField = {
      id: newId('output'),
      key: '',
      source: '',
      format: 'text',
    };
    updateOutputSchema({ outputs: [...outputSchema.outputs, next] });
  };

  const updateOutputField = (
    id: string,
    patch: Partial<WorkflowBuilderOutputField>,
  ) => {
    updateOutputSchema({
      outputs: outputSchema.outputs.map(field =>
        field.id === id ? { ...field, ...patch } : field,
      ),
    });
  };

  const removeOutputField = (id: string) => {
    updateOutputSchema({
      outputs: outputSchema.outputs.filter(field => field.id !== id),
    });
  };

  const setIncludeNextWorkflows = (checked: boolean) => {
    updateOutputSchema({
      includeNextWorkflows: checked,
      nextWorkflows: checked ? outputSchema.nextWorkflows : [],
    });
  };

  const toggleNextWorkflow = (workflowId: string, checked: boolean) => {
    const existing = outputSchema.nextWorkflows;
    if (checked) {
      if (existing.some(item => item.id === workflowId)) {
        return;
      }
      const match = availableNextWorkflows.find(item => item.id === workflowId);
      if (!match) {
        return;
      }
      updateOutputSchema({ nextWorkflows: [...existing, match] });
      return;
    }
    updateOutputSchema({
      nextWorkflows: existing.filter(item => item.id !== workflowId),
    });
  };

  const outputFormatOptions = useMemo(
    () =>
      WORKFLOW_BUILDER_OUTPUT_FORMATS.map(format => {
        const labels: Record<WorkflowBuilderOutputFormat, string> = {
          text: t('builder.outputSchema.formatText'),
          number: t('builder.outputSchema.formatNumber'),
          link: t('builder.outputSchema.formatLink'),
          markdown: t('builder.outputSchema.formatMarkdown'),
        };
        return { id: format, label: labels[format] };
      }),
    [t],
  );

  const httpErrorOptions = useMemo(() => {
    const labels: Record<WorkflowBuilderHttpErrorCode, string> = {
      '400': t('builder.advanced.errorCodes.400'),
      '401': t('builder.advanced.errorCodes.401'),
      '403': t('builder.advanced.errorCodes.403'),
      '404': t('builder.advanced.errorCodes.404'),
      '409': t('builder.advanced.errorCodes.409'),
      '429': t('builder.advanced.errorCodes.429'),
      '500': t('builder.advanced.errorCodes.500'),
      '502': t('builder.advanced.errorCodes.502'),
      '503': t('builder.advanced.errorCodes.503'),
      '504': t('builder.advanced.errorCodes.504'),
      '.*': t('builder.advanced.errorCodes.any'),
    };
    return WORKFLOW_HTTP_ERROR_CODES.map(code => ({
      id: code,
      label: labels[code],
    }));
  }, [t]);

  const workflowErrorActionOptions = useMemo(
    () => [
      { id: 'end' as const, label: t('builder.advanced.errorEnd') },
      { id: 'transition' as const, label: t('builder.advanced.errorGoTo') },
    ],
    [t],
  );

  const stepPickOptions = useMemo(
    () => [
      { id: '', label: t('builder.advanced.errorGoToChoose') },
      ...steps.map(step => ({ id: step.id, label: step.name })),
    ],
    [steps, t],
  );

  const runBeforeOptions = useMemo(
    () => [
      { id: '', label: t('builder.advanced.runBeforeNone') },
      ...steps.map(step => ({ id: step.id, label: step.name })),
    ],
    [steps, t],
  );

  const expressionLangOptions = useMemo(
    () => [
      { id: 'jq' as const, label: t('builder.advanced.expressionLangJq') },
      {
        id: 'jsonpath' as const,
        label: t('builder.advanced.expressionLangJsonpath'),
      },
    ],
    [t],
  );

  const addWorkflowError = () => {
    const next: WorkflowBuilderWorkflowError = {
      id: newId('wf-error'),
      code: '500',
      action: 'end',
    };
    updateAdvanced({ errors: [...advancedSettings.errors, next] });
  };

  const addConstant = () => {
    const next: WorkflowBuilderConstant = {
      id: newId('const'),
      name: '',
      value: '',
    };
    updateAdvanced({ constants: [...advancedSettings.constants, next] });
  };

  const addSecret = () => {
    const next: WorkflowBuilderSecret = {
      id: newId('secret'),
      name: '',
    };
    updateAdvanced({ secrets: [...advancedSettings.secrets, next] });
  };

  const openQuestionsEditor = useCallback((questionId?: string | null) => {
    setFocusQuestionId(questionId ?? null);
    setQuestionsDialogOpen(true);
  }, []);

  const closeQuestionsEditor = useCallback(() => {
    setQuestionsDialogOpen(false);
    setFocusQuestionId(null);
  }, []);

  const clampWidth = useCallback(
    (next: number) =>
      Math.min(SIDE_PANEL_MAX_WIDTH, Math.max(SIDE_PANEL_MIN_WIDTH, next)),
    [],
  );

  const onResizeMouseDown = useCallback(
    (event: ReactMouseEvent) => {
      event.preventDefault();
      dragRef.current = { startX: event.clientX, startWidth: width };

      const onMove = (moveEvent: MouseEvent) => {
        if (!dragRef.current) {
          return;
        }
        const delta = dragRef.current.startX - moveEvent.clientX;
        onWidthChange(clampWidth(dragRef.current.startWidth + delta));
      };

      const onUp = () => {
        dragRef.current = null;
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [clampWidth, onWidthChange, width],
  );

  const onResizeKeyDown = useCallback(
    (event: ReactKeyboardEvent) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
        event.preventDefault();
        onWidthChange(clampWidth(width + SIDE_PANEL_RESIZE_STEP));
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
        event.preventDefault();
        onWidthChange(clampWidth(width - SIDE_PANEL_RESIZE_STEP));
      } else if (event.key === 'Home') {
        event.preventDefault();
        onWidthChange(SIDE_PANEL_MIN_WIDTH);
      } else if (event.key === 'End') {
        event.preventDefault();
        onWidthChange(SIDE_PANEL_MAX_WIDTH);
      }
    },
    [clampWidth, onWidthChange, width],
  );

  const questionsTabLabel =
    questions.length > 0
      ? `${t('builder.sidePanel.tabs.questions')} (${questions.length})`
      : t('builder.sidePanel.tabs.questions');
  const functionsTabLabel =
    functions.length > 0
      ? `${t('builder.sidePanel.tabs.functions')} (${functions.length})`
      : t('builder.sidePanel.tabs.functions');

  const questionRows = useMemo<QuestionTableRow[]>(
    () =>
      questions.map(question => ({
        id: question.id,
        step:
          questionSteps.find(step => step.id === question.stepId)?.name ??
          question.stepId,
        question: question.title,
        type: questionTypeLabel(question, t),
        dynamic: questionIsDynamic(question)
          ? t('builder.questions.dynamicYes')
          : t('builder.questions.dynamicNo'),
        required: question.required
          ? t('builder.questions.requiredYes')
          : t('builder.questions.requiredNo'),
      })),
    [questionSteps, questions, t],
  );

  const { tableProps: questionsTableProps, search: questionsSearch } =
    useTable<QuestionTableRow>({
      mode: 'complete',
      data: questionRows,
      paginationOptions: {
        pageSize: 5,
        pageSizeOptions: [5, 10, 25],
      },
      searchFn: (rows, search) => {
        const needle = search.trim().toLowerCase();
        if (!needle) {
          return rows;
        }
        return rows.filter(
          row =>
            row.question.toLowerCase().includes(needle) ||
            row.step.toLowerCase().includes(needle) ||
            row.type.toLowerCase().includes(needle) ||
            row.dynamic.toLowerCase().includes(needle),
        );
      },
    });

  const questionColumns = useMemo(
    () => [
      {
        id: 'step',
        label: t('builder.questions.columnStep'),
        cell: questionStepCell,
      },
      {
        id: 'question',
        label: t('builder.questions.columnQuestion'),
        isRowHeader: true,
        cell: questionTitleCell,
      },
      {
        id: 'type',
        label: t('builder.questions.columnType'),
        cell: questionTypeCell,
      },
      {
        id: 'dynamic',
        label: t('builder.questions.columnDynamic'),
        cell: questionDynamicCell,
      },
      {
        id: 'required',
        label: t('builder.questions.columnRequired'),
        cell: questionRequiredCell,
      },
    ],
    [t],
  );

  const functionRows = useMemo<FunctionTableRow[]>(
    () =>
      functions.map(fn => ({
        id: fn.id,
        name: fn.name,
        type:
          fn.type === 'rest'
            ? t('builder.functions.typeRest')
            : t('builder.functions.typeCustom'),
        operation: fn.operation || t('builder.functions.notSet'),
      })),
    [functions, t],
  );

  const { tableProps: functionsTableProps, search: functionsSearch } =
    useTable<FunctionTableRow>({
      mode: 'complete',
      data: functionRows,
      paginationOptions: {
        pageSize: 5,
        pageSizeOptions: [5, 10, 25],
      },
      searchFn: (rows, search) => {
        const needle = search.trim().toLowerCase();
        if (!needle) {
          return rows;
        }
        return rows.filter(
          row =>
            row.name.toLowerCase().includes(needle) ||
            row.type.toLowerCase().includes(needle) ||
            row.operation.toLowerCase().includes(needle),
        );
      },
    });

  const openAddFunction = useCallback(() => {
    setEditingFunction(null);
    setFunctionDialogOpen(true);
  }, []);

  const openEditFunction = useCallback(
    (id: string) => {
      const fn = functions.find(item => item.id === id);
      if (!fn) {
        return;
      }
      setEditingFunction(fn);
      setFunctionDialogOpen(true);
    },
    [functions],
  );

  const requestDeleteFunction = useCallback((id: string) => {
    setFunctionPendingDeleteId(id);
  }, []);

  const cancelDeleteFunction = useCallback(() => {
    setFunctionPendingDeleteId(null);
  }, []);

  const confirmDeleteFunction = useCallback(() => {
    const id = functionPendingDeleteId;
    setFunctionPendingDeleteId(null);
    if (!id) {
      return;
    }
    const current = functionsRef.current;
    const removed = current.find(fn => fn.id === id);
    if (!removed) {
      return;
    }
    const nextFunctions = current.filter(fn => fn.id !== id);
    functionsRef.current = nextFunctions;
    onFunctionsChange(nextFunctions);
    if (removed.name) {
      const nextSteps = rewriteFunctionRefsInSteps(
        stepsRef.current,
        removed.name,
        undefined,
      );
      stepsRef.current = nextSteps;
      onStepsChange(nextSteps);
    }
  }, [functionPendingDeleteId, onFunctionsChange, onStepsChange]);

  const functionPendingDelete = useMemo(
    () =>
      functionPendingDeleteId
        ? (functions.find(fn => fn.id === functionPendingDeleteId) ?? null)
        : null,
    [functionPendingDeleteId, functions],
  );

  const saveFunction = useCallback(
    (fn: WorkflowBuilderFunction) => {
      const current = functionsRef.current;
      const existing = current.find(item => item.id === fn.id);
      const nextFunctions = existing
        ? current.map(item => (item.id === fn.id ? fn : item))
        : [...current, fn];
      functionsRef.current = nextFunctions;
      onFunctionsChange(nextFunctions);
      if (existing && existing.name !== fn.name) {
        const nextSteps = rewriteFunctionRefsInSteps(
          stepsRef.current,
          existing.name,
          fn.name,
        );
        stepsRef.current = nextSteps;
        onStepsChange(nextSteps);
      }
    },
    [onFunctionsChange, onStepsChange],
  );

  const functionColumns = useMemo(
    () => [
      {
        id: 'name',
        label: t('builder.functions.columnName'),
        isRowHeader: true,
        cell: functionNameCell,
      },
      {
        id: 'type',
        label: t('builder.functions.columnType'),
        cell: functionTypeCell,
      },
      {
        id: 'operation',
        label: t('builder.functions.columnOperation'),
        cell: functionOperationCell,
      },
      {
        id: 'actions',
        label: t('builder.functions.columnActions'),
        cell: createFunctionActionsCell({
          editLabel: t('builder.functions.edit'),
          deleteLabel: t('builder.functions.delete'),
          onEdit: openEditFunction,
          onDelete: requestDeleteFunction,
        }),
      },
    ],
    [openEditFunction, requestDeleteFunction, t],
  );

  const selectedStep = steps.find(step => step.id === selectedStepId) ?? null;

  const handleSelectedStepChange = useCallback(
    (next: WorkflowBuilderStep) => {
      const nextSteps = stepsRef.current.map(step =>
        step.id === next.id ? withConfiguredFlag(next) : step,
      );
      stepsRef.current = nextSteps;
      onStepsChange(nextSteps);
    },
    [onStepsChange],
  );

  const handleSetStartStep = useCallback(
    (stepId: string) => {
      const nextSteps = setStartStep(stepsRef.current, stepId);
      stepsRef.current = nextSteps;
      onStepsChange(nextSteps);
    },
    [onStepsChange],
  );

  const handleDeleteStep = useCallback(
    (stepId: string) => {
      const nextSteps = removeStep(stepsRef.current, stepId);
      stepsRef.current = nextSteps;
      onStepsChange(nextSteps);
      onSelectedStepIdChange(null);

      const nextAdvanced = {
        ...advancedSettings,
        errors: advancedSettings.errors.map(error =>
          error.transitionStepId === stepId
            ? { ...error, transitionStepId: undefined, action: 'end' as const }
            : error,
        ),
        runtime: {
          ...advancedSettings.runtime,
          runBeforeStepId:
            advancedSettings.runtime.runBeforeStepId === stepId
              ? undefined
              : advancedSettings.runtime.runBeforeStepId,
        },
      };
      onAdvancedSettingsChange(nextAdvanced);
    },
    [
      advancedSettings,
      onAdvancedSettingsChange,
      onSelectedStepIdChange,
      onStepsChange,
    ],
  );

  return (
    <Box
      width={`${width}px`}
      position="relative"
      className={styles.panel}
      data-testid="workflow-builder-side-panel"
    >
      <div
        onMouseDown={onResizeMouseDown}
        onKeyDown={onResizeKeyDown}
        role="slider"
        tabIndex={0}
        aria-orientation="horizontal"
        aria-label={t('builder.sidePanel.resize')}
        aria-valuenow={width}
        aria-valuemin={SIDE_PANEL_MIN_WIDTH}
        aria-valuemax={SIDE_PANEL_MAX_WIDTH}
        data-testid="builder-side-panel-resize"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 6,
          marginLeft: -3,
          cursor: 'col-resize',
          zIndex: 2,
        }}
      />
      {selectedStep ? (
        <StepEditor
          step={selectedStep}
          steps={steps}
          functions={functions}
          questions={questions}
          onStepChange={handleSelectedStepChange}
          onStepsChange={next => {
            stepsRef.current = next;
            onStepsChange(next);
          }}
          onSetStartStep={handleSetStartStep}
          onDeleteStep={handleDeleteStep}
          onOpenFunctionsTab={() => {
            onSelectedStepIdChange(null);
            setSelectedTab('functions');
          }}
          onOpenQuestionsTab={() => {
            onSelectedStepIdChange(null);
            setSelectedTab('questions');
          }}
        />
      ) : (
        <Flex
          direction="column"
          style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}
        >
          <Box p="4" pb="2" style={{ flexShrink: 0 }}>
            <Text variant="body-medium" weight="bold" as="span">
              {t('builder.sidePanel.workflow')}
            </Text>
          </Box>
          <Tabs
            selectedKey={selectedTab}
            onSelectionChange={key => setSelectedTab(String(key))}
            className={styles.tabs}
          >
            <TabList aria-label={t('builder.sidePanel.workflow')}>
              <Tab id="identity" data-testid="builder-tab-identity">
                {t('builder.sidePanel.tabs.identity')}
              </Tab>
              <Tab id="catalog" data-testid="builder-tab-catalog">
                {t('builder.sidePanel.tabs.catalog')}
              </Tab>
              <Tab id="questions" data-testid="builder-tab-questions">
                {questionsTabLabel}
              </Tab>
              <Tab id="functions" data-testid="builder-tab-functions">
                {functionsTabLabel}
              </Tab>
              <Tab id="outputSchema" data-testid="builder-tab-output-schema">
                {t('builder.sidePanel.tabs.outputSchema')}
              </Tab>
              <Tab id="advanced" data-testid="builder-tab-advanced">
                {t('builder.sidePanel.tabs.advanced')}
              </Tab>
            </TabList>

            <TabPanel id="identity">
              <Flex
                direction="column"
                gap="6"
                p="4"
                className={styles.outlinedFields}
              >
                <TextField
                  label={t('builder.identity.name')}
                  description={t('builder.identity.nameHelper')}
                  value={identity.name}
                  onChange={value => updateIdentity({ name: value })}
                  size="small"
                  isRequired
                  validationBehavior="aria"
                  onBlur={() => markIdentityFieldTouched('name')}
                  validate={validateRequiredIdentityField('name')}
                  name="builder-identity-name"
                  aria-label={t('builder.identity.name')}
                  data-testid="builder-identity-name"
                />
                <TextAreaField
                  label={t('builder.identity.description')}
                  description={t('builder.identity.descriptionHelper')}
                  value={identity.description}
                  onChange={value => updateIdentity({ description: value })}
                  size="small"
                  rows={3}
                  name="builder-identity-description"
                  aria-label={t('builder.identity.description')}
                  data-testid="builder-identity-description"
                />
                <TextField
                  label={t('builder.identity.workflowId')}
                  description={t('builder.identity.workflowIdHelper')}
                  value={identity.workflowId}
                  onChange={value => updateIdentity({ workflowId: value })}
                  size="small"
                  isRequired
                  validationBehavior="aria"
                  onBlur={() => markIdentityFieldTouched('workflowId')}
                  validate={validateRequiredIdentityField('workflowId')}
                  name="builder-identity-workflow-id"
                  aria-label={t('builder.identity.workflowId')}
                  data-testid="builder-identity-workflow-id"
                />
                <TextField
                  label={t('builder.identity.version')}
                  description={t('builder.identity.versionHelper')}
                  value={identity.version}
                  onChange={value => updateIdentity({ version: value })}
                  size="small"
                  isRequired
                  validationBehavior="aria"
                  onBlur={() => markIdentityFieldTouched('version')}
                  validate={validateRequiredIdentityField('version')}
                  name="builder-identity-version"
                  aria-label={t('builder.identity.version')}
                  data-testid="builder-identity-version"
                />
                <Select
                  label={t('builder.identity.specVersion')}
                  description={t('builder.identity.specVersionHelper')}
                  size="small"
                  name="builder-identity-spec-version"
                  aria-label={t('builder.identity.specVersion')}
                  selectedKey={identity.specVersion}
                  onSelectionChange={key => {
                    if (key !== null && key !== undefined) {
                      updateIdentity({ specVersion: String(key) });
                    }
                  }}
                  options={[
                    {
                      id: DEFAULT_WORKFLOW_SPEC_VERSION,
                      label: DEFAULT_WORKFLOW_SPEC_VERSION,
                    },
                  ]}
                  data-testid="builder-identity-spec-version"
                />
              </Flex>
            </TabPanel>

            <TabPanel id="catalog">
              <Flex
                direction="column"
                gap="6"
                p="4"
                className={styles.outlinedFields}
              >
                <Select
                  label={t('builder.catalog.component')}
                  description={t('builder.catalog.componentHelper')}
                  selectedKey={catalog.componentRef || null}
                  placeholder={t('builder.catalog.componentPlaceholder')}
                  onSelectionChange={key =>
                    onCatalogChange({
                      ...catalog,
                      componentRef:
                        key === null || key === undefined ? '' : String(key),
                    })
                  }
                  options={componentOptions}
                  searchable
                  searchPlaceholder={t('builder.catalog.searchPlaceholder')}
                  size="small"
                  name="builder-catalog-component"
                  aria-label={t('builder.catalog.component')}
                  data-testid="builder-catalog-component"
                />
                <Select
                  label={t('builder.catalog.owner')}
                  description={t('builder.catalog.ownerHelper')}
                  selectedKey={catalog.ownerRef || null}
                  placeholder={t('builder.catalog.ownerPlaceholder')}
                  onSelectionChange={key =>
                    onCatalogChange({
                      ...catalog,
                      ownerRef:
                        key === null || key === undefined ? '' : String(key),
                    })
                  }
                  options={ownerOptions}
                  searchable
                  searchPlaceholder={t('builder.catalog.searchPlaceholder')}
                  size="small"
                  name="builder-catalog-owner"
                  aria-label={t('builder.catalog.owner')}
                  data-testid="builder-catalog-owner"
                />
              </Flex>
            </TabPanel>

            <TabPanel id="questions">
              {questions.length === 0 ? (
                <div className={styles.empty}>
                  <RiAddCircleLine
                    className={styles.emptyIcon}
                    size="1em"
                    aria-hidden
                  />
                  <Text
                    variant="body-medium"
                    as="h3"
                    className={styles.emptyTitle}
                  >
                    {t('builder.questions.emptyTitle')}
                  </Text>
                  <Text
                    variant="body-medium"
                    color="secondary"
                    className={styles.emptyBody}
                  >
                    {t('builder.questions.emptyDescription')}
                  </Text>
                  <Button
                    variant="secondary"
                    size="small"
                    className={styles.emptyButton}
                    onClick={() => openQuestionsEditor()}
                    data-testid="builder-add-question"
                  >
                    {t('builder.questions.add')}
                  </Button>
                </div>
              ) : (
                <Flex
                  direction="column"
                  gap="3"
                  p="4"
                  style={{ minHeight: 0, overflow: 'auto' }}
                >
                  <Flex
                    align="center"
                    gap="2"
                    justify="between"
                    className={styles.outlinedFields}
                  >
                    <SearchField
                      aria-label={t('builder.questions.searchPlaceholder')}
                      placeholder={t('builder.questions.searchPlaceholder')}
                      value={questionsSearch.value}
                      onChange={questionsSearch.onChange}
                      size="small"
                      data-testid="builder-questions-search"
                    />
                    <Button
                      variant="tertiary"
                      size="small"
                      className={quietActionStyles.quietAction}
                      iconStart={<RiEditLine size={16} />}
                      onClick={() => openQuestionsEditor()}
                      data-testid="builder-edit-questions"
                    >
                      {t('builder.questions.edit')}
                    </Button>
                  </Flex>
                  <Table
                    {...questionsTableProps}
                    columnConfig={questionColumns}
                    rowConfig={{
                      onClick: item => openQuestionsEditor(item.id),
                    }}
                    emptyState={
                      <div className={styles.tableEmptySearch}>
                        {t('builder.questions.noSearchMatch')}
                      </div>
                    }
                    data-testid="builder-questions-table"
                  />
                </Flex>
              )}
            </TabPanel>

            <TabPanel id="functions">
              {functions.length === 0 ? (
                <div className={styles.empty}>
                  <RiAddCircleLine
                    className={styles.emptyIcon}
                    size="1em"
                    aria-hidden
                  />
                  <Text
                    variant="body-medium"
                    as="h3"
                    className={styles.emptyTitle}
                  >
                    {t('builder.functions.emptyTitle')}
                  </Text>
                  <Text
                    variant="body-medium"
                    color="secondary"
                    className={styles.emptyBody}
                  >
                    {t('builder.functions.emptyDescription')}
                  </Text>
                  <Button
                    variant="secondary"
                    size="small"
                    className={styles.emptyButton}
                    onClick={openAddFunction}
                    data-testid="builder-add-function"
                  >
                    {t('builder.functions.add')}
                  </Button>
                </div>
              ) : (
                <Flex
                  direction="column"
                  gap="3"
                  p="4"
                  style={{ minHeight: 0, overflow: 'auto' }}
                >
                  <Flex
                    align="center"
                    gap="2"
                    justify="between"
                    className={styles.outlinedFields}
                  >
                    <SearchField
                      aria-label={t('builder.functions.searchPlaceholder')}
                      placeholder={t('builder.functions.searchPlaceholder')}
                      value={functionsSearch.value}
                      onChange={functionsSearch.onChange}
                      size="small"
                      data-testid="builder-functions-search"
                    />
                    <Button
                      variant="secondary"
                      size="small"
                      className={quietActionStyles.quietAction}
                      iconStart={<RiAddLine size={16} />}
                      onClick={openAddFunction}
                      data-testid="builder-add-function"
                    >
                      {t('builder.functions.add')}
                    </Button>
                  </Flex>
                  <Table
                    {...functionsTableProps}
                    columnConfig={functionColumns}
                    rowConfig={{
                      onClick: item => openEditFunction(item.id),
                    }}
                    emptyState={
                      <div className={styles.tableEmptySearch}>
                        {t('builder.functions.noSearchMatch')}
                      </div>
                    }
                    data-testid="builder-functions-table"
                  />
                </Flex>
              )}
            </TabPanel>

            <TabPanel id="outputSchema">
              {!outputSchema.enabled ? (
                <div className={styles.empty}>
                  <RiAddCircleLine
                    className={styles.emptyIcon}
                    size="1em"
                    aria-hidden
                  />
                  <Text
                    variant="body-medium"
                    as="h3"
                    className={styles.emptyTitle}
                  >
                    {t('builder.outputSchema.emptyTitle')}
                  </Text>
                  <Text
                    variant="body-medium"
                    color="secondary"
                    className={styles.emptyBody}
                  >
                    {t('builder.outputSchema.emptyDescription')}
                  </Text>
                  <Button
                    variant="secondary"
                    size="small"
                    className={styles.emptyButton}
                    onClick={createOutputSchema}
                    data-testid="builder-create-output-schema"
                  >
                    {t('builder.outputSchema.create')}
                  </Button>
                </div>
              ) : (
                <Flex
                  direction="column"
                  gap="6"
                  p="4"
                  className={styles.outlinedFields}
                  data-testid="builder-output-schema"
                >
                  <div>
                    <Text
                      variant="body-medium"
                      weight="bold"
                      as="h3"
                      className={styles.outputSchemaTitle}
                    >
                      {t('builder.outputSchema.title')}
                    </Text>
                    <Text
                      variant="body-medium"
                      color="secondary"
                      className={styles.outputSchemaDescription}
                    >
                      {t('builder.outputSchema.description')}
                    </Text>
                  </div>

                  <div className={styles.outputSchemaOption}>
                    <div className={styles.checkboxRow}>
                      <Checkbox
                        isSelected={outputSchema.includeSummary}
                        onChange={checked =>
                          updateOutputSchema({
                            includeSummary: checked,
                            summaryMessage: checked
                              ? outputSchema.summaryMessage ||
                                DEFAULT_OUTPUT_SUMMARY_MESSAGE
                              : outputSchema.summaryMessage,
                          })
                        }
                        data-testid="builder-output-include-summary"
                      >
                        {t('builder.outputSchema.includeSummary')}
                      </Checkbox>
                      <TooltipTrigger>
                        <ButtonIcon
                          variant="tertiary"
                          size="small"
                          icon={
                            <RiQuestionLine
                              className={styles.helpIcon}
                              size="1em"
                            />
                          }
                          aria-label={t(
                            'builder.outputSchema.includeSummaryHelper',
                          )}
                        />
                        <Tooltip>
                          {t('builder.outputSchema.includeSummaryHelper')}
                        </Tooltip>
                      </TooltipTrigger>
                    </div>
                    {outputSchema.includeSummary ? (
                      <TextField
                        label={t('builder.outputSchema.summaryMessage')}
                        description={t(
                          'builder.outputSchema.summaryMessageHelper',
                        )}
                        value={outputSchema.summaryMessage}
                        onChange={value =>
                          updateOutputSchema({ summaryMessage: value })
                        }
                        size="small"
                        name="builder-output-summary-message"
                        aria-label={t('builder.outputSchema.summaryMessage')}
                        placeholder={t(
                          'builder.outputSchema.summaryMessagePlaceholder',
                        )}
                        data-testid="builder-output-summary-message"
                      />
                    ) : null}
                  </div>

                  <div className={styles.outputSchemaOption}>
                    <div className={styles.checkboxRow}>
                      <Checkbox
                        isSelected={outputSchema.includeNextWorkflows}
                        onChange={setIncludeNextWorkflows}
                        data-testid="builder-output-include-next-workflows"
                      >
                        {t('builder.outputSchema.includeNextWorkflows')}
                      </Checkbox>
                      <TooltipTrigger>
                        <ButtonIcon
                          variant="tertiary"
                          size="small"
                          icon={
                            <RiQuestionLine
                              className={styles.helpIcon}
                              size="1em"
                            />
                          }
                          aria-label={t(
                            'builder.outputSchema.includeNextWorkflowsHelper',
                          )}
                        />
                        <Tooltip>
                          {t('builder.outputSchema.includeNextWorkflowsHelper')}
                        </Tooltip>
                      </TooltipTrigger>
                    </div>
                    {outputSchema.includeNextWorkflows &&
                    availableNextWorkflows.length === 0 ? (
                      <Text
                        variant="body-medium"
                        color="secondary"
                        className={styles.advancedEmpty}
                      >
                        {t('builder.outputSchema.nextWorkflowsEmpty')}
                      </Text>
                    ) : null}
                    {outputSchema.includeNextWorkflows &&
                    availableNextWorkflows.length > 0 ? (
                      <div
                        className={styles.nextWorkflowsBox}
                        data-testid="builder-output-next-workflows"
                      >
                        <Text
                          variant="body-x-small"
                          color="secondary"
                          as="span"
                          className={styles.nextWorkflowsBoxTitle}
                        >
                          {t('builder.outputSchema.nextWorkflowsTitle')}
                        </Text>
                        <Flex
                          direction="column"
                          gap="2"
                          className={styles.nextWorkflowsList}
                        >
                          {availableNextWorkflows.map(workflow => (
                            <Checkbox
                              key={workflow.id}
                              isSelected={outputSchema.nextWorkflows.some(
                                item => item.id === workflow.id,
                              )}
                              onChange={checked =>
                                toggleNextWorkflow(workflow.id, checked)
                              }
                              data-testid={`builder-output-next-workflow-${workflow.id}`}
                            >
                              {workflow.name}
                            </Checkbox>
                          ))}
                        </Flex>
                      </div>
                    ) : null}
                  </div>

                  <section className={styles.outputSchemaOutputs}>
                    <div className={styles.advancedSectionHeader}>
                      <div className={styles.checkboxRow}>
                        <Text variant="body-medium" weight="bold" as="span">
                          {t('builder.outputSchema.outputs')}
                        </Text>
                        <TooltipTrigger>
                          <ButtonIcon
                            variant="tertiary"
                            size="small"
                            icon={
                              <RiQuestionLine
                                className={styles.helpIcon}
                                size="1em"
                              />
                            }
                            aria-label={t('builder.outputSchema.outputsHelper')}
                          />
                          <Tooltip>
                            {t('builder.outputSchema.outputsHelper')}
                          </Tooltip>
                        </TooltipTrigger>
                      </div>
                      <Button
                        variant="tertiary"
                        size="small"
                        className={quietActionStyles.quietAction}
                        iconStart={<RiAddLine size={16} />}
                        onClick={addOutputField}
                        data-testid="builder-add-output"
                      >
                        {t('builder.outputSchema.addOutput')}
                      </Button>
                    </div>
                    {outputSchema.outputs.length === 0 ? (
                      <Text
                        variant="body-medium"
                        color="secondary"
                        className={styles.outputSchemaOutputsEmpty}
                      >
                        {t('builder.outputSchema.outputsEmpty')}
                      </Text>
                    ) : (
                      outputSchema.outputs.map((field, index) => (
                        <div
                          key={field.id}
                          className={styles.advancedCard}
                          data-testid={`builder-output-field-${field.id}`}
                        >
                          <div className={styles.advancedCardHeader}>
                            <Text
                              variant="body-x-small"
                              color="secondary"
                              as="span"
                            >
                              {t(
                                'builder.outputSchema.outputCardTitle',
                              ).replace('{{index}}', String(index + 1))}
                            </Text>
                            <Button
                              variant="tertiary"
                              size="small"
                              className={quietActionStyles.quietAction}
                              onClick={() => removeOutputField(field.id)}
                              data-testid={`builder-remove-output-${field.id}`}
                              aria-label={t(
                                'builder.outputSchema.removeOutput',
                              ).replace('{{index}}', String(index + 1))}
                            >
                              {t('builder.outputSchema.remove')}
                            </Button>
                          </div>
                          <TextField
                            label={t('builder.outputSchema.key')}
                            description={t('builder.outputSchema.keyHelper')}
                            value={field.key}
                            onChange={value =>
                              updateOutputField(field.id, { key: value })
                            }
                            size="small"
                            name={`builder-output-key-${field.id}`}
                            aria-label={t('builder.outputSchema.key')}
                            placeholder={t(
                              'builder.outputSchema.keyPlaceholder',
                            )}
                            data-testid={`builder-output-key-${field.id}`}
                          />
                          <TextField
                            label={t('builder.outputSchema.source')}
                            description={t('builder.outputSchema.sourceHelper')}
                            value={field.source}
                            onChange={value =>
                              updateOutputField(field.id, { source: value })
                            }
                            size="small"
                            name={`builder-output-source-${field.id}`}
                            aria-label={t('builder.outputSchema.source')}
                            placeholder={t(
                              'builder.outputSchema.sourcePlaceholder',
                            )}
                            data-testid={`builder-output-source-${field.id}`}
                          />
                          <Select
                            label={t('builder.outputSchema.format')}
                            description={
                              (
                                {
                                  number: t(
                                    'builder.outputSchema.formatHelperNumber',
                                  ),
                                  link: t(
                                    'builder.outputSchema.formatHelperLink',
                                  ),
                                  markdown: t(
                                    'builder.outputSchema.formatHelperMarkdown',
                                  ),
                                  text: t(
                                    'builder.outputSchema.formatHelperText',
                                  ),
                                } as const
                              )[field.format]
                            }
                            size="small"
                            name={`builder-output-format-${field.id}`}
                            aria-label={t('builder.outputSchema.format')}
                            selectedKey={field.format}
                            onSelectionChange={key => {
                              if (
                                key !== null &&
                                key !== undefined &&
                                WORKFLOW_BUILDER_OUTPUT_FORMATS.includes(
                                  String(key) as WorkflowBuilderOutputFormat,
                                )
                              ) {
                                updateOutputField(field.id, {
                                  format: String(
                                    key,
                                  ) as WorkflowBuilderOutputFormat,
                                });
                              }
                            }}
                            options={outputFormatOptions}
                            data-testid={`builder-output-format-${field.id}`}
                          />
                        </div>
                      ))
                    )}
                  </section>
                </Flex>
              )}
            </TabPanel>

            <TabPanel id="advanced">
              <Flex
                direction="column"
                gap="0"
                p="4"
                className={styles.outlinedFields}
                data-testid="builder-advanced-settings"
              >
                <section className={styles.advancedSection}>
                  <div className={styles.advancedSectionHeader}>
                    <Text variant="body-medium" weight="bold" as="h3">
                      {t('builder.advanced.errors')}
                    </Text>
                    <Button
                      variant="tertiary"
                      size="small"
                      className={quietActionStyles.quietAction}
                      iconStart={<RiAddLine size={16} />}
                      onClick={addWorkflowError}
                      data-testid="builder-add-workflow-error"
                    >
                      {t('builder.advanced.addError')}
                    </Button>
                  </div>
                  <Text
                    variant="body-medium"
                    color="secondary"
                    className={styles.advancedHelper}
                  >
                    {t('builder.advanced.errorsHelper')}
                  </Text>
                  {advancedSettings.errors.length === 0 ? (
                    <Text
                      variant="body-medium"
                      color="secondary"
                      className={styles.advancedEmpty}
                    >
                      {t('builder.advanced.errorsEmpty')}
                    </Text>
                  ) : (
                    advancedSettings.errors.map((error, index) => (
                      <div key={error.id} className={styles.advancedCard}>
                        <div className={styles.advancedCardHeader}>
                          <Text variant="body-medium" weight="bold">
                            {t('builder.advanced.errorCardTitle').replace(
                              '{{index}}',
                              String(index + 1),
                            )}
                          </Text>
                          <Button
                            variant="tertiary"
                            size="small"
                            className={quietActionStyles.quietAction}
                            iconStart={<RiDeleteBinLine size={16} />}
                            aria-label={t(
                              'builder.advanced.removeError',
                            ).replace('{{index}}', String(index + 1))}
                            onClick={() =>
                              updateAdvanced({
                                errors: advancedSettings.errors.filter(
                                  item => item.id !== error.id,
                                ),
                              })
                            }
                          >
                            {t('builder.advanced.remove')}
                          </Button>
                        </div>
                        <Select
                          label={t('builder.advanced.errorLabel')}
                          description={t('builder.advanced.errorHelper')}
                          size="small"
                          isRequired
                          selectedKey={selectedErrorOptionId(
                            error.code,
                            error.name,
                          )}
                          onSelectionChange={key => {
                            if (!key) {
                              return;
                            }
                            const selected = String(key);
                            const customName = isCustomErrorOption(selected)
                              ? customErrorNameFromOption(selected)
                              : undefined;
                            updateAdvanced({
                              errors: advancedSettings.errors.map(item => {
                                if (item.id !== error.id) {
                                  return item;
                                }
                                if (customName) {
                                  return { ...item, name: customName };
                                }
                                return {
                                  ...item,
                                  code: selected as WorkflowBuilderHttpErrorCode,
                                  // Choosing a code replaces a custom error.
                                  name: undefined,
                                  rawCode: undefined,
                                };
                              }),
                            });
                          }}
                          options={withCustomErrorOption(
                            httpErrorOptions,
                            error.name,
                          )}
                        />
                        <Select
                          label={t('builder.advanced.errorWhenOccurs')}
                          description={t(
                            'builder.advanced.errorWhenOccursHelper',
                          )}
                          size="small"
                          selectedKey={error.action}
                          onSelectionChange={key => {
                            if (!key) {
                              return;
                            }
                            const action = String(
                              key,
                            ) as WorkflowBuilderWorkflowErrorAction;
                            updateAdvanced({
                              errors: advancedSettings.errors.map(item =>
                                item.id === error.id
                                  ? {
                                      ...item,
                                      action,
                                      transitionStepId:
                                        action === 'transition'
                                          ? item.transitionStepId
                                          : undefined,
                                    }
                                  : item,
                              ),
                            });
                          }}
                          options={workflowErrorActionOptions}
                        />
                        {error.action === 'transition' ? (
                          <Select
                            label={t('builder.advanced.errorGoTo')}
                            size="small"
                            selectedKey={error.transitionStepId ?? ''}
                            onSelectionChange={key =>
                              updateAdvanced({
                                errors: advancedSettings.errors.map(item =>
                                  item.id === error.id
                                    ? {
                                        ...item,
                                        transitionStepId: key
                                          ? String(key)
                                          : undefined,
                                      }
                                    : item,
                                ),
                              })
                            }
                            options={stepPickOptions}
                          />
                        ) : null}
                      </div>
                    ))
                  )}
                </section>

                <section className={styles.advancedSection}>
                  <div className={styles.advancedSectionHeader}>
                    <Text variant="body-medium" weight="bold" as="h3">
                      {t('builder.advanced.constants')}
                    </Text>
                    <Button
                      variant="tertiary"
                      size="small"
                      className={quietActionStyles.quietAction}
                      iconStart={<RiAddLine size={16} />}
                      onClick={addConstant}
                      data-testid="builder-add-constant"
                    >
                      {t('builder.advanced.addConstant')}
                    </Button>
                  </div>
                  <Text
                    variant="body-medium"
                    color="secondary"
                    className={styles.advancedHelper}
                  >
                    {t('builder.advanced.constantsHelper')}
                  </Text>
                  {advancedSettings.constants.length === 0 ? (
                    <Text
                      variant="body-medium"
                      color="secondary"
                      className={styles.advancedEmpty}
                    >
                      {t('builder.advanced.constantsEmpty')}
                    </Text>
                  ) : (
                    advancedSettings.constants.map((constant, index) => {
                      const nameMissing = constant.name.trim() === '';
                      const showNameError =
                        touchedConstantIds.has(constant.id) && nameMissing;
                      return (
                        <div key={constant.id} className={styles.advancedCard}>
                          <div className={styles.advancedCardHeader}>
                            <Text variant="body-medium" weight="bold">
                              {t('builder.advanced.constantCardTitle').replace(
                                '{{index}}',
                                String(index + 1),
                              )}
                            </Text>
                            <Button
                              variant="tertiary"
                              size="small"
                              className={quietActionStyles.quietAction}
                              iconStart={<RiDeleteBinLine size={16} />}
                              aria-label={t(
                                'builder.advanced.removeConstant',
                              ).replace('{{index}}', String(index + 1))}
                              onClick={() => {
                                setTouchedConstantIds(prev => {
                                  const next = new Set(prev);
                                  next.delete(constant.id);
                                  return next;
                                });
                                updateAdvanced({
                                  constants: advancedSettings.constants.filter(
                                    item => item.id !== constant.id,
                                  ),
                                });
                              }}
                            >
                              {t('builder.advanced.remove')}
                            </Button>
                          </div>
                          <div className={styles.advancedField}>
                            <TextField
                              label={t('builder.advanced.constantName')}
                              value={constant.name}
                              onChange={value =>
                                updateAdvanced({
                                  constants: advancedSettings.constants.map(
                                    item =>
                                      item.id === constant.id
                                        ? { ...item, name: value }
                                        : item,
                                  ),
                                })
                              }
                              onBlur={() =>
                                setTouchedConstantIds(prev =>
                                  new Set(prev).add(constant.id),
                                )
                              }
                              size="small"
                              isRequired
                              isInvalid={showNameError}
                            />
                            {showNameError ? (
                              <span className={styles.fieldError} role="alert">
                                {t('builder.advanced.constantNameRequired')}
                              </span>
                            ) : null}
                          </div>
                          <TextField
                            label={t('builder.advanced.constantValue')}
                            description={t(
                              'builder.advanced.constantValueHelper',
                            )}
                            value={constant.value}
                            onChange={value =>
                              updateAdvanced({
                                constants: advancedSettings.constants.map(
                                  item =>
                                    item.id === constant.id
                                      ? { ...item, value }
                                      : item,
                                ),
                              })
                            }
                            size="small"
                          />
                        </div>
                      );
                    })
                  )}
                </section>

                <section className={styles.advancedSection}>
                  <div className={styles.advancedSectionHeader}>
                    <Text variant="body-medium" weight="bold" as="h3">
                      {t('builder.advanced.secrets')}
                    </Text>
                    <Button
                      variant="tertiary"
                      size="small"
                      className={quietActionStyles.quietAction}
                      iconStart={<RiAddLine size={16} />}
                      onClick={addSecret}
                      data-testid="builder-add-secret"
                    >
                      {t('builder.advanced.addSecret')}
                    </Button>
                  </div>
                  <Text
                    variant="body-medium"
                    color="secondary"
                    className={styles.advancedHelper}
                  >
                    {t('builder.advanced.secretsHelper')}
                  </Text>
                  {advancedSettings.secrets.length === 0 ? (
                    <Text
                      variant="body-medium"
                      color="secondary"
                      className={styles.advancedEmpty}
                    >
                      {t('builder.advanced.secretsEmpty')}
                    </Text>
                  ) : (
                    advancedSettings.secrets.map((secret, index) => {
                      const nameMissing = secret.name.trim() === '';
                      const showNameError =
                        touchedSecretIds.has(secret.id) && nameMissing;
                      return (
                        <div key={secret.id} className={styles.advancedCard}>
                          <div className={styles.advancedCardHeader}>
                            <Text variant="body-medium" weight="bold">
                              {t('builder.advanced.secretCardTitle').replace(
                                '{{index}}',
                                String(index + 1),
                              )}
                            </Text>
                            <Button
                              variant="tertiary"
                              size="small"
                              className={quietActionStyles.quietAction}
                              iconStart={<RiDeleteBinLine size={16} />}
                              aria-label={t(
                                'builder.advanced.removeSecret',
                              ).replace('{{index}}', String(index + 1))}
                              onClick={() => {
                                setTouchedSecretIds(prev => {
                                  const next = new Set(prev);
                                  next.delete(secret.id);
                                  return next;
                                });
                                updateAdvanced({
                                  secrets: advancedSettings.secrets.filter(
                                    item => item.id !== secret.id,
                                  ),
                                });
                              }}
                            >
                              {t('builder.advanced.remove')}
                            </Button>
                          </div>
                          <div className={styles.advancedField}>
                            <TextField
                              label={t('builder.advanced.secretName')}
                              description={t(
                                'builder.advanced.secretNameHelper',
                              )}
                              value={secret.name}
                              onChange={value =>
                                updateAdvanced({
                                  secrets: advancedSettings.secrets.map(item =>
                                    item.id === secret.id
                                      ? { ...item, name: value }
                                      : item,
                                  ),
                                })
                              }
                              onBlur={() =>
                                setTouchedSecretIds(prev =>
                                  new Set(prev).add(secret.id),
                                )
                              }
                              size="small"
                              isRequired
                              isInvalid={showNameError}
                            />
                            {showNameError ? (
                              <span className={styles.fieldError} role="alert">
                                {t('builder.advanced.secretNameRequired')}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      );
                    })
                  )}
                </section>

                <section className={styles.advancedSectionLast}>
                  <Text
                    variant="body-medium"
                    weight="bold"
                    as="h3"
                    className={styles.runtimeTitle}
                  >
                    {t('builder.advanced.runtime')}
                  </Text>
                  <div className={styles.runtimeFields}>
                    <Select
                      label={t('builder.advanced.expressionLang')}
                      description={t('builder.advanced.expressionLangHelper')}
                      size="small"
                      className={styles.runtimeExpressionLang}
                      selectedKey={advancedSettings.runtime.expressionLang}
                      onSelectionChange={key => {
                        if (!key) {
                          return;
                        }
                        updateAdvanced({
                          runtime: {
                            ...advancedSettings.runtime,
                            expressionLang: String(
                              key,
                            ) as WorkflowBuilderExpressionLang,
                          },
                        });
                      }}
                      options={expressionLangOptions}
                      data-testid="builder-expression-lang"
                    />
                    <TextField
                      label={t('builder.advanced.executionTimeout')}
                      description={t('builder.advanced.executionTimeoutHelper')}
                      value={advancedSettings.runtime.executionTimeout}
                      onChange={value =>
                        updateAdvanced({
                          runtime: {
                            ...advancedSettings.runtime,
                            executionTimeout: value,
                          },
                        })
                      }
                      size="small"
                      className={styles.runtimeTimeout}
                      placeholder={t(
                        'builder.advanced.executionTimeoutPlaceholder',
                      )}
                      data-testid="builder-execution-timeout"
                    />
                    <div className={styles.runtimeInterrupt}>
                      <Checkbox
                        isSelected={advancedSettings.runtime.interruptOnTimeout}
                        onChange={checked =>
                          updateAdvanced({
                            runtime: {
                              ...advancedSettings.runtime,
                              interruptOnTimeout: checked,
                            },
                          })
                        }
                      >
                        {t('builder.advanced.interruptOnTimeout')}
                      </Checkbox>
                    </div>
                    <Select
                      label={t('builder.advanced.runBefore')}
                      description={t('builder.advanced.runBeforeHelper')}
                      size="small"
                      className={styles.runtimeRunBefore}
                      selectedKey={
                        advancedSettings.runtime.runBeforeStepId ?? ''
                      }
                      onSelectionChange={key =>
                        updateAdvanced({
                          runtime: {
                            ...advancedSettings.runtime,
                            runBeforeStepId: key ? String(key) : undefined,
                          },
                        })
                      }
                      options={runBeforeOptions}
                    />
                  </div>
                </section>
              </Flex>
            </TabPanel>
          </Tabs>
        </Flex>
      )}

      <EditQuestionsDialog
        open={questionsDialogOpen}
        initialQuestionId={focusQuestionId}
        workflowName={identity.name}
        workflowId={identity.workflowId}
        ownerRef={catalog.ownerRef}
        componentRef={catalog.componentRef}
        canvasSteps={steps}
        questions={questions}
        questionSteps={questionSteps}
        onQuestionStepsChange={onQuestionStepsChange}
        onSave={onQuestionsChange}
        onClose={closeQuestionsEditor}
      />
      <AddFunctionDialog
        open={functionDialogOpen}
        initialFunction={editingFunction}
        nextName={nextFunctionName(functions.map(fn => fn.name))}
        existingNames={functions
          .filter(fn => fn.id !== editingFunction?.id)
          .map(fn => fn.name)}
        onSave={saveFunction}
        onClose={() => {
          setFunctionDialogOpen(false);
          setEditingFunction(null);
        }}
      />
      {functionPendingDelete ? (
        <Dialog
          isOpen
          onOpenChange={isOpen => {
            if (!isOpen) {
              cancelDeleteFunction();
            }
          }}
          width="min(480px, calc(100vw - 32px))"
          height="auto"
          data-testid="function-delete-confirm-dialog"
        >
          <DialogHeader>
            {t('builder.functions.deleteConfirmTitle')}
          </DialogHeader>
          <DialogBody>
            <Text variant="body-medium" color="secondary">
              {t('builder.functions.deleteConfirmBody').replace(
                '{{name}}',
                functionPendingDelete.name,
              )}
            </Text>
          </DialogBody>
          <DialogFooter>
            <Flex gap="2" justify="end">
              <Button
                variant="secondary"
                size="small"
                onClick={cancelDeleteFunction}
                data-testid="function-delete-confirm-cancel"
              >
                {t('builder.functions.cancel')}
              </Button>
              <Button
                variant="primary"
                size="small"
                onClick={confirmDeleteFunction}
                data-testid="function-delete-confirm-delete"
              >
                {t('builder.functions.delete')}
              </Button>
            </Flex>
          </DialogFooter>
        </Dialog>
      ) : null}
    </Box>
  );
};
