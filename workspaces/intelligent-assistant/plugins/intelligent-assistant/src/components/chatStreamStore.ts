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

import type { MessageProps } from '@patternfly/chatbot';

import { TEMP_CONVERSATION_ID } from '../const';
import {
  clearSharedToolCallsCacheSessionPrefix,
  migrateSharedToolCallsCacheSessionPrefixToConversation,
  setSharedToolCallsCache,
} from '../hooks/toolCallsCacheStore';
import type { CreateMessageVariables } from '../hooks/useCreateCoversationMessage';
import { Attachment, ToolCall } from '../types';
import {
  createBotMessage,
  createUserMessage,
  getTimestamp,
  normalizeChatUserInput,
  transformDocumentsToSources,
} from '../utils/lightspeed-chatbox-message-utils';
import queryClient from '../utils/queryClient';
import {
  applyToolResultToToolCalls,
  createTempToolCallsCacheSessionPrefix,
  normalizeToolCalls,
  parseSSEBuffer,
  parseToolCallFromEvent,
  parseToolResultFromEvent,
  toolCallIdKey,
} from '../utils/stream-event-helpers';

/**
 * External store that owns chat message streaming, keyed by conversation id.
 * Lives above the display-mode remount boundary (via {@link ChatStreamProvider})
 * so Overlay ↔ Docked ↔ Fullscreen does not abort an in-flight stream.
 * Abort only on stop / clear / provider unmount — never on view unmount.
 */

export type ExtendedMessageProps = MessageProps & { toolCalls?: ToolCall[] };

