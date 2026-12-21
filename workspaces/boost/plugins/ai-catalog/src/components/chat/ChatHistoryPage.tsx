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

import { useId, useMemo, useRef, useState } from 'react';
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
import ChatbotConversationHistoryNav from '@patternfly/chatbot/dist/dynamic/ChatbotConversationHistoryNav';
import {
  ChatbotHeaderMenu,
  ChatbotHeaderNewChatButton,
} from '@patternfly/chatbot/dist/dynamic/ChatbotHeader';
import MessageBox from '@patternfly/chatbot/dist/dynamic/MessageBox';
import {
  Alert,
  Button,
  MenuItem,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  Spinner,
} from '@patternfly/react-core';
import { agenticChatPermission } from '@red-hat-developer-hub/backstage-plugin-agentic-chat-common';
import { RiSidebarUnfoldLine } from '@remixicon/react';

import { useTranslation } from '../../hooks/useTranslation';
import { ChatMessage } from './ChatMessage';
import { ChatDraft } from './ChatDraft';
import {
  createChatHistoryApi,
  getHistoryDate,
  type ConversationSummary,
} from './chatHistoryApi';
import { useChatHistory } from './useChatHistory';
import { usePatternFlyTheme } from './usePatternFlyTheme';
import styles from './ChatHistoryPage.module.css';

