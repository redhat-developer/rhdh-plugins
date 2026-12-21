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

import type { DiscoveryApi, FetchApi } from '@backstage/core-plugin-api';
import { z } from 'zod';

const timestamp = z.union([z.number(), z.string()]).nullish();
const summarySchema = z.object({
  conversation_id: z.string().min(1),
  topic_summary: z.string().nullish(),
  last_message_timestamp: timestamp,
});
const detailSchema = z.object({
  conversation_id: z.string().min(1),
  chat_history: z.array(
    z.object({
      started_at: timestamp,
      completed_at: timestamp,
      messages: z.array(z.object({ type: z.string(), content: z.unknown() })),
    }),
  ),
});
const deleteSchema = z.object({
  conversation_id: z.string(),
  deleted: z.literal(true),
});

export type ConversationSummary = z.infer<typeof summarySchema>;

export function getHistoryDate(value: string | number | null | undefined) {
  if (
    value === null ||
    value === undefined ||
    (typeof value === 'string' && !value.trim())
  )
    return undefined;
  const date =
    typeof value === 'string' && Number.isNaN(Number(value))
      ? new Date(value)
      : new Date(Number(value) * 1000);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function createChatHistoryApi(
  discovery: DiscoveryApi,
  fetchApi: FetchApi,
) {
  const request = async (
    path: string,
    method: 'GET' | 'DELETE',
    signal: AbortSignal,
  ) => {
    const baseUrl = await discovery.getBaseUrl('agentic-chat');
    const response = await fetchApi.fetch(
      `${baseUrl}/v2/conversations${path}`,
      {
        method,
        signal,
      },
    );
    if (!response.ok) {
      throw new Error(
        `Conversation history request failed (${response.status})`,
      );
    }
    return response;
  };

  return {
    async list(signal: AbortSignal) {
      const response = await request('', 'GET', signal);
      return z
        .object({ conversations: z.array(summarySchema) })
        .parse(await response.json()).conversations;
    },

    async open(id: string, signal: AbortSignal) {
      const response = await request(
        `/${encodeURIComponent(id)}`,
        'GET',
        signal,
      );
      const detail = detailSchema.parse(await response.json());
      if (detail.conversation_id !== id)
        throw new Error('Unexpected conversation ID');

      return detail.chat_history.flatMap((turn, turnIndex) =>
        turn.messages.flatMap((message, messageIndex) => {
          if (
            typeof message.content !== 'string' ||
            (message.type !== 'user' && message.type !== 'assistant')
          ) {
            return [];
          }
          const isUser = message.type === 'user';
          return [
            {
              id: `${turnIndex}-${messageIndex}`,
              role: isUser ? ('user' as const) : ('bot' as const),
              content: message.content,
              timestamp: getHistoryDate(
                isUser ? turn.started_at : turn.completed_at,
              ),
            },
          ];
        }),
      );
    },

    async delete(id: string, signal: AbortSignal) {
      const response = await request(
        `/${encodeURIComponent(id)}`,
        'DELETE',
        signal,
      );
      if (response.status === 204) return;
      const result = deleteSchema.parse(await response.json());
      if (result.conversation_id !== id)
        throw new Error('Unexpected conversation ID');
    },
  };
}

export type ChatHistoryApi = ReturnType<typeof createChatHistoryApi>;
export type ChatHistoryMessage = Awaited<
  ReturnType<ChatHistoryApi['open']>
>[number];
