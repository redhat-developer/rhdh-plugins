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

import { useEffect, useState } from 'react';

import {
  Button,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Select,
  TextAreaField,
  TextField,
} from '@backstage/ui';

import { useTranslation } from '../../hooks/useTranslation';
import styles from './AddFunctionDialog.module.css';
import type {
  WorkflowBuilderFunction,
  WorkflowBuilderFunctionType,
} from './types';

/** First unused `functionN` name (skips gaps left by deletions). */
export const nextFunctionName = (existingNames: string[]): string => {
  const used = new Set(existingNames.map(name => name.trim()).filter(Boolean));
  let n = 1;
  while (used.has(`function${n}`)) {
    n += 1;
  }
  return `function${n}`;
};

export type AddFunctionDialogProps = {
  open: boolean;
  /** When set, dialog edits this function (Save). Otherwise creates one (Add). */
  initialFunction?: WorkflowBuilderFunction | null;
  nextName: string;
  /** Names already taken by other functions (exclude the one being edited). */
  existingNames?: string[];
  onSave: (fn: WorkflowBuilderFunction) => void;
  onClose: () => void;
};

/**
 * Add/Edit function modal: name, type (Custom|REST), operation, description.
 */
export const AddFunctionDialog = ({
  open,
  initialFunction,
  nextName,
  existingNames = [],
  onSave,
  onClose,
}: AddFunctionDialogProps) => {
  const { t } = useTranslation();
  const isEdit = Boolean(initialFunction);
  const [name, setName] = useState(nextName);
  const [fnType, setFnType] = useState<WorkflowBuilderFunctionType>('custom');
  const [operation, setOperation] = useState('');
  const [description, setDescription] = useState('');
  const [showOperationError, setShowOperationError] = useState(false);
  const [showNameError, setShowNameError] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    setShowOperationError(false);
    setShowNameError(false);
    if (initialFunction) {
      setName(initialFunction.name);
      setFnType(initialFunction.type === 'rest' ? 'rest' : 'custom');
      setOperation(initialFunction.operation);
      setDescription(initialFunction.description);
      return;
    }
    setName(nextName);
    setFnType('custom');
    setOperation('');
    setDescription('');
  }, [initialFunction, nextName, open]);

  if (!open) {
    return null;
  }

  const operationValue = operation.trim();
  const canSave = operationValue.length > 0;
  const takenNames = new Set(
    existingNames.map(existing => existing.trim()).filter(Boolean),
  );

  const handleSave = () => {
    if (!canSave) {
      setShowOperationError(true);
      return;
    }
    const resolvedName = name.trim() || nextName;
    if (takenNames.has(resolvedName)) {
      setShowNameError(true);
      return;
    }
    onSave({
      id: initialFunction?.id ?? `fn-${window.crypto.randomUUID()}`,
      name: resolvedName,
      type: fnType,
      operation: operationValue,
      description: description.trim(),
    });
    onClose();
  };

  return (
    <Dialog
      isOpen
      onOpenChange={isOpen => {
        if (!isOpen) {
          onClose();
        }
      }}
      width="min(640px, calc(100vw - 32px))"
      height="auto"
      className={styles.dialog}
      data-testid="add-function-dialog"
    >
      <DialogHeader className={styles.dialogHeader}>
        {isEdit
          ? t('builder.functions.editTitle')
          : t('builder.functions.addTitle')}
      </DialogHeader>
      <DialogBody>
        <div className={styles.body}>
          <TextField
            label={t('builder.functions.name')}
            description={
              showNameError
                ? t('builder.functions.nameDuplicate')
                : t('builder.functions.nameHelper')
            }
            value={name}
            onChange={value => {
              setName(value);
              if (showNameError) {
                setShowNameError(false);
              }
            }}
            size="small"
            data-testid="builder-function-name"
          />
          <Select
            label={t('builder.functions.type')}
            size="small"
            selectedKey={fnType}
            onSelectionChange={key => {
              if (key === 'rest' || key === 'custom') {
                setFnType(key);
              }
            }}
            options={[
              { id: 'custom', label: t('builder.functions.typeCustom') },
              { id: 'rest', label: t('builder.functions.typeRest') },
            ]}
            data-testid="builder-function-type"
          />
          <TextField
            label={t('builder.functions.operation')}
            description={
              showOperationError
                ? t('builder.functions.operationRequired')
                : t('builder.functions.operationHelper')
            }
            value={operation}
            onChange={value => {
              setOperation(value);
              if (value.trim()) {
                setShowOperationError(false);
              }
            }}
            size="small"
            placeholder={t('builder.functions.operationPlaceholder')}
            data-testid="builder-function-operation"
          />
          <TextAreaField
            label={t('builder.functions.description')}
            value={description}
            onChange={setDescription}
            size="small"
            rows={4}
            data-testid="builder-function-description"
          />
        </div>
      </DialogBody>
      <DialogFooter className={styles.dialogFooter}>
        <div className={styles.footer}>
          <Button
            variant="tertiary"
            size="small"
            className={`${styles.dialogBtn} ${styles.dialogBtnCancel}`}
            onClick={onClose}
          >
            {t('builder.functions.cancel')}
          </Button>
          <Button
            variant="primary"
            size="small"
            className={`${styles.dialogBtn} ${styles.dialogBtnPrimary}`}
            onClick={handleSave}
            isDisabled={!canSave}
            data-testid="builder-function-save"
          >
            {isEdit
              ? t('builder.functions.save')
              : t('builder.functions.addConfirm')}
          </Button>
        </div>
      </DialogFooter>
    </Dialog>
  );
};
