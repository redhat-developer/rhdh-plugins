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

import { useEffect, useMemo, useState, type ReactNode } from 'react';

import {
  Alert,
  Button,
  ButtonIcon,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Select,
  Text,
  TextAreaField,
  TextField,
  Tooltip,
  TooltipTrigger,
} from '@backstage/ui';

import {
  RiAddLine,
  RiArrowDownLine,
  RiArrowDownSLine,
  RiArrowUpLine,
  RiArrowUpSLine,
  RiCheckboxCircleFill,
  RiCloseLine,
  RiDeleteBinLine,
  RiFocus3Line,
  RiPlayFill,
} from '@remixicon/react';

import { useTranslation } from '../../hooks/useTranslation';
import inlineAlertStyles from './builderInlineAlert.module.css';
import quietActionStyles from './builderQuietAction.module.css';
import { uniquePropertyKeyForQuestion } from './buildWorkflowFiles';
import styles from './EditQuestionsDialog.module.css';
import type {
  WorkflowBuilderAnswerType,
  WorkflowBuilderCustomWidget,
  WorkflowBuilderQuestion,
  WorkflowBuilderQuestionFetch,
  WorkflowBuilderQuestionStep,
  WorkflowBuilderQuestionValidate,
  WorkflowBuilderStep,
} from './types';
import {
  ACTIVE_FETCH_WIDGETS,
  CATALOG_ENTITY_KINDS,
  CUSTOM_SCAFFOLDER_WIDGETS,
  DEFAULT_CUSTOM_WIDGET,
  isBackstagePickerWidget,
  splitCommaList,
} from './types';

const ANSWER_TYPES: WorkflowBuilderAnswerType[] = [
  'entity',
  'custom',
  'dynamic',
  'string',
  'integer',
  'boolean',
];

/** Custom widget picker excludes SchemaUpdater (dedicated Dynamic answer type). */
const CUSTOM_WIDGET_OPTIONS = CUSTOM_SCAFFOLDER_WIDGETS.filter(
  widget => widget !== 'SchemaUpdater',
);

const isAnswerType = (value: unknown): value is WorkflowBuilderAnswerType =>
  typeof value === 'string' && (ANSWER_TYPES as string[]).includes(value);

const isCustomWidget = (value: unknown): value is WorkflowBuilderCustomWidget =>
  typeof value === 'string' &&
  (CUSTOM_SCAFFOLDER_WIDGETS as readonly string[]).includes(value);

/** Backstage Select only — Active* load options via fetch. */
const STATIC_SELECT_WIDGET = 'Select';

const FETCH_WIDGETS = new Set<string>(ACTIVE_FETCH_WIDGETS);

/** Widgets that support `validate:*` (per form-widgets docs). */
const VALIDATE_WIDGETS = new Set<string>([
  'ActiveTextInput',
  'ActiveDropdown',
  'ActiveMultiSelect',
]);

const supportsFetchConfig = (widget: string | undefined): boolean =>
  FETCH_WIDGETS.has(widget || '');

const supportsValidateConfig = (widget: string | undefined): boolean =>
  VALIDATE_WIDGETS.has(widget || '');

const currentWidget = (question: WorkflowBuilderQuestion): string => {
  if (question.answerType === 'dynamic') {
    return 'SchemaUpdater';
  }
  return question.widget || DEFAULT_CUSTOM_WIDGET;
};

const cleanOptionalRecord = <T extends Record<string, unknown>>(next: T): T => {
  for (const key of Object.keys(next) as Array<keyof T>) {
    const value = next[key];
    if (typeof value === 'string' && value.trim() === '') {
      delete next[key];
    }
    if (value === undefined) {
      delete next[key];
    }
  }
  return next;
};

const patchFetch = (
  current: WorkflowBuilderQuestionFetch | undefined,
  patch: Partial<WorkflowBuilderQuestionFetch>,
): WorkflowBuilderQuestionFetch =>
  cleanOptionalRecord({ ...current, ...patch });

const patchValidate = (
  current: WorkflowBuilderQuestionValidate | undefined,
  patch: Partial<WorkflowBuilderQuestionValidate>,
): WorkflowBuilderQuestionValidate => {
  const next = cleanOptionalRecord({ ...current, ...patch });
  // Seed GET so the model matches the Select's display default once a URL is set.
  if (next.url?.trim() && !next.method) {
    next.method = 'GET';
  }
  return next;
};

/** Preview options: Select items, else default tokens for multi preview. */
const resolveSelectOptions = (question: WorkflowBuilderQuestion): string[] => {
  const fromSelectable = splitCommaList(question.selectableValues ?? '');
  if (fromSelectable.length > 0) {
    return fromSelectable;
  }
  return splitCommaList(question.defaultAnswer ?? '');
};

const isActiveBooleanQuestion = (question: WorkflowBuilderQuestion): boolean =>
  question.answerType === 'custom' && question.widget === 'ActiveBoolean';

const isBooleanLikeQuestion = (question: WorkflowBuilderQuestion): boolean =>
  question.answerType === 'boolean' || isActiveBooleanQuestion(question);

const isActiveTextQuestion = (question: WorkflowBuilderQuestion): boolean =>
  question.answerType === 'custom' && currentWidget(question) === 'ActiveText';

const isSchemaUpdaterQuestion = (question: WorkflowBuilderQuestion): boolean =>
  question.answerType === 'dynamic' ||
  (question.answerType === 'custom' &&
    currentWidget(question) === 'SchemaUpdater');

/** Select value for Answer type (legacy custom+SchemaUpdater → dynamic). */
const answerTypeSelectKey = (
  question: WorkflowBuilderQuestion,
): WorkflowBuilderAnswerType =>
  isSchemaUpdaterQuestion(question) ? 'dynamic' : question.answerType;

const isActiveMultiSelectQuestion = (
  question: WorkflowBuilderQuestion,
): boolean =>
  question.answerType === 'custom' &&
  currentWidget(question) === 'ActiveMultiSelect';

const isStaticSelectQuestion = (question: WorkflowBuilderQuestion): boolean =>
  question.answerType === 'custom' &&
  currentWidget(question) === STATIC_SELECT_WIDGET;

const showsDefaultAnswerText = (question: WorkflowBuilderQuestion): boolean => {
  if (
    question.answerType === 'entity' ||
    question.answerType === 'boolean' ||
    isActiveBooleanQuestion(question) ||
    isActiveTextQuestion(question) ||
    isSchemaUpdaterQuestion(question)
  ) {
    return false;
  }
  return true;
};

const showsPlaceholder = (question: WorkflowBuilderQuestion): boolean => {
  if (question.answerType !== 'custom') {
    return false;
  }
  const widget = currentWidget(question);
  return widget === 'ActiveTextInput' || widget === STATIC_SELECT_WIDGET;
};

const toBooleanDefault = (raw: string): string => {
  const value = raw.trim().toLowerCase();
  if (value === 'true' || value === '1') {
    return 'true';
  }
  if (value === 'false' || value === '0') {
    return 'false';
  }
  return 'false';
};

/** Reset type-specific fields when Answer type changes. */
const patchForAnswerType = (
  nextType: WorkflowBuilderAnswerType,
  current: WorkflowBuilderQuestion,
): Partial<WorkflowBuilderQuestion> => {
  if (nextType === 'entity') {
    return {
      answerType: 'entity',
      entityKind: current.entityKind || 'Component',
      defaultAnswer: '',
      widget: undefined,
      allowedKinds: undefined,
      catalogFilterKind: undefined,
      selectableValues: undefined,
      allowMultiple: undefined,
      placeholder: undefined,
      minimum: undefined,
      maximum: undefined,
      fetch: undefined,
      validate: undefined,
      uiPropsJson: undefined,
    };
  }
  if (nextType === 'custom') {
    const nextWidget =
      current.widget && current.widget !== 'SchemaUpdater'
        ? current.widget
        : DEFAULT_CUSTOM_WIDGET;
    return {
      answerType: 'custom',
      widget: nextWidget,
      entityKind: undefined,
      minimum: undefined,
      maximum: undefined,
      uiPropsJson: undefined,
    };
  }
  if (nextType === 'dynamic') {
    return {
      answerType: 'dynamic',
      widget: 'SchemaUpdater',
      defaultAnswer: '',
      entityKind: undefined,
      allowedKinds: undefined,
      catalogFilterKind: undefined,
      selectableValues: undefined,
      allowMultiple: undefined,
      placeholder: undefined,
      displayText: undefined,
      allowNewItems: undefined,
      minimum: undefined,
      maximum: undefined,
      validate: undefined,
      fetch: undefined,
      uiPropsJson: current.uiPropsJson,
    };
  }
  if (nextType === 'integer') {
    const digits = current.defaultAnswer.replace(/\D/g, '');
    return {
      answerType: 'integer',
      defaultAnswer: digits,
      entityKind: undefined,
      widget: undefined,
      allowedKinds: undefined,
      catalogFilterKind: undefined,
      selectableValues: undefined,
      allowMultiple: undefined,
      placeholder: undefined,
      fetch: undefined,
      validate: undefined,
      uiPropsJson: undefined,
    };
  }
  if (nextType === 'boolean') {
    return {
      answerType: 'boolean',
      defaultAnswer: '',
      entityKind: undefined,
      widget: undefined,
      allowedKinds: undefined,
      catalogFilterKind: undefined,
      selectableValues: undefined,
      allowMultiple: undefined,
      placeholder: undefined,
      minimum: undefined,
      maximum: undefined,
      fetch: undefined,
      validate: undefined,
      uiPropsJson: undefined,
    };
  }
  return {
    answerType: 'string',
    entityKind: undefined,
    widget: undefined,
    allowedKinds: undefined,
    catalogFilterKind: undefined,
    selectableValues: undefined,
    allowMultiple: undefined,
    placeholder: undefined,
    minimum: undefined,
    maximum: undefined,
    fetch: undefined,
    validate: undefined,
    uiPropsJson: undefined,
  };
};

