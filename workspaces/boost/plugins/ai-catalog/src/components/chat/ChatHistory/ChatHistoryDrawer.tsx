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

import { useId, useRef, useState, type ReactNode } from 'react';
import { ChatbotDisplayMode } from '@patternfly/chatbot/dist/dynamic/Chatbot';
import ChatbotConversationHistoryNav from '@patternfly/chatbot/dist/dynamic/ChatbotConversationHistoryNav';
import {
  ChatbotHeaderMenu,
  ChatbotHeaderNewChatButton,
} from '@patternfly/chatbot/dist/dynamic/ChatbotHeader';
import { MenuItem } from '@patternfly/react-core';
import { RiSidebarUnfoldLine } from '@remixicon/react';

import type { ConversationSummary } from '../../../api/chatHistoryApi';
import type { ChatHistory } from '../../../hooks/useChatHistory';
import { useTranslation } from '../../../hooks/useTranslation';
import { DeleteConversationDialog } from './DeleteConversationDialog';
import styles from './ChatHistoryDrawer.module.css';

type ChatHistoryDrawerProps = {
  history: ChatHistory;
  busy: boolean;
  onNewChat: () => void;
  children: ReactNode;
};

export function ChatHistoryDrawer({
  history,
  busy,
  onNewChat,
  children,
}: ChatHistoryDrawerProps) {
  const { t } = useTranslation();
  const { drawerOpen, setDrawerOpen, confirmation } = history;
  const [search, setSearch] = useState('');
  const layout = useRef<HTMLDivElement>(null);
  const historyId = useId();
  const toggle = () => setDrawerOpen(current => !current);
  const title = (item: ConversationSummary) => item.title || t('chat.untitled');

  function startChat() {
    if (busy) return;
    setSearch('');
    onNewChat();
  }

  function selectConversation(id?: string | number) {
    if (busy) return;
    const item = history.conversations.find(summary => summary.id === id);
    if (!item) return;
    const panel = document.getElementById(historyId);
    // Reveal the transcript when the drawer takes up the entire chat.
    if (
      layout.current &&
      panel &&
      panel.getBoundingClientRect().width >= layout.current.clientWidth
    ) {
      setDrawerOpen(false);
    }
    void history.open(item);
  }

  const query = search.trim().toLocaleLowerCase();
  const conversations = history.conversations
    .filter(item => title(item).toLocaleLowerCase().includes(query))
    .map(item => ({
      id: item.id,
      text: title(item),
      label: t('chat.conversationActions', { title: title(item) }),
      additionalProps: {
        isDisabled: busy,
        description: item.lastMessageAt?.toLocaleDateString(),
      },
      menuItems: (
        <MenuItem onClick={() => history.requestDelete(item)}>
          {t('chat.delete')}
        </MenuItem>
      ),
    }));

  return (
    <>
      <div className={styles.chatLayout} ref={layout}>
        <div className={styles.historyRail} hidden={drawerOpen}>
          <ChatbotHeaderMenu
            isCompact
            icon={<RiSidebarUnfoldLine aria-hidden size={20} />}
            onMenuToggle={toggle}
            menuAriaLabel={t('chat.openHistory')}
            tooltipProps={{
              content: t('chat.openHistory'),
              // On narrow screens the New chat button sits to the right.
              position: 'top-start',
              flipBehavior: 'flip',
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
          activeItemId={history.active?.summary.id ?? ''}
          onSelectActiveItem={(_, id) => selectConversation(id)}
          onNewChat={startChat}
          newChatButtonText={t('chat.newChat')}
          newChatButtonProps={{ isDisabled: busy }}
          isLoading={history.listStatus === 'loading'}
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
            history.listStatus === 'error'
              ? {
                  titleText: t('chat.listError'),
                  headingLevel: 'h3',
                  buttonText: t('catalog.error.retry'),
                  hasButton: true,
                  onClick: history.refresh,
                }
              : undefined
          }
          drawerContent={children}
        />
      </div>
      {confirmation && (
        <DeleteConversationDialog
          title={title(confirmation.target)}
          status={confirmation.status}
          container={layout.current ?? undefined}
          onCancel={history.dismissDelete}
          onConfirm={history.confirmDelete}
        />
      )}
    </>
  );
}
