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

import { useState } from 'react';
import Message from '@patternfly/chatbot/dist/dynamic/Message';

import { useTranslation } from '../../../hooks/useTranslation';

type ChatMessageProps = {
  sender: 'user' | 'bot';
  content: string;
  name?: string;
  timestamp?: string;
  running?: boolean;
};

export function ChatMessage({
  sender,
  content,
  name,
  timestamp,
  running,
}: ChatMessageProps) {
  const { t } = useTranslation();
  const [copyFailed, setCopyFailed] = useState(false);
  const isUser = sender === 'user';
  const copyFeedback = copyFailed ? t('chat.copyError') : t('chat.copied');

  async function copyAnswer() {
    try {
      await navigator.clipboard.writeText(content);
      setCopyFailed(false);
    } catch {
      setCopyFailed(true);
    }
  }

  return (
    <Message
      role={sender}
      alignment={isUser ? 'end' : 'start'}
      isAvatarHidden={isUser}
      isMarkdownDisabled={isUser}
      name={name}
      content={content}
      timestamp={timestamp}
      isMetadataVisible={Boolean(name || timestamp)}
      isLoading={running && !content}
      reactMarkdownProps={{ disallowedElements: ['img'], skipHtml: true }}
      actions={
        isUser || running || !content
          ? undefined
          : {
              copy: {
                ariaLabel: t('chat.copy'),
                tooltipContent: t('chat.copy'),
                clickedAriaLabel: copyFeedback,
                clickedTooltipContent: copyFeedback,
                onClick: copyAnswer,
              },
            }
      }
    />
  );
}