type PreviewPhase =
  | { kind: 'inputs'; stepId: string }
  | { kind: 'review' }
  /** Create step: ready confirmation, then simulated success after Create. */
  | { kind: 'create'; started: boolean };

export type EditQuestionsDialogProps = {
  open: boolean;
  /**
   * When set (table row click), open with only this question expanded.
   * When omitted (Edit questions), all start collapsed
   */
  initialQuestionId?: string | null;
  workflowName: string;
  workflowId: string;
  ownerRef: string;
  componentRef: string;
  canvasSteps: WorkflowBuilderStep[];
  questions: WorkflowBuilderQuestion[];
  questionSteps: WorkflowBuilderQuestionStep[];
  onQuestionStepsChange: (next: WorkflowBuilderQuestionStep[]) => void;
  onSave: (next: WorkflowBuilderQuestion[]) => void;
  onClose: () => void;
};

const previewYamlScalar = (value: string): string => {
  if (value === '') {
    return '""';
  }
  if (/^[\w.@/+-]+$/.test(value)) {
    return value;
  }
  const escaped = value
    .replaceAll('\\', String.raw`\\`)
    .replaceAll('"', String.raw`\"`)
    .replaceAll('\n', String.raw`\n`)
    .replaceAll('\r', String.raw`\r`);
  return `"${escaped}"`;
};

const createQuestion = (
  stepId: string,
  count: number,
  titleTemplate: string,
  id = `question-${window.crypto.randomUUID()}`,
): WorkflowBuilderQuestion => ({
  id,
  title: titleTemplate.replace('{{count}}', String(count)),
  stepId,
  answerType: 'string',
  helpText: '',
  defaultAnswer: '',
  dropdownOptions: '',
  required: true,
  hidden: false,
  hiddenWidget: false,
  readOnly: false,
  autofocus: false,
});

const visibleQuestionsForStep = (
  questions: WorkflowBuilderQuestion[],
  stepId: string,
) =>
  questions.filter(question => question.stepId === stepId && !question.hidden);

/**
 * Questions editor: steps rail + card editors + Preview/Close/Save.
 */
