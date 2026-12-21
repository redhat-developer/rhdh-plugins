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
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from '@patternfly/react-core';

import type { RequestStatus } from '../../../hooks/useChatHistory';
import { useTranslation } from '../../../hooks/useTranslation';

type DeleteConversationDialogProps = {
  title: string;
  status: RequestStatus;
  container?: HTMLElement;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
};

export function DeleteConversationDialog({
  title,
  status,
  container,
  onCancel,
  onConfirm,
}: DeleteConversationDialogProps) {
  const { t } = useTranslation();
  const loading = status === 'loading';
  return (
    <Modal
      variant="small"
      isOpen
      appendTo={container}
      aria-label={t('chat.deleteTitle')}
      onClose={loading ? undefined : onCancel}
    >
      <ModalHeader title={t('chat.deleteTitle')} />
      <ModalBody>
        {t('chat.deletePrompt', { title })}
        {status === 'error' && (
          <Alert isInline variant="danger" title={t('chat.deleteError')} />
        )}
      </ModalBody>
      <ModalFooter>
        <Button variant="danger" isDisabled={loading} onClick={onConfirm}>
          {t('chat.delete')}
        </Button>
        <Button variant="link" isDisabled={loading} onClick={onCancel}>
          {t('chat.cancel')}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
