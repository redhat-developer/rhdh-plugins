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

import { useMemo } from 'react';
import {
  discoveryApiRef,
  fetchApiRef,
  useApi,
} from '@backstage/core-plugin-api';
import { usePermission } from '@backstage/plugin-permission-react';
import { useSearchParams } from 'react-router-dom';
import Chatbot, {
  ChatbotDisplayMode,
} from '@patternfly/chatbot/dist/dynamic/Chatbot';
import { Alert, Spinner } from '@patternfly/react-core';
import { agenticChatPermission } from '@red-hat-developer-hub/backstage-plugin-agentic-chat-common';

import { createChatHistoryApi } from '../api/chatHistoryApi';
import { createChatRunApi } from '../api/chatRunApi';
import { ChatComposer } from '../components/chat/ChatComposer/ChatComposer';
import { ChatHistoryDrawer } from '../components/chat/ChatHistory/ChatHistoryDrawer';
import { ChatTranscript } from '../components/chat/ChatTranscript/ChatTranscript';
import { useChatAgents } from '../hooks/useChatAgents';
import { useChatHistory } from '../hooks/useChatHistory';
import { useChatRun } from '../hooks/useChatRun';
import { usePatternFlyTheme } from '../hooks/usePatternFlyTheme';
import { useTranslation } from '../hooks/useTranslation';
import styles from './AgentChatPage.module.css';

type ChatSessionProps = {
  simulateResponses: boolean;
  initialAgentRef: string;
  clearAgent: () => void;
};

function ChatSession({
  simulateResponses,
  initialAgentRef,
  clearAgent,
}: ChatSessionProps) {
  const { t } = useTranslation();
  usePatternFlyTheme();
  const discovery = useApi(discoveryApiRef);
  const fetchApi = useApi(fetchApiRef);
  const api = useMemo(
    () => ({
      history: createChatHistoryApi(discovery, fetchApi),
      runAgent: createChatRunApi(discovery, fetchApi),
    }),
    [discovery, fetchApi],
  );
  const history = useChatHistory(api.history);
  const selection = useChatAgents(initialAgentRef);
  const chat = useChatRun({
    runAgent: api.runAgent,
    agent: selection.selected,
    simulateResponses,
    openingHistory: history.openStatus === 'loading',
  });

  function startChat() {
    history.reset();
    chat.reset();
    selection.select('');
    if (initialAgentRef) clearAgent();
  }

  return (
    <div className={styles.surface}>
      <h2 className={styles.pageTitle}>{t('chat.title')}</h2>
      <Chatbot
        displayMode={ChatbotDisplayMode.embedded}
        ariaLabel={t('chat.title')}
        className={styles.chatbot}
      >
        <ChatHistoryDrawer
          history={history}
          busy={chat.busy}
          onNewChat={startChat}
        >
          <div className={styles.conversation}>
            <ChatTranscript
              agent={selection.selected}
              turns={chat.turns}
              saved={history.active}
              openStatus={history.openStatus}
            />
            {!history.active && (
              <ChatComposer
                selection={selection}
                agentLocked={chat.turns.length > 0}
                prompt={chat.prompt}
                canSend={chat.canSend}
                onChange={chat.setPrompt}
                onSend={chat.send}
              />
            )}
          </div>
        </ChatHistoryDrawer>
      </Chatbot>
    </div>
  );
}

export function AgentChatPage({
  simulateResponses,
}: {
  simulateResponses: boolean;
}) {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialAgentRef = searchParams.get('agentRef') ?? '';
  function clearAgent() {
    const next = new URLSearchParams(searchParams);
    next.delete('agentRef');
    setSearchParams(next, { replace: true });
  }
  const { allowed, loading } = usePermission({
    permission: agenticChatPermission,
  });

  if (loading) return <Spinner aria-label={t('chat.loading')} />;
  if (!allowed)
    return <Alert variant="warning" isInline title={t('chat.accessDenied')} />;
  return (
    <ChatSession
      key={initialAgentRef}
      initialAgentRef={initialAgentRef}
      clearAgent={clearAgent}
      simulateResponses={simulateResponses}
    />
  );
}
