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
  ChatSendParams,
  ChatStreamStore,
  createChatStreamStore,
} from '../chatStreamStore';

jest.mock('../../utils/queryClient', () => ({
  __esModule: true,
  default: {
    setQueryData: jest.fn(),
    invalidateQueries: jest.fn(),
  },
}));

jest.mock('../../hooks/toolCallsCacheStore', () => ({
  clearSharedToolCallsCacheSessionPrefix: jest.fn(),
  migrateSharedToolCallsCacheSessionPrefixToConversation: jest.fn(),
  setSharedToolCallsCache: jest.fn(),
}));

jest.mock('../../utils/stream-event-helpers', () => ({
  ...jest.requireActual('../../utils/stream-event-helpers'),
  createTempToolCallsCacheSessionPrefix: () => 'lightspeed-temp:test-prefix',
}));

function encodeSSE(event: string, data: Record<string, any>): Uint8Array {
  const json = JSON.stringify({ event, data });
  return new TextEncoder().encode(`data:${json}\n\n`);
}

function createMockReader(
  chunks: Uint8Array[],
): ReadableStreamDefaultReader<Uint8Array> {
  let index = 0;
  return {
    read: jest.fn(async () => {
      if (index >= chunks.length) {
        return { done: true as const, value: undefined };
      }
      const value = chunks[index++];
      return { done: false as const, value };
    }),
    releaseLock: jest.fn(),
    cancel: jest.fn(),
    closed: Promise.resolve(undefined),
  } as unknown as ReadableStreamDefaultReader<Uint8Array>;
}

function createDeferredReader(): {
  reader: ReadableStreamDefaultReader<Uint8Array>;
  push: (chunk: Uint8Array) => void;
  end: () => void;
} {
  const pending: Array<{
    resolve: (r: ReadableStreamReadResult<Uint8Array>) => void;
  }> = [];
  const buffer: Uint8Array[] = [];
  let ended = false;

  const reader = {
    read: jest.fn(
      () =>
        new Promise<ReadableStreamReadResult<Uint8Array>>(resolve => {
          if (buffer.length > 0) {
            resolve({ done: false, value: buffer.shift()! });
          } else if (ended) {
            resolve({ done: true, value: undefined } as any);
          } else {
            pending.push({ resolve });
          }
        }),
    ),
    releaseLock: jest.fn(),
    cancel: jest.fn(),
    closed: Promise.resolve(undefined),
  } as unknown as ReadableStreamDefaultReader<Uint8Array>;

  return {
    reader,
    push(chunk: Uint8Array) {
      if (pending.length > 0) {
        pending.shift()!.resolve({ done: false, value: chunk });
      } else {
        buffer.push(chunk);
      }
    },
    end() {
      ended = true;
      for (const p of pending) {
        p.resolve({ done: true, value: undefined } as any);
      }
      pending.length = 0;
    },
  };
}

function makeParams(overrides?: Partial<ChatSendParams>): ChatSendParams {
  return {
    prompt: 'hello',
    seedMessages: [],
    conversationId: 'conv-1',
    userName: 'user',
    avatar: 'avatar.png',
    botAvatar: 'bot.png',
    selectedModel: 'model-a',
    selectedProvider: 'provider-a',
    attachments: [],
    createMessage: jest.fn(),
    ...overrides,
  };
}

async function flushMicrotasks() {
  await new Promise(resolve => setTimeout(resolve, 0));
}