export type ChatStreamStatus =
  'idle' | 'streaming' | 'complete' | 'stopped' | 'error';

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
    let requestId = '';
    let newConversationId = '';
    const startedOnTemp = convId === TEMP_CONVERSATION_ID;
    const toolCallsCacheKeyPrefix = startedOnTemp
      ? createTempToolCallsCacheSessionPrefix()
      : convId;

    let working: ExtendedMessageProps[] = [
      ...seedMessages,
      createUserMessage({
        avatar,
        name: userName,
        content: prompt,
        timestamp: getTimestamp(Date.now()) ?? '',
      }),
      createBotMessage({
        avatar: botAvatar,
        isLoading: true,
        name: selectedModel,
        content: '',
        timestamp: '',
      }),
    ];

    const commit = (status: ChatStreamStatus = 'streaming') =>
      emit(streamKey, {
        messages: [...working],
        conversationId: newConversationId || convId,
        requestId,
        status,
      });

    const updateLast = (
      fn: (msg: ExtendedMessageProps) => ExtendedMessageProps,
    ) => {
      if (working.length === 0) return;
      const lastIndex = working.length - 1;
      working = [...working.slice(0, lastIndex), fn({ ...working[lastIndex] })];
    };

    commit('streaming');

    const finalMessages: string[] = [];
    let buffer = '';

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

      const decoder = new TextDecoder('utf-8');
      let streamEnded = false;

      while (!streamEnded) {
        if (isStale()) return;

        const { value, done } = await reader.read();
        if (isStale()) return;
        if (done) {
          buffer += decoder.decode();
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const {
          events: parsedEvents,
          parseErrors,
          remainder,
        } = parseSSEBuffer(buffer);
        buffer = remainder;

        if (parseErrors.length > 0) {
          // Do not call onComplete here — that clears chat send/stop UI while
          // the SSE reader may still be open.
          // eslint-disable-next-line no-console
          console.warn('Error parsing JSON:', parseErrors[0]);
        }

        for (const { event, data } of parsedEvents) {
          try {
            if (event === 'start') {
              requestId = data?.request_id;
              if (startedOnTemp) {
                newConversationId = data?.conversation_id;
              }
              onRequestIdReady?.(requestId, newConversationId || undefined);
              commit('streaming');
            }

            if (event === 'tool_call') {
              const toolCall = parseToolCallFromEvent(data);
              if (toolCall && data.id !== null) {
                entry.pendingToolCalls[toolCallIdKey(data.id)] = toolCall;
                const lastIndex = working.length - 1;
                const messageIndex = Math.floor(lastIndex / 2);
                updateLast(last => {
                  const nextToolCalls = [
                    ...normalizeToolCalls(last.toolCalls),
                    toolCall,
                  ];
                  setSharedToolCallsCache(
                    `${toolCallsCacheKeyPrefix}-${messageIndex}`,
                    nextToolCalls,
                  );
                  return { ...last, toolCalls: nextToolCalls };
                });
                commit('streaming');
              }
            }

            if (event === 'tool_result') {
              const result = parseToolResultFromEvent(
                data,
                entry.pendingToolCalls,
              );
              if (result) {
                const lastIndex = working.length - 1;
                const messageIndex = Math.floor(lastIndex / 2);
                updateLast(last => {
                  const updatedToolCalls = applyToolResultToToolCalls(
                    last.toolCalls || [],
                    result,
                  );
                  setSharedToolCallsCache(
                    `${toolCallsCacheKeyPrefix}-${messageIndex}`,
                    updatedToolCalls,
                  );
                  return { ...last, toolCalls: updatedToolCalls };
                });
                delete entry.pendingToolCalls[result.toolIdKey];
                commit('streaming');
              }
            }

            if (event === 'token') {
              const content = data?.token || '';
              finalMessages.push(content);
              updateLast(last => {
                const next = { ...last };
                if ((next.content ?? '').trim().length > 0) {
                  next.isLoading = false;
                }
                next.content = (next.content ?? '') + content;
                next.name = data?.response_metadata?.model || selectedModel;
                next.timestamp = getTimestamp(
                  data?.response_metadata?.created_at || Date.now(),
                );
                return next;
              });
              commit('streaming');
            }

            if (event === 'interrupted') {
              if (startedOnTemp && data?.conversation_id) {
                newConversationId = data.conversation_id;
              }
              updateLast(last => ({ ...last, isLoading: false }));
              commit('streaming');
              streamEnded = true;
              break;
            }

            if (event === 'end') {
              const documents = data?.referenced_documents || [];
              const sources = transformDocumentsToSources(documents);
              updateLast(last => ({
                ...last,
                isLoading: false,
                ...(sources ? { sources } : {}),
              }));
              commit('streaming');
            }
          } catch (error) {
            // eslint-disable-next-line no-console
            console.warn('Error parsing JSON:', error);
          }
        }
        if (streamEnded) break;
      }
    } catch (e: any) {
      if (isStale()) return;
      updateLast(last => ({
        ...last,
        isLoading: false,
        content: `${last.content ?? ''}${e}`,
        error: { title: e?.message },
        timestamp: getTimestamp(Date.now()),
      }));
      finalMessages.push(`${e}`);
      emit(streamKey, {
        messages: [...working],
        conversationId: newConversationId || convId,
        requestId,
        status: 'error',
      });
      onComplete?.(finalMessages.join(''));
      return;
    }

    if (isStale()) return;

    if (startedOnTemp && newConversationId) {
      migrateSharedToolCallsCacheSessionPrefixToConversation(
        toolCallsCacheKeyPrefix,
        newConversationId,
      );
      convId = newConversationId;
      commit('complete');
      rekeyEntry(streamKey, newConversationId);
      streamKey = newConversationId;
      onStart?.(newConversationId);
    } else if (startedOnTemp) {
      clearSharedToolCallsCacheSessionPrefix(toolCallsCacheKeyPrefix);
      commit('complete');
    } else {
      commit('complete');
    }

    onComplete?.(finalMessages.join(''));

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
      const messages = entry.snapshot.messages;
      const lastIndex = messages.length - 1;
      const nextMessages =
        lastIndex >= 0
          ? [
              ...messages.slice(0, lastIndex),
              { ...messages[lastIndex], isLoading: false },
            ]
          : messages;
      emit(conversationId, {
        messages: nextMessages,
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
