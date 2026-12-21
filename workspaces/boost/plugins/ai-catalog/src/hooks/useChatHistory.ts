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

import { useCallback, useEffect, useRef, useState } from 'react';

import type {
  ChatHistoryApi,
  ConversationSummary,
} from '../api/chatHistoryApi';
import type { ChatHistoryMessage } from '../utils/chatHistory';

export type RequestStatus = 'idle' | 'loading' | 'error';
export type SavedConversation = {
  summary: ConversationSummary;
  messages: ChatHistoryMessage[];
};

type DeleteConfirmation = {
  target: ConversationSummary;
  status: RequestStatus;
};

export function useChatHistory(api: ChatHistoryApi) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [listStatus, setListStatus] = useState<RequestStatus>('idle');
  const [active, setActive] = useState<SavedConversation>();
  const [openStatus, setOpenStatus] = useState<RequestStatus>('idle');
  const [confirmation, setConfirmation] = useState<DeleteConfirmation>();

  const listing = useRef<AbortController>();
  const opening = useRef<{ id: string; controller: AbortController }>();
  const deleting = useRef<AbortController>();

  const refresh = useCallback(async () => {
    listing.current?.abort();
    const controller = new AbortController();
    listing.current = controller;
    setListStatus('loading');
    try {
      const items = await api.list(controller.signal);
      if (controller.signal.aborted) return;
      setConversations(items);
      setListStatus('idle');
    } catch {
      if (!controller.signal.aborted) setListStatus('error');
    }
  }, [api]);

  useEffect(() => {
    if (drawerOpen) void refresh();
    return () => listing.current?.abort();
  }, [drawerOpen, refresh]);

  useEffect(
    () => () => {
      opening.current?.controller.abort();
      deleting.current?.abort();
    },
    [],
  );

  async function open(summary: ConversationSummary) {
    opening.current?.controller.abort();
    const controller = new AbortController();
    opening.current = { id: summary.id, controller };
    setOpenStatus('loading');
    try {
      const messages = await api.open(summary.id, controller.signal);
      if (controller.signal.aborted) return;
      setActive({ summary, messages });
      setOpenStatus('idle');
    } catch {
      if (!controller.signal.aborted) setOpenStatus('error');
    }
  }

  function reset() {
    opening.current?.controller.abort();
    setActive(undefined);
    setOpenStatus('idle');
    setDrawerOpen(false);
  }

  function requestDelete(target: ConversationSummary) {
    setConfirmation({ target, status: 'idle' });
  }

  function dismissDelete() {
    if (!deleting.current) setConfirmation(undefined);
  }

  async function confirmDelete() {
    if (!confirmation || deleting.current) return;
    const { target } = confirmation;
    const id = target.id;
    const controller = new AbortController();
    deleting.current = controller;
    setConfirmation({ target, status: 'loading' });
    try {
      await api.delete(id, controller.signal);
      if (controller.signal.aborted) return;
      // An earlier list or detail response must not restore a deleted chat.
      if (opening.current?.id === id) {
        opening.current.controller.abort();
        setOpenStatus('idle');
      }
      listing.current?.abort();
      setListStatus('idle');
      setConversations(items => items.filter(item => item.id !== id));
      setActive(current => (current?.summary.id === id ? undefined : current));
      setConfirmation(undefined);
    } catch {
      if (!controller.signal.aborted)
        setConfirmation({ target, status: 'error' });
    } finally {
      deleting.current = undefined;
    }
  }

  return {
    drawerOpen,
    setDrawerOpen,
    conversations,
    listStatus,
    refresh,
    active,
    openStatus,
    open,
    reset,
    confirmation,
    requestDelete,
    dismissDelete,
    confirmDelete,
  };
}

export type ChatHistory = ReturnType<typeof useChatHistory>;