describe('chatStreamStore', () => {
  let store: ChatStreamStore;

  beforeEach(() => {
    store = createChatStreamStore();
  });

  it('returns idle snapshot for unknown conversations', () => {
    const snap = store.getSnapshot('unknown');
    expect(snap.status).toBe('idle');
    expect(snap.messages).toEqual([]);
  });

  it('snapshot and stream survive subscribe/unsubscribe/re-subscribe (remount)', async () => {
    const { reader, push, end } = createDeferredReader();
    const createMessage = jest.fn().mockResolvedValue(reader);
    const listener1 = jest.fn();
    const unsub = store.subscribe('conv-1', listener1);

    store.send(makeParams({ createMessage }));
    push(encodeSSE('token', { token: 'hi' }));
    await flushMicrotasks();

    expect(store.getSnapshot('conv-1').status).toBe('streaming');
    expect(store.getActiveStreamingConversationId()).toBe('conv-1');
    expect(
      String(store.getSnapshot('conv-1').messages.at(-1)?.content),
    ).toContain('hi');

    // Simulate display-mode remount: unsubscribe then re-subscribe
    unsub();
    const listener2 = jest.fn();
    store.subscribe('conv-1', listener2);

    push(encodeSSE('token', { token: ' there' }));
    await flushMicrotasks();
    end();
    await flushMicrotasks();

    expect(listener2).toHaveBeenCalled();
    const snap = store.getSnapshot('conv-1');
    expect(snap.status).toBe('complete');
    expect(String(snap.messages.at(-1)?.content)).toContain('hi there');
  });

  it('does not abort stream on unsubscribe', async () => {
    const { reader, push, end } = createDeferredReader();
    const createMessage = jest.fn().mockResolvedValue(reader);

    store.send(makeParams({ createMessage }));
    const unsub = store.subscribe('conv-1', jest.fn());
    unsub();

    push(encodeSSE('token', { token: 'still' }));
    await flushMicrotasks();
    end();
    await flushMicrotasks();

    expect(store.getSnapshot('conv-1').status).toBe('complete');
    expect(
      String(store.getSnapshot('conv-1').messages.at(-1)?.content),
    ).toContain('still');
  });

  it('stop aborts streaming and clears active id', async () => {
    const { reader, push } = createDeferredReader();
    const createMessage = jest.fn().mockResolvedValue(reader);

    store.send(makeParams({ createMessage }));
    push(encodeSSE('start', { request_id: 'req-1' }));
    await flushMicrotasks();

    expect(store.getActiveStreamingConversationId()).toBe('conv-1');
    store.stop('conv-1');

    expect(store.getSnapshot('conv-1').status).toBe('stopped');
    expect(store.getActiveStreamingConversationId()).toBeNull();
  });

  it('migrates TEMP conversation id on start and notifies onStart', async () => {
    const onStart = jest.fn();
    const reader = createMockReader([
      encodeSSE('start', {
        request_id: 'req-temp',
        conversation_id: 'real-conv',
      }),
      encodeSSE('token', { token: 'ok' }),
      encodeSSE('end', { referenced_documents: [] }),
    ]);
    const createMessage = jest.fn().mockResolvedValue(reader);

    store.send(
      makeParams({
        conversationId: TEMP_CONVERSATION_ID,
        createMessage,
        onStart,
      }),
    );
    await flushMicrotasks();

    expect(onStart).toHaveBeenCalledWith('real-conv');
    expect(store.getSnapshot(TEMP_CONVERSATION_ID).status).toBe('idle');
    expect(store.getSnapshot('real-conv').status).toBe('complete');
    expect(
      String(store.getSnapshot('real-conv').messages.at(-1)?.content),
    ).toContain('ok');
  });

  it('maps referenced_documents to sources with ragSource (no JSX headerContent)', async () => {
    const reader = createMockReader([
      encodeSSE('start', { request_id: 'req-rag' }),
      encodeSSE('token', { token: 'answer' }),
      encodeSSE('end', {
        referenced_documents: [
          {
            doc_title: 'my-knowledge.md',
            doc_url: 'https://example.com/my-knowledge.md',
            source: 'my-knowledge',
          },
        ],
      }),
    ]);
    const createMessage = jest.fn().mockResolvedValue(reader);

    store.send(makeParams({ createMessage }));
    await flushMicrotasks();

    const last = store.getSnapshot('conv-1').messages.at(-1) as {
      sources?: {
        sources: Array<{ ragSource?: string; headerContent?: unknown }>;
      };
    };
    expect(last?.sources?.sources?.[0]?.ragSource).toBe('my-knowledge');
    // Store stays CSS-clean; RagSourceLabel pills are added in the chat UI layer.
    expect(last?.sources?.sources?.[0]?.headerContent).toBeUndefined();
  });

  it('passes AbortSignal to createMessage and aborts it on stop', async () => {
    let seenSignal: AbortSignal | undefined;
    const { reader } = createDeferredReader();
    const createMessage = jest.fn(
      async (_vars: unknown, options?: { signal?: AbortSignal }) => {
        seenSignal = options?.signal;
        return reader;
      },
    );

    store.send(makeParams({ createMessage }));
    await flushMicrotasks();

    expect(seenSignal).toBeDefined();
    expect(seenSignal?.aborted).toBe(false);

    store.stop('conv-1');
    expect(seenSignal?.aborted).toBe(true);
    expect(store.getSnapshot('conv-1').status).toBe('stopped');
  });

  it('sets error status with user-facing message when createMessage throws', async () => {
    const createMessage = jest
      .fn()
      .mockRejectedValue(new Error('network failure'));

    store.send(makeParams({ createMessage }));
    await flushMicrotasks();

    const snap = store.getSnapshot('conv-1');
    expect(snap.status).toBe('error');
    const last = snap.messages.at(-1);
    expect(last?.isLoading).toBe(false);
    expect(String(last?.content)).toContain(
      'Something went wrong while generating the response. Please try again.',
    );
    expect(String(last?.content)).not.toContain('network failure');
  });

  it('old stream cannot overwrite new stream messages on rapid send', async () => {
    const { reader: reader1, push: push1, end: end1 } = createDeferredReader();
    const { reader: reader2, push: push2, end: end2 } = createDeferredReader();

    const createMessage1 = jest.fn().mockResolvedValue(reader1);
    const createMessage2 = jest.fn().mockResolvedValue(reader2);

    store.send(makeParams({ prompt: 'first', createMessage: createMessage1 }));
    await flushMicrotasks();

    store.send(makeParams({ prompt: 'second', createMessage: createMessage2 }));
    await flushMicrotasks();

    push1(encodeSSE('token', { token: 'stale data from run 1' }));
    end1();
    await flushMicrotasks();

    push2(encodeSSE('token', { token: 'fresh' }));
    end2();
    await flushMicrotasks();

    const snap = store.getSnapshot('conv-1');
    expect(snap.status).toBe('complete');
    const lastMsg = snap.messages[snap.messages.length - 1];
    expect(lastMsg.content).toContain('fresh');
    expect(lastMsg.content).not.toContain('stale');
  });

  it('clearAll during stream leaves conversation idle and ignores late tokens', async () => {
    const { reader, push, end } = createDeferredReader();
    const createMessage = jest.fn().mockResolvedValue(reader);

    store.send(makeParams({ createMessage }));
    push(encodeSSE('token', { token: 'hi' }));
    await flushMicrotasks();
    expect(store.getSnapshot('conv-1').status).toBe('streaming');

    store.clearAll();
    expect(store.getSnapshot('conv-1').status).toBe('idle');
    expect(store.getActiveStreamingConversationId()).toBeNull();

    push(encodeSSE('token', { token: 'late' }));
    end();
    await flushMicrotasks();

    expect(store.getSnapshot('conv-1').status).toBe('idle');
    expect(store.getSnapshot('conv-1').messages).toEqual([]);
  });

  it('handles interrupted event and clears loading', async () => {
    const reader = createMockReader([
      encodeSSE('start', {
        request_id: 'req-int',
        conversation_id: 'real-from-interrupt',
      }),
      encodeSSE('token', { token: 'partial' }),
      encodeSSE('interrupted', {
        conversation_id: 'real-from-interrupt',
      }),
    ]);
    const createMessage = jest.fn().mockResolvedValue(reader);
    const onStart = jest.fn();

    store.send(
      makeParams({
        conversationId: TEMP_CONVERSATION_ID,
        createMessage,
        onStart,
      }),
    );
    await flushMicrotasks();

    expect(onStart).toHaveBeenCalledWith('real-from-interrupt');
    const snap = store.getSnapshot('real-from-interrupt');
    expect(snap.status).toBe('complete');
    expect(snap.messages.at(-1)?.isLoading).toBe(false);
    expect(String(snap.messages.at(-1)?.content)).toContain('partial');
  });
});
