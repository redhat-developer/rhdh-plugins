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

import { TEMP_CONVERSATION_ID } from '../const';
import {
  clearSharedToolCallsCacheSessionPrefix,
  migrateSharedToolCallsCacheSessionPrefixToConversation,
} from '../hooks/toolCallsCacheStore';
import type { CreateMessageVariables } from '../hooks/useCreateCoversationMessage';
import { Attachment, ToolCall } from '../types';
import {
  normalizeChatUserInput,
  // CSS-clean mapping only — do not import lightspeed-chatbox-utils.tsx here.
  // ChatStreamProvider is always mounted; pulling Spinner/RagSourceLabel CSS
  // into this graph reintroduces css-extract-rspack-plugin "Conflicting order"
  // failures under CI (same constraint as notebookStreamStore).
  transformDocumentsToSources,
} from '../utils/lightspeed-chatbox-message-utils';
import queryClient from '../utils/queryClient';
import {
  applyStreamErrorToLastMessage,
  consumeSseTurnReader,
  createInitialSseTurnState,
  messagesWithLastNotLoading,
  seedTurnMessages,
  type ExtendedMessageProps,
  type StreamTurnStatus,
} from '../utils/sseMessageStream';
import { createTempToolCallsCacheSessionPrefix } from '../utils/stream-event-helpers';

/**
 * External store that owns chat message streaming, keyed by conversation id.
 * Lives above the display-mode remount boundary (via {@link ChatStreamProvider})
 * so Overlay ↔ Docked ↔ Fullscreen does not abort an in-flight stream.
 * Abort only on stop / clear / provider unmount — never on view unmount.
 */

export type { ExtendedMessageProps };

export type ChatStreamStatus = StreamTurnStatus;

export interface ChatStreamSnapshot {
  messages: ExtendedMessageProps[];
  conversationId: string;
  requestId: string;
  status: ChatStreamStatus;
}

export interface ChatSendParams {
  prompt: string;
  seedMessages: ExtendedMessageProps[];
  conversationId: string;
  userName?: string;
  avatar: string;
  botAvatar: string;
  selectedModel: string;
  selectedProvider: string;
  attachments?: Attachment[];
  createMessage: (
    vars: CreateMessageVariables,
    options?: { signal?: AbortSignal },
  ) => Promise<ReadableStreamDefaultReader<Uint8Array>>;
  onComplete?: (message: string) => void;
  onStart?: (conversation_id: string) => void;
  onRequestIdReady?: (request_id: string, conversation_id?: string) => void;
  /** Localized stream failure copy (`conversation.stream.error`). */
  errorMessage?: string;
}

export interface ChatStreamStore {
  subscribe(conversationId: string, listener: () => void): () => void;
  /** Notified when the active streaming conversation id changes. */
  subscribeActive(listener: () => void): () => void;
  getSnapshot(conversationId: string): ChatStreamSnapshot;
  getActiveStreamingConversationId(): string | null;
  send(params: ChatSendParams): void;
  stop(conversationId: string): void;
  clear(conversationId: string): void;
  clearAll(): void;
}

const IDLE_SNAPSHOT: ChatStreamSnapshot = Object.freeze({
  messages: [],
  conversationId: '',
  requestId: '',
  status: 'idle',
});

interface Entry {
  snapshot: ChatStreamSnapshot;
  listeners: Set<() => void>;
  abort?: AbortController;
  generation: number;
  pendingToolCalls: Record<string, ToolCall>;
}

