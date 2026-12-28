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

import type { MessageProps, SourcesCardProps } from '@patternfly/chatbot';

import { setSharedToolCallsCache } from '../hooks/toolCallsCacheStore';
import type { ReferencedDocuments, ToolCall } from '../types';
import {
  createBotMessage,
  createUserMessage,
  getTimestamp,
} from './lightspeed-chatbox-message-utils';
import {
  applyToolResultToToolCalls,
  normalizeToolCalls,
  parseSSEBuffer,
  parseToolCallFromEvent,
  parseToolResultFromEvent,
  toolCallIdKey,
} from './stream-event-helpers';

/** Chat / notebook stream message shape shared by both external stores. */
export type ExtendedMessageProps = MessageProps & { toolCalls?: ToolCall[] };

export type StreamTurnStatus =
  'idle' | 'streaming' | 'complete' | 'stopped' | 'error';

export interface SseTurnState {
  working: ExtendedMessageProps[];
  requestId: string;
  newConversationId: string;
  finalMessages: string[];
  pendingToolCalls: Record<string, ToolCall>;
  streamEnded: boolean;
}

export interface SeedTurnMessagesParams {
  seedMessages: ExtendedMessageProps[];
  prompt: string;
  userName?: string;
  avatar: string;
  botAvatar: string;
  selectedModel: string;
}

