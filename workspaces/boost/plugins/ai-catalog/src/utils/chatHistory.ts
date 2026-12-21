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

type Timestamp = number | string | null | undefined;

type HistoryTurn = {
  started_at?: Timestamp;
  completed_at?: Timestamp;
  messages: { type: string; content?: unknown }[];
};

export type ChatHistoryMessage = {
  id: string;
  role: 'user' | 'bot';
  content: string;
  timestamp?: Date;
};

export function getHistoryDate(value: Timestamp) {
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

/** Keep user-visible messages in turn order and omit internal tool payloads. */
export function getHistoryMessages(turns: HistoryTurn[]): ChatHistoryMessage[] {
  const messages: ChatHistoryMessage[] = [];
  turns.forEach((turn, turnIndex) => {
    turn.messages.forEach((message, messageIndex) => {
      if (typeof message.content !== 'string') return;
      if (message.type !== 'user' && message.type !== 'assistant') return;
      const isUser = message.type === 'user';
      messages.push({
        id: `${turnIndex}-${messageIndex}`,
        role: isUser ? 'user' : 'bot',
        content: message.content,
        timestamp: getHistoryDate(isUser ? turn.started_at : turn.completed_at),
      });
    });
  });
  return messages;
}
