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

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  Alert,
  Button,
  ButtonIcon,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  List,
  ListRow,
  Tooltip,
  TooltipTrigger,
} from '@backstage/ui';

import {
  RiCodeLine,
  RiDownloadLine,
  RiErrorWarningLine,
  RiFileCopyLine,
} from '@remixicon/react';

import { useTranslation } from '../../hooks/useTranslation';
import {
  applyEditedWorkflowFiles,
  collectFileAuthoringWarnings,
  validateEditedWorkflowFiles,
  type AppliedBuilderSession,
  type FileValidationError,
} from './applyEditedWorkflowFiles';
import inlineAlertStyles from './builderInlineAlert.module.css';
import styles from './EditWorkflowFilesDialog.module.css';
import { getBuilderFileName } from './starterFiles';
import type { WorkflowBuilderFiles } from './types';

const COPIED_TOOLTIP_MS = 5000;
/** Wait for typing to settle before re-parsing/validating the drafts. */
const VALIDATION_DEBOUNCE_MS = 300;

type FileTabKey = keyof WorkflowBuilderFiles;

const FILE_TABS: FileTabKey[] = [
  'workflowYaml',
  'templateYaml',
  'inputSchemaJson',
  'outputSchemaJson',
];

const cloneFiles = (files: WorkflowBuilderFiles): WorkflowBuilderFiles => ({
  workflowYaml: files.workflowYaml,
  templateYaml: files.templateYaml,
  inputSchemaJson: files.inputSchemaJson,
  outputSchemaJson: files.outputSchemaJson,
});

const filesEqual = (
  a: WorkflowBuilderFiles,
  b: WorkflowBuilderFiles,
): boolean =>
  a.workflowYaml === b.workflowYaml &&
  a.templateYaml === b.templateYaml &&
  a.inputSchemaJson === b.inputSchemaJson &&
  a.outputSchemaJson === b.outputSchemaJson;

/** Translate a validation message and fill in its `{{placeholder}}` tokens. */
const translateValidationError = (
  t: ReturnType<typeof useTranslation>['t'],
  error: FileValidationError,
): string => {
  let text: string = t(error.messageKey);
  for (const [name, value] of Object.entries(error.messageParams ?? {})) {
    text = text.split(`{{${name}}}`).join(value);
  }
  return text;
};

export type EditWorkflowFilesDialogProps = {
  open: boolean;
  files: WorkflowBuilderFiles;
  workflowId: string;
  onClose: () => void;
  /**
   * Apply validated drafts to the live session. Parent should set `files` to
   * the returned drafts (exact text, comments preserved) and update session
   * state — without calling rebuildFiles.
   */
  onApply: (
    nextFiles: WorkflowBuilderFiles,
    session: AppliedBuilderSession,
  ) => void;
};

/**
 * Edit all four builder files, validate, and Apply into the open session.
 * Download ZIP stays disabled (later story).
 */
