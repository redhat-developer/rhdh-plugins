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
import type { RunAgentRequest } from '@red-hat-developer-hub/backstage-plugin-agentic-chat-common';
import { z } from 'zod';

import { readChatStream } from '../utils/chatStream';

const receiptSchema = z.object({
  workflow_id: z.string().min(1),
  preview_answer: z.string().trim().min(1).optional(),
});

// Only the local fixture provides a preview answer. Let the user see the
// simulated tool status, then reveal the original Markdown a few words at a time.
async function streamPreview(
  answer: string,
  signal: AbortSignal,
  onReply: (text: string) => void,
) {
  const words = answer.match(/\S+\s*/g) ?? [answer];
  let text = '';
  for (let index = 0; index < words.length; index += 3) {
    await new Promise(resolve => setTimeout(resolve, index === 0 ? 650 : 90));
    signal.throwIfAborted();
    text += words.slice(index, index + 3).join('');
    onReply(text);
  }
}

export function createChatRunApi(discovery: DiscoveryApi, fetchApi: FetchApi) {
  return async (
    input: RunAgentRequest,
    options: {
      simulateResponses: boolean;
      signal: AbortSignal;
      onReply: (text: string) => void;
      onPreviewStart?: () => void;
    },
  ): Promise<'submitted' | 'completed'> => {
    const { simulateResponses, signal, onReply } = options;
    const base = await discovery.getBaseUrl('agentic-chat');
    const response = await fetchApi.fetch(`${base}/v1/agent/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      signal,
    });
    if (response.status === 202) {
      const receipt = receiptSchema.parse(await response.json());
      if (!simulateResponses || !receipt.preview_answer) return 'submitted';
      options.onPreviewStart?.();
      await streamPreview(receipt.preview_answer, signal, onReply);
      return 'completed';
    }
    if (
      response.ok &&
      response.body &&
      response.headers.get('Content-Type')?.includes('text/event-stream')
    ) {
      await readChatStream(response.body, onReply);
      return 'completed';
    }
    throw new Error(`Agent run request failed (${response.status})`);
  };
}

export type ChatRunApi = ReturnType<typeof createChatRunApi>;