export function seedTurnMessages(
  params: SeedTurnMessagesParams,
): ExtendedMessageProps[] {
  const { seedMessages, prompt, userName, avatar, botAvatar, selectedModel } =
    params;
  return [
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
}

export function updateLastWorkingMessage(
  working: ExtendedMessageProps[],
  fn: (msg: ExtendedMessageProps) => ExtendedMessageProps,
): ExtendedMessageProps[] {
  if (working.length === 0) return working;
  const lastIndex = working.length - 1;
  return [...working.slice(0, lastIndex), fn({ ...working[lastIndex] })];
}

/** Clear loading on the last message (used by stop()). */
export function messagesWithLastNotLoading(
  messages: ExtendedMessageProps[],
): ExtendedMessageProps[] {
  const lastIndex = messages.length - 1;
  if (lastIndex < 0) return messages;
  return [
    ...messages.slice(0, lastIndex),
    { ...messages[lastIndex], isLoading: false },
  ];
}

export interface ApplySseTurnEventOptions {
  selectedModel: string;
  startedOnTemp: boolean;
  toolCallsCacheKeyPrefix: string;
  transformDocumentsToSources: (
    documents: ReferencedDocuments,
  ) => SourcesCardProps | undefined;
  /** Invoked after a `start` event updates request / conversation ids. */
  onStartEvent?: (ctx: {
    requestId: string;
    newConversationId: string;
  }) => void;
}

/**
 * Apply one parsed SSE `{ event, data }` to turn state.
 * Mutates `state` in place (working array replaced; pendingToolCalls updated).
 */
export function applySseTurnEvent(
  event: string,
  data: any,
  state: SseTurnState,
  options: ApplySseTurnEventOptions,
): void {
  const {
    selectedModel,
    startedOnTemp,
    toolCallsCacheKeyPrefix,
    transformDocumentsToSources,
    onStartEvent,
  } = options;

  if (event === 'start') {
    state.requestId = data?.request_id;
    if (startedOnTemp) {
      state.newConversationId = data?.conversation_id ?? '';
    }
    onStartEvent?.({
      requestId: state.requestId,
      newConversationId: state.newConversationId,
    });
    return;
  }

  if (event === 'tool_call') {
    const toolCall = parseToolCallFromEvent(data);
    if (toolCall && data.id !== null) {
      state.pendingToolCalls[toolCallIdKey(data.id)] = toolCall;
      const lastIndex = state.working.length - 1;
      const messageIndex = Math.floor(lastIndex / 2);
      state.working = updateLastWorkingMessage(state.working, last => {
        const nextToolCalls = [...normalizeToolCalls(last.toolCalls), toolCall];
        setSharedToolCallsCache(
          `${toolCallsCacheKeyPrefix}-${messageIndex}`,
          nextToolCalls,
        );
        return { ...last, toolCalls: nextToolCalls };
      });
    }
    return;
  }

  if (event === 'tool_result') {
    const result = parseToolResultFromEvent(data, state.pendingToolCalls);
    if (result) {
      const lastIndex = state.working.length - 1;
      const messageIndex = Math.floor(lastIndex / 2);
      state.working = updateLastWorkingMessage(state.working, last => {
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
      delete state.pendingToolCalls[result.toolIdKey];
    }
    return;
  }

  if (event === 'token') {
    const content = data?.token || '';
    state.finalMessages.push(content);
    state.working = updateLastWorkingMessage(state.working, last => {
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
    return;
  }

  if (event === 'interrupted') {
    if (startedOnTemp && data?.conversation_id) {
      state.newConversationId = data.conversation_id;
    }
    state.working = updateLastWorkingMessage(state.working, last => ({
      ...last,
      isLoading: false,
    }));
    state.streamEnded = true;
    return;
  }

  if (event === 'end') {
    const documents = data?.referenced_documents || [];
    const sources = transformDocumentsToSources(documents);
    state.working = updateLastWorkingMessage(state.working, last => ({
      ...last,
      isLoading: false,
      ...(sources ? { sources } : {}),
    }));
  }
}

export interface ConsumeSseTurnReaderOptions {
  reader: ReadableStreamDefaultReader<Uint8Array>;
  isStale: () => boolean;
  state: SseTurnState;
  eventOptions: ApplySseTurnEventOptions;
  /** Called after each batch of events so the store can commit/emit. */
  onBatch?: (state: SseTurnState) => void;
  onParseError?: (error: unknown) => void;
  /**
   * When true (notebook), flush a trailing incomplete buffer as a final
   * `end` event after the reader closes.
   */
  processTrailingBuffer?: boolean;
  /** Wrap each event in try/catch (chat) vs fail-open (notebook). */
  catchEventErrors?: boolean;
}

/**
 * Read an SSE byte stream and apply chat/notebook turn events to `state`.
 * Returns early (without throwing) when `isStale()` becomes true.
 */
export async function consumeSseTurnReader(
  options: ConsumeSseTurnReaderOptions,
): Promise<void> {
  const {
    reader,
    isStale,
    state,
    eventOptions,
    onBatch,
    onParseError,
    processTrailingBuffer = false,
    catchEventErrors = false,
  } = options;

  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (!state.streamEnded) {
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
      onParseError?.(parseErrors[0]);
    }

    for (const { event, data } of parsedEvents) {
      if (catchEventErrors) {
        try {
          applySseTurnEvent(event, data, state, eventOptions);
        } catch (error) {
          onParseError?.(error);
        }
      } else {
        applySseTurnEvent(event, data, state, eventOptions);
      }
      onBatch?.(state);
      if (state.streamEnded) break;
    }
    if (state.streamEnded) break;
  }

  if (processTrailingBuffer && !isStale()) {
    const trailing = buffer.trim();
    if (trailing) {
      const { events: trailingEvents } = parseSSEBuffer(`${trailing}\n\n`);
      for (const { event, data } of trailingEvents) {
        if (event === 'end') {
          applySseTurnEvent(event, data, state, eventOptions);
          onBatch?.(state);
        }
      }
    }
  }
}

/**
 * English fallback when callers do not inject a localized string
 * (`conversation.stream.error`). Prefer passing `userMessage` from React via `t()`.
 */
export const STREAM_ERROR_USER_MESSAGE =
  'Something went wrong while generating the response. Please try again.';

export function applyStreamErrorToLastMessage(
  working: ExtendedMessageProps[],
  userMessage: string = STREAM_ERROR_USER_MESSAGE,
): ExtendedMessageProps[] {
  return updateLastWorkingMessage(working, last => ({
    ...last,
    isLoading: false,
    content: `${last.content ?? ''}${userMessage}`,
    error: { title: userMessage },
    timestamp: getTimestamp(Date.now()),
  }));
}

export function createInitialSseTurnState(
  working: ExtendedMessageProps[],
): SseTurnState {
  return {
    working,
    requestId: '',
    newConversationId: '',
    finalMessages: [],
    pendingToolCalls: {},
    streamEnded: false,
  };
}