export function createChatStreamStore(): ChatStreamStore {
  const entries = new Map<string, Entry>();
  const activeListeners = new Set<() => void>();
  let activeStreamingConversationId: string | null = null;

  const ensureEntry = (conversationId: string): Entry => {
    let entry = entries.get(conversationId);
    if (!entry) {
      entry = {
        snapshot: {
          ...IDLE_SNAPSHOT,
          conversationId,
        },
        listeners: new Set(),
        generation: 0,
        pendingToolCalls: {},
      };
      entries.set(conversationId, entry);
    }
    return entry;
  };

  const emitActive = () => {
    activeListeners.forEach(l => l());
  };

  const setActiveStreaming = (id: string | null) => {
    if (activeStreamingConversationId === id) return;
    activeStreamingConversationId = id;
    emitActive();
  };

  const refreshActiveStreaming = () => {
    let found: string | null = null;
    for (const [id, entry] of entries) {
      if (entry.snapshot.status === 'streaming') {
        found = id;
      }
    }
    setActiveStreaming(found);
  };

  const emit = (
    conversationId: string,
    next: Partial<ChatStreamSnapshot> & {
      messages?: ExtendedMessageProps[];
    },
  ) => {
    const entry = ensureEntry(conversationId);
    entry.snapshot = { ...entry.snapshot, ...next };
    entry.listeners.forEach(l => l());
    if (next.status !== undefined) {
      refreshActiveStreaming();
    }
  };

  const rekeyEntry = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const from = entries.get(fromId);
    if (!from) return;
    const existing = entries.get(toId);
    const listeners = new Set([
      ...from.listeners,
      ...(existing?.listeners ?? []),
    ]);
    entries.delete(fromId);
    from.snapshot = {
      ...from.snapshot,
      conversationId: toId,
    };
    from.listeners = listeners;
    entries.set(toId, from);
    listeners.forEach(l => l());
    refreshActiveStreaming();
  };

  async function runStream(params: ChatSendParams) {
    const {
      prompt,
      seedMessages,
      userName,
      avatar,
      botAvatar,
      selectedModel,
      selectedProvider,
      attachments = [],
      createMessage,
      onComplete,
      onStart,
      onRequestIdReady,
      errorMessage,
    } = params;

    let streamKey = params.conversationId;
    const entry = ensureEntry(streamKey);
    const signal = entry.abort!.signal;
    const runGeneration = entry.generation;
    entry.pendingToolCalls = {};

    const isStale = () =>
      signal.aborted ||
      entry.generation !== runGeneration ||
      entries.get(streamKey) !== entry;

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

    const commit = (status: ChatStreamStatus = 'streaming') =>
      emit(streamKey, {
        messages: [...state.working],
        conversationId: state.newConversationId || convId,
        requestId: state.requestId,
        status,
      });

    commit('streaming');

    try {
      const reader = await createMessage(
        {
          prompt,
          selectedModel,
          selectedProvider,
          currentConversation: convId,
          attachments,
        },
        { signal },
      );
      if (isStale()) return;

      await consumeSseTurnReader({
        reader,
        isStale,
        state,
        catchEventErrors: true,
        eventOptions: {
          selectedModel,
          startedOnTemp,
          toolCallsCacheKeyPrefix,
          // Keep chat stream store CSS-clean: pure mapping without RagSourceLabel JSX.
          transformDocumentsToSources,
          onStartEvent: ({ requestId, newConversationId }) => {
            onRequestIdReady?.(requestId, newConversationId || undefined);
          },
        },
        onBatch: () => commit('streaming'),
        onParseError: error => {
          // Do not call onComplete here — that clears chat send/stop UI while
          // the SSE reader may still be open.
          // eslint-disable-next-line no-console
          console.warn('Error parsing JSON:', error);
        },
      });
    } catch (e: unknown) {
      if (isStale()) return;
      // eslint-disable-next-line no-console
      console.warn('Chat stream failed:', e);
      state.working = applyStreamErrorToLastMessage(
        state.working,
        errorMessage,
      );
      emit(streamKey, {
        messages: [...state.working],
        conversationId: state.newConversationId || convId,
        requestId: state.requestId,
        status: 'error',
      });
      onComplete?.(state.finalMessages.join(''));
      return;
    }

    if (isStale()) return;

    if (startedOnTemp && state.newConversationId) {
      migrateSharedToolCallsCacheSessionPrefixToConversation(
        toolCallsCacheKeyPrefix,
        state.newConversationId,
      );
      convId = state.newConversationId;
      commit('complete');
      rekeyEntry(streamKey, state.newConversationId);
      streamKey = state.newConversationId;
      onStart?.(state.newConversationId);
    } else if (startedOnTemp) {
      clearSharedToolCallsCacheSessionPrefix(toolCallsCacheKeyPrefix);
      commit('complete');
    } else {
      commit('complete');
    }

    onComplete?.(state.finalMessages.join(''));

    queryClient.invalidateQueries({
      queryKey: ['conversationMessages', convId],
    });
  }

  return {
    subscribe(conversationId, listener) {
      const entry = ensureEntry(conversationId);
      entry.listeners.add(listener);
      return () => {
        entry.listeners.delete(listener);
      };
    },

    subscribeActive(listener) {
      activeListeners.add(listener);
      return () => {
        activeListeners.delete(listener);
      };
    },

    getSnapshot(conversationId) {
      return entries.get(conversationId)?.snapshot ?? IDLE_SNAPSHOT;
    },

    getActiveStreamingConversationId() {
      return activeStreamingConversationId;
    },

    send(params) {
      const normalized = normalizeChatUserInput(params.prompt);
      if (!normalized) return;
      const conversationId = params.conversationId;
      const entry = ensureEntry(conversationId);
      entry.abort?.abort();
      entry.abort = new AbortController();
      entry.generation++;
      void runStream({ ...params, prompt: normalized });
    },

    stop(conversationId) {
      const entry = entries.get(conversationId);
      if (!entry) return;
      entry.abort?.abort();
      emit(conversationId, {
        messages: messagesWithLastNotLoading(entry.snapshot.messages),
        requestId: '',
        status: 'stopped',
      });
    },

    clear(conversationId) {
      const entry = entries.get(conversationId);
      if (!entry) return;
      entry.abort?.abort();
      entries.delete(conversationId);
      refreshActiveStreaming();
    },

    clearAll() {
      entries.forEach(entry => entry.abort?.abort());
      entries.clear();
      setActiveStreaming(null);
    },
  };
}
