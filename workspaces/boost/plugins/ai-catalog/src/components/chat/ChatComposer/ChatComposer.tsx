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

import { ChatbotDisplayMode } from '@patternfly/chatbot/dist/dynamic/Chatbot';
import ChatbotFooter, {
  ChatbotFootnote,
} from '@patternfly/chatbot/dist/dynamic/ChatbotFooter';
import MessageBar from '@patternfly/chatbot/dist/dynamic/MessageBar';
import { Alert, Button } from '@patternfly/react-core';
import { RiInformationLine } from '@remixicon/react';

import type { ChatAgents } from '../../../hooks/useChatAgents';
import { useTranslation } from '../../../hooks/useTranslation';
import { ChatAgentSelector } from './ChatAgentSelector';
import styles from './ChatComposer.module.css';

type ChatComposerProps = {
  selection: ChatAgents;
  agentLocked: boolean;
  prompt: string;
  canSend: boolean;
  onChange: (prompt: string) => void;
  onSend: () => Promise<void>;
};

export function ChatComposer({
  selection,
  agentLocked,
  prompt,
  canSend,
  onChange,
  onSend,
}: ChatComposerProps) {
  const { t } = useTranslation();
  const { agents, selected, select, missing, loading, error, retry } =
    selection;

  return (
    <ChatbotFooter className={styles.composer} isPrimary>
      {error && (
        <Alert isInline variant="danger" title={t('chat.agentLoadError')}>
          <Button variant="link" isInline onClick={retry}>
            {t('catalog.error.retry')}
          </Button>
        </Alert>
      )}
      {!loading && !error && !missing && agents.length === 0 && (
        <p className={styles.agentStatus} role="status">
          {t('chat.noAgents')}
        </p>
      )}
      {missing && (
        <p className={styles.agentStatus} role="status">
          {t('chat.agentUnavailable')}
        </p>
      )}
      {selected && !selected.inference && (
        <p className={styles.agentStatus} role="status">
          {t('chat.noModel')}
        </p>
      )}
      <MessageBar
        className={styles.messageBar}
        displayMode={ChatbotDisplayMode.embedded}
        value={prompt}
        onChange={(_, value) => onChange(String(value))}
        onSendMessage={() => void onSend()}
        placeholder={
          selected
            ? t('chat.agentPlaceholder', { title: selected.title })
            : t('chat.selectPlaceholder')
        }
        aria-label={t('chat.messagePlaceholder')}
        maxLength={32768}
        hasAttachButton={false}
        alwayShowSendButton
        isPrimary
        isSendButtonDisabled={!canSend}
        buttonProps={{
          send: {
            props: { 'aria-label': t('chat.send') },
            tooltipContent: t('chat.send'),
          },
        }}
        additionalActions={
          <ChatAgentSelector
            agents={agents}
            selected={selected}
            disabled={loading || agentLocked}
            onSelect={select}
          />
        }
      />
      <div className={styles.footnote}>
        <RiInformationLine aria-hidden size={14} />
        <ChatbotFootnote label={t('chat.accuracyFootnote')} />
      </div>
    </ChatbotFooter>
  );
}
