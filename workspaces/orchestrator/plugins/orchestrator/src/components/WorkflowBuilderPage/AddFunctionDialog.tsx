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

export type AddFunctionDialogProps = {
  open: boolean;
  /** When set, dialog edits this function (Save). Otherwise creates one (Add). */
  initialFunction?: WorkflowBuilderFunction | null;
  nextName: string;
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

  useEffect(() => {
    if (!open) {
      return;
    }
    setShowOperationError(false);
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

  const handleSave = () => {
    if (!canSave) {
      setShowOperationError(true);
      return;
    }
    onSave({
      id: initialFunction?.id ?? `fn-${window.crypto.randomUUID()}`,
      name: name.trim() || nextName,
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
      data-testid="add-function-dialog"
    >
      <DialogHeader>
        {isEdit
          ? t('builder.functions.editTitle')
          : t('builder.functions.addTitle')}
      </DialogHeader>
      <DialogBody>
        <div className={styles.body}>
          <TextField
            label={t('builder.functions.name')}
            description={t('builder.functions.nameHelper')}
            value={name}
            onChange={setName}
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
      <DialogFooter>
        <div className={styles.footer}>
          <Button variant="tertiary" size="small" onClick={onClose}>
            {t('builder.functions.cancel')}
          </Button>
          <Button
            variant="primary"
            size="small"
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
