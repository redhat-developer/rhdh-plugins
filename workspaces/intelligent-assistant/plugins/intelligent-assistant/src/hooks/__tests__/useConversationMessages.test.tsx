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

import { useApi } from '@backstage/core-plugin-api';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';

import { ChatStreamProvider } from '../../components/ChatStreamProvider';
import { createChatStreamStore } from '../../components/chatStreamStore';
import { TEMP_CONVERSATION_ID } from '../../const';
import { getTimestamp } from '../../utils/lightspeed-chatbox-message-utils';
import { resetSharedToolCallsCacheStoreForTests } from '../toolCallsCacheStore';
import {
  useConversationMessages,
  useFetchConversationMessages,
} from '../useConversationMessages';

jest.mock('../../utils/lightspeed-chatbox-message-utils', () => ({
  ...jest.requireActual('../../utils/lightspeed-chatbox-message-utils'),
  getTimestamp: jest.fn(),
}));

jest.mock('@backstage/core-plugin-api', () => ({
  ...jest.requireActual('@backstage/core-plugin-api'),
  useApi: jest.fn(),
}));

jest.mock('../useTranslation', () => ({
  useTranslation: () => ({
    t: (key: string) =>
      key === 'conversation.stream.error'
        ? 'Something went wrong while generating the response. Please try again.'
        : key,
  }),
}));

const mockLightspeedApi = {
  getConversations: jest.fn(),
  getConversationMessages: jest.fn(),
};

(useApi as jest.Mock).mockReturnValue(mockLightspeedApi);

// Create a query client with no retries for test purposes
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      experimental_prefetchInRender: true,
    },
  },
});

type SSEEvent = {
  event: string;
  data: Record<string, any>;
};

const createSSEStream = (events: SSEEvent[]): string => {
  return `${events
    .map(({ event, data }) => `data: ${JSON.stringify({ event, data })}\n\n`)
    .join('')}\n`;
};

const generateSSEFromText = (
  text: string,
  conversationId: string = '5f8c430b-b006-4567-a89d-fdf0ab34f800',
): string => {
  const events: SSEEvent[] = [];

  events.push({
    event: 'start',
    data: { conversation_id: conversationId },
  });

  const tokens = text.match(/(\s+|[^\s]+)/g) || [];

  // Add token events
  tokens.forEach((token, index) => {
    events.push({
      event: 'token',
      data: { id: index, token, role: 'inference' },
    });
  });

  return createSSEStream(events);
};
const wrapper = ({
  children,
}: {
  conversationId?: string;
  children?: React.ReactNode;
}): any => (
  <QueryClientProvider client={queryClient}>
    <ChatStreamProvider>{children}</ChatStreamProvider>
  </QueryClientProvider>
);

