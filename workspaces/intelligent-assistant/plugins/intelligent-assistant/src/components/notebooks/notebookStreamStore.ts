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

import { TEMP_CONVERSATION_ID } from '../../const';
import {
  clearSharedToolCallsCacheSessionPrefix,
  migrateSharedToolCallsCacheSessionPrefixToConversation,
} from '../../hooks/toolCallsCacheStore';
import { NotebookSession, ToolCall } from '../../types';
import {
  normalizeChatUserInput,
  transformDocumentsToSources,
} from '../../utils/lightspeed-chatbox-message-utils';
import queryClient from '../../utils/queryClient';
import {
  applyStreamErrorToLastMessage,
  consumeSseTurnReader,
  createInitialSseTurnState,
  messagesWithLastNotLoading,
  seedTurnMessages,
  type ExtendedMessageProps,
  type StreamTurnStatus,
} from '../../utils/sseMessageStream';
import { createTempToolCallsCacheSessionPrefix } from '../../utils/stream-event-helpers';

/**
 * External store that owns notebook message streaming, keyed by notebook
 * `sessionId`. The store lives above the display-mode remount boundary
 * (mounted by {@link NotebookStreamProvider}) so a stream started in one mode
 * (overlay/docked/fullscreen) keeps running when the notebook view unmounts and
 * remounts in another mode. The view is a pure subscriber: it never owns the
 * stream lifecycle, and the stream is aborted only on explicit intent
 * (stop/close/delete/provider-unmount), never on unmount.
 */

export type { ExtendedMessageProps };

export type NotebookStreamStatus = StreamTurnStatus;

export interface NotebookStreamSnapshot {
  messages: ExtendedMessageProps[];
  conversationId: string;
  requestId: string;
  status: NotebookStreamStatus;
}

export interface NotebookSendParams {
  prompt: string;
  /** Current on-screen messages the new turn is appended to. */
  seedMessages: ExtendedMessageProps[];
  /** Current conversation id (may be the provisional temp id). */
  conversationId: string;
  userName?: string;
  avatar: string;
  botAvatar: string;
  selectedModel: string;
  /** Bound to the notebook session; returns the SSE reader. */
  createMessage: (
    prompt: string,
    options?: { signal?: AbortSignal },
  ) => Promise<ReadableStreamDefaultReader<Uint8Array>>;
  /** Localized stream failure copy (`conversation.stream.error`). */
  errorMessage?: string;
}

export interface NotebookStreamStore {
  subscribe(sessionId: string, listener: () => void): () => void;
  getSnapshot(sessionId: string): NotebookStreamSnapshot;
  send(sessionId: string, params: NotebookSendParams): void;
  stop(sessionId: string): void;
  clear(sessionId: string): void;
  clearAll(): void;
}

const IDLE_SNAPSHOT: NotebookStreamSnapshot = Object.freeze({
  messages: [],
  conversationId: '',
  requestId: '',
  status: 'idle',
});

interface Entry {
  snapshot: NotebookStreamSnapshot;
  listeners: Set<() => void>;
  abort?: AbortController;
  generation: number;
  pendingToolCalls: Record<string, ToolCall>;
}

