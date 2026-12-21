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

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import {
  Alert,
  Button,
  ButtonIcon,
  Checkbox,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Flex,
  Radio,
  RadioGroup,
  Select,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Text,
  TextAreaField,
  TextField,
  Tooltip,
  TooltipTrigger,
} from '@backstage/ui';

import {
  RiAddCircleLine,
  RiAddLine,
  RiDeleteBinLine,
  RiQuestionLine,
} from '@remixicon/react';

import { useTranslation } from '../../hooks/useTranslation';
import inlineAlertStyles from './builderInlineAlert.module.css';
import quietActionStyles from './builderQuietAction.module.css';
import { derivedCallbackEventName } from './buildWorkflowFiles';
import {
  customErrorNameFromOption,
  isCustomErrorOption,
  selectedErrorOptionId,
  withCustomErrorOption,
} from './errorOptions';
import {
  changeInjectDataFieldSource,
  dataFieldsToInjectJson,
  questionPropertyKeys,
  uniquePropertyKeyForQuestion,
} from './injectDataFields';
import styles from './StepEditor.module.css';
import {
  addParallelBranchInWorkflow,
  changeStepTypeInWorkflow,
  createDefaultAction,
  createDefaultDataField,
  createDefaultSwitchCondition,
  getStepSetupMessageKeys,
  newId,
  setParallelBranchTarget,
  setSwitchConditionTarget,
  setSwitchDefaultTarget,
  withConfiguredFlag,
  type BranchAutoCreateLabels,
} from './steps';
import { STEP_TYPE_CATALOG } from './stepTypeCatalog';
import { StepTypeIcon } from './StepTypeIcon';
import type {
  WorkflowBuilderActionArgument,
  WorkflowBuilderDataField,
  WorkflowBuilderErrorAction,
  WorkflowBuilderErrorHandler,
  WorkflowBuilderForeachMode,
  WorkflowBuilderFunction,
  WorkflowBuilderHttpErrorCode,
  WorkflowBuilderParallelCompletion,
  WorkflowBuilderQuestion,
  WorkflowBuilderStep,
  WorkflowBuilderStepAction,
  WorkflowBuilderSwitchConditionSource,
  WorkflowBuilderValueSource,
} from './types';
import { CATALOG_ENTITY_KINDS, WORKFLOW_HTTP_ERROR_CODES } from './types';

type SelectOption = { id: string; label: string };

type InjectFieldFlags = {
  isLiteral: boolean;
  showLiteralValueError: boolean;
  questionKeyMissing: boolean;
  questionNotFound: boolean;
};

const getInjectFieldFlags = (
  field: WorkflowBuilderDataField,
  questionKeys: Set<string>,
  literalValueTouched: boolean,
): InjectFieldFlags => {
  const isLiteral = field.source === 'literal';
  const key = field.key.trim();
  const showLiteralValueError =
    isLiteral &&
    literalValueTouched &&
    key !== '' &&
    (field.literalValue ?? '').trim() === '';
  return {
    isLiteral,
    showLiteralValueError,
    questionKeyMissing: !isLiteral && key === '',
    questionNotFound: !isLiteral && key !== '' && !questionKeys.has(key),
  };
};

type InjectSourceSelectProps = {
  source: WorkflowBuilderValueSource;
  options: SelectOption[];
  onSourceChange: (nextSource: WorkflowBuilderValueSource) => void;
};

const InjectSourceSelect = ({
  source,
  options,
  onSourceChange,
}: InjectSourceSelectProps) => {
  const { t } = useTranslation();
  return (
    <Select
      label={t('builder.step.howTheyAnswer')}
      size="small"
      selectedKey={source}
      onSelectionChange={key => {
        if (key === 'literal' || key === 'text' || key === 'entity') {
          onSourceChange(key);
        }
      }}
      options={options}
    />
  );
};

type InjectQuestionKeyFieldProps = {
  value: string;
  options: SelectOption[];
  disabled: boolean;
  invalid: boolean;
  notFound: boolean;
  noQuestionsHint: ReactNode;
  onChange: (nextKey: string) => void;
};

const InjectQuestionKeyField = ({
  value,
  options,
  disabled,
  invalid,
  notFound,
  noQuestionsHint,
  onChange,
}: InjectQuestionKeyFieldProps) => {
  const { t } = useTranslation();
  return (
    <div>
      <Select
        label={t('builder.step.question')}
        size="small"
        selectedKey={value}
        onSelectionChange={key => onChange(typeof key === 'string' ? key : '')}
        options={options}
        isDisabled={disabled}
        isInvalid={invalid}
        data-testid="builder-inject-question-select"
      />
      {invalid ? (
        <span className={styles.fieldError} role="alert">
          {notFound
            ? t('builder.step.questionNotFound')
            : t('builder.step.questionRequired')}
        </span>
      ) : null}
      {disabled ? noQuestionsHint : null}
    </div>
  );
};

type InjectLiteralValueFieldProps = {
  value: string;
  invalid: boolean;
  onChange: (nextValue: string) => void;
  onBlur: () => void;
};

const InjectLiteralValueField = ({
  value,
  invalid,
  onChange,
  onBlur,
}: InjectLiteralValueFieldProps) => {
  const { t } = useTranslation();
  return (
    <div>
      <TextField
        label={t('builder.step.literalValue')}
        description={t('builder.step.literalValueHelper')}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        size="small"
        placeholder={t('builder.step.literalValuePlaceholder')}
        isInvalid={invalid}
        data-testid="builder-inject-literal-value"
      />
      {invalid ? (
        <span className={styles.fieldError} role="alert">
          {t('builder.step.literalValueRequired')}
        </span>
      ) : null}
    </div>
  );
};

type InjectEntityKindFieldProps = {
  value?: string;
  onChange: (nextKind: string) => void;
};

const InjectEntityKindField = ({
  value,
  onChange,
}: InjectEntityKindFieldProps) => {
  const { t } = useTranslation();
  return (
    <Select
      label={t('builder.step.catalogKind')}
      description={t('builder.step.catalogKindHelper')}
      size="small"
      selectedKey={value || 'Component'}
      onSelectionChange={key => {
        if (typeof key === 'string') {
          onChange(key);
        }
      }}
      options={CATALOG_ENTITY_KINDS.map(kind => ({ id: kind, label: kind }))}
    />
  );
};

type InjectDataFieldCardProps = {
  field: WorkflowBuilderDataField;
  fieldIndex: number;
  questionKeyOptions: SelectOption[];
  injectQuestionKeys: Set<string>;
  hasQuestions: boolean;
  noQuestionsHint: ReactNode;
  valueSourceOptions: SelectOption[];
  literalValueTouched: boolean;
  onLiteralValueBlur: () => void;
  onFieldsChange: (nextFields: WorkflowBuilderDataField[]) => void;
  getCurrentFields: () => WorkflowBuilderDataField[];
};

