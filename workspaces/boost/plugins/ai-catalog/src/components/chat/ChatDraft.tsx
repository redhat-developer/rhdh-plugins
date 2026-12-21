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

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ChatbotDisplayMode } from '@patternfly/chatbot/dist/dynamic/Chatbot';
import ChatbotFooter, {
  ChatbotFootnote,
} from '@patternfly/chatbot/dist/dynamic/ChatbotFooter';
import ChatbotWelcomePrompt from '@patternfly/chatbot/dist/dynamic/ChatbotWelcomePrompt';
import MessageBar from '@patternfly/chatbot/dist/dynamic/MessageBar';
import MessageBox, {
  type MessageBoxHandle,
} from '@patternfly/chatbot/dist/dynamic/MessageBox';
import ToolCall from '@patternfly/chatbot/dist/dynamic/ToolCall';
import { Alert, Button } from '@patternfly/react-core';
import { RiInformationLine } from '@remixicon/react';

import { useTranslation } from '../../hooks/useTranslation';
import { ChatAgentSelector } from './ChatAgentSelector';
import { ChatMessage } from './ChatMessage';
import { useChatAgents } from './useChatAgents';
import { useChatRun } from './useChatRun';
import styles from './ChatHistoryPage.module.css';

export function ChatDraft({
  simulateResponses,
  openingHistory,
  onBusyChange,
  alerts,
  initialAgentRef = '',
}: {
  simulateResponses: boolean;
  openingHistory: boolean;
  onBusyChange: (busy: boolean) => void;
  alerts: ReactNode;
  initialAgentRef?: string;
}) {
  const { t } = useTranslation();
  const { agents, loading, error, retry } = useChatAgents();
  const [agentRef, setAgentRef] = useState(initialAgentRef);
  const transcript = useRef<MessageBoxHandle>(null);
  const chosen = agents.find(item => item.ref === agentRef);
  const { busy, prompt, setPrompt, turns, send } = useChatRun({
    chosen,
    simulateResponses,
    openingHistory,
    onBusyChange,
  });
  const missingAgent = !!agentRef && !loading && !error && !chosen;
  const firstTurn = turns[0];

  // Streaming grows the content without resizing the embedded MessageBox.
  // Honor PatternFly's pause when the reader scrolls up.
  useLayoutEffect(() => {
    const box = transcript.current;
    if (turns.length && box?.isSmartScrollActive()) {
      box.scrollTop = box.scrollHeight;
    }
  }, [turns]);

  return (
    <div className={styles.draft}>
      <div className={styles.messageViewport}>
        <MessageBox
          ref={transcript}
          ariaLabel={t('chat.transcript')}
          className={styles.transcript}
          position={firstTurn ? 'top' : 'bottom'}
          enableSmartScroll
        >
          <Alert
            className={styles.aiNotice}
            title={t('chat.aiNoticeTitle')}
            variant="info"
            isInline
          >
            {t('chat.aiNotice')}
          </Alert>
          {alerts}
          {!firstTurn && (
            <ChatbotWelcomePrompt
              className={styles.welcome}
              title={
                chosen
                  ? t('chat.welcomeAgent', { title: chosen.title })
                  : t('chat.welcomeTitle')
              }
              description={
                chosen ? t('chat.welcomeSelected') : t('chat.welcome')
              }
            />
          )}
          {!firstTurn && chosen?.description && (
            <p className={styles.agentDescription}>{chosen.description}</p>
          )}
          {turns.map(turn => (
            <div key={turn.id} className={styles.turn}>
              <ChatMessage sender="user" content={turn.query} />
              {turn.simulated && (
                <div role="status" className={styles.activity}>
                  <p className={styles.runStatus}>
                    {t('chat.submitted')} {t('chat.simulatedReply')}
                  </p>
                  <ToolCall
                    titleText={t('chat.previewToolComplete')}
                    isLoading={turn.status === 'running' && !turn.answer}
                    loadingText={t('chat.previewToolRunning')}
                    actions={[]}
                  />
                </div>
              )}
              {(turn.answer || turn.status === 'running') && (
                <ChatMessage
                  sender="bot"
                  name={turn.agent}
                  content={turn.answer}
                  timestamp={turn.timestamp}
                  running={turn.status === 'running'}
                />
              )}
              {turn.status === 'submitted' && (
                <p className={styles.runStatus} role="status">
                  {t('chat.submitted')}
                </p>
              )}
              {turn.status === 'error' && (
                <Alert isInline variant="danger" title={t('chat.runError')} />
              )}
            </div>
          ))}
        </MessageBox>
      </div>
      <ChatbotFooter className={styles.composer} isPrimary>
        {error && (
          <Alert isInline variant="danger" title={t('chat.agentLoadError')}>
            <Button variant="link" isInline onClick={retry}>
              {t('catalog.error.retry')}
            </Button>
          </Alert>
        )}
        {!loading && !error && !missingAgent && agents.length === 0 && (
          <p className={styles.runStatus} role="status">
            {t('chat.noAgents')}
          </p>
        )}
        {missingAgent && (
          <p className={styles.runStatus} role="status">
            {t('chat.agentUnavailable')}
          </p>
        )}
        {chosen && !chosen.inference && (
          <p className={styles.runStatus} role="status">
            {t('chat.noModel')}
          </p>
        )}
        <MessageBar
          className={styles.messageBar}
          displayMode={ChatbotDisplayMode.embedded}
          value={prompt}
          onChange={(_, value) => setPrompt(String(value))}
          onSendMessage={value => void send(value)}
          placeholder={
            chosen
              ? t('chat.agentPlaceholder', { title: chosen.title })
              : t('chat.selectPlaceholder')
          }
          aria-label={t('chat.messagePlaceholder')}
          maxLength={32768}
          hasAttachButton={false}
          alwayShowSendButton
          isPrimary
          isSendButtonDisabled={
            !chosen?.inference || !prompt.trim() || busy || openingHistory
          }
          buttonProps={{
            send: {
              props: { 'aria-label': t('chat.send') },
              tooltipContent: t('chat.send'),
            },
          }}
          additionalActions={
            <ChatAgentSelector
              agents={agents}
              selected={chosen}
              disabled={loading || !!firstTurn}
              onSelect={setAgentRef}
            />
          }
        />
        <div className={styles.footnote}>
          <RiInformationLine aria-hidden size={14} />
          <ChatbotFootnote label={t('chat.accuracyFootnote')} />
        </div>
      </ChatbotFooter>
    </div>
  );
}
