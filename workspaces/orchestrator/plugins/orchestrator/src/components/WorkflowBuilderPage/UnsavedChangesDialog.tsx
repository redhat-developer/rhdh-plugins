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
  Alert,
  Button,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Text,
} from '@backstage/ui';

import { useTranslation } from '../../hooks/useTranslation';
import inlineAlertStyles from './builderInlineAlert.module.css';
import styles from './UnsavedChangesDialog.module.css';

export type UnsavedChangesDialogProps = {
  open: boolean;
  onCancel: () => void;
  onConfirmDiscard: () => void;
};

/** Close confirmation when the builder session is dirty. */
export const UnsavedChangesDialog = ({
  open,
  onCancel,
  onConfirmDiscard,
}: UnsavedChangesDialogProps) => {
  const { t } = useTranslation();

  if (!open) {
    return null;
  }

  return (
    <Dialog
      isOpen
      onOpenChange={isOpen => {
        if (!isOpen) {
          onCancel();
        }
      }}
      width="min(640px, calc(100vw - 32px))"
      height="auto"
      className={styles.dialog}
      data-testid="unsaved-changes-dialog"
    >
      <DialogHeader className={styles.dialogHeader}>
        {t('builder.unsavedChanges.title')}
      </DialogHeader>
      <DialogBody className={styles.dialogBody}>
        <Alert
          status="warning"
          icon
          title={t('builder.unsavedChanges.warning')}
          className={`${inlineAlertStyles.inlineAlert} ${styles.warningAlert}`}
        />
        <Text
          variant="body-medium"
          weight="regular"
          color="secondary"
          className={styles.confirmText}
        >
          {t('builder.unsavedChanges.confirm')}
        </Text>
      </DialogBody>
      <DialogFooter className={styles.dialogFooter}>
        <div className={styles.footer}>
          <Button
            variant="secondary"
            size="small"
            className={`${styles.dialogBtn} ${styles.dialogBtnSecondary}`}
            isDisabled
            data-testid="unsaved-changes-export-zip"
          >
            {t('builder.unsavedChanges.exportZip')}
          </Button>
          <div className={styles.footerActions}>
            <Button
              variant="secondary"
              size="small"
              className={`${styles.dialogBtn} ${styles.dialogBtnSecondary}`}
              onClick={onCancel}
              data-testid="unsaved-changes-cancel"
            >
              {t('builder.unsavedChanges.keepEditing')}
            </Button>
            <Button
              variant="primary"
              size="small"
              className={`${styles.dialogBtn} ${styles.dialogBtnPrimary}`}
              onClick={onConfirmDiscard}
              data-testid="unsaved-changes-discard"
            >
              {t('builder.unsavedChanges.discard')}
            </Button>
          </div>
        </div>
      </DialogFooter>
    </Dialog>
  );
};
