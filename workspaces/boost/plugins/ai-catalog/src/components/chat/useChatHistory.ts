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

import { useEffect, useRef, useState } from 'react';

import type {
  ChatHistoryApi,
  ChatHistoryMessage,
  ConversationSummary,
} from './chatHistoryApi';

export function useChatHistory(api: ChatHistoryApi, isDrawerOpen: boolean) {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState(false);
  const [listVersion, setListVersion] = useState(0);
  const listing = useRef<AbortController>();
  const opening = useRef<{ id: string; controller: AbortController }>();
  const deleting = useRef<AbortController>();
  const [openLoading, setOpenLoading] = useState(false);
  const [openError, setOpenError] = useState(false);
  const [active, setActive] = useState<{
    summary: ConversationSummary;
    messages: ChatHistoryMessage[];
  }>();
  const [deleteTarget, setDeleteTarget] = useState<ConversationSummary>();
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState(false);

  function refresh() {
    setListVersion(version => version + 1);
  }

  useEffect(() => {
    if (!isDrawerOpen) return undefined;
    const controller = new AbortController();
    listing.current = controller;
    setListLoading(true);
    setListError(false);
    api.list(controller.signal).then(
      result => {
        if (controller.signal.aborted) return;
        setConversations(result);
        setListLoading(false);
      },
      () => {
        if (controller.signal.aborted) return;
        setListError(true);
        setListLoading(false);
      },
    );
    return () => controller.abort();
  }, [api, isDrawerOpen, listVersion]);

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
    opening.current = { id: summary.conversation_id, controller };
    setOpenLoading(true);
    setOpenError(false);
    try {
      const messages = await api.open(
        summary.conversation_id,
        controller.signal,
      );
      if (!controller.signal.aborted) setActive({ summary, messages });
    } catch {
      if (!controller.signal.aborted) setOpenError(true);
    } finally {
      if (opening.current?.controller === controller) {
        opening.current = undefined;
        if (!controller.signal.aborted) setOpenLoading(false);
      }
    }
  }

  function reset() {
    opening.current?.controller.abort();
    setActive(undefined);
    setOpenLoading(false);
    setOpenError(false);
  }

  function requestDelete(summary: ConversationSummary) {
    setDeleteError(false);
    setDeleteTarget(summary);
  }

  function dismissDelete() {
    if (!deleting.current) setDeleteTarget(undefined);
  }

  async function confirmDelete() {
    if (!deleteTarget || deleting.current) return;
    const id = deleteTarget.conversation_id;
    const controller = new AbortController();
    deleting.current = controller;
    setDeleteLoading(true);
    setDeleteError(false);
    try {
      await api.delete(id, controller.signal);
      if (controller.signal.aborted) return;
      if (opening.current?.id === id) {
        opening.current.controller.abort();
        setOpenLoading(false);
      }
      listing.current?.abort();
      setConversations(items =>
        items.filter(item => item.conversation_id !== id),
      );
      setActive(current =>
        current?.summary.conversation_id === id ? undefined : current,
      );
      setDeleteTarget(undefined);
      refresh();
    } catch {
      if (!controller.signal.aborted) setDeleteError(true);
    } finally {
      deleting.current = undefined;
      if (!controller.signal.aborted) setDeleteLoading(false);
    }
  }

  return {
    conversations,
    listLoading,
    listError,
    refresh,
    open,
    openLoading,
    openError,
    active,
    reset,
    requestDelete,
    dismissDelete,
    confirmDelete,
    deleteTarget,
    deleteLoading,
    deleteError,
  };
}