export function createNotebookStreamStore(): NotebookStreamStore {
  const entries = new Map<string, Entry>();

  const ensureEntry = (sessionId: string): Entry => {
    let entry = entries.get(sessionId);
    if (!entry) {
      entry = {
        snapshot: IDLE_SNAPSHOT,
        listeners: new Set(),
        generation: 0,
        pendingToolCalls: {},
      };
      entries.set(sessionId, entry);
    }
    return entry;
  };

  const emit = (
    sessionId: string,
    next: Partial<NotebookStreamSnapshot> & {
      messages?: ExtendedMessageProps[];
    },
  ) => {
    const entry = ensureEntry(sessionId);
    entry.snapshot = { ...entry.snapshot, ...next };
    entry.listeners.forEach(l => l());
  };

  const updateSessionConversationId = (
    sessionId: string,
    conversationId: string,
  ) => {
    queryClient.setQueryData<NotebookSession>(
      ['notebooks', 'session', sessionId],
      old =>
        old
          ? {
              ...old,
              metadata: { ...old.metadata, conversation_id: conversationId },
            }
          : old,
    );
  };

  async function runStream(sessionId: string, params: NotebookSendParams) {
    const {
      prompt,
      seedMessages,
      userName,
      avatar,
      botAvatar,
      selectedModel,
      createMessage,
      errorMessage,
    } = params;

    const entry = ensureEntry(sessionId);
    const signal = entry.abort!.signal;
    const runGeneration = entry.generation;
    entry.pendingToolCalls = {};

    const isStale = () => signal.aborted || entry.generation !== runGeneration;

    let convId = params.conversationId;
    const startedOnTemp = convId === TEMP_CONVERSATION_ID;
    const toolCallsCacheKeyPrefix = startedOnTemp
      ? createTempToolCallsCacheSessionPrefix()
      : convId;

    const state = createInitialSseTurnState(
      seedTurnMessages({
        seedMessages,
        prompt,
        userName,
        avatar,
        botAvatar,
        selectedModel,
      }),
    );
    entry.pendingToolCalls = state.pendingToolCalls;

    const commit = (status: NotebookStreamStatus = 'streaming') =>
      emit(sessionId, {
        messages: [...state.working],
        conversationId: convId,
        requestId: state.requestId,
        status,
      });

    commit('streaming');

    try {
      const reader = await createMessage(prompt, { signal });
      if (isStale()) return;

      await consumeSseTurnReader({
        reader,
        isStale,
        state,
        processTrailingBuffer: true,
        eventOptions: {
          selectedModel,
          startedOnTemp,
          toolCallsCacheKeyPrefix,
          // Keep notebook CSS-clean: pure mapping without RagSourceLabel JSX.
          transformDocumentsToSources,
          onStartEvent: ({ newConversationId }) => {
            if (startedOnTemp && newConversationId) {
              updateSessionConversationId(sessionId, newConversationId);
            }
          },
        },
        onBatch: () => commit('streaming'),
      });
    } catch (e: unknown) {
      if (isStale()) return;
      // eslint-disable-next-line no-console
      console.warn('Notebook stream failed:', e);
      state.working = applyStreamErrorToLastMessage(
        state.working,
        errorMessage,
      );
      emit(sessionId, {
        messages: [...state.working],
        conversationId: state.newConversationId || convId,
        requestId: state.requestId,
        status: 'error',
      });
      return;
    }

    if (isStale()) return;

    // Migrate temp conversation to its real id (tool-call cache + session cache).
    if (startedOnTemp && state.newConversationId) {
      migrateSharedToolCallsCacheSessionPrefixToConversation(
        toolCallsCacheKeyPrefix,
        state.newConversationId,
      );
      convId = state.newConversationId;
      updateSessionConversationId(sessionId, state.newConversationId);
    } else if (startedOnTemp) {
      clearSharedToolCallsCacheSessionPrefix(toolCallsCacheKeyPrefix);
    }

    // Status stays 'complete' (never reverts to 'idle') so the in-memory
    // transcript is preserved across remounts. The view layer merges this with
    // react-query's refetch which fires after invalidation below. If the
    // notebook is later closed/deleted, clear() drops the entry entirely and
    // getSnapshot falls back to IDLE_SNAPSHOT; the next open re-fetches from
    // the server via useConversationMessages.
    commit('complete');

    queryClient.invalidateQueries({
      queryKey: ['conversationMessages', convId],
    });
    queryClient.invalidateQueries({ queryKey: ['notebooks', 'sessions'] });
  }

  return {
    subscribe(sessionId, listener) {
      const entry = ensureEntry(sessionId);
      entry.listeners.add(listener);
      return () => {
        entry.listeners.delete(listener);
      };
    },

    getSnapshot(sessionId) {
      return entries.get(sessionId)?.snapshot ?? IDLE_SNAPSHOT;
    },

    send(sessionId, params) {
      if (!normalizeChatUserInput(params.prompt)) return;
      const entry = ensureEntry(sessionId);
      entry.abort?.abort();
      entry.abort = new AbortController();
      entry.generation++;
      void runStream(sessionId, params);
    },

    stop(sessionId) {
      const entry = entries.get(sessionId);
      if (!entry) return;
      entry.abort?.abort();
      emit(sessionId, {
        messages: messagesWithLastNotLoading(entry.snapshot.messages),
        requestId: '',
        status: 'stopped',
      });
    },

    clear(sessionId) {
      const entry = entries.get(sessionId);
      if (!entry) return;
      entry.abort?.abort();
      entries.delete(sessionId);
    },

    clearAll() {
      entries.forEach(entry => entry.abort?.abort());
      entries.clear();
    },
  };
}
