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

import {
  RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { useApi } from '@backstage/core-plugin-api';

import { useTheme } from '@mui/material/styles';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import { lightspeedApiRef } from '../api/api';
import { useChatStreamStore } from '../components/ChatStreamProvider';
import type { ExtendedMessageProps } from '../components/chatStreamStore';
import { ScrollContainerHandle } from '../components/LightspeedChatBox';
import { TEMP_CONVERSATION_ID } from '../const';
import botAvatarDark from '../images/bot-avatar-dark.svg';
import botAvatarLight from '../images/bot-avatar.svg';
import userAvatar from '../images/user-avatar.svg';
import { Attachment, BaseMessage, LCSConversation } from '../types';
import {
  createBotMessage,
  createUserMessage,
  enrichMessagesWithRagLabels,
  getConversationsData,
  transformDocumentsToSources,
} from '../utils/lightspeed-chatbox-utils';
import { getSharedToolCallsCache } from './toolCallsCacheStore';
import {
  CreateMessageVariables,
  useCreateConversationMessage,
} from './useCreateCoversationMessage';
import { useTranslation } from './useTranslation';

// Fetch all conversation messages
export const useFetchConversationMessages = (
  currentConversation: string,
): UseQueryResult<BaseMessage[] | undefined, Error> => {
  const lightspeedApi = useApi(lightspeedApiRef);
  return useQuery({
    queryKey: ['conversationMessages', currentConversation],
    queryFn: currentConversation
      ? async () => {
          const response =
            await lightspeedApi.getConversationMessages(currentConversation);

          return response;
        }
      : undefined,
    retry: false,
  });
};

type Conversations = { [_key: string]: ExtendedMessageProps[] };

export type UseConversationMessagesReturn = {
  conversationMessages: ExtendedMessageProps[];
  handleInputPrompt: (
    prompt: string,
    attachments?: Attachment[],
  ) => Promise<void>;
  /** Abort the in-flight stream for the active/streaming conversation (store). */
  stopStreaming: () => void;
  conversations: Conversations;
  scrollToBottomRef: RefObject<ScrollContainerHandle | null>;
  streamingConversationId: string | null;
  /** True while the viewed conversation has an in-flight store stream. */
  isStreaming: boolean;
  /** Server request id for the active stream (survives display-mode remount). */
  streamRequestId: string;
  data?: BaseMessage[] | undefined;
  error: Error | null;
  isPending: boolean;
  isFetching: boolean;
  isSuccess: boolean;
  isError: boolean;
  status: 'pending' | 'error' | 'success';
  refetch: () => void;
};

function historyToMessages(
  conversationsData: BaseMessage[],
  currentConversation: string,
  avatar: string,
  userName: string | undefined,
  botAvatar: string,
  selectedModel: string,
): ExtendedMessageProps[] {
  const messages: ExtendedMessageProps[] = [];
  for (let i = 0; i < conversationsData.length; i++) {
    const [userMessage, aiMessage] = getConversationsData(
      conversationsData[i] as unknown as LCSConversation,
    );

    const userMsg = createUserMessage({
      avatar,
      name: userName,
      content: userMessage.content,
      timestamp: userMessage.timestamp,
    });

    const botMsg = createBotMessage({
      avatar: botAvatar,
      isLoading: false,
      name: conversationsData[i].model ?? selectedModel,
      content: aiMessage.content,
      timestamp: aiMessage.timestamp,
      sources: transformDocumentsToSources(
        aiMessage?.referenced_documents ?? [],
      ),
    });

    const cacheKey = `${currentConversation}-${i}`;
    const cachedToolCalls = getSharedToolCallsCache(cacheKey);
    if (cachedToolCalls && cachedToolCalls.length > 0) {
      botMsg.toolCalls = cachedToolCalls;
    }

    messages.push(userMsg, botMsg);
  }
  return messages;
}

/**
 * Fetches messages for a conversation and owns send/stream via the chat stream
 * store ({@link ChatStreamProvider} — required; survives display-mode remounts).
 *
 * @param conversationId - Active conversation id (may be the provisional temp id).
 * @param userName - Display name for user messages.
 * @param selectedModel - Model name for the bot turn.
 * @param selectedProvider - Provider id for createMessage.
 * @param avatar - User avatar URL.
 * @param onComplete - Fired when a stream finishes (success or error).
 * @param onStart - Fired when a TEMP conversation migrates to a real id.
 * @param createMessageOverride - Optional test/override for createMessage.
 * @param onRequestIdReady - Fired when the SSE start event provides a request id.
 */
export const useConversationMessages = (
  conversationId: string,
  userName: string | undefined,
  selectedModel: string,
  selectedProvider: string,
  avatar: string = userAvatar,
  onComplete?: (message: string) => void,
  onStart?: (conversation_id: string) => void,
  createMessageOverride?: (
    vars: CreateMessageVariables,
  ) => Promise<ReadableStreamDefaultReader<Uint8Array>>,
  onRequestIdReady?: (request_id: string, conversation_id?: string) => void,
): UseConversationMessagesReturn => {
  const theme = useTheme();
  const { t } = useTranslation();
  const botAvatar =
    theme.palette.mode === 'dark' ? botAvatarDark : botAvatarLight;
  const { mutateAsync: defaultCreateMessage } = useCreateConversationMessage();
  const createMessage = createMessageOverride ?? defaultCreateMessage;
  const scrollToBottomRef = useRef<ScrollContainerHandle>(null);
  const chatStore = useChatStreamStore();
  const streamErrorMessage = t('conversation.stream.error');

  // Subscribe/history keyed directly by the prop — do not mirror into useState
  // (a lagged currentConversation left the previous stream transcript on screen
  // after sidebar switches → duplicate user bubbles / e2e strict-mode failures).
  const [historyByConversation, setHistoryByConversation] =
    useState<Conversations>({
      [conversationId]: [],
    });

  useLayoutEffect(() => {
    setHistoryByConversation(prev => {
      if (conversationId === TEMP_CONVERSATION_ID) {
        // Keep any in-flight temp transcript from the store; history stays empty.
        return prev[TEMP_CONVERSATION_ID]
          ? prev
          : { ...prev, [TEMP_CONVERSATION_ID]: [] };
      }
      if (prev[conversationId]) return prev;
      return {
        ...prev,
        [conversationId]: [],
      };
    });
  }, [conversationId]);

  const { data: conversationsData = [], ...queryProps } =
    useFetchConversationMessages(conversationId);

  useEffect(() => {
    if (!Array.isArray(conversationsData) || conversationsData.length === 0) {
      return;
    }

    const history = historyToMessages(
      conversationsData,
      conversationId,
      avatar,
      userName,
      botAvatar,
      selectedModel,
    );

    setHistoryByConversation(prev => ({
      ...prev,
      [conversationId]: history,
    }));
  }, [
    conversationsData,
    userName,
    avatar,
    botAvatar,
    conversationId,
    selectedModel,
  ]);

  const subscribeConversation = useCallback(
    (listener: () => void) => chatStore.subscribe(conversationId, listener),
    [chatStore, conversationId],
  );

  const getConversationSnapshot = useCallback(
    () => chatStore.getSnapshot(conversationId),
    [chatStore, conversationId],
  );

  const streamSnapshot = useSyncExternalStore(
    subscribeConversation,
    getConversationSnapshot,
    getConversationSnapshot,
  );

  const subscribeActive = useCallback(
    (listener: () => void) => chatStore.subscribeActive(listener),
    [chatStore],
  );
  const getActiveStreamingId = useCallback(
    () => chatStore.getActiveStreamingConversationId(),
    [chatStore],
  );

  const streamingConversationId = useSyncExternalStore(
    subscribeActive,
    getActiveStreamingId,
    getActiveStreamingId,
  );

  const historyMessages = useMemo(
    () => historyByConversation[conversationId] ?? [],
    [historyByConversation, conversationId],
  );

  const conversationMessages = useMemo((): ExtendedMessageProps[] => {
    const snap = streamSnapshot;
    let raw: ExtendedMessageProps[];
    if (snap.status === 'idle') {
      raw = historyMessages;
    } else if (snap.status === 'streaming' || snap.status === 'stopped') {
      raw = snap.messages as ExtendedMessageProps[];
    } else if (snap.status === 'complete' || snap.status === 'error') {
      raw =
        historyMessages.length >= snap.messages.length
          ? historyMessages
          : (snap.messages as ExtendedMessageProps[]);
    } else {
      raw = historyMessages;
    }
    // Store keeps sources CSS-clean; attach RagSourceLabel pills in the chat UI.
    return enrichMessagesWithRagLabels(raw);
  }, [streamSnapshot, historyMessages]);

  const conversations = useMemo(() => {
    const next: Conversations = { ...historyByConversation };
    const omitEmptyTemp =
      conversationId === TEMP_CONVERSATION_ID &&
      conversationMessages.length === 0 &&
      !Object.prototype.hasOwnProperty.call(
        historyByConversation,
        TEMP_CONVERSATION_ID,
      );

    if (!omitEmptyTemp) {
      next[conversationId] = conversationMessages;
    } else {
      delete next[TEMP_CONVERSATION_ID];
    }

    if (streamingConversationId && streamingConversationId !== conversationId) {
      const other = chatStore.getSnapshot(streamingConversationId);
      if (other.status !== 'idle' && other.messages.length > 0) {
        next[streamingConversationId] = enrichMessagesWithRagLabels(
          other.messages as ExtendedMessageProps[],
        );
      }
    }

    // After TEMP→real rekey, the entry moves under the real id while the view
    // may still be on TEMP until onStart updates the parent.
    if (
      streamSnapshot.conversationId &&
      streamSnapshot.conversationId !== conversationId &&
      streamSnapshot.messages.length > 0
    ) {
      next[streamSnapshot.conversationId] = enrichMessagesWithRagLabels(
        streamSnapshot.messages as ExtendedMessageProps[],
      );
    }

    return next;
  }, [
    historyByConversation,
    conversationId,
    conversationMessages,
    chatStore,
    streamingConversationId,
    streamSnapshot,
  ]);

  const handleInputPrompt = useCallback(
    async (prompt: string, attachments: Attachment[] = []) => {
      const seedMessages =
        streamSnapshot.status !== 'idle' &&
        streamSnapshot.messages.length > 0 &&
        (streamSnapshot.status === 'complete' ||
          streamSnapshot.status === 'error' ||
          streamSnapshot.status === 'stopped')
          ? (streamSnapshot.messages as ExtendedMessageProps[])
          : historyMessages;

      chatStore.send({
        prompt,
        seedMessages,
        conversationId,
        userName,
        avatar,
        botAvatar,
        selectedModel,
        selectedProvider,
        attachments,
        createMessage: (vars, options) =>
          createMessage({ ...vars, signal: options?.signal }),
        onComplete,
        onStart: (id: string) => {
          const streamed = chatStore.getSnapshot(id).messages;
          setHistoryByConversation(prev => {
            const next = {
              ...prev,
              [id]:
                streamed.length > 0
                  ? (streamed as ExtendedMessageProps[])
                  : (prev[TEMP_CONVERSATION_ID] ?? prev[id] ?? []),
            };
            // Defer TEMP removal so conversationId sync can settle (same as before).
            setTimeout(() => {
              setHistoryByConversation(p => {
                const { [TEMP_CONVERSATION_ID]: _, ...rest } = p;
                return rest;
              });
            }, 0);
            return next;
          });
          onStart?.(id);
        },
        onRequestIdReady,
        errorMessage: streamErrorMessage,
      });

      setTimeout(() => {
        scrollToBottomRef.current?.scrollToBottom();
      }, 0);
    },
    [
      chatStore,
      streamSnapshot,
      historyMessages,
      conversationId,
      userName,
      avatar,
      botAvatar,
      selectedModel,
      selectedProvider,
      createMessage,
      onComplete,
      onStart,
      onRequestIdReady,
      streamErrorMessage,
    ],
  );

  const stopStreaming = useCallback(() => {
    const id = streamingConversationId ?? conversationId;
    chatStore.stop(id);
  }, [chatStore, streamingConversationId, conversationId]);

  let streamRequestId = '';
  if (streamSnapshot.status === 'streaming') {
    streamRequestId = streamSnapshot.requestId;
  } else if (streamingConversationId) {
    streamRequestId = chatStore.getSnapshot(streamingConversationId).requestId;
  }

  // Drive Stop/send UI from store status (notebook pattern), not local flags.
  // Match by map key or resolved snapshot conversationId (TEMP → real before rekey).
  const activeStreamSnap = streamingConversationId
    ? chatStore.getSnapshot(streamingConversationId)
    : undefined;
  const isStreaming =
    streamSnapshot.status === 'streaming' ||
    (activeStreamSnap?.status === 'streaming' &&
      (streamingConversationId === conversationId ||
        activeStreamSnap.conversationId === conversationId));

  return {
    conversationMessages,
    handleInputPrompt,
    stopStreaming,
    conversations,
    scrollToBottomRef,
    streamingConversationId,
    isStreaming,
    streamRequestId,
    ...queryProps,
  };
};
