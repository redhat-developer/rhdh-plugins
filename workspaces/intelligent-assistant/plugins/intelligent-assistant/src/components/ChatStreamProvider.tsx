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
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
} from 'react';

import {
  ChatSendParams,
  ChatStreamSnapshot,
  ChatStreamStore,
  createChatStreamStore,
} from './chatStreamStore';

const ChatStreamContext = createContext<ChatStreamStore | null>(null);

/**
 * Owns the chat stream store above the display-mode remount boundary.
 * Must wrap every `LightspeedChat` mount (overlay/docked/fullscreen).
 *
 * Pass `store` to reuse an instance across remounts in tests.
 */
export const ChatStreamProvider = ({
  children,
  store: externalStore,
}: PropsWithChildren<{ store?: ChatStreamStore }>) => {
  const storeRef = useRef<ChatStreamStore>();
  if (!storeRef.current) {
    storeRef.current = externalStore ?? createChatStreamStore();
  }

  useEffect(() => {
    if (externalStore) {
      return undefined;
    }
    const store = storeRef.current;
    return () => store?.clearAll();
  }, [externalStore]);

  return (
    <ChatStreamContext.Provider value={storeRef.current}>
      {children}
    </ChatStreamContext.Provider>
  );
};

export function useChatStreamStore(): ChatStreamStore {
  const store = useContext(ChatStreamContext);
  if (!store) {
    throw new Error(
      'useChatStreamStore must be used within a ChatStreamProvider',
    );
  }
  return store;
}

export function useOptionalChatStreamStore(): ChatStreamStore | null {
  return useContext(ChatStreamContext);
}

export interface UseChatStreamResult extends ChatStreamSnapshot {
  send: (params: ChatSendParams) => void;
  stop: () => void;
  clear: () => void;
}

/**
 * Subscribe a component to a conversation's stream. Survives remounts because
 * the store lives above the unmount boundary.
 */
export function useChatStream(conversationId: string): UseChatStreamResult {
  const store = useChatStreamStore();

  const subscribe = useCallback(
    (listener: () => void) => store.subscribe(conversationId, listener),
    [store, conversationId],
  );
  const getSnapshot = useCallback(
    () => store.getSnapshot(conversationId),
    [store, conversationId],
  );

  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const send = useCallback(
    (params: ChatSendParams) => store.send(params),
    [store],
  );
  const stop = useCallback(
    () => store.stop(conversationId),
    [store, conversationId],
  );
  const clear = useCallback(
    () => store.clear(conversationId),
    [store, conversationId],
  );

  return { ...snapshot, send, stop, clear };
}