export const EditQuestionsDialog = ({
  open,
  initialQuestionId = null,
  workflowName,
  workflowId,
  ownerRef,
  componentRef,
  canvasSteps,
  questions,
  questionSteps,
  onQuestionStepsChange,
  onSave,
  onClose,
}: EditQuestionsDialogProps) => {
  const { t } = useTranslation();
  const [draftQuestions, setDraftQuestions] = useState(questions);
  const [draftSteps, setDraftSteps] = useState(questionSteps);
  const [selectedStepId, setSelectedStepId] = useState(
    questionSteps[0]?.id ?? 'step-1',
  );
  const [showPreview, setShowPreview] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [previewPhase, setPreviewPhase] = useState<PreviewPhase>({
    kind: 'review',
  });
  const [previewValues, setPreviewValues] = useState<Record<string, string>>(
    {},
  );
  const [previewErrors, setPreviewErrors] = useState<Record<string, string>>(
    {},
  );
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    const fallbackStepId = questionSteps[0]?.id ?? 'step-1';
    let nextQuestions = questions;
    if (questions.length === 0) {
      nextQuestions = [
        createQuestion(fallbackStepId, 1, t('builder.questions.defaultTitle')),
      ];
    }
    const focused = initialQuestionId
      ? nextQuestions.find(question => question.id === initialQuestionId)
      : undefined;
    setDraftQuestions(nextQuestions);
    setDraftSteps(questionSteps);
    setSelectedStepId(focused?.stepId ?? fallbackStepId);
    setShowPreview(false);
    // row click → only that id expanded; Edit questions → all collapsed.
    // Auto-seeded first question is expanded so the empty-state flow is usable.
    if (focused) {
      setExpandedIds(new Set([focused.id]));
    } else if (questions.length === 0 && nextQuestions[0]) {
      setExpandedIds(new Set([nextQuestions[0].id]));
    } else {
      setExpandedIds(new Set());
    }
    setPreviewPhase({ kind: 'review' });
    setPreviewValues({});
    setPreviewErrors({});
    setCloseConfirmOpen(false);
  }, [initialQuestionId, open, questionSteps, questions, t]);

  const isDirty = useMemo(
    () =>
      JSON.stringify(draftQuestions) !== JSON.stringify(questions) ||
      JSON.stringify(draftSteps) !== JSON.stringify(questionSteps),
    [draftQuestions, draftSteps, questionSteps, questions],
  );

  const stepQuestions = useMemo(
    () => draftQuestions.filter(question => question.stepId === selectedStepId),
    [draftQuestions, selectedStepId],
  );

  if (!open) {
    return null;
  }

  const updateQuestion = (
    id: string,
    patch:
      | Partial<WorkflowBuilderQuestion>
      | ((
          current: WorkflowBuilderQuestion,
        ) => Partial<WorkflowBuilderQuestion>),
  ) => {
    let previewSync: string | undefined;
    let shouldSyncPreview = false;
    setDraftQuestions(current =>
      current.map(question => {
        if (question.id !== id) {
          return question;
        }
        const resolved = typeof patch === 'function' ? patch(question) : patch;
        if (showPreview) {
          if (resolved.defaultAnswer !== undefined) {
            shouldSyncPreview = true;
            previewSync = resolved.defaultAnswer ?? '';
          } else if (resolved.widget !== undefined) {
            shouldSyncPreview = true;
            previewSync =
              resolved.defaultAnswer ?? question.defaultAnswer ?? '';
          }
        }
        return { ...question, ...resolved };
      }),
    );
    if (shouldSyncPreview) {
      setPreviewValues(current => ({
        ...current,
        [id]: previewSync ?? '',
      }));
    }
  };

  const updateQuestionFetch = (
    id: string,
    patch: Partial<WorkflowBuilderQuestionFetch>,
  ) => {
    updateQuestion(id, current => ({
      fetch: patchFetch(current.fetch, patch),
    }));
  };

  const updateQuestionValidate = (
    id: string,
    patch: Partial<WorkflowBuilderQuestionValidate>,
  ) => {
    updateQuestion(id, current => ({
      validate: patchValidate(current.validate, patch),
    }));
  };

  /** At most one autofocus field per wizard step. */
  const toggleAutofocus = (id: string) => {
    setDraftQuestions(current => {
      const target = current.find(question => question.id === id);
      if (!target) {
        return current;
      }
      const enabling = !target.autofocus;
      return current.map(question => {
        if (question.stepId !== target.stepId) {
          return question;
        }
        return {
          ...question,
          autofocus: enabling && question.id === id,
        };
      });
    });
  };

  const removeQuestion = (id: string) => {
    setDraftQuestions(current => current.filter(item => item.id !== id));
    setExpandedIds(current => {
      const next = new Set(current);
      next.delete(id);
      return next;
    });
  };

  const moveQuestion = (id: string, direction: -1 | 1) => {
    setDraftQuestions(current => {
      const indexes = current
        .map((question, index) =>
          question.stepId === selectedStepId ? index : -1,
        )
        .filter(index => index >= 0);
      const position = indexes.findIndex(index => current[index].id === id);
      if (position < 0) {
        return current;
      }
      const swapWith = position + direction;
      if (swapWith < 0 || swapWith >= indexes.length) {
        return current;
      }
      const from = indexes[position];
      const to = indexes[swapWith];
      const next = [...current];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
  };

  const toggleExpanded = (id: string) => {
    setExpandedIds(current => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Only ids in expandedIds are open (empty set = all collapsed).
  const isExpanded = (id: string) => expandedIds.has(id);

  const addStep = () => {
    const nextIndex = draftSteps.length + 1;
    const step = {
      id: `step-${window.crypto.randomUUID()}`,
      name: t('builder.questions.stepLabel').replace(
        '{{count}}',
        String(nextIndex),
      ),
    };
    setDraftSteps(current => [...current, step]);
    setSelectedStepId(step.id);
  };

  const addQuestion = () => {
    const titleTemplate = t('builder.questions.defaultTitle');
    // Allocate id outside the updater so expand works even if React defers it.
    const addedId = `question-${window.crypto.randomUUID()}`;
    setDraftQuestions(current => [
      ...current,
      createQuestion(
        selectedStepId,
        current.length + 1,
        titleTemplate,
        addedId,
      ),
    ]);
    setExpandedIds(current => new Set(current).add(addedId));
  };

  const handleSave = () => {
    onQuestionStepsChange(draftSteps);
    onSave(draftQuestions);
    setCloseConfirmOpen(false);
    onClose();
  };

  const requestClose = () => {
    if (isDirty) {
      setCloseConfirmOpen(true);
      return;
    }
    onClose();
  };

  const discardAndClose = () => {
    setCloseConfirmOpen(false);
    onClose();
  };

  const openPreview = () => {
    // Always start on the first wizard step (even with 0 / all-hidden
    // questions) instead of jumping to Review.
    const firstStepId = draftSteps[0]?.id ?? selectedStepId;
    setPreviewErrors({});
    // Always seed from current Default answer.
    setPreviewValues(
      Object.fromEntries(
        draftQuestions.map(question => {
          const raw = (question.defaultAnswer ?? '').trim();
          if (isBooleanLikeQuestion(question)) {
            return [question.id, toBooleanDefault(raw)];
          }
          if (
            isStaticSelectQuestion(question) ||
            isActiveMultiSelectQuestion(question)
          ) {
            const items = resolveSelectOptions(question);
            if (items.length === 0) {
              return [question.id, raw];
            }
            const selected = splitCommaList(raw).filter(item =>
              items.includes(item),
            );
            return [question.id, selected.join(', ')];
          }
          return [question.id, raw];
        }),
      ),
    );
    setPreviewPhase({ kind: 'inputs', stepId: firstStepId });
    setShowPreview(true);
  };

  const closePreview = () => {
    setShowPreview(false);
    setPreviewErrors({});
  };

  const validatePreviewStep = (stepId: string): boolean => {
    const fields = visibleQuestionsForStep(draftQuestions, stepId);
    const errors: Record<string, string> = {};
    for (const question of fields) {
      // These are not free-text inputs in the preview.
      if (
        isBooleanLikeQuestion(question) ||
        isActiveTextQuestion(question) ||
        isSchemaUpdaterQuestion(question)
      ) {
        continue;
      }
      if (question.required && !(previewValues[question.id] ?? '').trim()) {
        errors[question.id] = t(
          'builder.questions.previewFieldRequired',
        ).replace('{{title}}', question.title);
      }
    }
    setPreviewErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePreviewNext = () => {
    if (previewPhase.kind !== 'inputs') {
      return;
    }
    if (!validatePreviewStep(previewPhase.stepId)) {
      return;
    }
    const currentIndex = draftSteps.findIndex(
      step => step.id === previewPhase.stepId,
    );
    const nextStep = draftSteps[currentIndex + 1];
    if (nextStep) {
      setPreviewErrors({});
      setPreviewPhase({ kind: 'inputs', stepId: nextStep.id });
      return;
    }
    setPreviewErrors({});
    setPreviewPhase({ kind: 'review' });
  };

  const handlePreviewBack = () => {
    const last = draftSteps[draftSteps.length - 1];
    if (last) {
      setPreviewErrors({});
      setPreviewPhase({ kind: 'inputs', stepId: last.id });
    }
  };

  /** Review → Create step (ready confirmation). */
  const handlePreviewGoToCreate = () => {
    setPreviewPhase({ kind: 'create', started: false });
  };

  /** Ready Create → simulated success. */
  const handlePreviewConfirmCreate = () => {
    setPreviewPhase({ kind: 'create', started: true });
  };

  const handlePreviewBackFromCreate = () => {
    setPreviewPhase({ kind: 'review' });
  };

  const handlePreviewRunAgain = () => {
    const firstStepId = draftSteps[0]?.id ?? selectedStepId;
    setPreviewErrors({});
    // Keep previously entered answers so the user can re-run with the same inputs.
    setPreviewPhase({ kind: 'inputs', stepId: firstStepId });
  };

  const selectedStepName =
    draftSteps.find(step => step.id === selectedStepId)?.name ?? '';

  const previewStepperItems = [
    ...draftSteps.map(step => ({
      id: step.id,
      label: step.name,
      kind: 'step' as const,
    })),
    {
      id: 'review',
      label: t('builder.questions.previewReviewStep'),
      kind: 'review' as const,
    },
    {
      id: 'create',
      label: t('builder.questions.previewCreateStep'),
      kind: 'create' as const,
    },
  ];

  const currentPreviewStepIndex = (() => {
    if (previewPhase.kind === 'create') {
      return draftSteps.length + 1;
    }
    if (previewPhase.kind === 'review') {
      return draftSteps.length;
    }
    return Math.max(
      0,
      draftSteps.findIndex(step => step.id === previewPhase.stepId),
    );
  })();

  const previewStepQuestions =
    previewPhase.kind === 'inputs'
      ? visibleQuestionsForStep(draftQuestions, previewPhase.stepId)
      : [];

  /** True only when the step has zero questions (not when all are ui:hidden). */
  const previewStepHasNoQuestions =
    previewPhase.kind === 'inputs' &&
    !draftQuestions.some(question => question.stepId === previewPhase.stepId);

  const resolvedWorkflowId = workflowId || 'new-workflow';
  const resolvedComponentRef =
    componentRef.trim() || 'component:default/example';
  const resolvedWorkflowName = workflowName || 'New workflow';

  const scaffolderYaml = (() => {
    const visible = draftQuestions.filter(question => !question.hidden);
    const usedPreviewKeys = new Set<string>(
      componentRef.trim() ? ['componentref'] : [],
    );
    const paramLines = visible.map(question => {
      const key = uniquePropertyKeyForQuestion(
        question.title,
        question.id,
        usedPreviewKeys,
      );
      const value = previewValues[question.id] ?? '';
      return `  ${key}: ${previewYamlScalar(value)}`;
    });
    const componentLine = componentRef.trim()
      ? `\n  componentRef: ${previewYamlScalar(componentRef.trim())}`
      : '';
    const canvasLines =
      canvasSteps.length === 0
        ? `  ${t('builder.questions.previewCanvasStepsNone')}`
        : canvasSteps.map(step => `  - ${step.name} (${step.type})`).join('\n');
    return [
      'action: orchestrator:run',
      'input:',
      `  workflowId: ${resolvedWorkflowId}${componentLine}`,
      ...paramLines,
      'canvasSteps:',
      canvasLines,
    ].join('\n');
  })();

  // maxWidth lg → 1000px; with preview xl → 1280px.
  const dialogWidth = showPreview
    ? 'min(1280px, calc(100vw - 2rem))'
    : 'min(1000px, calc(100vw - 2rem))';
  //  Dialog: height min(820px, 100vh - 48px).
  const dialogHeight = 'min(820px, calc(100vh - 48px))';

  return (
    <>
      <Dialog
        isOpen
        onOpenChange={isOpen => {
          if (!isOpen) {
            requestClose();
          }
        }}
        width={dialogWidth}
        height={dialogHeight}
        className={styles.dialog}
        data-testid="edit-questions-dialog"
      >
        <DialogHeader className={styles.dialogHeader}>
          {t('builder.questions.dialogTitle')}
        </DialogHeader>
        <DialogBody className={styles.dialogBody}>
          <div className={styles.layout}>
            <aside className={styles.stepsRail}>
              <div className={styles.stepsHeading}>
                {t('builder.questions.stepsHeading')}
              </div>
              {draftSteps.map(step => (
                <button
                  key={step.id}
                  type="button"
                  className={[
                    styles.stepItem,
                    step.id === selectedStepId ? styles.stepItemSelected : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => setSelectedStepId(step.id)}
                  aria-current={step.id === selectedStepId ? 'true' : undefined}
                  data-testid={`builder-question-step-${step.id}`}
                >
                  {step.name}
                </button>
              ))}
              <Button
                className={`${styles.addStep} ${quietActionStyles.quietAction}`}
                variant="tertiary"
                size="small"
                iconStart={<RiAddLine size={16} />}
                onClick={addStep}
                data-testid="builder-questions-add-step"
              >
                {t('builder.questions.addStep')}
              </Button>
            </aside>

            <div className={styles.main}>
              <h2 className={styles.sectionHeading}>
                {t('builder.questions.stepQuestionsHeading')
                  .replace('{{step}}', selectedStepName)
                  .replace('{{count}}', String(stepQuestions.length))}
              </h2>

              {stepQuestions.length === 0 ? (
                <Alert
                  status="info"
                  icon
                  title={t('builder.questions.emptyStep')}
                  className={inlineAlertStyles.inlineAlert}
                  data-testid="builder-questions-empty-step"
                />
              ) : null}

              {stepQuestions.map((question, index) => {
                const expanded = isExpanded(question.id);
                const collapseLabel = expanded
                  ? t('builder.questions.collapse').replace(
                      '{{title}}',
                      question.title,
                    )
                  : t('builder.questions.expand').replace(
                      '{{title}}',
                      question.title,
                    );
                const collapseTooltip = expanded
                  ? t('builder.questions.collapseTooltip')
                  : t('builder.questions.expandTooltip');
                const moveUpLabel = t('builder.questions.moveUp').replace(
                  '{{title}}',
                  question.title,
                );
                const moveDownLabel = t('builder.questions.moveDown').replace(
                  '{{title}}',
                  question.title,
                );
                const autofocusLabel = question.autofocus
                  ? t('builder.questions.removeAutofocus').replace(
                      '{{title}}',
                      question.title,
                    )
                  : t('builder.questions.setAutofocus').replace(
                      '{{title}}',
                      question.title,
                    );
                const autofocusTooltip = question.autofocus
                  ? t('builder.questions.removeAutofocusTooltip')
                  : t('builder.questions.setAutofocusTooltip');
                const deleteLabel = t('builder.questions.delete').replace(
                  '{{title}}',
                  question.title,
                );
                return (
                  <Card key={question.id} className={styles.questionCard}>
                    <CardHeader>
                      <div className={styles.cardHeader}>
                        <div className={styles.cardTitleGroup}>
                          <TooltipTrigger>
                            <ButtonIcon
                              variant="tertiary"
                              size="small"
                              icon={
                                expanded ? (
                                  <RiArrowUpSLine size={16} />
                                ) : (
                                  <RiArrowDownSLine size={16} />
                                )
                              }
                              onClick={() => toggleExpanded(question.id)}
                              aria-label={collapseLabel}
                            />
                            <Tooltip>{collapseTooltip}</Tooltip>
                          </TooltipTrigger>
                          <p className={styles.cardTitle}>{question.title}</p>
                        </div>
                        <div className={styles.cardActions}>
                          <TooltipTrigger>
                            <ButtonIcon
                              variant="tertiary"
                              size="small"
                              icon={<RiArrowUpLine size={16} />}
                              onClick={() => moveQuestion(question.id, -1)}
                              isDisabled={index === 0}
                              aria-label={moveUpLabel}
                            />
                            <Tooltip>
                              {t('builder.questions.moveUpTooltip')}
                            </Tooltip>
                          </TooltipTrigger>
                          <TooltipTrigger>
                            <ButtonIcon
                              variant="tertiary"
                              size="small"
                              icon={<RiArrowDownLine size={16} />}
                              onClick={() => moveQuestion(question.id, 1)}
                              isDisabled={index === stepQuestions.length - 1}
                              aria-label={moveDownLabel}
                            />
                            <Tooltip>
                              {t('builder.questions.moveDownTooltip')}
                            </Tooltip>
                          </TooltipTrigger>
                          <TooltipTrigger>
                            <ButtonIcon
                              className={
                                question.autofocus
                                  ? styles.autofocusOn
                                  : undefined
                              }
                              variant="tertiary"
                              size="small"
                              icon={<RiFocus3Line size={16} />}
                              onClick={() => toggleAutofocus(question.id)}
                              aria-label={autofocusLabel}
                            />
                            <Tooltip>{autofocusTooltip}</Tooltip>
                          </TooltipTrigger>
                          <TooltipTrigger>
                            <ButtonIcon
                              variant="tertiary"
                              size="small"
                              icon={<RiDeleteBinLine size={16} />}
                              onClick={() => removeQuestion(question.id)}
                              aria-label={deleteLabel}
                            />
                            <Tooltip>
                              {t('builder.questions.deleteTooltip')}
                            </Tooltip>
                          </TooltipTrigger>
                        </div>
                      </div>
                    </CardHeader>
                    {expanded ? (
                      <CardBody>
                        <div className={styles.fieldStack}>
                          <TextField
                            label={t('builder.questions.questionLabel')}
                            value={question.title}
                            onChange={value =>
                              updateQuestion(question.id, { title: value })
                            }
                            size="small"
                          />
                          <Select
                            label={t('builder.questions.questionInStep')}
                            description={t(
                              'builder.questions.questionInStepHelper',
                            )}
                            size="small"
                            selectedKey={question.stepId}
                            onSelectionChange={key => {
                              if (key !== null && key !== undefined) {
                                updateQuestion(question.id, {
                                  stepId: String(key),
                                });
                              }
                            }}
                            options={draftSteps.map(step => ({
                              id: step.id,
                              label: step.name,
                            }))}
                          />
                          <Select
                            label={t('builder.questions.answerType')}
                            size="small"
                            selectedKey={answerTypeSelectKey(question)}
                            onSelectionChange={key => {
                              if (isAnswerType(key)) {
                                updateQuestion(
                                  question.id,
                                  patchForAnswerType(key, question),
                                );
                              }
                            }}
                            options={[
                              {
                                id: 'entity',
                                label: t('builder.questions.answerTypeEntity'),
                              },
                              {
                                id: 'custom',
                                label: t('builder.questions.answerTypeCustom'),
                              },
                              {
                                id: 'dynamic',
                                label: t('builder.questions.answerTypeDynamic'),
                              },
                              {
                                id: 'string',
                                label: t('builder.questions.answerTypeText'),
                              },
                              {
                                id: 'integer',
                                label: t('builder.questions.answerTypeInteger'),
                              },
                              {
                                id: 'boolean',
                                label: t('builder.questions.answerTypeBoolean'),
                              },
                            ]}
                          />
                          {isSchemaUpdaterQuestion(question) ? (
                            <>
                              <Text
                                variant="body-medium"
                                color="secondary"
                                className={styles.fetchHint}
                              >
                                {t('builder.questions.answerTypeDynamicHelper')}
                              </Text>
                              <TextAreaField
                                label={t(
                                  'builder.questions.dynamicUpdateConfiguration',
                                )}
                                description={t(
                                  'builder.questions.dynamicUpdateConfigurationHelper',
                                )}
                                value={question.uiPropsJson ?? ''}
                                onChange={value =>
                                  updateQuestion(question.id, {
                                    uiPropsJson: value,
                                  })
                                }
                                name={`builder-question-dynamic-update-${question.id}`}
                                rows={6}
                              />
                            </>
                          ) : null}
                          {question.answerType === 'entity' ? (
                            <Select
                              label={t('builder.questions.catalogKind')}
                              description={t(
                                'builder.questions.catalogKindHelper',
                              )}
                              size="small"
                              selectedKey={question.entityKind || 'Component'}
                              onSelectionChange={key => {
                                if (typeof key === 'string') {
                                  updateQuestion(question.id, {
                                    entityKind: key,
                                  });
                                }
                              }}
                              options={CATALOG_ENTITY_KINDS.map(kind => ({
                                id: kind,
                                label: kind,
                              }))}
                            />
                          ) : null}
                          {question.answerType === 'custom' &&
                          !isSchemaUpdaterQuestion(question) ? (
                            <>
                              <Select
                                label={t('builder.questions.widgetType')}
                                description={t(
                                  'builder.questions.widgetTypeHelper',
                                )}
                                size="small"
                                selectedKey={
                                  question.widget &&
                                  question.widget !== 'SchemaUpdater'
                                    ? question.widget
                                    : DEFAULT_CUSTOM_WIDGET
                                }
                                onSelectionChange={key => {
                                  if (isCustomWidget(key)) {
                                    updateQuestion(question.id, {
                                      widget: key,
                                      allowMultiple:
                                        key === STATIC_SELECT_WIDGET
                                          ? question.allowMultiple
                                          : undefined,
                                      selectableValues:
                                        key === STATIC_SELECT_WIDGET
                                          ? question.selectableValues
                                          : undefined,
                                      placeholder:
                                        key === 'ActiveTextInput' ||
                                        key === STATIC_SELECT_WIDGET
                                          ? question.placeholder
                                          : undefined,
                                      displayText:
                                        key === 'ActiveText'
                                          ? question.displayText
                                          : undefined,
                                      allowNewItems:
                                        key === 'ActiveMultiSelect'
                                          ? question.allowNewItems
                                          : undefined,
                                      defaultAnswer: (() => {
                                        if (key === 'ActiveBoolean') {
                                          return toBooleanDefault(
                                            question.defaultAnswer,
                                          );
                                        }
                                        if (
                                          key === 'ActiveText' ||
                                          question.widget === 'ActiveBoolean'
                                        ) {
                                          return '';
                                        }
                                        return question.defaultAnswer;
                                      })(),
                                      fetch: supportsFetchConfig(key)
                                        ? question.fetch
                                        : undefined,
                                      validate: supportsValidateConfig(key)
                                        ? question.validate
                                        : undefined,
                                      uiPropsJson: undefined,
                                    });
                                  }
                                }}
                                options={CUSTOM_WIDGET_OPTIONS.map(widget => ({
                                  id: widget,
                                  label: widget,
                                }))}
                              />
                              <Text
                                variant="body-medium"
                                weight="bold"
                                className={styles.widgetPropertiesHeading}
                              >
                                {t('builder.questions.widgetProperties')}
                              </Text>
                              {isBackstagePickerWidget(
                                currentWidget(question),
                              ) ? (
                                <>
                                  <Select
                                    label={t(
                                      'builder.questions.allowedCatalogKinds',
                                    )}
                                    description={t(
                                      'builder.questions.allowedCatalogKindsHelper',
                                    )}
                                    size="small"
                                    selectionMode="multiple"
                                    value={question.allowedKinds ?? []}
                                    onChange={keys => {
                                      updateQuestion(question.id, {
                                        allowedKinds: keys.map(String),
                                      });
                                    }}
                                    options={CATALOG_ENTITY_KINDS.map(kind => ({
                                      id: kind,
                                      label: kind,
                                    }))}
                                  />
                                  <Select
                                    label={t('builder.questions.catalogFilter')}
                                    description={t(
                                      'builder.questions.catalogFilterHelper',
                                    )}
                                    size="small"
                                    selectedKey={
                                      question.catalogFilterKind || '__all__'
                                    }
                                    onSelectionChange={key => {
                                      if (key === null || key === undefined) {
                                        return;
                                      }
                                      updateQuestion(question.id, {
                                        catalogFilterKind:
                                          key === '__all__'
                                            ? undefined
                                            : String(key),
                                      });
                                    }}
                                    options={[
                                      {
                                        id: '__all__',
                                        label: t(
                                          'builder.questions.catalogFilterAll',
                                        ),
                                      },
                                      ...CATALOG_ENTITY_KINDS.map(kind => ({
                                        id: kind,
                                        label: kind,
                                      })),
                                    ]}
                                  />
                                </>
                              ) : null}
                              {isStaticSelectQuestion(question) ? (
                                <>
                                  <TextField
                                    label={t(
                                      'builder.questions.selectableValues',
                                    )}
                                    description={t(
                                      'builder.questions.selectableValuesHelper',
                                    )}
                                    value={question.selectableValues ?? ''}
                                    onChange={value =>
                                      updateQuestion(question.id, {
                                        selectableValues: value,
                                      })
                                    }
                                    size="small"
                                  />
                                  <Checkbox
                                    isSelected={!!question.allowMultiple}
                                    onChange={isSelected =>
                                      updateQuestion(question.id, {
                                        allowMultiple: isSelected,
                                      })
                                    }
                                  >
                                    {t('builder.questions.allowMultiple')}
                                  </Checkbox>
                                </>
                              ) : null}
                              {isActiveTextQuestion(question) ? (
                                <TextField
                                  label={t('builder.questions.displayText')}
                                  description={t(
                                    'builder.questions.displayTextHelper',
                                  )}
                                  value={question.displayText ?? ''}
                                  onChange={value =>
                                    updateQuestion(question.id, {
                                      displayText: value,
                                    })
                                  }
                                  size="small"
                                />
                              ) : null}
                              {isActiveMultiSelectQuestion(question) ? (
                                <Checkbox
                                  isSelected={!!question.allowNewItems}
                                  onChange={isSelected =>
                                    updateQuestion(question.id, {
                                      allowNewItems: isSelected,
                                    })
                                  }
                                >
                                  {t('builder.questions.allowNewItems')}
                                </Checkbox>
                              ) : null}
                              {showsPlaceholder(question) ? (
                                <TextField
                                  label={t('builder.questions.placeholder')}
                                  description={t(
                                    'builder.questions.placeholderHelper',
                                  )}
                                  value={question.placeholder ?? ''}
                                  onChange={value =>
                                    updateQuestion(question.id, {
                                      placeholder: value,
                                    })
                                  }
                                  size="small"
                                />
                              ) : null}
                              {supportsFetchConfig(currentWidget(question)) &&
                              !isSchemaUpdaterQuestion(question) ? (
                                <>
                                  <Text
                                    variant="body-medium"
                                    weight="bold"
                                    className={styles.widgetPropertiesHeading}
                                  >
                                    {t('builder.questions.fetchHeading')}
                                  </Text>
                                  <Text
                                    variant="body-medium"
                                    color="secondary"
                                    className={styles.fetchHint}
                                  >
                                    {t('builder.questions.fetchHint')}
                                  </Text>
                                  <TextField
                                    label={t('builder.questions.fetchUrl')}
                                    description={t(
                                      'builder.questions.fetchUrlHelper',
                                    )}
                                    value={question.fetch?.url ?? ''}
                                    onChange={value =>
                                      updateQuestionFetch(question.id, {
                                        url: value,
                                      })
                                    }
                                    size="small"
                                  />
                                  <Select
                                    label={t('builder.questions.fetchMethod')}
                                    description={t(
                                      'builder.questions.fetchMethodHelper',
                                    )}
                                    size="small"
                                    selectedKey={
                                      question.fetch?.method || 'GET'
                                    }
                                    onSelectionChange={key => {
                                      if (key === 'GET' || key === 'POST') {
                                        updateQuestionFetch(question.id, {
                                          method: key,
                                          // Body only applies to POST.
                                          bodyJson:
                                            key === 'POST'
                                              ? question.fetch?.bodyJson
                                              : undefined,
                                        });
                                      }
                                    }}
                                    options={[
                                      { id: 'GET', label: 'GET' },
                                      { id: 'POST', label: 'POST' },
                                    ]}
                                  />
                                  <TextField
                                    label={t('builder.questions.fetchHeaders')}
                                    description={t(
                                      'builder.questions.fetchHeadersHelper',
                                    )}
                                    value={question.fetch?.headersJson ?? ''}
                                    onChange={value =>
                                      updateQuestionFetch(question.id, {
                                        headersJson: value,
                                      })
                                    }
                                    size="small"
                                  />
                                  {(question.fetch?.method || 'GET') ===
                                  'POST' ? (
                                    <TextField
                                      label={t('builder.questions.fetchBody')}
                                      description={t(
                                        'builder.questions.fetchBodyHelper',
                                      )}
                                      value={question.fetch?.bodyJson ?? ''}
                                      onChange={value =>
                                        updateQuestionFetch(question.id, {
                                          bodyJson: value,
                                        })
                                      }
                                      size="small"
                                    />
                                  ) : null}
                                  <TextField
                                    label={t(
                                      'builder.questions.fetchResponseValue',
                                    )}
                                    description={t(
                                      'builder.questions.fetchResponseValueHelper',
                                    )}
                                    value={question.fetch?.responseValue ?? ''}
                                    onChange={value =>
                                      updateQuestionFetch(question.id, {
                                        responseValue: value,
                                      })
                                    }
                                    size="small"
                                  />
                                  <TextField
                                    label={t(
                                      'builder.questions.fetchResponseDefault',
                                    )}
                                    description={t(
                                      'builder.questions.fetchResponseDefaultHelper',
                                    )}
                                    value={
                                      question.fetch?.responseDefault ?? ''
                                    }
                                    onChange={value =>
                                      updateQuestionFetch(question.id, {
                                        responseDefault: value,
                                      })
                                    }
                                    size="small"
                                  />
                                  {currentWidget(question) ===
                                  'ActiveDropdown' ? (
                                    <TextField
                                      label={t(
                                        'builder.questions.fetchResponseLabel',
                                      )}
                                      description={t(
                                        'builder.questions.fetchResponseLabelHelper',
                                      )}
                                      value={
                                        question.fetch?.responseLabel ?? ''
                                      }
                                      onChange={value =>
                                        updateQuestionFetch(question.id, {
                                          responseLabel: value,
                                        })
                                      }
                                      size="small"
                                    />
                                  ) : null}
                                  {currentWidget(question) ===
                                    'ActiveTextInput' ||
                                  currentWidget(question) ===
                                    'ActiveMultiSelect' ? (
                                    <TextField
                                      label={t(
                                        'builder.questions.fetchResponseAutocomplete',
                                      )}
                                      description={t(
                                        'builder.questions.fetchResponseAutocompleteHelper',
                                      )}
                                      value={
                                        question.fetch?.responseAutocomplete ??
                                        ''
                                      }
                                      onChange={value =>
                                        updateQuestionFetch(question.id, {
                                          responseAutocomplete: value,
                                        })
                                      }
                                      size="small"
                                    />
                                  ) : null}
                                  {currentWidget(question) ===
                                  'ActiveMultiSelect' ? (
                                    <TextField
                                      label={t(
                                        'builder.questions.fetchResponseMandatory',
                                      )}
                                      description={t(
                                        'builder.questions.fetchResponseMandatoryHelper',
                                      )}
                                      value={
                                        question.fetch?.responseMandatory ?? ''
                                      }
                                      onChange={value =>
                                        updateQuestionFetch(question.id, {
                                          responseMandatory: value,
                                        })
                                      }
                                      size="small"
                                    />
                                  ) : null}
                                  <TextField
                                    label={t(
                                      'builder.questions.fetchRetrigger',
                                    )}
                                    description={t(
                                      'builder.questions.fetchRetriggerHelper',
                                    )}
                                    value={question.fetch?.retrigger ?? ''}
                                    onChange={value =>
                                      updateQuestionFetch(question.id, {
                                        retrigger: value,
                                      })
                                    }
                                    size="small"
                                  />
                                  <Checkbox
                                    isSelected={
                                      !!question.fetch?.clearOnRetrigger
                                    }
                                    onChange={isSelected =>
                                      updateQuestionFetch(question.id, {
                                        clearOnRetrigger: isSelected,
                                      })
                                    }
                                  >
                                    {t(
                                      'builder.questions.fetchClearOnRetrigger',
                                    )}
                                  </Checkbox>
                                  <Checkbox
                                    isSelected={
                                      !!question.fetch?.skipInitialValue
                                    }
                                    onChange={isSelected =>
                                      updateQuestionFetch(question.id, {
                                        skipInitialValue: isSelected,
                                      })
                                    }
                                  >
                                    {t(
                                      'builder.questions.fetchSkipInitialValue',
                                    )}
                                  </Checkbox>
                                  <div className={styles.minMaxRow}>
                                    <TextField
                                      label={t(
                                        'builder.questions.fetchRetryMaxAttempts',
                                      )}
                                      description={t(
                                        'builder.questions.optional',
                                      )}
                                      value={
                                        question.fetch?.retryMaxAttempts ===
                                        undefined
                                          ? ''
                                          : String(
                                              question.fetch.retryMaxAttempts,
                                            )
                                      }
                                      onChange={value => {
                                        const trimmed = value.trim();
                                        updateQuestionFetch(question.id, {
                                          retryMaxAttempts:
                                            trimmed === ''
                                              ? undefined
                                              : Number(trimmed),
                                        });
                                      }}
                                      size="small"
                                    />
                                    <TextField
                                      label={t(
                                        'builder.questions.fetchRetryDelay',
                                      )}
                                      description={t(
                                        'builder.questions.fetchRetryDelayHelper',
                                      )}
                                      value={
                                        question.fetch?.retryDelay === undefined
                                          ? ''
                                          : String(question.fetch.retryDelay)
                                      }
                                      onChange={value => {
                                        const trimmed = value.trim();
                                        updateQuestionFetch(question.id, {
                                          retryDelay:
                                            trimmed === ''
                                              ? undefined
                                              : Number(trimmed),
                                        });
                                      }}
                                      size="small"
                                    />
                                  </div>
                                  <div className={styles.minMaxRow}>
                                    <TextField
                                      label={t(
                                        'builder.questions.fetchRetryBackoff',
                                      )}
                                      description={t(
                                        'builder.questions.fetchRetryBackoffHelper',
                                      )}
                                      value={
                                        question.fetch?.retryBackoff ===
                                        undefined
                                          ? ''
                                          : String(question.fetch.retryBackoff)
                                      }
                                      onChange={value => {
                                        const trimmed = value.trim();
                                        updateQuestionFetch(question.id, {
                                          retryBackoff:
                                            trimmed === ''
                                              ? undefined
                                              : Number(trimmed),
                                        });
                                      }}
                                      size="small"
                                    />
                                    <TextField
                                      label={t(
                                        'builder.questions.fetchRetryStatusCodes',
                                      )}
                                      description={t(
                                        'builder.questions.fetchRetryStatusCodesHelper',
                                      )}
                                      value={
                                        question.fetch?.retryStatusCodes ?? ''
                                      }
                                      onChange={value =>
                                        updateQuestionFetch(question.id, {
                                          retryStatusCodes: value,
                                        })
                                      }
                                      size="small"
                                    />
                                  </div>
                                  <Checkbox
                                    isSelected={!!question.fetch?.errorSilent}
                                    onChange={isSelected =>
                                      updateQuestionFetch(question.id, {
                                        errorSilent: isSelected,
                                      })
                                    }
                                  >
                                    {t('builder.questions.fetchErrorSilent')}
                                  </Checkbox>
                                  <Checkbox
                                    isSelected={
                                      !!question.fetch?.errorIgnoreUnready
                                    }
                                    onChange={isSelected =>
                                      updateQuestionFetch(question.id, {
                                        errorIgnoreUnready: isSelected,
                                      })
                                    }
                                  >
                                    {t(
                                      'builder.questions.fetchErrorIgnoreUnready',
                                    )}
                                  </Checkbox>
                                </>
                              ) : null}
                              {supportsValidateConfig(
                                currentWidget(question),
                              ) ? (
                                <>
                                  <Text
                                    variant="body-medium"
                                    weight="bold"
                                    className={styles.widgetPropertiesHeading}
                                  >
                                    {t('builder.questions.validateHeading')}
                                  </Text>
                                  <Text
                                    variant="body-medium"
                                    color="secondary"
                                    className={styles.fetchHint}
                                  >
                                    {t('builder.questions.validateHint')}
                                  </Text>
                                  <TextField
                                    label={t('builder.questions.validateUrl')}
                                    description={t(
                                      'builder.questions.validateUrlHelper',
                                    )}
                                    value={question.validate?.url ?? ''}
                                    onChange={value =>
                                      updateQuestionValidate(question.id, {
                                        url: value,
                                      })
                                    }
                                    size="small"
                                  />
                                  <Select
                                    label={t(
                                      'builder.questions.validateMethod',
                                    )}
                                    description={t(
                                      'builder.questions.validateMethodHelper',
                                    )}
                                    size="small"
                                    selectedKey={
                                      question.validate?.method || 'GET'
                                    }
                                    onSelectionChange={key => {
                                      if (key === 'GET' || key === 'POST') {
                                        updateQuestionValidate(question.id, {
                                          method: key,
                                          bodyJson:
                                            key === 'POST'
                                              ? question.validate?.bodyJson
                                              : undefined,
                                        });
                                      }
                                    }}
                                    options={[
                                      { id: 'GET', label: 'GET' },
                                      { id: 'POST', label: 'POST' },
                                    ]}
                                  />
                                  <TextField
                                    label={t(
                                      'builder.questions.validateHeaders',
                                    )}
                                    description={t(
                                      'builder.questions.validateHeadersHelper',
                                    )}
                                    value={question.validate?.headersJson ?? ''}
                                    onChange={value =>
                                      updateQuestionValidate(question.id, {
                                        headersJson: value,
                                      })
                                    }
                                    size="small"
                                  />
                                  {(question.validate?.method || 'GET') ===
                                  'POST' ? (
                                    <TextField
                                      label={t(
                                        'builder.questions.validateBody',
                                      )}
                                      description={t(
                                        'builder.questions.validateBodyHelper',
                                      )}
                                      value={question.validate?.bodyJson ?? ''}
                                      onChange={value =>
                                        updateQuestionValidate(question.id, {
                                          bodyJson: value,
                                        })
                                      }
                                      size="small"
                                    />
                                  ) : null}
                                  <TextField
                                    label={t(
                                      'builder.questions.validateRetrigger',
                                    )}
                                    description={t(
                                      'builder.questions.validateRetriggerHelper',
                                    )}
                                    value={question.validate?.retrigger ?? ''}
                                    onChange={value =>
                                      updateQuestionValidate(question.id, {
                                        retrigger: value,
                                      })
                                    }
                                    size="small"
                                  />
                                </>
                              ) : null}
                            </>
                          ) : null}
                          <TextField
                            label={t('builder.questions.helpText')}
                            description={t('builder.questions.helpTextHelper')}
                            value={question.helpText}
                            onChange={value =>
                              updateQuestion(question.id, { helpText: value })
                            }
                            size="small"
                          />
                          {isActiveBooleanQuestion(question) ? (
                            <Checkbox
                              isSelected={
                                toBooleanDefault(question.defaultAnswer) ===
                                'true'
                              }
                              onChange={isSelected =>
                                updateQuestion(question.id, {
                                  defaultAnswer: isSelected ? 'true' : 'false',
                                })
                              }
                            >
                              {t('builder.questions.defaultAnswerBoolean')}
                            </Checkbox>
                          ) : null}
                          {!isActiveBooleanQuestion(question) &&
                          showsDefaultAnswerText(question) ? (
                            <TextField
                              label={t('builder.questions.defaultAnswer')}
                              description={
                                isActiveMultiSelectQuestion(question)
                                  ? t(
                                      'builder.questions.defaultAnswerMultiHelper',
                                    )
                                  : t('builder.questions.defaultAnswerHelper')
                              }
                              value={question.defaultAnswer}
                              onChange={value =>
                                updateQuestion(question.id, {
                                  defaultAnswer:
                                    question.answerType === 'integer'
                                      ? value.replace(/\D/g, '')
                                      : value,
                                })
                              }
                              size="small"
                            />
                          ) : null}
                          {question.answerType === 'string' ? (
                            <TextField
                              label={t('builder.questions.dropdownOptions')}
                              description={t(
                                'builder.questions.dropdownOptionsHelper',
                              )}
                              value={question.dropdownOptions}
                              onChange={value =>
                                updateQuestion(question.id, {
                                  dropdownOptions: value,
                                })
                              }
                              size="small"
                            />
                          ) : null}
                          {question.answerType === 'integer' ? (
                            <div className={styles.minMaxRow}>
                              <TextField
                                label={t('builder.questions.minimum')}
                                description={t('builder.questions.optional')}
                                value={
                                  question.minimum === undefined
                                    ? ''
                                    : String(question.minimum)
                                }
                                onChange={value => {
                                  const trimmed = value.trim();
                                  updateQuestion(question.id, {
                                    minimum:
                                      trimmed === ''
                                        ? undefined
                                        : Number(trimmed),
                                  });
                                }}
                                size="small"
                              />
                              <TextField
                                label={t('builder.questions.maximum')}
                                description={t('builder.questions.optional')}
                                value={
                                  question.maximum === undefined
                                    ? ''
                                    : String(question.maximum)
                                }
                                onChange={value => {
                                  const trimmed = value.trim();
                                  updateQuestion(question.id, {
                                    maximum:
                                      trimmed === ''
                                        ? undefined
                                        : Number(trimmed),
                                  });
                                }}
                                size="small"
                              />
                            </div>
                          ) : null}
                          <div className={styles.checkboxStack}>
                            <Checkbox
                              isSelected={question.required}
                              onChange={isSelected =>
                                updateQuestion(question.id, {
                                  required: isSelected,
                                })
                              }
                            >
                              {t('builder.questions.required')}
                            </Checkbox>
                            <Checkbox
                              isSelected={question.hidden}
                              onChange={isSelected =>
                                updateQuestion(question.id, {
                                  hidden: isSelected,
                                })
                              }
                            >
                              {t('builder.questions.hidden')}
                            </Checkbox>
                            <Checkbox
                              isSelected={Boolean(question.hiddenWidget)}
                              onChange={isSelected =>
                                updateQuestion(question.id, {
                                  hiddenWidget: isSelected,
                                })
                              }
                            >
                              {t('builder.questions.hiddenWidget')}
                            </Checkbox>
                            <Checkbox
                              isSelected={question.readOnly}
                              onChange={isSelected =>
                                updateQuestion(question.id, {
                                  readOnly: isSelected,
                                })
                              }
                            >
                              {t('builder.questions.readOnly')}
                            </Checkbox>
                          </div>
                        </div>
                      </CardBody>
                    ) : null}
                  </Card>
                );
              })}

              <Button
                variant="secondary"
                className={`${quietActionStyles.quietAction} ${styles.addQuestion}`}
                iconStart={<RiAddLine size={16} />}
                onClick={addQuestion}
                data-testid="builder-questions-add-question"
              >
                {t('builder.questions.add')}
              </Button>
            </div>

            {showPreview ? (
              <aside
                className={styles.previewPane}
                data-testid="questions-preview"
              >
                <div className={styles.previewHeader}>
                  <Text as="h6" variant="title-small" weight="bold">
                    {t('builder.questions.previewTitle')}
                  </Text>
                  <ButtonIcon
                    variant="tertiary"
                    size="small"
                    icon={<RiCloseLine size={16} />}
                    aria-label={t('builder.questions.previewClose')}
                    onClick={closePreview}
                  />
                </div>

                <section className={styles.previewFrame}>
                  <div className={styles.previewMeta}>
                    <div className={styles.previewTitleRow}>
                      <Text as="h6" variant="title-small" weight="bold">
                        {workflowName || t('builder.questions.dialogTitle')}
                      </Text>
                      <span className={styles.simulatorChip}>
                        {t('builder.questions.previewSimulator')}
                      </span>
                    </div>
                    <div className={styles.previewTags}>
                      <span className={styles.tagFilled}>
                        {t('builder.questions.previewTagOrchestrator')}
                      </span>
                      <span className={styles.tagFilled}>
                        {t('builder.questions.previewTagInfrastructure')}
                      </span>
                      <span className={styles.tagOutline}>
                        {t('builder.questions.previewTagOwner').replace(
                          '{{owner}}',
                          ownerRef || 'group:default/example',
                        )}
                      </span>
                    </div>
                  </div>

                  <div className={styles.previewBody}>
                    <ol
                      className={styles.previewStepper}
                      aria-label={t('builder.questions.previewProgressLabel')}
                    >
                      {previewStepperItems.map((item, index) => {
                        const isCurrent = index === currentPreviewStepIndex;
                        const isComplete = index < currentPreviewStepIndex;
                        return (
                          <li
                            key={item.id}
                            className={styles.previewStepperItem}
                            aria-current={isCurrent ? 'step' : undefined}
                          >
                            <span
                              className={[
                                styles.previewStepCircle,
                                isCurrent || isComplete
                                  ? styles.previewStepCircleActive
                                  : '',
                              ]
                                .filter(Boolean)
                                .join(' ')}
                            >
                              {index + 1}
                            </span>
                            <span
                              className={[
                                styles.previewStepLabel,
                                isCurrent ? styles.previewStepLabelCurrent : '',
                              ]
                                .filter(Boolean)
                                .join(' ')}
                            >
                              {item.label}
                            </span>
                          </li>
                        );
                      })}
                    </ol>

                    {previewPhase.kind === 'inputs' ? (
                      <>
                        <Text
                          variant="body-medium"
                          weight="bold"
                          className={styles.previewSectionHeading}
                        >
                          {t('builder.questions.previewInputs')}
                        </Text>
                        {previewStepHasNoQuestions ? (
                          <p className={styles.previewEmptyMessage}>
                            {t('builder.questions.previewInputsEmpty')}
                          </p>
                        ) : null}
                        {previewStepQuestions.map(question => {
                          const error = previewErrors[question.id];
                          const helpText = question.helpText.trim();
                          const description = error || helpText || undefined;
                          const requiredLabel = question.required
                            ? t('builder.questions.previewRequiredLabel')
                            : undefined;
                          let enumOptions: string[] = [];
                          if (question.answerType === 'string') {
                            enumOptions = splitCommaList(
                              question.dropdownOptions,
                            );
                          } else if (
                            isStaticSelectQuestion(question) ||
                            isActiveMultiSelectQuestion(question)
                          ) {
                            enumOptions = resolveSelectOptions(question);
                          }
                          const allowMultiplePreview =
                            isActiveMultiSelectQuestion(question) ||
                            (isStaticSelectQuestion(question) &&
                              !!question.allowMultiple);
                          const selectedMultiKeys = splitCommaList(
                            previewValues[question.id] ?? '',
                          ).filter(option => enumOptions.includes(option));
                          const clearPreviewError = () => {
                            if (!error) {
                              return;
                            }
                            setPreviewErrors(current => {
                              const next = { ...current };
                              delete next[question.id];
                              return next;
                            });
                          };
                          const setPreviewValue = (value: string) => {
                            setPreviewValues(current => ({
                              ...current,
                              [question.id]: value,
                            }));
                            clearPreviewError();
                          };

                          const booleanPreviewValue = toBooleanDefault(
                            previewValues[question.id] ??
                              question.defaultAnswer ??
                              '',
                          );

                          let previewControl: ReactNode;
                          if (isSchemaUpdaterQuestion(question)) {
                            previewControl = (
                              <Alert
                                status="info"
                                icon
                                title={t(
                                  'builder.questions.previewSchemaUpdater',
                                )}
                                className={inlineAlertStyles.inlineAlert}
                              />
                            );
                          } else if (isActiveTextQuestion(question)) {
                            previewControl = (
                              <div className={styles.previewActiveText}>
                                <Text variant="body-medium" weight="bold">
                                  {question.title}
                                </Text>
                                <Text
                                  variant="body-medium"
                                  color="secondary"
                                  className={styles.previewActiveTextBody}
                                >
                                  {question.displayText?.trim() ||
                                    t(
                                      'builder.questions.previewActiveTextEmpty',
                                    )}
                                </Text>
                              </div>
                            );
                          } else if (isBooleanLikeQuestion(question)) {
                            previewControl = (
                              <div className={styles.previewBooleanField}>
                                <Checkbox
                                  isSelected={booleanPreviewValue === 'true'}
                                  isDisabled={question.readOnly}
                                  isRequired={question.required}
                                  isInvalid={Boolean(error)}
                                  onChange={isSelected =>
                                    setPreviewValue(
                                      isSelected ? 'true' : 'false',
                                    )
                                  }
                                >
                                  {question.title}
                                  {requiredLabel ? ` (${requiredLabel})` : ''}
                                </Checkbox>
                                {description ? (
                                  <Text
                                    variant="body-medium"
                                    color="secondary"
                                    className={styles.previewBooleanHelp}
                                  >
                                    {description}
                                  </Text>
                                ) : null}
                              </div>
                            );
                          } else if (enumOptions.length > 0) {
                            previewControl = allowMultiplePreview ? (
                              <Select
                                label={question.title}
                                secondaryLabel={requiredLabel}
                                description={description}
                                selectionMode="multiple"
                                value={selectedMultiKeys}
                                onChange={keys => {
                                  setPreviewValue(keys.map(String).join(', '));
                                }}
                                options={enumOptions.map(option => ({
                                  id: option,
                                  label: option,
                                }))}
                                size="small"
                                name={`preview-${question.id}`}
                                aria-label={question.title}
                                isDisabled={question.readOnly}
                                isRequired={question.required}
                                isInvalid={Boolean(error)}
                              />
                            ) : (
                              <Select
                                label={question.title}
                                secondaryLabel={requiredLabel}
                                description={description}
                                selectedKey={previewValues[question.id] ?? ''}
                                onSelectionChange={key => {
                                  if (typeof key === 'string') {
                                    setPreviewValue(key);
                                  }
                                }}
                                options={enumOptions.map(option => ({
                                  id: option,
                                  label: option,
                                }))}
                                size="small"
                                name={`preview-${question.id}`}
                                aria-label={question.title}
                                isDisabled={question.readOnly}
                                isRequired={question.required}
                                isInvalid={Boolean(error)}
                              />
                            );
                          } else {
                            previewControl = (
                              <TextField
                                label={question.title}
                                secondaryLabel={requiredLabel}
                                description={description}
                                value={
                                  previewValues[question.id] ??
                                  question.defaultAnswer ??
                                  ''
                                }
                                onChange={setPreviewValue}
                                size="small"
                                name={`preview-${question.id}`}
                                aria-label={question.title}
                                isDisabled={question.readOnly}
                                isRequired={question.required}
                                isInvalid={Boolean(error)}
                                placeholder={
                                  question.placeholder?.trim() || undefined
                                }
                              />
                            );
                          }

                          return (
                            <div
                              key={question.id}
                              className={styles.previewField}
                            >
                              {previewControl}
                            </div>
                          );
                        })}
                        <div className={styles.previewActions}>
                          <Button
                            variant="primary"
                            size="small"
                            className={`${styles.dialogBtn} ${styles.dialogBtnPrimary}`}
                            onClick={handlePreviewNext}
                          >
                            {t('builder.questions.previewNext')}
                          </Button>
                        </div>
                      </>
                    ) : null}

                    {previewPhase.kind === 'review' ? (
                      <>
                        <Text
                          variant="body-medium"
                          weight="bold"
                          className={styles.previewSectionHeading}
                        >
                          {t('builder.questions.previewReviewHeading')}
                        </Text>
                        <section className={styles.previewReviewCard}>
                          {draftQuestions.filter(question => !question.hidden)
                            .length === 0 ? (
                            <p className={styles.previewEmptyMessage}>
                              {t('builder.questions.previewReviewEmpty')}
                            </p>
                          ) : (
                            draftQuestions
                              .filter(question => !question.hidden)
                              .map(question => (
                                <div
                                  key={question.id}
                                  className={styles.previewReviewRow}
                                >
                                  <span className={styles.previewReviewLabel}>
                                    {question.title}
                                  </span>
                                  <span className={styles.previewReviewValue}>
                                    {previewValues[question.id]?.trim() || '—'}
                                  </span>
                                </div>
                              ))
                          )}
                        </section>
                        <p className={styles.previewCreateHelper}>
                          {t('builder.questions.previewCreateHelperLead')}{' '}
                          <code>
                            {t('builder.questions.previewCreateAction')}
                          </code>{' '}
                          {t('builder.questions.previewCreateHelperMid')}{' '}
                          <code>{resolvedWorkflowId}</code>.
                        </p>
                        <div className={styles.previewActions}>
                          {draftSteps.length > 0 ? (
                            <Button
                              variant="tertiary"
                              size="small"
                              className={`${styles.dialogBtn} ${styles.dialogBtnCancel}`}
                              onClick={handlePreviewBack}
                            >
                              {t('builder.questions.previewBack')}
                            </Button>
                          ) : null}
                          <Button
                            variant="primary"
                            size="small"
                            className={`${styles.dialogBtn} ${styles.dialogBtnPrimary}`}
                            onClick={handlePreviewGoToCreate}
                          >
                            {t('builder.questions.previewCreate')}
                          </Button>
                        </div>
                      </>
                    ) : null}

                    {previewPhase.kind === 'create' && !previewPhase.started ? (
                      <div
                        className={styles.previewCreateReady}
                        data-testid="questions-preview-create-ready"
                      >
                        <Text
                          variant="body-medium"
                          weight="bold"
                          className={styles.previewSectionHeading}
                        >
                          {t('builder.questions.previewReadyTitle')}
                        </Text>
                        <p className={styles.previewReadyDetail}>
                          {t('builder.questions.previewReadyDetail')}
                        </p>
                        <section className={styles.previewScaffolderCard}>
                          <Text
                            variant="body-x-small"
                            color="secondary"
                            className={styles.previewScaffolderLabel}
                          >
                            {t('builder.questions.previewScaffolderStep')}
                          </Text>
                          <pre className={styles.previewCreateMeta}>
                            {scaffolderYaml}
                          </pre>
                        </section>
                        <div className={styles.previewActions}>
                          <Button
                            variant="tertiary"
                            size="small"
                            className={`${styles.dialogBtn} ${styles.dialogBtnCancel}`}
                            onClick={handlePreviewBackFromCreate}
                          >
                            {t('builder.questions.previewBack')}
                          </Button>
                          <Button
                            variant="primary"
                            size="small"
                            className={`${styles.dialogBtn} ${styles.dialogBtnPrimary}`}
                            iconStart={<RiPlayFill size={16} />}
                            onClick={handlePreviewConfirmCreate}
                          >
                            {t('builder.questions.previewCreate')}
                          </Button>
                        </div>
                      </div>
                    ) : null}

                    {previewPhase.kind === 'create' && previewPhase.started ? (
                      <div
                        className={styles.previewCreateSuccess}
                        data-testid="questions-preview-create-success"
                        role="status"
                      >
                        <RiCheckboxCircleFill
                          className={styles.previewCreateSuccessIcon}
                          size="1em"
                          aria-hidden
                        />
                        <Text as="h6" variant="title-small" weight="bold">
                          {t('builder.questions.previewRunStarted')}
                        </Text>
                        <p className={styles.previewCreateSuccessDetail}>
                          {(() => {
                            const [before, after = ''] = t(
                              'builder.questions.previewRunStartedDetail',
                            ).split('{{name}}');
                            return (
                              <>
                                {before}
                                <strong>{resolvedWorkflowName}</strong>
                                {after}
                              </>
                            );
                          })()}
                        </p>
                        <hr className={styles.previewCreateDivider} />
                        <pre className={styles.previewCreateMeta}>
                          {`workflowId: ${resolvedWorkflowId}\ncomponentRef: ${resolvedComponentRef}\nstatus: ${t('builder.questions.previewRunStatus')}`}
                        </pre>
                        <div className={styles.previewActions}>
                          <Button
                            variant="secondary"
                            size="small"
                            className={`${styles.dialogBtn} ${styles.dialogBtnSecondary}`}
                            onClick={handlePreviewRunAgain}
                          >
                            {t('builder.questions.previewRunAgain')}
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </section>
              </aside>
            ) : null}
          </div>
        </DialogBody>
        <DialogFooter className={styles.dialogFooter}>
          <div className={styles.footer}>
            {showPreview ? (
              <Button
                variant="secondary"
                size="small"
                className={`${styles.dialogBtn} ${styles.dialogBtnSecondary}`}
                onClick={closePreview}
                data-testid="builder-questions-close-preview"
              >
                {t('builder.questions.previewClose')}
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="small"
                className={`${styles.dialogBtn} ${styles.dialogBtnSecondary}`}
                onClick={openPreview}
                data-testid="builder-questions-preview"
              >
                {t('builder.questions.preview')}
              </Button>
            )}
            <Button
              variant="secondary"
              size="small"
              className={`${styles.dialogBtn} ${styles.dialogBtnSecondary}`}
              onClick={requestClose}
              data-testid="builder-questions-close"
            >
              {t('builder.questions.close')}
            </Button>
            <Button
              variant="primary"
              size="small"
              className={`${styles.dialogBtn} ${styles.dialogBtnPrimary}`}
              onClick={handleSave}
              isDisabled={!isDirty}
              data-testid="builder-questions-save"
            >
              {t('builder.questions.save')}
            </Button>
          </div>
        </DialogFooter>
      </Dialog>

      {closeConfirmOpen ? (
        <Dialog
          isOpen
          onOpenChange={isOpen => {
            if (!isOpen) {
              setCloseConfirmOpen(false);
            }
          }}
          width="min(640px, calc(100vw - 32px))"
          // Without this the parent dialog's --bui-dialog-height is inherited.
          height="auto"
          className={styles.dialog}
          data-testid="questions-close-confirm-dialog"
        >
          <DialogHeader className={styles.dialogHeader}>
            {t('builder.questions.closeConfirmTitle')}
          </DialogHeader>
          <DialogBody>
            <Text variant="body-medium" color="secondary">
              {t('builder.questions.closeConfirmBody')}
            </Text>
          </DialogBody>
          <DialogFooter className={styles.dialogFooter}>
            <div className={styles.footer}>
              <Button
                variant="secondary"
                size="small"
                className={`${styles.dialogBtn} ${styles.dialogBtnSecondary}`}
                onClick={discardAndClose}
                data-testid="questions-close-confirm-discard"
              >
                {t('builder.questions.closeConfirmDiscard')}
              </Button>
              <Button
                variant="primary"
                size="small"
                className={`${styles.dialogBtn} ${styles.dialogBtnPrimary}`}
                onClick={handleSave}
                data-testid="questions-close-confirm-save"
              >
                {t('builder.questions.closeConfirmSave')}
              </Button>
            </div>
          </DialogFooter>
        </Dialog>
      ) : null}
    </>
  );
};
