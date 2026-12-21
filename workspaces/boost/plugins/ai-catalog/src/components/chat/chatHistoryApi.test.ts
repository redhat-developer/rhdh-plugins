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

import type { FetchApi } from '@backstage/core-plugin-api';

import { createChatHistoryApi, getHistoryDate } from './chatHistoryApi';

it('reads ISO timestamps and Unix seconds without inventing missing dates', () => {
  const date = new Date('2026-07-04T18:30:00Z');
  expect(getHistoryDate(date.toISOString())).toEqual(date);
  expect(getHistoryDate(String(date.getTime() / 1000))).toEqual(date);
  expect(getHistoryDate('  ')).toBeUndefined();
  expect(getHistoryDate('invalid')).toBeUndefined();
});

describe('chat history API', () => {
  const fetch: jest.MockedFunction<FetchApi['fetch']> = jest.fn();
  const discovery = {
    getBaseUrl: jest.fn().mockResolvedValue('/api/agentic-chat'),
  };
  const api = createChatHistoryApi(discovery, { fetch });
  const signal = new AbortController().signal;

  beforeEach(() => fetch.mockReset());

  function json(value: unknown, status = 200) {
    fetch.mockResolvedValueOnce(
      new Response(JSON.stringify(value), { status }),
    );
  }

  it('loads the current caller’s history without adding an identity parameter', async () => {
    const conversations = [
      {
        conversation_id: 'saved',
        topic_summary: null,
        last_message_timestamp: 123,
      },
    ];
    json({ conversations });

    await expect(api.list(signal)).resolves.toEqual(conversations);
    expect(discovery.getBaseUrl).toHaveBeenCalledWith('agentic-chat');
    expect(fetch).toHaveBeenCalledWith('/api/agentic-chat/v2/conversations', {
      method: 'GET',
      signal,
    });
  });

  it('loads an encoded conversation ID and restores only the user-visible messages in order', async () => {
    json({
      conversation_id: 'saved:chat',
      chat_history: [
        {
          started_at: '123.5',
          completed_at: 125,
          messages: [
            { type: 'user', content: 'Question' },
            { type: 'tool', content: 'Internal tool response' },
            { type: 'assistant', content: 'Answer' },
          ],
        },
      ],
    });

    await expect(api.open('saved:chat', signal)).resolves.toEqual([
      {
        id: '0-0',
        role: 'user',
        content: 'Question',
        timestamp: new Date(123_500),
      },
      {
        id: '0-2',
        role: 'bot',
        content: 'Answer',
        timestamp: new Date(125_000),
      },
    ]);
    expect(fetch).toHaveBeenCalledWith(
      '/api/agentic-chat/v2/conversations/saved%3Achat',
      { method: 'GET', signal },
    );
  });

  it('accepts both supported deletion confirmations', async () => {
    fetch.mockResolvedValueOnce(new Response(null, { status: 204 }));
    json({ conversation_id: 'saved', deleted: true });
    await expect(api.delete('saved', signal)).resolves.toBeUndefined();
    await expect(api.delete('saved', signal)).resolves.toBeUndefined();
  });

  it('rejects unsuccessful deletions and mismatched conversation IDs', async () => {
    json({ conversation_id: 'saved', deleted: false });
    json({ conversation_id: 'another', deleted: true });
    json({ error: 'Not found' }, 404);
    await expect(api.delete('saved', signal)).rejects.toThrow();
    await expect(api.delete('saved', signal)).rejects.toThrow(
      'Unexpected conversation ID',
    );
    await expect(api.delete('saved', signal)).rejects.toThrow('404');
  });
});