function ChatHistory({
  simulateResponses,
  initialAgentRef,
  clearAgent,
}: {
  simulateResponses: boolean;
  initialAgentRef: string;
  clearAgent: () => void;
}) {
  const { t } = useTranslation();
  const discovery = useApi(discoveryApiRef);
  const fetchApi = useApi(fetchApiRef);
  const api = useMemo(
    () => createChatHistoryApi(discovery, fetchApi),
    [discovery, fetchApi],
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [draftVersion, setDraftVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const surface = useRef<HTMLDivElement>(null);
  const historyId = useId();
  usePatternFlyTheme();
  const history = useChatHistory(api, drawerOpen);
  const toggle = () => setDrawerOpen(open => !open);
  const title = (item: ConversationSummary) =>
    item.topic_summary?.trim() || t('chat.untitled');

  function startChat() {
    if (busy) return;
    history.reset();
    setDrawerOpen(false);
    setDraftVersion(version => version + 1);
    if (initialAgentRef) clearAgent();
  }

  const historyAlerts = (
    <>
      {history.openError && (
        <Alert isInline variant="danger" title={t('chat.openError')} />
      )}
      {history.openLoading && (
        <Spinner aria-label={t('chat.loading')} size="sm" />
      )}
    </>
  );

  const query = search.trim().toLocaleLowerCase();
  const conversations = history.conversations
    .filter(item => title(item).toLocaleLowerCase().includes(query))
    .map(item => ({
      id: item.conversation_id,
      text: title(item),
      label: t('chat.conversationActions', { title: title(item) }),
      additionalProps: {
        isDisabled: busy,
        description: getHistoryDate(
          item.last_message_timestamp,
        )?.toLocaleDateString(),
      },
      menuItems: (
        <MenuItem onClick={() => history.requestDelete(item)}>
          {t('chat.delete')}
        </MenuItem>
      ),
    }));

  return (
    <div ref={surface} className={styles.surface}>
      <h2 className={styles.pageTitle}>{t('chat.title')}</h2>
      <Chatbot
        displayMode={ChatbotDisplayMode.embedded}
        ariaLabel={t('chat.title')}
        className={styles.chatbot}
      >
        <div className={styles.chatLayout}>
          <div className={styles.historyRail} hidden={drawerOpen}>
            <ChatbotHeaderMenu
              isCompact
              icon={<RiSidebarUnfoldLine aria-hidden size={20} />}
              onMenuToggle={toggle}
              menuAriaLabel={t('chat.openHistory')}
              tooltipProps={{
                content: t('chat.openHistory'),
                position: 'right',
              }}
              aria-expanded={drawerOpen}
              aria-controls={historyId}
            />
            <ChatbotHeaderNewChatButton
              isCompact
              onClick={startChat}
              isDisabled={busy}
              menuAriaLabel={t('chat.newChat')}
              tooltipProps={{ content: t('chat.newChat'), position: 'right' }}
            />
          </div>
          <ChatbotConversationHistoryNav
            title=""
            navTitleIcon={null}
            displayMode={ChatbotDisplayMode.embedded}
            isDrawerOpen={drawerOpen}
            setIsDrawerOpen={setDrawerOpen}
            onDrawerToggle={toggle}
            reverseButtonOrder
            drawerCloseButtonProps={{ 'aria-label': t('chat.closeHistory') }}
            drawerPanelContentProps={{
              id: historyId,
              'aria-label': t('chat.history'),
              className: styles.historyPanel,
              defaultSize: 'var(--chat-history-width)',
              focusTrap: { enabled: true },
              onKeyDown: event => {
                if (event.key === 'Escape' && !event.defaultPrevented) {
                  setDrawerOpen(false);
                }
              },
            }}
            menuProps={{ 'aria-label': t('chat.history') }}
            isCompact
            conversations={conversations}
            searchInputAriaLabel={t('chat.searchHistory')}
            searchInputPlaceholder={t('chat.searchHistory')}
            searchInputProps={{ value: search, onClear: () => setSearch('') }}
            handleTextInputChange={setSearch}
            activeItemId={history.active?.summary.conversation_id}
            onSelectActiveItem={(_, id) => {
              if (busy) return;
              const item = history.conversations.find(
                summary => summary.conversation_id === id,
              );
              if (!item) return;
              const panel = document.getElementById(historyId);
              // Reveal the transcript when the drawer takes up the entire chat.
              if (
                surface.current &&
                panel &&
                panel.getBoundingClientRect().width >=
                  surface.current.clientWidth
              ) {
                setDrawerOpen(false);
              }
              void history.open(item);
            }}
            onNewChat={startChat}
            newChatButtonText={t('chat.newChat')}
            newChatButtonProps={{
              isDisabled: busy,
            }}
            isLoading={history.listLoading}
            emptyState={
              conversations.length === 0
                ? {
                    titleText: query
                      ? t('chat.noHistoryMatch')
                      : t('chat.emptyHistory'),
                    headingLevel: 'h3',
                  }
                : undefined
            }
            errorState={
              history.listError
                ? {
                    titleText: t('chat.listError'),
                    headingLevel: 'h3',
                    buttonText: t('catalog.error.retry'),
                    hasButton: true,
                    onClick: history.refresh,
                  }
                : undefined
            }
            drawerContent={
              history.active ? (
                <MessageBox
                  ariaLabel={t('chat.transcript')}
                  className={styles.transcript}
                >
                  {historyAlerts}
                  <h2 className={styles.conversationTitle}>
                    {title(history.active.summary)}
                  </h2>
                  {history.active.messages.length === 0 && (
                    <p>{t('chat.emptyConversation')}</p>
                  )}
                  {history.active.messages.map(message => (
                    <ChatMessage
                      key={message.id}
                      sender={message.role}
                      content={message.content}
                      timestamp={message.timestamp?.toLocaleString()}
                    />
                  ))}
                </MessageBox>
              ) : (
                <ChatDraft
                  key={draftVersion}
                  initialAgentRef={initialAgentRef}
                  simulateResponses={simulateResponses}
                  openingHistory={history.openLoading}
                  onBusyChange={setBusy}
                  alerts={historyAlerts}
                />
              )
            }
          />
        </div>
        {history.deleteTarget && (
          <Modal
            variant="small"
            isOpen
            appendTo={surface.current ?? undefined}
            aria-label={t('chat.deleteTitle')}
            onClose={history.deleteLoading ? undefined : history.dismissDelete}
          >
            <ModalHeader title={t('chat.deleteTitle')} />
            <ModalBody>
              {t('chat.deletePrompt', { title: title(history.deleteTarget) })}
              {history.deleteError && (
                <Alert
                  isInline
                  variant="danger"
                  title={t('chat.deleteError')}
                />
              )}
            </ModalBody>
            <ModalFooter>
              <Button
                variant="danger"
                isDisabled={history.deleteLoading}
                onClick={history.confirmDelete}
              >
                {t('chat.delete')}
              </Button>
              <Button
                variant="link"
                isDisabled={history.deleteLoading}
                onClick={history.dismissDelete}
              >
                {t('chat.cancel')}
              </Button>
            </ModalFooter>
          </Modal>
        )}
      </Chatbot>
    </div>
  );
}

export function ChatHistoryPage({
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
    <ChatHistory
      key={initialAgentRef}
      initialAgentRef={initialAgentRef}
      clearAgent={clearAgent}
      simulateResponses={simulateResponses}
    />
  );
}
