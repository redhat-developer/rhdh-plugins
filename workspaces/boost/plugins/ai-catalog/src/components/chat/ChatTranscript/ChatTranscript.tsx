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

import { memo, useLayoutEffect, useRef } from 'react';
import ChatbotWelcomePrompt from '@patternfly/chatbot/dist/dynamic/ChatbotWelcomePrompt';
import MessageBox, {
  type MessageBoxHandle,
} from '@patternfly/chatbot/dist/dynamic/MessageBox';
import { Alert, Spinner } from '@patternfly/react-core';

import type { ChatAgent } from '../../../hooks/useChatAgents';
import type {
  RequestStatus,
  SavedConversation,
} from '../../../hooks/useChatHistory';
import type { ChatTurnData } from '../../../hooks/useChatRun';
import { useTranslation } from '../../../hooks/useTranslation';
import { ChatMessage } from './ChatMessage';
import { ChatTurn } from './ChatTurn';
import styles from './ChatTranscript.module.css';

type ChatTranscriptProps = {
  agent?: ChatAgent;
  turns: ChatTurnData[];
  saved?: SavedConversation;
  openStatus: RequestStatus;
};

function SavedMessages({ conversation }: { conversation: SavedConversation }) {
  const { t } = useTranslation();
  return (
    <>
      <h2 className={styles.conversationTitle}>
        {conversation.summary.title || t('chat.untitled')}
      </h2>
      {!conversation.messages.length && <p>{t('chat.emptyConversation')}</p>}
      {conversation.messages.map(message => (
        <ChatMessage
          key={message.id}
          sender={message.role}
          content={message.content}
          timestamp={message.timestamp?.toLocaleString()}
        />
      ))}
    </>
  );
}

// Typing in the composer shouldn't re-render the Markdown in earlier turns.
export const ChatTranscript = memo(function Transcript({
  agent,
  turns,
  saved,
  openStatus,
}: ChatTranscriptProps) {
  const { t } = useTranslation();
  const transcript = useRef<MessageBoxHandle>(null);
  const welcome = !saved && !turns.length;

  // PatternFly observes box resizing. A growing answer changes the content height only.
  useLayoutEffect(() => {
    const box = transcript.current;
    if (!saved && turns.length && box?.isSmartScrollActive()) {
      box.scrollTop = box.scrollHeight;
    }
  }, [saved, turns]);

  return (
    <div className={styles.messageViewport}>
      <MessageBox
        key={saved?.summary.id ?? 'draft'}
        ref={transcript}
        ariaLabel={t('chat.transcript')}
        className={styles.transcript}
        position={welcome ? 'bottom' : 'top'}
        enableSmartScroll={!saved}
      >
        {openStatus === 'error' && (
          <Alert isInline variant="danger" title={t('chat.openError')} />
        )}
        {openStatus === 'loading' && (
          <Spinner aria-label={t('chat.loading')} size="sm" />
        )}
        {saved ? (
          <SavedMessages conversation={saved} />
        ) : (
          <>
            <Alert
              className={styles.aiNotice}
              title={t('chat.aiNoticeTitle')}
              variant="info"
              isInline
            >
              {t('chat.aiNotice')}
            </Alert>
            {welcome && (
              <ChatbotWelcomePrompt
                className={styles.welcome}
                title={
                  agent
                    ? t('chat.welcomeAgent', { title: agent.title })
                    : t('chat.welcomeTitle')
                }
                description={
                  agent ? t('chat.welcomeSelected') : t('chat.welcome')
                }
              />
            )}
            {welcome && agent?.description && (
              <p className={styles.agentDescription}>{agent.description}</p>
            )}

            {turns.map(turn => (
              <ChatTurn key={turn.id} turn={turn} />
            ))}
          </>
        )}
      </MessageBox>
    </div>
  );
});