const InjectDataFieldCard = ({
  field,
  fieldIndex,
  questionKeyOptions,
  injectQuestionKeys,
  hasQuestions,
  noQuestionsHint,
  valueSourceOptions,
  literalValueTouched,
  onLiteralValueBlur,
  onFieldsChange,
  getCurrentFields,
}: InjectDataFieldCardProps) => {
  const { t } = useTranslation();
  const {
    isLiteral,
    showLiteralValueError,
    questionKeyMissing,
    questionNotFound,
  } = getInjectFieldFlags(field, injectQuestionKeys, literalValueTouched);
  const cardTitle = isLiteral
    ? t('builder.step.dataFieldFixedValue')
    : t('builder.step.dataFieldQuestionN').replace(
        '{{count}}',
        String(fieldIndex + 1),
      );
  const firstQuestionKey =
    questionKeyOptions.find(option => option.id !== '')?.id ?? '';

  const replaceField = (nextField: WorkflowBuilderDataField) => {
    const current = getCurrentFields();
    const hasRow = current.some(f => f.id === field.id);
    onFieldsChange(
      hasRow
        ? current.map(f => (f.id === field.id ? nextField : f))
        : [...current, nextField],
    );
  };

  const patchField = (patch: Partial<WorkflowBuilderDataField>) => {
    const current =
      getCurrentFields().find(row => row.id === field.id) ?? field;
    replaceField({ ...current, ...patch });
  };

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <span className={styles.cardTitle}>{cardTitle}</span>
        <ButtonIcon
          variant="tertiary"
          size="small"
          icon={<RiDeleteBinLine size={16} />}
          aria-label={t('builder.step.removeDataField').replace(
            '{{count}}',
            String(fieldIndex + 1),
          )}
          onClick={() =>
            onFieldsChange(getCurrentFields().filter(f => f.id !== field.id))
          }
        />
      </div>
      <div className={styles.fieldStack}>
        <InjectSourceSelect
          source={field.source}
          options={valueSourceOptions}
          onSourceChange={nextSource =>
            onFieldsChange(
              changeInjectDataFieldSource(
                getCurrentFields(),
                field.id,
                nextSource,
                { questionKeys: injectQuestionKeys, firstQuestionKey },
              ),
            )
          }
        />
        {isLiteral ? (
          <TextField
            label={t('builder.step.whatThisIs')}
            description={t('builder.step.whatThisIsHelper')}
            value={field.key}
            onChange={value => patchField({ key: value })}
            size="small"
            placeholder={t('builder.step.whatThisIsPlaceholder')}
          />
        ) : (
          <InjectQuestionKeyField
            value={field.key}
            options={questionKeyOptions}
            disabled={!hasQuestions}
            invalid={questionKeyMissing || questionNotFound}
            notFound={questionNotFound}
            noQuestionsHint={noQuestionsHint}
            onChange={nextKey => patchField({ key: nextKey })}
          />
        )}
        {isLiteral ? (
          <InjectLiteralValueField
            value={field.literalValue ?? ''}
            invalid={showLiteralValueError}
            onChange={value => patchField({ literalValue: value })}
            onBlur={onLiteralValueBlur}
          />
        ) : null}
        {field.source === 'entity' ? (
          <InjectEntityKindField
            value={field.entityKind}
            onChange={entityKind => patchField({ entityKind })}
          />
        ) : null}
      </div>
    </div>
  );
};

export type StepEditorProps = {
  step: WorkflowBuilderStep;
  steps: WorkflowBuilderStep[];
  functions: WorkflowBuilderFunction[];
  /** Questions tab entries — inject question rows pick from these. */
  questions: WorkflowBuilderQuestion[];
  onStepChange: (next: WorkflowBuilderStep) => void;
  /** Full workflow replace (type change that auto-creates branch children). */
  onStepsChange: (next: WorkflowBuilderStep[]) => void;
  onSetStartStep: (stepId: string) => void;
  onDeleteStep: (stepId: string) => void;
  /** Deselect step and open the workflow Functions tab (empty-functions hint). */
  onOpenFunctionsTab: () => void;
  /** Deselect step and open the workflow Questions tab. */
  onOpenQuestionsTab: () => void;
};

const createErrorHandler = (): WorkflowBuilderErrorHandler => ({
  id: newId('err'),
  errorType: '400',
  action: 'end',
});

const mapActionArgument = (
  actions: WorkflowBuilderStepAction[],
  actionId: string,
  argId: string,
  patch: (arg: WorkflowBuilderActionArgument) => WorkflowBuilderActionArgument,
): WorkflowBuilderStepAction[] =>
  actions.map(action =>
    action.id === actionId
      ? {
          ...action,
          arguments: (action.arguments ?? []).map(arg =>
            arg.id === argId ? patch(arg) : arg,
          ),
        }
      : action,
  );

const removeActionArgument = (
  actions: WorkflowBuilderStepAction[],
  actionId: string,
  argId: string,
): WorkflowBuilderStepAction[] =>
  actions.map(action =>
    action.id === actionId
      ? {
          ...action,
          arguments: (action.arguments ?? []).filter(arg => arg.id !== argId),
        }
      : action,
  );

/**
 * Step editor: Details + type-specific tab + Error Handling + Next.
 * Replaces workflow Identity/Catalog/Questions/Functions while a step is selected.
 */
