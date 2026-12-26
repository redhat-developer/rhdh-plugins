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
  applySseTurnEvent,
  applyStreamErrorToLastMessage,
  createInitialSseTurnState,
  messagesWithLastNotLoading,
  seedTurnMessages,
  STREAM_ERROR_USER_MESSAGE,
} from '../sseMessageStream';

jest.mock('../../hooks/toolCallsCacheStore', () => ({
  setSharedToolCallsCache: jest.fn(),
}));

describe('sseMessageStream', () => {
  it('seedTurnMessages appends user then loading bot message', () => {
    const messages = seedTurnMessages({
      seedMessages: [],
      prompt: 'hello',
      userName: 'me',
      avatar: 'a',
      botAvatar: 'b',
      selectedModel: 'model-1',
    });
    expect(messages).toHaveLength(2);
    expect(messages[0].role).toBe('user');
    expect(messages[0].content).toBe('hello');
    expect(messages[1].role).toBe('bot');
    expect(messages[1].isLoading).toBe(true);
  });

  it('messagesWithLastNotLoading clears loading on last message', () => {
    const next = messagesWithLastNotLoading([
      { role: 'user', content: 'hi', timestamp: '' } as any,
      {
        role: 'bot',
        content: 'partial',
        isLoading: true,
        timestamp: '',
      } as any,
    ]);
    expect(next[1].isLoading).toBe(false);
    expect(next[1].content).toBe('partial');
  });

  it('applySseTurnEvent handles token and end events', () => {
    const state = createInitialSseTurnState(
      seedTurnMessages({
        seedMessages: [],
        prompt: 'q',
        avatar: 'a',
        botAvatar: 'b',
        selectedModel: 'm',
      }),
    );
    const transformDocumentsToSources = jest.fn(() => ({
      sources: [{ title: 'doc', link: 'https://example.com' }],
    }));

    applySseTurnEvent(
      'token',
      { token: 'Hi', response_metadata: { model: 'm2', created_at: 1 } },
      state,
      {
        selectedModel: 'm',
        startedOnTemp: false,
        toolCallsCacheKeyPrefix: 'conv',
        transformDocumentsToSources,
      },
    );
    expect(state.finalMessages).toEqual(['Hi']);
    expect(state.working[1].content).toBe('Hi');
    expect(state.working[1].name).toBe('m2');

    applySseTurnEvent(
      'end',
      { referenced_documents: [{ doc_url: 'https://example.com' }] },
      state,
      {
        selectedModel: 'm',
        startedOnTemp: false,
        toolCallsCacheKeyPrefix: 'conv',
        transformDocumentsToSources,
      },
    );
    expect(transformDocumentsToSources).toHaveBeenCalled();
    expect(state.working[1].isLoading).toBe(false);
    expect(state.working[1].sources).toEqual({
      sources: [{ title: 'doc', link: 'https://example.com' }],
    });
  });

  it('applySseTurnEvent marks interrupted and captures temp conversation id', () => {
    const state = createInitialSseTurnState(
      seedTurnMessages({
        seedMessages: [],
        prompt: 'q',
        avatar: 'a',
        botAvatar: 'b',
        selectedModel: 'm',
      }),
    );
    applySseTurnEvent('interrupted', { conversation_id: 'real-id' }, state, {
      selectedModel: 'm',
      startedOnTemp: true,
      toolCallsCacheKeyPrefix: 'temp',
      transformDocumentsToSources: () => undefined,
    });
    expect(state.streamEnded).toBe(true);
    expect(state.newConversationId).toBe('real-id');
    expect(state.working[1].isLoading).toBe(false);
  });

  it('applyStreamErrorToLastMessage uses a user-facing message, not the raw error', () => {
    const working = seedTurnMessages({
      seedMessages: [],
      prompt: 'q',
      avatar: 'a',
      botAvatar: 'b',
      selectedModel: 'm',
    });
    const next = applyStreamErrorToLastMessage(working);
    expect(next[1].content).toBe(STREAM_ERROR_USER_MESSAGE);
    expect(next[1].error).toEqual({ title: STREAM_ERROR_USER_MESSAGE });
    expect(next[1].isLoading).toBe(false);
    expect(String(next[1].content)).not.toContain('network failure');
  });
});
