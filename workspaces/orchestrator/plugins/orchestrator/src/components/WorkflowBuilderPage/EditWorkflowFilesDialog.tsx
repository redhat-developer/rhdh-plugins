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

import { RiCodeLine, RiDownloadLine, RiFileCopyLine } from '@remixicon/react';

import { useTranslation } from '../../hooks/useTranslation';
import inlineAlertStyles from './builderInlineAlert.module.css';
import styles from './EditWorkflowFilesDialog.module.css';
import { getBuilderFileName } from './starterFiles';
import type { WorkflowBuilderFiles } from './types';

const COPIED_TOOLTIP_MS = 5000;

type FileTabKey = keyof WorkflowBuilderFiles;

const FILE_TABS: FileTabKey[] = [
  'workflowYaml',
  'templateYaml',
  'inputSchemaJson',
  'outputSchemaJson',
];

export type EditWorkflowFilesDialogProps = {
  open: boolean;
  files: WorkflowBuilderFiles;
  workflowId: string;
  onClose: () => void;
};

/**
 * Story 1: view starter files. Copy / Download work for the active file.
 * Download ZIP + Apply changes are shown disabled (wired in later stories).
 */
export const EditWorkflowFilesDialog = ({
  open,
  files,
  workflowId,
  onClose,
}: EditWorkflowFilesDialogProps) => {
  const { t } = useTranslation();
  const [activeFile, setActiveFile] = useState<FileTabKey>('workflowYaml');
  const [draftContent, setDraftContent] = useState('');
  const [copied, setCopied] = useState(false);
  const [copyTooltipOpen, setCopyTooltipOpen] = useState(false);
  const copiedResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
  const sourceContent = files[activeFile];
  const fileAlert = useMemo(() => {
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
    return {
      status: 'warning' as const,
      title: t('builder.files.starterWarning'),
      description: undefined as string | undefined,
      testId: 'builder-files-starter-warning',
      className: inlineAlertStyles.inlineAlert,
    };
  }, [activeFile, t]);

  useEffect(() => {
    setDraftContent(sourceContent);
  }, [sourceContent, activeFile]);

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
              {FILE_TABS.map(key => (
                <ListRow
                  key={key}
                  id={key}
                  description={getBuilderFileName(key, workflowId)}
                  data-testid={`builder-file-tab-${key}`}
                >
                  {fileLabels[key]}
                </ListRow>
              ))}
            </List>
          </div>

          <div className={styles.previewColumn}>
            <Alert
              status={fileAlert.status}
              icon
              title={fileAlert.title}
              description={fileAlert.description}
              className={fileAlert.className}
              data-testid={fileAlert.testId}
            />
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
                onChange={event => setDraftContent(event.target.value)}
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
              isDisabled
              iconStart={<RiCodeLine size={16} />}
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