export const EditWorkflowFilesDialog = ({
  open,
  files,
  workflowId,
  onClose,
  onApply,
}: EditWorkflowFilesDialogProps) => {
  const { t } = useTranslation();
  const [activeFile, setActiveFile] = useState<FileTabKey>('workflowYaml');
  const [drafts, setDrafts] = useState<WorkflowBuilderFiles>(() =>
    cloneFiles(files),
  );
  const [copied, setCopied] = useState(false);
  const [copyTooltipOpen, setCopyTooltipOpen] = useState(false);
  const copiedResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const baselineRef = useRef<WorkflowBuilderFiles>(cloneFiles(files));

  const fileLabels = useMemo(
    () => ({
      workflowYaml: t('builder.files.workflow'),
      templateYaml: t('builder.files.template'),
      inputSchemaJson: t('builder.files.inputSchema'),
      outputSchemaJson: t('builder.files.outputSchema'),
    }),
    [t],
  );

  const activeFileName = getBuilderFileName(activeFile, workflowId);
  const draftContent = drafts[activeFile];
  const isDirty = !filesEqual(drafts, baselineRef.current);

  // Validate drafts after typing settles — parsing four files per keystroke is
  // unnecessary. Apply re-validates synchronously, so a click can never apply
  // stale invalid text.
  const [validationDrafts, setValidationDrafts] =
    useState<WorkflowBuilderFiles>(() => cloneFiles(files));
  useEffect(() => {
    const timer = setTimeout(
      () => setValidationDrafts(drafts),
      VALIDATION_DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [drafts]);

  /** Debounced validation — Apply is disabled while any draft is invalid. */
  const validationErrors = useMemo(
    () => validateEditedWorkflowFiles(validationDrafts),
    [validationDrafts],
  );
  const canApply = isDirty && validationErrors.length === 0;

  const authoringWarnings = useMemo(
    () => collectFileAuthoringWarnings(validationDrafts),
    [validationDrafts],
  );

  const authoringWarningByFile = useMemo(() => {
    const map = new Map(
      authoringWarnings.map(warning => [warning.file, warning] as const),
    );
    return map;
  }, [authoringWarnings]);

  const filesWithValidationErrors = useMemo(() => {
    const set = new Set(validationErrors.map(error => error.file));
    return set;
  }, [validationErrors]);

  const activeFileErrors = useMemo(
    () => validationErrors.filter(error => error.file === activeFile),
    [validationErrors, activeFile],
  );

  const validationErrorTitle = useMemo(() => {
    const count = String(activeFileErrors.length);
    const key =
      activeFileErrors.length === 1
        ? 'builder.files.validationErrorTitle'
        : 'builder.files.validationErrorTitlePlural';
    return t(key).replace('{{count}}', count);
  }, [activeFileErrors.length, t]);

  // Always show for schema tabs — validation / ready banners stack below.
  const schemaInfoAlert = useMemo(() => {
    if (activeFile === 'inputSchemaJson') {
      return {
        status: 'info' as const,
        title: t('builder.files.inputSchemaAlertTitle'),
        description: t('builder.files.inputSchemaAlertDescription'),
        testId: 'builder-files-input-schema-alert',
        className: styles.schemaFileAlert,
      };
    }
    if (activeFile === 'outputSchemaJson') {
      return {
        status: 'info' as const,
        title: t('builder.files.outputSchemaAlertTitle'),
        description: t('builder.files.outputSchemaAlertDescription'),
        testId: 'builder-files-output-schema-alert',
        className: styles.schemaFileAlert,
      };
    }
    return null;
  }, [activeFile, t]);

  /**
   * Status banner only when the active file has content.
   * Empty drafts (esp. optional output schema) get no “ready” success strip.
   */
  const readyAlert = useMemo(() => {
    if (activeFileErrors.length > 0) {
      return null;
    }
    if (!draftContent.trim()) {
      return null;
    }
    const authoring = authoringWarningByFile.get(activeFile);
    if (authoring) {
      return {
        status: 'danger' as const,
        title: t('builder.files.notReadyTitle'),
        description: t(authoring.messageKey),
        testId: 'builder-files-not-ready-alert',
        className: inlineAlertStyles.inlineAlert,
      };
    }
    const readyTitleKey = {
      workflowYaml: 'builder.files.readyWorkflow',
      templateYaml: 'builder.files.readyTemplate',
      inputSchemaJson: 'builder.files.readyInputSchema',
      outputSchemaJson: 'builder.files.readyOutputSchema',
    }[activeFile] as
      | 'builder.files.readyWorkflow'
      | 'builder.files.readyTemplate'
      | 'builder.files.readyInputSchema'
      | 'builder.files.readyOutputSchema';
    return {
      status: 'success' as const,
      title: t(readyTitleKey),
      description: undefined as string | undefined,
      testId: 'builder-files-ready-alert',
      className: inlineAlertStyles.inlineAlert,
    };
  }, [
    activeFile,
    activeFileErrors.length,
    authoringWarningByFile,
    draftContent,
    t,
  ]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const next = cloneFiles(files);
    baselineRef.current = next;
    setDrafts(next);
    setValidationDrafts(next);
    setActiveFile('workflowYaml');
  }, [open, files]);

  const clearCopiedTimer = useCallback(() => {
    if (copiedResetRef.current) {
      clearTimeout(copiedResetRef.current);
      copiedResetRef.current = null;
    }
  }, []);

  useEffect(() => clearCopiedTimer, [clearCopiedTimer]);

  useEffect(() => {
    setCopied(false);
    setCopyTooltipOpen(false);
    clearCopiedTimer();
  }, [activeFile, clearCopiedTimer]);

  const handleCopy = useCallback(async () => {
    try {
      await window.navigator.clipboard.writeText(draftContent);
    } catch {
      return;
    }
    setCopied(true);
    setCopyTooltipOpen(true);
    clearCopiedTimer();
    copiedResetRef.current = setTimeout(() => {
      setCopied(false);
      setCopyTooltipOpen(false);
      copiedResetRef.current = null;
    }, COPIED_TOOLTIP_MS);
  }, [draftContent, clearCopiedTimer]);

  const handleCopyTooltipOpenChange = useCallback(
    (isTooltipOpen: boolean) => {
      if (copied) {
        setCopyTooltipOpen(true);
        return;
      }
      setCopyTooltipOpen(isTooltipOpen);
    },
    [copied],
  );

  const handleDownload = useCallback(() => {
    const blob = new Blob([draftContent], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = activeFileName;
    anchor.click();
    URL.revokeObjectURL(url);
  }, [draftContent, activeFileName]);

  const handleApply = useCallback(() => {
    if (!canApply) {
      return;
    }
    const result = applyEditedWorkflowFiles(drafts);
    if (!result.ok) {
      const firstErrorFile = result.errors[0]?.file;
      if (firstErrorFile) {
        setActiveFile(firstErrorFile);
      }
      return;
    }
    onApply(result.files, result.session);
  }, [canApply, drafts, onApply]);

  if (!open) {
    return null;
  }

  return (
    <Dialog
      isOpen
      onOpenChange={isOpen => {
        if (!isOpen) {
          onClose();
        }
      }}
      width="min(800px, calc(100vw - 32px))"
      className={styles.dialog}
      data-testid="builder-edit-files-dialog"
    >
      <DialogHeader className={styles.dialogHeader}>
        {t('builder.files.dialogTitle')}
      </DialogHeader>
      <DialogBody className={styles.dialogBody}>
        <div className={styles.body}>
          <div className={styles.fileList}>
            <List
              aria-label={t('builder.files.dialogTitle')}
              selectionMode="single"
              selectedKeys={[activeFile]}
              onSelectionChange={keys => {
                const selected = [...keys][0];
                if (typeof selected === 'string') {
                  setActiveFile(selected as FileTabKey);
                }
              }}
            >
              {FILE_TABS.map(key => {
                const showNotReadyIcon =
                  authoringWarningByFile.has(key) ||
                  filesWithValidationErrors.has(key);
                return (
                  <ListRow
                    key={key}
                    id={key}
                    description={getBuilderFileName(key, workflowId)}
                    data-testid={`builder-file-tab-${key}`}
                  >
                    <span className={styles.fileTabLabel}>
                      {showNotReadyIcon ? (
                        <RiErrorWarningLine
                          size={16}
                          className={styles.fileTabNotReadyIcon}
                          aria-label={t('builder.files.notReadyAriaLabel')}
                          data-testid={`builder-file-tab-not-ready-${key}`}
                        />
                      ) : null}
                      {fileLabels[key]}
                    </span>
                  </ListRow>
                );
              })}
            </List>
          </div>

          <div className={styles.previewColumn}>
            {schemaInfoAlert ? (
              <Alert
                status={schemaInfoAlert.status}
                icon
                title={schemaInfoAlert.title}
                description={schemaInfoAlert.description}
                className={schemaInfoAlert.className}
                data-testid={schemaInfoAlert.testId}
              />
            ) : null}
            {readyAlert ? (
              <Alert
                status={readyAlert.status}
                icon
                title={readyAlert.title}
                description={readyAlert.description}
                className={readyAlert.className}
                data-testid={readyAlert.testId}
              />
            ) : null}
            {activeFileErrors.length > 0 ? (
              <Alert
                status="danger"
                icon
                title={validationErrorTitle}
                description={
                  <div>
                    {activeFileErrors.map(error => (
                      <div
                        key={`${error.messageKey}:${JSON.stringify(
                          error.messageParams ?? {},
                        )}`}
                      >
                        {translateValidationError(t, error)}
                      </div>
                    ))}
                  </div>
                }
                className={inlineAlertStyles.inlineAlert}
                data-testid="builder-files-validation-errors"
              />
            ) : null}
            <div className={styles.previewBox}>
              <div className={styles.previewToolbar}>
                <div className={styles.previewActions}>
                  <TooltipTrigger
                    delay={0}
                    isOpen={copyTooltipOpen}
                    onOpenChange={handleCopyTooltipOpenChange}
                  >
                    <ButtonIcon
                      variant="tertiary"
                      size="small"
                      className={styles.previewActionIcon}
                      icon={<RiFileCopyLine size={16} />}
                      aria-label={
                        copied
                          ? t('builder.files.copied')
                          : t('builder.files.copy')
                      }
                      onClick={handleCopy}
                      data-testid="builder-files-copy"
                    />
                    <Tooltip>
                      {copied
                        ? t('builder.files.copied')
                        : t('builder.files.copy')}
                    </Tooltip>
                  </TooltipTrigger>
                  <TooltipTrigger>
                    <ButtonIcon
                      variant="tertiary"
                      size="small"
                      className={styles.previewActionIcon}
                      icon={<RiDownloadLine size={16} />}
                      aria-label={t('builder.files.download')}
                      onClick={handleDownload}
                      data-testid="builder-files-download"
                    />
                    <Tooltip>{t('builder.files.download')}</Tooltip>
                  </TooltipTrigger>
                </div>
              </div>
              <textarea
                className={styles.previewContent}
                data-testid="builder-file-content"
                aria-label={t('builder.files.editFileAriaLabel').replace(
                  '{{fileName}}',
                  activeFileName,
                )}
                rows={18}
                value={draftContent}
                onChange={event => {
                  const value = event.target.value;
                  setDrafts(current => ({ ...current, [activeFile]: value }));
                }}
                spellCheck={false}
              />
            </div>
          </div>
        </div>
      </DialogBody>
      <DialogFooter className={styles.dialogFooter}>
        <div className={styles.footer}>
          <Button
            variant="secondary"
            size="small"
            className={`${styles.dialogBtn} ${styles.dialogBtnSecondary}`}
            isDisabled
            data-testid="builder-files-download-zip"
          >
            {t('builder.files.downloadZip')}
          </Button>
          <div className={styles.footerActions}>
            <Button
              variant="secondary"
              size="small"
              className={`${styles.dialogBtn} ${styles.dialogBtnSecondary}`}
              onClick={onClose}
              data-testid="builder-files-close"
            >
              {t('common.close')}
            </Button>
            <Button
              variant="primary"
              size="small"
              className={`${styles.dialogBtn} ${styles.dialogBtnPrimary}`}
              isDisabled={!canApply}
              iconStart={<RiCodeLine size={16} />}
              onClick={handleApply}
              data-testid="builder-files-apply"
            >
              {t('builder.files.applyChanges')}
            </Button>
          </div>
        </div>
      </DialogFooter>
    </Dialog>
  );
};