describe('useFetchConversations', () => {
  afterEach(() => {
    jest.clearAllMocks();
    queryClient.clear();
  });

  it('should return conversations data when fetch is successful', async () => {
    const mockData = [{ id: '1', content: 'Hello' }];
    mockLightspeedApi.getConversationMessages.mockResolvedValueOnce(mockData);

    const { result } = renderHook(() => useFetchConversationMessages('123'), {
      wrapper,
    });

    // Wait for the query to resolve
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(mockData);
    expect(mockLightspeedApi.getConversationMessages).toHaveBeenCalledWith(
      '123',
    );
  });

  it('should handle loading state', async () => {
    mockLightspeedApi.getConversationMessages.mockImplementation(
      () => new Promise(() => {}),
    );

    const { result } = renderHook(() => useFetchConversationMessages('123'), {
      wrapper,
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(true);
    });
  });

  it('should handle errors', async () => {
    mockLightspeedApi.getConversationMessages.mockImplementation(
      () => new Promise(() => {}),
    );
    const errorMessage = 'Failed to fetch conversations';
    mockLightspeedApi.getConversationMessages.mockRejectedValueOnce(
      new Error(errorMessage),
    );

    const { result } = renderHook(() => useFetchConversationMessages('123'), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeDefined();
    expect(result.current.error?.message ?? '').toBe(errorMessage);
  });
});

describe('useConversationMesages', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    resetSharedToolCallsCacheStoreForTests();
  });

  it('should initialize conversations with the given conversationId', () => {
    const { result } = renderHook(
      () =>
        useConversationMessages(
          'testConversationId',
          'test-user',
          'gpt-3',
          'avatar.png',
        ),
      {
        wrapper,
      },
    );

    expect(result.current.conversations).toEqual({
      testConversationId: [],
    });
  });

  it('should update current conversation when conversationId changes', () => {
    const { result, rerender } = renderHook(
      ({ conversationId }: { conversationId: any }) =>
        useConversationMessages(
          conversationId,
          'test-user-id',
          'gpt-3',
          'avatar.png',
        ),
      {
        wrapper,
        initialProps: { conversationId: 'initialConversationId' },
      },
    );

    expect(result.current.conversations).toEqual({
      initialConversationId: [],
    });

    rerender({ conversationId: 'updatedConversationId' });

    expect(result.current.conversations).toEqual(
      expect.objectContaining({
        updatedConversationId: [],
      }),
    );
  });

  it('should call onComplete when streaming is done', async () => {
    const onComplete = jest.fn();

    const lightSpeedApi = {
      createMessage: jest.fn().mockResolvedValue({
        read: jest
          .fn()
          .mockResolvedValueOnce({
            done: false,
            value: new TextEncoder().encode(
              generateSSEFromText('Hi test-user!'),
            ),
          })
          .mockResolvedValueOnce({ done: true, value: null }),
      }),
    };

    (useApi as jest.Mock).mockReturnValue(lightSpeedApi);

    const { result } = renderHook(
      () =>
        useConversationMessages(
          'initialConversationId',
          'test-user',
          'gpt-3',
          'openai',
          'user.png',
          onComplete,
        ),
      {
        wrapper,
      },
    );

    await act(async () => {
      await result.current.handleInputPrompt('Hello there!');
    });

    expect(onComplete).toHaveBeenCalledWith('Hi test-user!');
  });

  it('should handle the invalid json error', async () => {
    const onComplete = jest.fn();

    const mockApi = {
      createMessage: jest.fn().mockResolvedValue({
        read: jest
          .fn()
          .mockResolvedValueOnce({
            done: false,

            value: new TextEncoder().encode(
              `data: {"event": "start", "data": {"conversation_id": "5f8c430b-b006-4567-a89d-fdf0ab34f800"}}\n
data: {"event": "token", "data": {"id": 0, "token": "{{"key"\n
data: {"event": "token", "data": {"id": 1, "token": ": "value"}}\n
data: {"event": "token", "data": {"id": 2, "token": ""}}\n
`,
            ),
          })

          .mockResolvedValueOnce({ done: true, value: null }),
      }),
    };

    (useApi as jest.Mock).mockReturnValue(mockApi);

    const { result } = renderHook(
      () =>
        useConversationMessages(
          'testId',
          'test-user',
          'gpt-3',
          'openai',
          'user.png',
          onComplete,
        ),
      {
        wrapper,
      },
    );

    await act(async () => {
      await result.current.handleInputPrompt('Hello there!');
    });

    // Parse errors are logged only; onComplete still fires when the stream ends
    // (must not clear Stop/send UI mid-stream via a premature onComplete).
    await waitFor(() => {
      expect(onComplete).toHaveBeenCalled();
    });
    expect(onComplete).not.toHaveBeenCalledWith('Invalid JSON received');
  });

  it('should handle input prompt and update conversations with user and bot messages', async () => {
    const mockApi = {
      createMessage: jest.fn().mockResolvedValue({
        read: jest.fn().mockResolvedValue({ done: true, value: null }),
      }),
    };
    (useApi as jest.Mock).mockReturnValue(mockApi);

    const { result } = renderHook(
      () =>
        useConversationMessages(
          'testConversationId',
          'test-user',
          'gpt-3',
          'openai',
        ),
      {
        wrapper,
      },
    );

    const prompt = 'Hello, how are you?';
    const userTimestamp = '01/01/2024, 10:00:00';
    const botTimestamp = '01/01/2024, 10:00:01';

    (getTimestamp as jest.Mock)
      .mockReturnValueOnce(userTimestamp)
      .mockReturnValueOnce(botTimestamp);

    await act(async () => {
      await result.current.handleInputPrompt(prompt);
    });

    expect(result.current.conversations.testConversationId).toMatchObject([
      {
        role: 'user',
        content: prompt,
        timestamp: userTimestamp,
        avatar: 'user-avatar.svg',
        name: 'test-user',
        isLoading: false,
      },
      {
        role: 'bot',
        content: '',
        timestamp: '',
        avatar: 'bot-avatar.svg',
        name: 'gpt-3',
        isLoading: true,
      },
    ]);

    expect(mockApi.createMessage).toHaveBeenCalledWith(
      prompt,
      'gpt-3',
      'openai',
      'testConversationId',
      [],
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('should update last bot message in conversation after API response', async () => {
    const mockApi = {
      createMessage: jest.fn().mockResolvedValue({
        read: jest
          .fn()
          .mockResolvedValueOnce({
            done: false,
            value: new TextEncoder().encode(
              generateSSEFromText('Hi test-user!'),
            ),
          })
          .mockResolvedValueOnce({ done: true, value: null }),
      }),
    };

    (useApi as jest.Mock).mockReturnValue(mockApi);

    const { result } = renderHook(
      () =>
        useConversationMessages(
          'testConversationId',
          'test-user',
          'gpt-3',
          'openai',
          'avatar.png',
        ),
      { wrapper },
    );

    const prompt = 'Hello, how are you?';

    await act(async () => {
      await result.current.handleInputPrompt(prompt);
    });

    await waitFor(() => {
      expect(result.current.conversations.testConversationId).toEqual([
        expect.objectContaining({
          role: 'user',
          content: prompt,
        }),
        expect.objectContaining({
          role: 'bot',
          content: 'Hi test-user!',
          isLoading: false,
        }),
      ]);
    });
  });

  it('should surface API error if last bot message failed', async () => {
    const mockLsApiClient = {
      createMessage: jest
        .fn()
        .mockRejectedValue(new Error('Failed to create message')),
    };

    (useApi as jest.Mock).mockReturnValue(mockLsApiClient);

    const { result } = renderHook(
      () =>
        useConversationMessages(
          'testConversationID',
          'test-user',
          'gpt-3',
          'avatar.png',
        ),
      { wrapper },
    );

    const prompt = 'what is json?';

    await act(async () => {
      await result.current.handleInputPrompt(prompt);
    });

    await waitFor(() => {
      expect(result.current.conversations.testConversationID).toEqual([
        expect.objectContaining({
          role: 'user',
          content: prompt,
        }),
        expect.objectContaining({
          role: 'bot',
          content:
            'Something went wrong while generating the response. Please try again.',
          isLoading: false,
          error: {
            title:
              'Something went wrong while generating the response. Please try again.',
          },
        }),
      ]);
    });
  });

  it('should have scrollToBottomRef defined', async () => {
    queryClient.clear();
    const mockData = [
      {
        conversation_id: 'testConversationId',
        started_at: '2021-01-01T00:00:00Z',
        completed_at: '2021-01-01T00:01:00Z',
        messages: [
          {
            type: 'user',
            content: 'Hello!',
          },
          {
            type: 'assistant',
            content: 'Hi, How are you!',
          },
        ],
      },
    ];

    const mockLsApi = {
      getConversationMessages: jest.fn().mockResolvedValue(mockData),
    };

    (useApi as jest.Mock).mockReturnValue(mockLsApi);

    const { result } = renderHook(
      () =>
        useConversationMessages(
          'testConversationId',
          'test-user',
          'gpt-3',
          'avatar.png',
        ),
      {
        wrapper,
      },
    );
    await waitFor(() => {
      expect(result.current.conversations.testConversationId).toHaveLength(2);
      expect(result.current.scrollToBottomRef).toBeDefined();
    });
  });

  it('should handle switching between conversations multiple times', async () => {
    const onComplete = jest.fn();

    const lightSpeedApi = {
      createMessage: jest.fn().mockResolvedValue({
        read: jest
          .fn()
          .mockResolvedValueOnce({
            done: false,
            value: new TextEncoder().encode(
              generateSSEFromText('Hi from conversation 1!'),
            ),
          })
          .mockResolvedValueOnce({ done: true, value: null }),
      }),
    };

    (useApi as jest.Mock).mockReturnValue(lightSpeedApi);

    const { result, rerender } = renderHook(
      ({ conversationId }) =>
        useConversationMessages(
          conversationId,
          'test-user',
          'gpt-3',
          'openai',
          'user.png',
          onComplete,
        ),
      {
        initialProps: { conversationId: 'conversation1' },
        wrapper,
      },
    );

    // Handle input for the first conversation
    await act(async () => {
      await result.current.handleInputPrompt('Hello conversation 1!');
    });

    expect(onComplete).toHaveBeenCalledWith('Hi from conversation 1!');

    // Switch to the second conversation
    rerender({ conversationId: 'conversation2' });

    lightSpeedApi.createMessage.mockResolvedValueOnce({
      read: jest
        .fn()
        .mockResolvedValueOnce({
          done: false,
          value: new TextEncoder().encode(
            generateSSEFromText('Hi from conversation 2!'),
          ),
        })
        .mockResolvedValueOnce({ done: true, value: null }),
    });

    await act(async () => {
      await result.current.handleInputPrompt('Hello conversation 2!');
    });

    expect(onComplete).toHaveBeenCalledWith('Hi from conversation 2!');

    // Switch back to first conversation
    rerender({ conversationId: 'conversation1' });

    await act(async () => {
      await result.current.handleInputPrompt('Hello again, conversation 1!');
    });

    expect(onComplete).toHaveBeenCalledWith('Hi from conversation 1!');
  });

  it('should parse MCP-style tool_call and tool_result (name/args and content)', async () => {
    const toolCallId = 'mcp_list_67d3a067-e262-4bef-b467-6c82f622bd4a';
    const mcpStream = createSSEStream([
      {
        event: 'start',
        data: { conversation_id: 'conv-mcp' },
      },
      {
        event: 'tool_call',
        data: {
          id: toolCallId,
          name: 'mcp_list_tools',
          args: { server_label: 'mcp-integration-tools' },
          type: 'mcp_list_tools',
        },
      },
      {
        event: 'tool_result',
        data: {
          id: toolCallId,
          status: 'success',
          content: '{"server_label":"mcp-integration-tools","tools":[]}',
        },
      },
      {
        event: 'token',
        data: { id: 0, token: 'Done.' },
      },
    ]);

    const mockApi = {
      createMessage: jest.fn().mockResolvedValue({
        read: jest
          .fn()
          .mockResolvedValueOnce({
            done: false,
            value: new TextEncoder().encode(mcpStream),
          })
          .mockResolvedValueOnce({ done: true, value: null }),
      }),
    };
    (useApi as jest.Mock).mockReturnValue(mockApi);

    const { result } = renderHook(
      () =>
        useConversationMessages(
          'conv-mcp',
          'test-user',
          'gpt-4',
          'openai',
          'user.png',
        ),
      { wrapper },
    );

    await act(async () => {
      await result.current.handleInputPrompt('List MCP tools');
    });

    await waitFor(() => {
      const msgs = result.current.conversations['conv-mcp'];
      const bot = msgs?.[1];
      expect(bot?.toolCalls).toHaveLength(1);
      expect(bot?.toolCalls?.[0]).toEqual(
        expect.objectContaining({
          id: toolCallId,
          toolName: 'mcp_list_tools',
          arguments: { server_label: 'mcp-integration-tools' },
          response: '{"server_label":"mcp-integration-tools","tools":[]}',
          isLoading: false,
        }),
      );
      expect(bot?.content).toContain('Done.');
    });
  });

  it('should complete legacy tool_result when response field is omitted', async () => {
    const legacyStream = createSSEStream([
      {
        event: 'start',
        data: { conversation_id: 'conv-legacy-res' },
      },
      {
        event: 'tool_call',
        data: {
          id: 1,
          token: { tool_name: 'fetch-techdocs', arguments: { owner: 'a' } },
        },
      },
      {
        event: 'tool_result',
        data: { id: 1, token: { tool_name: 'fetch-techdocs' } },
      },
    ]);

    const mockApi = {
      createMessage: jest.fn().mockResolvedValue({
        read: jest
          .fn()
          .mockResolvedValueOnce({
            done: false,
            value: new TextEncoder().encode(legacyStream),
          })
          .mockResolvedValueOnce({ done: true, value: null }),
      }),
    };
    (useApi as jest.Mock).mockReturnValue(mockApi);

    const { result } = renderHook(
      () =>
        useConversationMessages(
          'conv-legacy-res',
          'test-user',
          'gpt-4',
          'openai',
          'user.png',
        ),
      { wrapper },
    );

    await act(async () => {
      await result.current.handleInputPrompt('techdocs');
    });

    await waitFor(() => {
      const msgs = result.current.conversations['conv-legacy-res'];
      const bot = msgs?.[1];
      expect(bot?.toolCalls?.[0]).toEqual(
        expect.objectContaining({
          toolName: 'fetch-techdocs',
          response: '',
          isLoading: false,
        }),
      );
    });
  });

  it('should resume streaming for the first conversation after switching back and complete', async () => {
    const onComplete = jest.fn();

    const lightSpeedApi = {
      createMessage: jest.fn().mockResolvedValue({
        read: jest
          .fn()
          .mockResolvedValueOnce({
            done: false,
            value: new TextEncoder().encode(
              generateSSEFromText('Hi from conversation 1 (part 1)!'),
            ),
          })
          .mockResolvedValueOnce({
            done: false,
            value: new TextEncoder().encode(
              generateSSEFromText('Hi from conversation 1 (part 2)!'),
            ),
          })
          .mockResolvedValueOnce({ done: true, value: null }),
      }),
    };

    (useApi as jest.Mock).mockReturnValue(lightSpeedApi);

    const { result, rerender } = renderHook(
      ({ conversationId }) =>
        useConversationMessages(
          conversationId,
          'test-user',
          'gpt-3',
          'openai',
          'user.png',
          onComplete,
        ),
      {
        initialProps: { conversationId: 'conversation1' },
        wrapper,
      },
    );

    // Start streaming for the first conversation
    await act(async () => {
      result.current.handleInputPrompt('Hello conversation 1!');
    });

    // Mock API response for the second conversation
    lightSpeedApi.createMessage.mockResolvedValueOnce({
      read: jest
        .fn()
        .mockResolvedValueOnce({
          done: false,
          value: new TextEncoder().encode(
            generateSSEFromText('Hi from conversation 2!'),
          ),
        })
        .mockResolvedValueOnce({ done: true, value: null }),
    });

    // Switch to the second conversation mid-stream
    rerender({ conversationId: 'conversation2' });

    await act(async () => {
      result.current.handleInputPrompt('Hello conversation 2!');
    });

    expect(onComplete).toHaveBeenCalledWith('Hi from conversation 2!');

    // Switch back to the first conversation
    rerender({ conversationId: 'conversation1' });

    await act(async () => {
      expect(onComplete).toHaveBeenCalledWith(
        'Hi from conversation 1 (part 1)!Hi from conversation 1 (part 2)!',
      );
    });
  });

  it('should handle interrupted event and migrate temp conversation to new id', async () => {
    const newConversationId = 'interrupted-conv-123';
    const onComplete = jest.fn();
    const onStart = jest.fn();

    mockLightspeedApi.getConversationMessages.mockResolvedValue([]);

    const interruptedStream = createSSEStream([
      { event: 'start', data: { conversation_id: newConversationId } },
      { event: 'token', data: { id: 0, token: 'Partial ', role: 'inference' } },
      {
        event: 'interrupted',
        data: { conversation_id: newConversationId },
      },
    ]);

    const lightSpeedApi = {
      ...mockLightspeedApi,
      createMessage: jest.fn().mockResolvedValue({
        read: jest
          .fn()
          .mockResolvedValueOnce({
            done: false,
            value: new TextEncoder().encode(interruptedStream),
          })
          .mockResolvedValueOnce({ done: true, value: null }),
      }),
    };

    (useApi as jest.Mock).mockReturnValue(lightSpeedApi);
    (getTimestamp as jest.Mock).mockReturnValue('01/01/2024, 10:00:00');

    const { result } = renderHook(
      () =>
        useConversationMessages(
          TEMP_CONVERSATION_ID,
          'test-user',
          'gpt-3',
          'openai',
          'user.png',
          onComplete,
          onStart,
        ),
      { wrapper },
    );

    await act(async () => {
      await result.current.handleInputPrompt('Hello');
    });

    await waitFor(() => {
      expect(onStart).toHaveBeenCalledWith(newConversationId);
    });
    expect(onComplete).toHaveBeenCalledWith('Partial ');
    expect(result.current.conversations[newConversationId]).toBeDefined();
    expect(result.current.conversations[newConversationId]).toHaveLength(2);
    // Temp removal is deferred via setTimeout(0); wait for it
    await waitFor(() => {
      expect(
        result.current.conversations[TEMP_CONVERSATION_ID],
      ).toBeUndefined();
    });
  });

  it('keeps streaming tokens across hook remount (display-mode switch)', async () => {
    mockLightspeedApi.getConversationMessages.mockResolvedValue([]);
    const onComplete = jest.fn();
    const sharedStore = createChatStreamStore();
    const remountWrapper = ({ children }: { children?: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <ChatStreamProvider store={sharedStore}>{children}</ChatStreamProvider>
      </QueryClientProvider>
    );

    let resolveSecondRead!: (value: IteratorResult<Uint8Array | null>) => void;
    const secondReadPromise = new Promise<IteratorResult<Uint8Array | null>>(
      resolve => {
        resolveSecondRead = resolve;
      },
    );

    const firstChunk = createSSEStream([
      {
        event: 'start',
        data: { request_id: 'req-remount', conversation_id: 'c1' },
      },
      { event: 'token', data: { id: 0, token: 'Hello ', role: 'inference' } },
    ]);
    const secondChunk = createSSEStream([
      { event: 'token', data: { id: 1, token: 'world!', role: 'inference' } },
    ]);

    const read = jest
      .fn()
      .mockResolvedValueOnce({
        done: false,
        value: new TextEncoder().encode(firstChunk),
      })
      .mockImplementationOnce(() => secondReadPromise)
      .mockResolvedValueOnce({ done: true, value: null });

    const lightSpeedApi = {
      ...mockLightspeedApi,
      createMessage: jest.fn().mockResolvedValue({ read }),
    };
    (useApi as jest.Mock).mockReturnValue(lightSpeedApi);

    const { result, unmount } = renderHook(
      () =>
        useConversationMessages(
          'conv-remount',
          'test-user',
          'gpt-3',
          'openai',
          'user.png',
          onComplete,
        ),
      { wrapper: remountWrapper },
    );

    await act(async () => {
      void result.current.handleInputPrompt('Hi');
    });

    await waitFor(() => {
      expect(result.current.conversationMessages[1]?.content).toContain(
        'Hello ',
      );
      expect(result.current.streamingConversationId).toBe('conv-remount');
      expect(result.current.streamRequestId).toBe('req-remount');
    });

    unmount();

    const { result: result2 } = renderHook(
      () =>
        useConversationMessages(
          'conv-remount',
          'test-user',
          'gpt-3',
          'openai',
          'user.png',
          onComplete,
        ),
      { wrapper: remountWrapper },
    );

    await waitFor(() => {
      expect(result2.current.conversationMessages[1]?.content).toContain(
        'Hello ',
      );
      expect(result2.current.streamingConversationId).toBe('conv-remount');
      expect(result2.current.streamRequestId).toBe('req-remount');
    });

    await act(async () => {
      resolveSecondRead({
        done: false,
        value: new TextEncoder().encode(secondChunk),
      });
    });

    await waitFor(() => {
      expect(result2.current.conversationMessages[1]?.content).toContain(
        'world!',
      );
      expect(onComplete).toHaveBeenCalled();
    });
  });

  it('preserves temp thread when switching conversations mid-stream and returning (RHDHBUGS-3040)', async () => {
    mockLightspeedApi.getConversationMessages.mockResolvedValue([]);
    const onComplete = jest.fn();

    let resolveSecondRead!: (value: IteratorResult<Uint8Array | null>) => void;
    const secondReadPromise = new Promise<IteratorResult<Uint8Array | null>>(
      resolve => {
        resolveSecondRead = resolve;
      },
    );

    const firstChunk = createSSEStream([
      { event: 'start', data: { conversation_id: 'persisted-after-stream' } },
      { event: 'token', data: { id: 0, token: 'Hello ', role: 'inference' } },
    ]);
    const secondChunk = createSSEStream([
      { event: 'token', data: { id: 1, token: 'world!', role: 'inference' } },
    ]);

    const read = jest
      .fn()
      .mockResolvedValueOnce({
        done: false,
        value: new TextEncoder().encode(firstChunk),
      })
      .mockImplementationOnce(() => secondReadPromise)
      .mockResolvedValueOnce({ done: true, value: null });

    const lightSpeedApi = {
      ...mockLightspeedApi,
      createMessage: jest.fn().mockResolvedValue({ read }),
    };
    (useApi as jest.Mock).mockReturnValue(lightSpeedApi);

    const { result, rerender } = renderHook(
      ({ conversationId }) =>
        useConversationMessages(
          conversationId,
          'test-user',
          'gpt-3',
          'openai',
          'user.png',
          onComplete,
        ),
      {
        initialProps: { conversationId: TEMP_CONVERSATION_ID },
        wrapper,
      },
    );

    await act(async () => {
      void result.current.handleInputPrompt('Hi');
    });

    await waitFor(() => {
      const msgs = result.current.conversations[TEMP_CONVERSATION_ID];
      expect(msgs?.[1]?.content).toContain('Hello ');
    });

    expect(result.current.streamingConversationId).toBe(TEMP_CONVERSATION_ID);

    rerender({ conversationId: 'other-conv-id' });

    expect(result.current.streamingConversationId).toBe(TEMP_CONVERSATION_ID);

    rerender({ conversationId: TEMP_CONVERSATION_ID });

    await waitFor(() => {
      const msgs = result.current.conversations[TEMP_CONVERSATION_ID] ?? [];
      expect(msgs.length).toBeGreaterThanOrEqual(2);
      expect(String(msgs[1]?.content ?? '')).toContain('Hello ');
    });

    await act(async () => {
      resolveSecondRead({
        done: false,
        value: new TextEncoder().encode(secondChunk),
      });
    });

    await waitFor(() => {
      expect(onComplete).toHaveBeenCalled();
    });

    expect(result.current.streamingConversationId).toBeNull();
  });
});