export const StepEditor = ({
  step,
  steps,
  functions,
  questions,
  onStepChange,
  onStepsChange,
  onSetStartStep,
  onDeleteStep,
  onOpenFunctionsTab,
  onOpenQuestionsTab,
}: StepEditorProps) => {
  const { t } = useTranslation();
  const [selectedTab, setSelectedTab] = useState('details');
  /** Show required error only after the name field was blurred. */
  const [nameTouched, setNameTouched] = useState(false);
  /** Same pattern for Event name (required for SW 0.8 consumed events). */
  const [eventNameTouched, setEventNameTouched] = useState(false);
  /** Inject literal value errors only after that row's value field was blurred. */
  const [touchedLiteralValueIds, setTouchedLiteralValueIds] = useState(
    () => new Set<string>(),
  );
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  useEffect(() => {
    setSelectedTab('details');
    setNameTouched(false);
    setEventNameTouched(false);
    setTouchedLiteralValueIds(new Set());
    setDeleteConfirmOpen(false);
  }, [step.id]);

  // Keyboard Delete/Backspace → same confirm dialog as the Delete step button.
  // Ignore while typing in fields.
  useEffect(() => {
    const isEditableTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) {
        return false;
      }
      const tag = target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        return true;
      }
      if (target.isContentEditable) {
        return true;
      }
      return Boolean(
        target.closest(
          'input, textarea, select, [contenteditable="true"], [role="textbox"], [role="combobox"]',
        ),
      );
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Delete' && event.key !== 'Backspace') {
        return;
      }
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }
      if (deleteConfirmOpen || isEditableTarget(event.target)) {
        return;
      }
      // Ignore while another modal is open (Edit files / Add function / etc.).
      if (document.querySelector('[role="dialog"]')) {
        return;
      }
      event.preventDefault();
      setDeleteConfirmOpen(true);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteConfirmOpen]);

  // Keep latest step for sync multi-field patches (avoid closed-over clobber).
  const stepRef = useRef(step);
  stepRef.current = step;

  const hasFunctions = functions.length > 0;

  const update = (patch: Partial<WorkflowBuilderStep>) => {
    const next = withConfiguredFlag({ ...stepRef.current, ...patch });
    stepRef.current = next;
    onStepChange(next);
  };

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

  const errorActionOptions = useMemo(
    () => [
      { id: 'end' as const, label: t('builder.step.errorEnd') },
      { id: 'transition' as const, label: t('builder.step.errorGoTo') },
    ],
    [t],
  );

  const otherSteps = steps.filter(s => s.id !== step.id);

  const stepLinkOptions = useMemo(
    () => [
      { id: '', label: t('builder.step.nextNone') },
      ...otherSteps.map(s => ({ id: s.id, label: s.name })),
    ],
    [otherSteps, t],
  );

  const connectedToOptions = useMemo(
    () => [
      { id: '', label: t('builder.step.connectedNone') },
      ...otherSteps.map(s => ({ id: s.id, label: s.name })),
    ],
    [otherSteps, t],
  );

  const functionOptions = useMemo(
    () => [
      { id: '', label: t('builder.step.selectFunction') },
      ...functions.map(fn => ({ id: fn.name, label: fn.name })),
    ],
    [functions, t],
  );

  const questionKeyOptions = useMemo(() => {
    const used = new Set<string>();
    return [
      { id: '', label: t('builder.step.selectQuestion') },
      ...questions.map(question => {
        const key = uniquePropertyKeyForQuestion(
          question.title,
          question.id,
          used,
        );
        return {
          id: key,
          label: question.title.trim() || key,
        };
      }),
    ];
  }, [questions, t]);

  const injectQuestionKeys = useMemo(
    () => questionPropertyKeys(questions),
    [questions],
  );

  /** Branch Function select: None + workflow functions (same list as actions). */
  const branchFunctionOptions = useMemo(
    () => [
      { id: '', label: t('builder.step.connectedNone') },
      ...functions.map(fn => ({ id: fn.name, label: fn.name })),
    ],
    [functions, t],
  );

  /** SW 0.8 parallel completionType: allOf | atLeast (+ numCompleted). */
  const parallelWaitUntilOptions = useMemo(
    () => [
      { id: 'allOf' as const, label: t('builder.step.waitAll') },
      { id: 'atLeast' as const, label: t('builder.step.waitAtLeast') },
    ],
    [t],
  );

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

  // First setup warning wins; Operation copy depends on empty Functions list.
  const needsSetupBanner = useMemo(() => {
    const keys = getStepSetupMessageKeys(step, functions.length);
    return keys.length > 0 ? t(keys[0]) : null;
  }, [step, functions.length, t]);

  const actions = step.actions ?? [];
  const errorHandlers = step.errorHandlers ?? [];
  const conditions = step.switchConditions ?? [];
  const dataFields = step.dataFields ?? [];
  const branches = step.parallelBranches ?? [];
  const toInjectJson = (fields: typeof dataFields) =>
    dataFieldsToInjectJson(fields, injectQuestionKeys);
  const hasQuestions = questions.length > 0;
  const nameMissing = step.name.trim() === '';
  const showNameError = nameTouched && nameMissing;
  const eventNameMissing = (step.eventRefName ?? '').trim() === '';
  const showEventNameError =
    step.type === 'event' && eventNameTouched && eventNameMissing;
  const isEventNameShared = useMemo(() => {
    const name = (step.eventRefName ?? '').trim();
    if (!name || step.type !== 'event') {
      return false;
    }
    return steps.some(
      candidate =>
        candidate.id !== step.id &&
        candidate.type === 'event' &&
        (candidate.eventRefName ?? '').trim() === name,
    );
  }, [step.eventRefName, step.id, step.type, steps]);

  const noQuestionsHint = (
    <div
      className={styles.noFunctionsHint}
      data-testid="builder-no-questions-hint"
    >
      <Text variant="body-medium" as="p" className={styles.noFunctionsHintText}>
        <strong>{t('builder.step.noQuestionsHintTitle')}</strong>
        <br />
        {t('builder.step.noQuestionsHintBefore')}{' '}
        <button
          type="button"
          className={styles.noFunctionsHintLink}
          onClick={onOpenQuestionsTab}
        >
          {t('builder.step.noQuestionsHintLink')}
        </button>
        {t('builder.step.noQuestionsHintAfter')}
      </Text>
    </div>
  );

  const noFunctionsHint = (
    <div
      className={styles.noFunctionsHint}
      data-testid="builder-no-functions-hint"
    >
      <Text variant="body-medium" as="p" className={styles.noFunctionsHintText}>
        <strong>{t('builder.step.noFunctionsHintTitle')}</strong>
        <br />
        {t('builder.step.noFunctionsHintBefore')}{' '}
        <button
          type="button"
          className={styles.noFunctionsHintLink}
          onClick={onOpenFunctionsTab}
          data-testid="builder-open-functions-tab"
        >
          {t('builder.step.noFunctionsHintLink')}
        </button>{' '}
        {t('builder.step.noFunctionsHintAfter')}
      </Text>
    </div>
  );

  const middleTabByType: Record<
    WorkflowBuilderStep['type'],
    { id: string; label: string }
  > = {
    operation: {
      id: 'actions',
      label: t('builder.step.tabs.actions').replace(
        '{{count}}',
        String(actions.length),
      ),
    },
    switch: {
      id: 'conditions',
      label: t('builder.step.tabs.conditions').replace(
        '{{count}}',
        String(conditions.length),
      ),
    },
    event: { id: 'event', label: t('builder.step.tabs.event') },
    inject: { id: 'data', label: t('builder.step.tabs.data') },
    parallel: {
      id: 'branches',
      label:
        branches.length === 0
          ? t('builder.step.tabs.branchesEmpty')
          : t('builder.step.tabs.branches').replace(
              '{{count}}',
              String(branches.length),
            ),
    },
    sleep: { id: 'wait', label: t('builder.step.tabs.wait') },
    callback: {
      id: 'callback',
      label: t('builder.step.tabs.callback'),
    },
    foreach: {
      id: 'repeat',
      label: t('builder.step.tabs.repeat'),
    },
  };
  const middleTab = middleTabByType[step.type];

  const showNextTab =
    step.type === 'operation' ||
    step.type === 'event' ||
    step.type === 'inject' ||
    step.type === 'sleep' ||
    step.type === 'callback' ||
    step.type === 'foreach' ||
    // Parallel: Next Step Link is the SW 0.8 post-join continuation.
    step.type === 'parallel';

  const foreachModeOptions = [
    {
      id: 'sequential' as const,
      label: t('builder.step.foreachModeSequential'),
    },
    {
      id: 'parallel' as const,
      label: t('builder.step.foreachModeParallel'),
    },
  ];

  const valueSourceOptions = [
    {
      id: 'entity' as const,
      label: t('builder.step.valueSource.entity'),
    },
    {
      id: 'text' as const,
      label: t('builder.step.valueSource.text'),
    },
    {
      id: 'literal' as const,
      label: t('builder.step.valueSource.literal'),
    },
  ];

  const emptyIcon = <RiAddCircleLine className={styles.emptyIcon} size="1em" />;
  const stepDisplayName = step.name.trim() || t('builder.step.title');

  return (
    <div className={styles.root} data-testid="builder-step-editor">
      <div className={styles.header}>
        <Text variant="body-medium" weight="bold">
          {t('builder.step.title')}
        </Text>
        <Button
          variant="secondary"
          size="small"
          className={`${quietActionStyles.quietAction} ${quietActionStyles.quietActionFilled} ${styles.deleteStepButton}`}
          iconStart={<RiDeleteBinLine size={16} />}
          onClick={() => setDeleteConfirmOpen(true)}
          data-testid="builder-delete-step"
        >
          {t('builder.step.deleteStep')}
        </Button>
      </div>

      {needsSetupBanner ? (
        <Alert
          status="warning"
          icon
          title={needsSetupBanner}
          className={`${inlineAlertStyles.inlineAlert} ${styles.banner}`}
          data-testid="builder-step-needs-setup-banner"
        />
      ) : null}

      <Tabs
        // Remount when type changes — react-aria Tabs cannot change Tab ids in place.
        key={`${step.id}-${step.type}`}
        selectedKey={selectedTab}
        onSelectionChange={key => setSelectedTab(String(key))}
        className={styles.tabs}
      >
        <TabList aria-label={t('builder.step.title')}>
          <Tab id="details" data-testid="builder-step-tab-details">
            {t('builder.step.tabs.details')}
          </Tab>
          <Tab
            id={middleTab.id}
            data-testid={`builder-step-tab-${middleTab.id}`}
          >
            {middleTab.label}
          </Tab>
          <Tab id="errors" data-testid="builder-step-tab-errors">
            {t('builder.step.tabs.errors').replace(
              '{{count}}',
              String(errorHandlers.length),
            )}
          </Tab>
          {showNextTab ? (
            <Tab id="next" data-testid="builder-step-tab-next">
              {t('builder.step.tabs.next')}
            </Tab>
          ) : null}
        </TabList>

        <TabPanel id="details">
          <Flex direction="column" gap="6" p="4" className={styles.fields}>
            <div>
              <TextField
                label={t('builder.step.name')}
                description={t('builder.step.nameHelper')}
                value={step.name}
                onChange={value => update({ name: value })}
                onBlur={() => setNameTouched(true)}
                size="small"
                name="builder-step-name"
                data-testid="builder-step-name"
                isRequired
                isInvalid={showNameError}
              />
              {showNameError ? (
                <span className={styles.fieldError} role="alert">
                  {t('builder.step.nameRequired')}
                </span>
              ) : null}
            </div>
            <TextAreaField
              label={t('builder.step.description')}
              description={t('builder.step.descriptionHelper')}
              value={step.description ?? ''}
              onChange={value => update({ description: value })}
              size="small"
              rows={3}
              name="builder-step-description"
              data-testid="builder-step-description"
            />
            <RadioGroup
              className={styles.typeRadios}
              data-testid="builder-step-type"
              label={t('builder.step.whatItDoes')}
              isRequired
              value={step.type}
              onChange={key => {
                const next = String(key);
                const entry = STEP_TYPE_CATALOG.find(e => e.id === next);
                if (!entry) {
                  return;
                }
                onStepsChange(
                  changeStepTypeInWorkflow(
                    steps,
                    step.id,
                    entry.id,
                    branchAutoCreateLabels,
                  ),
                );
                setSelectedTab('details');
              }}
            >
              {STEP_TYPE_CATALOG.map(entry => (
                <Radio
                  key={entry.id}
                  value={entry.id}
                  className={styles.typeRadio}
                  data-testid={`builder-step-type-${entry.id}`}
                >
                  <span className={styles.typeRadioInner}>
                    <StepTypeIcon
                      shape={entry.icon}
                      color={entry.color}
                      label={t(entry.labelKey)}
                      size={14}
                    />
                    <span className={styles.typeRadioCopy}>
                      <span className={styles.typeRadioTitle}>
                        {t(entry.labelKey)}
                      </span>
                      <span className={styles.typeRadioDesc}>
                        {t(entry.optionDescKey)}
                      </span>
                    </span>
                  </span>
                </Radio>
              ))}
            </RadioGroup>
            <div className={styles.checkboxRow}>
              <Checkbox
                isSelected={Boolean(step.isStart)}
                onChange={checked => {
                  if (checked) {
                    onSetStartStep(step.id);
                  }
                }}
                data-testid="builder-step-is-start"
              >
                {t('builder.step.isFirst')}
              </Checkbox>
              <TooltipTrigger>
                <ButtonIcon
                  variant="tertiary"
                  size="small"
                  icon={
                    <RiQuestionLine className={styles.helpIcon} size="1em" />
                  }
                  aria-label={t('builder.step.isFirstHelper')}
                />
                <Tooltip>{t('builder.step.isFirstHelper')}</Tooltip>
              </TooltipTrigger>
            </div>
            <div className={styles.checkboxRow}>
              <Checkbox
                isSelected={Boolean(step.end)}
                onChange={checked =>
                  update({
                    end: checked,
                    // Clearing "last step" without a next target still emits
                    // terminate via buildWorkflowFiles; keep any existing link.
                    transitionStepId: checked
                      ? undefined
                      : stepRef.current.transitionStepId,
                  })
                }
                data-testid="builder-step-is-last"
              >
                {t('builder.step.isLast')}
              </Checkbox>
              <TooltipTrigger>
                <ButtonIcon
                  variant="tertiary"
                  size="small"
                  icon={
                    <RiQuestionLine className={styles.helpIcon} size="1em" />
                  }
                  aria-label={t('builder.step.isLastHelper')}
                />
                <Tooltip>{t('builder.step.isLastHelper')}</Tooltip>
              </TooltipTrigger>
            </div>
          </Flex>
        </TabPanel>

        {step.type === 'operation' || step.type === 'foreach' ? (
          <TabPanel id={step.type === 'foreach' ? 'repeat' : 'actions'}>
            <Flex direction="column" p="4" className={styles.fields}>
              {step.type === 'foreach' ? (
                <>
                  <Text variant="body-medium" color="secondary">
                    {t('builder.step.foreachIntro')}
                  </Text>
                  <TextField
                    label={t('builder.step.foreachCollection')}
                    description={t('builder.step.foreachCollectionHelper')}
                    value={step.foreachCollection ?? ''}
                    onChange={value => update({ foreachCollection: value })}
                    size="small"
                    placeholder={t('builder.step.foreachCollectionPlaceholder')}
                    name="builder-foreach-collection"
                    data-testid="builder-foreach-collection"
                    isRequired
                  />
                  <Select
                    label={t('builder.step.foreachMode')}
                    description={t('builder.step.foreachModeHelper')}
                    size="small"
                    selectedKey={step.foreachMode ?? 'sequential'}
                    onSelectionChange={key =>
                      update({
                        foreachMode:
                          (key as WorkflowBuilderForeachMode) || 'sequential',
                      })
                    }
                    options={foreachModeOptions}
                    data-testid="builder-foreach-mode"
                  />
                </>
              ) : null}
              {step.type === 'foreach' || actions.length > 0 ? (
                <div className={styles.sectionHeader}>
                  <span
                    className={
                      step.type === 'foreach'
                        ? styles.foreachSectionTitle
                        : styles.sectionTitle
                    }
                  >
                    {(() => {
                      if (step.type === 'foreach') {
                        if (actions.length > 0) {
                          return t(
                            'builder.step.foreachActionsHeadingCount',
                          ).replace('{{count}}', String(actions.length));
                        }
                        return t('builder.step.foreachActionsHeading');
                      }
                      return t('builder.step.actionsHeading').replace(
                        '{{count}}',
                        String(actions.length),
                      );
                    })()}
                  </span>
                  <Button
                    variant="tertiary"
                    size="small"
                    className={quietActionStyles.quietAction}
                    iconStart={<RiAddLine size={16} />}
                    onClick={() =>
                      update({
                        actions: [
                          ...(stepRef.current.actions ?? []),
                          createDefaultAction(),
                        ],
                      })
                    }
                    data-testid="builder-add-action"
                  >
                    {t('builder.step.addAction')}
                  </Button>
                </div>
              ) : null}
              {actions.length === 0 && step.type === 'foreach' ? (
                <Text variant="body-medium" color="secondary">
                  {t('builder.step.foreachActionsEmpty')}
                </Text>
              ) : null}
              {actions.length === 0 && step.type !== 'foreach' ? (
                <div className={styles.empty}>
                  {emptyIcon}
                  <Text
                    variant="body-medium"
                    as="h3"
                    className={styles.emptyTitle}
                  >
                    {t('builder.step.actionsEmptyTitle')}
                  </Text>
                  <Text
                    variant="body-medium"
                    color="secondary"
                    className={styles.emptyBody}
                  >
                    {t('builder.step.actionsEmptyDescription')}
                  </Text>
                  <Button
                    variant="secondary"
                    size="small"
                    className={styles.emptyButton}
                    onClick={() => update({ actions: [createDefaultAction()] })}
                    data-testid="builder-add-action-empty"
                  >
                    {t('builder.step.addAction')}
                  </Button>
                </div>
              ) : null}
              {actions.length > 0 ? (
                <>
                  {step.type !== 'foreach' ? (
                    <Text variant="body-medium" color="secondary">
                      {t('builder.step.actionsIntro')}
                    </Text>
                  ) : null}
                  {actions.map((action, index) => (
                    <div key={action.id} className={styles.card}>
                      <div className={styles.cardHeader}>
                        <span className={styles.cardTitle}>
                          {t('builder.step.actionN').replace(
                            '{{count}}',
                            String(index + 1),
                          )}
                        </span>
                        <ButtonIcon
                          variant="tertiary"
                          size="small"
                          icon={<RiDeleteBinLine size={16} />}
                          aria-label={t('builder.step.removeAction').replace(
                            '{{count}}',
                            String(index + 1),
                          )}
                          onClick={() =>
                            update({
                              actions: (stepRef.current.actions ?? []).filter(
                                a => a.id !== action.id,
                              ),
                            })
                          }
                        />
                      </div>
                      <Flex direction="column" gap="6">
                        <TextField
                          label={t('builder.step.actionName')}
                          value={action.name}
                          onChange={value =>
                            update({
                              actions: (stepRef.current.actions ?? []).map(a =>
                                a.id === action.id ? { ...a, name: value } : a,
                              ),
                            })
                          }
                          size="small"
                          data-testid={`builder-action-name-${index}`}
                        />
                        <Select
                          label={t('builder.step.function')}
                          description={t('builder.step.functionHelper')}
                          size="small"
                          selectedKey={action.functionRefName ?? ''}
                          onSelectionChange={key =>
                            update({
                              actions: (stepRef.current.actions ?? []).map(a =>
                                a.id === action.id
                                  ? {
                                      ...a,
                                      functionRefName: key
                                        ? String(key)
                                        : undefined,
                                    }
                                  : a,
                              ),
                            })
                          }
                          options={functionOptions}
                          isDisabled={!hasFunctions}
                          data-testid={`builder-action-function-${index}`}
                        />
                        {!hasFunctions ? noFunctionsHint : null}
                        <TextField
                          label={t('builder.step.saveResponseAs')}
                          description={t('builder.step.saveResponseAsHelper')}
                          value={action.saveResponseAs ?? ''}
                          onChange={value =>
                            update({
                              actions: (stepRef.current.actions ?? []).map(a =>
                                a.id === action.id
                                  ? { ...a, saveResponseAs: value }
                                  : a,
                              ),
                            })
                          }
                          size="small"
                          placeholder={t(
                            'builder.step.saveResponseAsPlaceholder',
                          )}
                          data-testid={`builder-action-save-as-${index}`}
                        />
                        <div className={styles.sectionHeader}>
                          <span className={styles.sectionTitle}>
                            {t('builder.step.argumentsHeading').replace(
                              '{{count}}',
                              String(action.arguments?.length ?? 0),
                            )}
                          </span>
                          <Button
                            variant="tertiary"
                            size="small"
                            className={quietActionStyles.quietAction}
                            iconStart={<RiAddLine size={16} />}
                            onClick={() =>
                              update({
                                actions: (stepRef.current.actions ?? []).map(
                                  a =>
                                    a.id === action.id
                                      ? {
                                          ...a,
                                          arguments: [
                                            ...(a.arguments ?? []),
                                            {
                                              id: newId('arg'),
                                              name: 'question',
                                              source: 'text' as const,
                                            },
                                          ],
                                        }
                                      : a,
                                ),
                              })
                            }
                          >
                            {t('builder.step.addArgument')}
                          </Button>
                        </div>
                        {(action.arguments ?? []).map((arg, argIndex) => (
                          <div key={arg.id} className={styles.card}>
                            <div className={styles.cardHeader}>
                              <span className={styles.cardTitle}>
                                {t('builder.step.question')}
                              </span>
                              <ButtonIcon
                                variant="tertiary"
                                size="small"
                                icon={<RiDeleteBinLine size={16} />}
                                aria-label={t(
                                  'builder.step.removeArgument',
                                ).replace('{{count}}', String(argIndex + 1))}
                                onClick={() =>
                                  update({
                                    actions: removeActionArgument(
                                      stepRef.current.actions ?? [],
                                      action.id,
                                      arg.id,
                                    ),
                                  })
                                }
                              />
                            </div>
                            <Flex direction="column" gap="3">
                              <TextField
                                label={t('builder.step.question')}
                                value={arg.name}
                                onChange={value =>
                                  update({
                                    actions: mapActionArgument(
                                      stepRef.current.actions ?? [],
                                      action.id,
                                      arg.id,
                                      x => ({ ...x, name: value }),
                                    ),
                                  })
                                }
                                size="small"
                              />
                              <Select
                                label={t('builder.step.howTheyAnswer')}
                                size="small"
                                selectedKey={arg.source}
                                onSelectionChange={key => {
                                  const nextSource =
                                    (key as WorkflowBuilderValueSource) ||
                                    'text';
                                  update({
                                    actions: mapActionArgument(
                                      stepRef.current.actions ?? [],
                                      action.id,
                                      arg.id,
                                      x => ({
                                        ...x,
                                        source: nextSource,
                                        entityKind:
                                          nextSource === 'entity'
                                            ? x.entityKind || 'Component'
                                            : undefined,
                                        literalValue:
                                          nextSource === 'literal'
                                            ? x.literalValue
                                            : undefined,
                                      }),
                                    ),
                                  });
                                }}
                                options={valueSourceOptions}
                              />
                              {arg.source === 'entity' ? (
                                <Select
                                  label={t('builder.step.catalogKind')}
                                  description={t(
                                    'builder.step.catalogKindHelper',
                                  )}
                                  size="small"
                                  selectedKey={arg.entityKind || 'Component'}
                                  onSelectionChange={key => {
                                    if (typeof key !== 'string') {
                                      return;
                                    }
                                    update({
                                      actions: mapActionArgument(
                                        stepRef.current.actions ?? [],
                                        action.id,
                                        arg.id,
                                        x => ({ ...x, entityKind: key }),
                                      ),
                                    });
                                  }}
                                  options={CATALOG_ENTITY_KINDS.map(kind => ({
                                    id: kind,
                                    label: kind,
                                  }))}
                                  data-testid={`builder-action-arg-catalog-kind-${index}-${arg.id}`}
                                />
                              ) : null}
                              {arg.source === 'literal' ? (
                                <TextField
                                  label={t('builder.step.literalValue')}
                                  value={arg.literalValue ?? ''}
                                  onChange={value =>
                                    update({
                                      actions: mapActionArgument(
                                        stepRef.current.actions ?? [],
                                        action.id,
                                        arg.id,
                                        x => ({ ...x, literalValue: value }),
                                      ),
                                    })
                                  }
                                  size="small"
                                />
                              ) : null}
                            </Flex>
                          </div>
                        ))}
                      </Flex>
                    </div>
                  ))}
                </>
              ) : null}
            </Flex>
          </TabPanel>
        ) : null}

        {step.type === 'switch' ? (
          <TabPanel id="conditions">
            <Flex direction="column" p="4" className={styles.fields}>
              <div className={styles.sectionHeader}>
                <span className={styles.plainSectionTitle}>
                  {t('builder.step.conditionsHeading')}
                </span>
                <Button
                  variant="tertiary"
                  size="small"
                  className={quietActionStyles.quietAction}
                  iconStart={<RiAddLine size={16} />}
                  onClick={() =>
                    update({
                      switchConditions: [
                        ...conditions,
                        createDefaultSwitchCondition(),
                      ],
                    })
                  }
                  data-testid="builder-add-condition"
                >
                  {t('builder.step.addCondition')}
                </Button>
              </div>
              <Text variant="body-medium" color="secondary">
                {t('builder.step.conditionsIntro')}
              </Text>
              {conditions.map((condition, index) => (
                <div key={condition.id} className={styles.card}>
                  <div className={styles.cardHeader}>
                    <span className={styles.cardTitle}>
                      {t('builder.step.conditionN').replace(
                        '{{count}}',
                        String(index + 1),
                      )}
                    </span>
                    <ButtonIcon
                      variant="tertiary"
                      size="small"
                      icon={<RiDeleteBinLine size={16} />}
                      aria-label={t('builder.step.removeCondition').replace(
                        '{{count}}',
                        String(index + 1),
                      )}
                      onClick={() =>
                        update({
                          switchConditions: (
                            stepRef.current.switchConditions ?? []
                          ).filter(c => c.id !== condition.id),
                        })
                      }
                    />
                  </div>
                  <div className={styles.fieldStack}>
                    <Select
                      label={t('builder.step.when')}
                      size="small"
                      selectedKey={condition.source}
                      onSelectionChange={key =>
                        update({
                          switchConditions: (
                            stepRef.current.switchConditions ?? []
                          ).map(c =>
                            c.id === condition.id
                              ? {
                                  ...c,
                                  source:
                                    (key as WorkflowBuilderSwitchConditionSource) ||
                                    'custom',
                                }
                              : c,
                          ),
                        })
                      }
                      options={[
                        {
                          id: 'runParameter',
                          label: t('builder.step.whenRunParameter'),
                        },
                        {
                          id: 'custom',
                          label: t('builder.step.whenCustom'),
                        },
                      ]}
                    />
                    <TextField
                      label={t('builder.step.expression')}
                      description={t('builder.step.expressionHelper')}
                      value={condition.expression}
                      onChange={value =>
                        update({
                          switchConditions: (
                            stepRef.current.switchConditions ?? []
                          ).map(c =>
                            c.id === condition.id
                              ? { ...c, expression: value }
                              : c,
                          ),
                        })
                      }
                      size="small"
                      placeholder={t('builder.step.expressionPlaceholder')}
                    />
                    <Select
                      label={t('builder.step.connectedTo')}
                      description={t('builder.step.connectedToHelper')}
                      size="small"
                      selectedKey={condition.transitionStepId ?? ''}
                      onSelectionChange={key =>
                        onStepsChange(
                          setSwitchConditionTarget(
                            steps,
                            step.id,
                            condition.id,
                            key ? String(key) : undefined,
                          ),
                        )
                      }
                      options={connectedToOptions}
                    />
                  </div>
                </div>
              ))}
              <Select
                label={t('builder.step.otherwiseConnectedTo')}
                description={t('builder.step.otherwiseHelper')}
                size="small"
                selectedKey={step.switchDefaultTransitionStepId ?? ''}
                onSelectionChange={key =>
                  onStepsChange(
                    setSwitchDefaultTarget(
                      steps,
                      step.id,
                      key ? String(key) : undefined,
                    ),
                  )
                }
                options={connectedToOptions}
                data-testid="builder-switch-otherwise"
              />
            </Flex>
          </TabPanel>
        ) : null}

        {step.type === 'event' ? (
          <TabPanel id="event">
            <Flex direction="column" gap="6" p="4" className={styles.fields}>
              <span className={styles.sectionTitle}>
                {t('builder.step.waitForEvent')}
              </span>
              <div>
                <TextField
                  label={t('builder.step.eventName')}
                  description={t('builder.step.eventNameHelper')}
                  value={step.eventRefName ?? ''}
                  onChange={value => update({ eventRefName: value })}
                  onBlur={() => setEventNameTouched(true)}
                  size="small"
                  placeholder={t('builder.step.eventNamePlaceholder')}
                  data-testid="builder-event-name"
                  isRequired
                  isInvalid={showEventNameError}
                />
                {showEventNameError ? (
                  <span className={styles.fieldError} role="alert">
                    {t('builder.step.eventNameRequired')}
                  </span>
                ) : null}
                {isEventNameShared ? (
                  <Text
                    as="span"
                    variant="body-small"
                    color="secondary"
                    role="status"
                    data-testid="builder-event-name-shared"
                  >
                    {t('builder.step.eventNameShared')}
                  </Text>
                ) : null}
              </div>
              <TextField
                label={t('builder.step.eventSource')}
                description={t('builder.step.eventSourceHelper')}
                value={step.eventSource ?? ''}
                onChange={value => update({ eventSource: value })}
                size="small"
                placeholder={t('builder.step.eventSourcePlaceholder')}
                data-testid="builder-event-source"
              />
              <TextField
                label={t('builder.step.eventType')}
                description={t('builder.step.eventTypeHelper')}
                value={step.eventType ?? ''}
                onChange={value => update({ eventType: value })}
                size="small"
                placeholder={t('builder.step.eventTypePlaceholder')}
                data-testid="builder-event-type"
              />
              <Select
                label={t('builder.step.function')}
                description={t('builder.step.eventFunctionHelper')}
                size="small"
                selectedKey={step.eventFunctionRefName ?? ''}
                onSelectionChange={key =>
                  update({
                    eventFunctionRefName: key ? String(key) : undefined,
                  })
                }
                options={functionOptions}
                isDisabled={!hasFunctions}
              />
              {!hasFunctions ? noFunctionsHint : null}
            </Flex>
          </TabPanel>
        ) : null}

        {step.type === 'inject' ? (
          <TabPanel id="data">
            <Flex direction="column" p="4" className={styles.fields}>
              {dataFields.length === 0 ? (
                <div className={styles.empty}>
                  {emptyIcon}
                  <Text
                    variant="body-medium"
                    as="h3"
                    className={styles.emptyTitle}
                  >
                    {t('builder.step.dataEmptyTitle')}
                  </Text>
                  <Text
                    variant="body-medium"
                    color="secondary"
                    className={styles.emptyBody}
                  >
                    {t('builder.step.dataEmptyDescription')}
                  </Text>
                  <Button
                    variant="secondary"
                    size="small"
                    className={styles.emptyButton}
                    onClick={() => {
                      const nextFields = [createDefaultDataField('field1')];
                      update({
                        dataFields: nextFields,
                        injectDataJson: toInjectJson(nextFields),
                      });
                    }}
                    data-testid="builder-add-data-field"
                  >
                    {t('builder.step.addField')}
                  </Button>
                </div>
              ) : (
                <>
                  <div className={styles.sectionHeader}>
                    <span className={styles.plainSectionTitle}>
                      {t('builder.step.dataHeading').replace(
                        '{{count}}',
                        String(dataFields.length),
                      )}
                    </span>
                    <Button
                      variant="tertiary"
                      size="small"
                      className={quietActionStyles.quietAction}
                      iconStart={<RiAddLine size={16} />}
                      onClick={() => {
                        const currentFields = stepRef.current.dataFields ?? [];
                        const nextFields = [
                          ...currentFields,
                          createDefaultDataField(
                            `field${currentFields.length + 1}`,
                          ),
                        ];
                        update({
                          dataFields: nextFields,
                          injectDataJson: toInjectJson(nextFields),
                        });
                      }}
                      data-testid="builder-add-data-field"
                    >
                      {t('builder.step.addField')}
                    </Button>
                  </div>
                  {dataFields.map((field, fieldIndex) => (
                    <InjectDataFieldCard
                      key={field.id}
                      field={field}
                      fieldIndex={fieldIndex}
                      questionKeyOptions={questionKeyOptions}
                      injectQuestionKeys={injectQuestionKeys}
                      hasQuestions={hasQuestions}
                      noQuestionsHint={noQuestionsHint}
                      valueSourceOptions={valueSourceOptions}
                      literalValueTouched={touchedLiteralValueIds.has(field.id)}
                      onLiteralValueBlur={() =>
                        setTouchedLiteralValueIds(prev => {
                          const next = new Set(prev);
                          next.add(field.id);
                          return next;
                        })
                      }
                      getCurrentFields={() => stepRef.current.dataFields ?? []}
                      onFieldsChange={nextFields =>
                        update({
                          dataFields: nextFields,
                          injectDataJson: toInjectJson(nextFields),
                        })
                      }
                    />
                  ))}
                </>
              )}
            </Flex>
          </TabPanel>
        ) : null}

        {step.type === 'sleep' ? (
          <TabPanel id="wait">
            <Flex direction="column" p="4" className={styles.fields}>
              <Text variant="body-medium" weight="bold">
                {t('builder.step.sleepIntro')}
              </Text>
              <TextField
                label={t('builder.step.sleepDuration')}
                description={t('builder.step.sleepDurationHelper')}
                value={step.sleepDuration ?? ''}
                onChange={value => update({ sleepDuration: value })}
                size="small"
                placeholder={t('builder.step.sleepDurationPlaceholder')}
                name="builder-sleep-duration"
                data-testid="builder-sleep-duration"
                isRequired
              />
              <Text variant="body-medium">
                {t('builder.step.sleepRuntimeWarning')}
              </Text>
            </Flex>
          </TabPanel>
        ) : null}

        {step.type === 'callback' ? (
          <TabPanel id="callback">
            <Flex direction="column" gap="6" p="4" className={styles.fields}>
              <Text variant="body-medium" weight="bold">
                {t('builder.step.callbackIntro')}
              </Text>
              <Select
                label={t('builder.step.function')}
                description={t('builder.step.callbackFunctionHelper')}
                size="small"
                selectedKey={step.callbackFunctionRefName ?? ''}
                onSelectionChange={key =>
                  update({
                    callbackFunctionRefName: key ? String(key) : undefined,
                  })
                }
                options={functionOptions}
                isDisabled={!hasFunctions}
                data-testid="builder-callback-function"
              />
              {!hasFunctions ? noFunctionsHint : null}
              <TextField
                label={t('builder.step.eventSource')}
                description={t('builder.step.callbackEventSourceHelper')}
                value={step.callbackEventSource ?? ''}
                onChange={value => update({ callbackEventSource: value })}
                size="small"
                placeholder={t('builder.step.eventSourcePlaceholder')}
                data-testid="builder-callback-event-source"
              />
              <TextField
                label={t('builder.step.eventType')}
                description={t('builder.step.callbackEventTypeHelper')}
                value={step.callbackEventType ?? ''}
                onChange={value => update({ callbackEventType: value })}
                size="small"
                placeholder={t('builder.step.eventTypePlaceholder')}
                data-testid="builder-callback-event-type"
              />
              <Text
                variant="body-medium"
                color="secondary"
                data-testid="builder-callback-event-name-hint"
              >
                {t('builder.step.callbackEventNameHint').replace(
                  '{{eventName}}',
                  derivedCallbackEventName(step, steps),
                )}
              </Text>
              <TextField
                label={t('builder.step.callbackEventTimeout')}
                description={t('builder.step.callbackEventTimeoutHelper')}
                value={step.callbackEventTimeout ?? ''}
                onChange={value => update({ callbackEventTimeout: value })}
                size="small"
                placeholder={t('builder.step.callbackEventTimeoutPlaceholder')}
                name="builder-callback-event-timeout"
                data-testid="builder-callback-event-timeout"
              />
            </Flex>
          </TabPanel>
        ) : null}

        {step.type === 'parallel' ? (
          <TabPanel id="branches">
            <Flex direction="column" p="4" className={styles.fields}>
              {branches.length === 0 ? (
                <div className={styles.empty}>
                  {emptyIcon}
                  <Text
                    variant="body-medium"
                    as="h3"
                    className={styles.emptyTitle}
                  >
                    {t('builder.step.branchesEmptyTitle')}
                  </Text>
                  <Text
                    variant="body-medium"
                    color="secondary"
                    className={styles.emptyBody}
                  >
                    {t('builder.step.branchesEmptyDescription')}
                  </Text>
                  <Button
                    variant="secondary"
                    size="small"
                    className={styles.emptyButton}
                    onClick={() =>
                      onStepsChange(
                        addParallelBranchInWorkflow(
                          steps,
                          step.id,
                          branchAutoCreateLabels,
                        ),
                      )
                    }
                    data-testid="builder-add-branch"
                  >
                    {t('builder.step.addBranch')}
                  </Button>
                </div>
              ) : (
                <>
                  <div className={styles.sectionHeader}>
                    <span className={styles.sectionTitle}>
                      {t('builder.step.branchesHeading').replace(
                        '{{count}}',
                        String(branches.length),
                      )}
                    </span>
                    <Button
                      variant="tertiary"
                      size="small"
                      className={quietActionStyles.quietAction}
                      iconStart={<RiAddLine size={16} />}
                      onClick={() =>
                        onStepsChange(
                          addParallelBranchInWorkflow(
                            steps,
                            step.id,
                            branchAutoCreateLabels,
                          ),
                        )
                      }
                      data-testid="builder-add-branch"
                    >
                      {t('builder.step.addBranch')}
                    </Button>
                  </div>
                  <Text variant="body-medium" color="secondary">
                    {t('builder.step.branchesIntro')}
                  </Text>
                  {branches.map((branch, index) => (
                    <div key={branch.id} className={styles.card}>
                      <div className={styles.cardHeader}>
                        <span className={styles.cardTitle}>
                          {t('builder.step.branchN').replace(
                            '{{count}}',
                            String(index + 1),
                          )}
                        </span>
                        <Button
                          variant="tertiary"
                          size="small"
                          iconStart={<RiDeleteBinLine size={16} />}
                          aria-label={t('builder.step.removeBranch').replace(
                            '{{count}}',
                            String(index + 1),
                          )}
                          onClick={() =>
                            update({
                              parallelBranches: (
                                stepRef.current.parallelBranches ?? []
                              ).filter(b => b.id !== branch.id),
                            })
                          }
                          data-testid={`builder-remove-branch-${branch.id}`}
                        >
                          {t('builder.step.remove')}
                        </Button>
                      </div>
                      <Flex direction="column" gap="3">
                        <TextField
                          label={t('builder.step.branchName')}
                          value={branch.name}
                          onChange={value =>
                            update({
                              parallelBranches: (
                                stepRef.current.parallelBranches ?? []
                              ).map(b =>
                                b.id === branch.id ? { ...b, name: value } : b,
                              ),
                            })
                          }
                          size="small"
                        />
                        <Select
                          label={t('builder.step.function')}
                          description={t('builder.step.branchFunctionHelper')}
                          size="small"
                          selectedKey={branch.functionRefName ?? ''}
                          onSelectionChange={key =>
                            update({
                              parallelBranches: (
                                stepRef.current.parallelBranches ?? []
                              ).map(b =>
                                b.id === branch.id
                                  ? {
                                      ...b,
                                      functionRefName: key
                                        ? String(key)
                                        : undefined,
                                    }
                                  : b,
                              ),
                            })
                          }
                          options={branchFunctionOptions}
                          isDisabled={!hasFunctions}
                        />
                        {!hasFunctions ? noFunctionsHint : null}
                        <Select
                          label={t('builder.step.connectedTo')}
                          description={t(
                            'builder.step.branchConnectedToHelper',
                          )}
                          size="small"
                          selectedKey={branch.transitionStepId ?? ''}
                          onSelectionChange={key => {
                            // Per-branch canvas fan-out only. SW 0.8 join next is
                            // Next Step Link on the Parallel step — see helper.
                            // Rewire via steps helper so the previous auto stub
                            // is dropped when nothing else references it.
                            onStepsChange(
                              setParallelBranchTarget(
                                steps,
                                step.id,
                                branch.id,
                                key ? String(key) : undefined,
                              ),
                            );
                          }}
                          options={connectedToOptions}
                        />
                      </Flex>
                    </div>
                  ))}
                  <Select
                    label={t('builder.step.waitUntil')}
                    description={t('builder.step.waitUntilHelper')}
                    size="small"
                    selectedKey={step.parallelCompletionType ?? 'allOf'}
                    onSelectionChange={key =>
                      update({
                        parallelCompletionType:
                          (key as WorkflowBuilderParallelCompletion) || 'allOf',
                      })
                    }
                    options={parallelWaitUntilOptions}
                  />
                  {(step.parallelCompletionType ?? 'allOf') === 'atLeast' ? (
                    <TextField
                      label={t('builder.step.minBranches')}
                      description={t('builder.step.minBranchesHelper')}
                      value={String(step.parallelMinBranches ?? 1)}
                      onChange={value =>
                        update({
                          parallelMinBranches: Math.max(
                            1,
                            Number.parseInt(value, 10) || 1,
                          ),
                        })
                      }
                      size="small"
                    />
                  ) : null}
                </>
              )}
            </Flex>
          </TabPanel>
        ) : null}

        <TabPanel id="errors">
          <Flex direction="column" p="4" className={styles.fields}>
            {errorHandlers.length === 0 ? (
              <div className={styles.empty}>
                {emptyIcon}
                <Text
                  variant="body-medium"
                  as="h3"
                  className={styles.emptyTitle}
                >
                  {t('builder.step.errorsEmptyTitle')}
                </Text>
                <Text
                  variant="body-medium"
                  color="secondary"
                  className={styles.emptyBody}
                >
                  {t('builder.step.errorsEmptyDescription')}
                </Text>
                <Button
                  variant="secondary"
                  size="small"
                  className={styles.emptyButton}
                  onClick={() =>
                    update({ errorHandlers: [createErrorHandler()] })
                  }
                  data-testid="builder-add-error-handler"
                >
                  {t('builder.step.addErrorHandler')}
                </Button>
              </div>
            ) : (
              <>
                <div className={styles.sectionHeader}>
                  <span className={styles.sectionTitle}>
                    {t('builder.step.errorsHeading').replace(
                      '{{count}}',
                      String(errorHandlers.length),
                    )}
                  </span>
                  <Button
                    variant="tertiary"
                    size="small"
                    className={quietActionStyles.quietAction}
                    iconStart={<RiAddLine size={16} />}
                    onClick={() =>
                      update({
                        errorHandlers: [
                          ...(stepRef.current.errorHandlers ?? []),
                          createErrorHandler(),
                        ],
                      })
                    }
                    data-testid="builder-add-error-handler"
                  >
                    {t('builder.step.addErrorHandler')}
                  </Button>
                </div>
                <Text variant="body-medium" color="secondary">
                  {t('builder.step.errorsIntro')}
                </Text>
                {errorHandlers.map((handler, index) => (
                  <div key={handler.id} className={styles.card}>
                    <div className={styles.cardHeader}>
                      <span className={styles.cardTitle}>
                        {t('builder.step.handlerN').replace(
                          '{{count}}',
                          String(index + 1),
                        )}
                      </span>
                      <ButtonIcon
                        variant="tertiary"
                        size="small"
                        icon={<RiDeleteBinLine size={16} />}
                        aria-label={t(
                          'builder.step.removeErrorHandler',
                        ).replace('{{count}}', String(index + 1))}
                        onClick={() =>
                          update({
                            errorHandlers: (
                              stepRef.current.errorHandlers ?? []
                            ).filter(h => h.id !== handler.id),
                          })
                        }
                      />
                    </div>
                    <Flex direction="column" className={styles.fieldStack}>
                      <Select
                        label={t('builder.step.errorType')}
                        size="small"
                        selectedKey={selectedErrorOptionId(
                          handler.errorType,
                          handler.errorName,
                        )}
                        onSelectionChange={key => {
                          if (!key) {
                            return;
                          }
                          const selected = String(key);
                          update({
                            errorHandlers: (
                              stepRef.current.errorHandlers ?? []
                            ).map(h => {
                              if (h.id !== handler.id) {
                                return h;
                              }
                              if (isCustomErrorOption(selected)) {
                                return {
                                  ...h,
                                  errorName:
                                    customErrorNameFromOption(selected),
                                };
                              }
                              return {
                                ...h,
                                errorType:
                                  (selected as WorkflowBuilderHttpErrorCode) ||
                                  '400',
                                // Choosing a code replaces a custom ref.
                                errorName: undefined,
                              };
                            }),
                          });
                        }}
                        options={withCustomErrorOption(
                          httpErrorOptions,
                          handler.errorName,
                        )}
                      />
                      <Select
                        label={t('builder.step.whenThisHappens')}
                        size="small"
                        selectedKey={handler.action}
                        onSelectionChange={key =>
                          update({
                            errorHandlers: (
                              stepRef.current.errorHandlers ?? []
                            ).map(h =>
                              h.id === handler.id
                                ? {
                                    ...h,
                                    action:
                                      (key as WorkflowBuilderErrorAction) ||
                                      'end',
                                  }
                                : h,
                            ),
                          })
                        }
                        options={errorActionOptions}
                      />
                      {handler.action === 'transition' ? (
                        <Select
                          label={t('builder.step.goTo')}
                          size="small"
                          selectedKey={handler.transitionStepId ?? ''}
                          onSelectionChange={key =>
                            update({
                              errorHandlers: (
                                stepRef.current.errorHandlers ?? []
                              ).map(h =>
                                h.id === handler.id
                                  ? {
                                      ...h,
                                      transitionStepId: key
                                        ? String(key)
                                        : undefined,
                                    }
                                  : h,
                              ),
                            })
                          }
                          options={stepLinkOptions}
                        />
                      ) : null}
                    </Flex>
                  </div>
                ))}
              </>
            )}
          </Flex>
        </TabPanel>

        {showNextTab ? (
          <TabPanel id="next">
            <Flex direction="column" gap="6" p="4" className={styles.fields}>
              <Select
                label={t('builder.step.nextStep')}
                description={t('builder.step.nextStepHelper')}
                size="small"
                selectedKey={step.end ? '' : (step.transitionStepId ?? '')}
                onSelectionChange={key => {
                  if (!key) {
                    update({ end: true, transitionStepId: undefined });
                    return;
                  }
                  update({
                    end: false,
                    transitionStepId: String(key),
                  });
                }}
                options={stepLinkOptions}
                data-testid="builder-next-step"
              />
            </Flex>
          </TabPanel>
        ) : null}
      </Tabs>

      {deleteConfirmOpen ? (
        <Dialog
          isOpen
          onOpenChange={isOpen => {
            if (!isOpen) {
              setDeleteConfirmOpen(false);
            }
          }}
          width="min(480px, calc(100vw - 32px))"
          height="auto"
          className={styles.deleteDialog}
          data-testid="builder-delete-step-dialog"
        >
          <DialogHeader className={styles.deleteDialogHeader}>
            {t('builder.step.deleteConfirmTitle')}
          </DialogHeader>
          <DialogBody className={styles.deleteDialogBody}>
            <Text variant="body-medium" color="secondary">
              {t('builder.step.deleteConfirmBody').replace(
                '{{name}}',
                stepDisplayName,
              )}
            </Text>
          </DialogBody>
          <DialogFooter className={styles.deleteDialogFooter}>
            <Flex gap="2" justify="end">
              <Button
                variant="tertiary"
                size="small"
                className={`${styles.deleteDialogBtn} ${styles.deleteDialogBtnCancel}`}
                onClick={() => setDeleteConfirmOpen(false)}
                data-testid="builder-delete-step-cancel"
              >
                {t('builder.step.deleteConfirmCancel')}
              </Button>
              <Button
                variant="primary"
                size="small"
                destructive
                className={`${styles.deleteDialogBtn} ${styles.deleteDialogBtnDanger}`}
                onClick={() => {
                  setDeleteConfirmOpen(false);
                  onDeleteStep(step.id);
                }}
                data-testid="builder-delete-step-confirm"
              >
                {t('builder.step.deleteConfirmDelete')}
              </Button>
            </Flex>
          </DialogFooter>
        </Dialog>
      ) : null}
    </div>
  );
};
