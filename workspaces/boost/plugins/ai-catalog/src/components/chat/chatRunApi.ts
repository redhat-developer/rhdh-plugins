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

const receiptSchema = z.object({
  workflow_id: z.string().min(1),
  preview_answer: z.string().trim().min(1).optional(),
});
const eventSchema = z.object({
  event: z.string(),
  data: z.record(z.string(), z.unknown()),
});
const deltaSchema = z.object({
  workflow_id: z.string().min(1),
  output_key: z.literal('result'),
  attempt: z.number().int().positive(),
  delta: z.string(),
});
const stepSchema = z.object({
  output: z.object({ response: z.string().min(1) }),
});

function finalText(steps: unknown) {
  if (steps === null || typeof steps !== 'object') return undefined;
  // One agent step is supported. The runtime can return steps as a list or a map.
  const candidates = 'result' in steps ? [steps.result] : Object.values(steps);
  for (const value of candidates) {
    const step = stepSchema.safeParse(value);
    if (step.success) return step.data.output.response;
  }
  return undefined;
}

export async function readChatStream(
  stream: ReadableStream<Uint8Array>,
  onText: (text: string) => void,
) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  let text = '';
  let attempt = 0;
  let workflowId: string | undefined;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      pending += decoder.decode(value, { stream: true });
      const frames = pending.split(/\r?\n\r?\n/);
      pending = frames.pop() ?? '';

      for (const frame of frames) {
        const payload = frame
          .split(/\r?\n/)
          .filter(line => line.startsWith('data:'))
          .map(line => line.slice(5).replace(/^ /, ''))
          .join('\n');
        if (!payload) continue;

        const { event, data } = eventSchema.parse(JSON.parse(payload));
        if (workflowId && data.workflow_id && data.workflow_id !== workflowId) {
          continue;
        }
        if (event === 'workflow.started') {
          workflowId = z.string().min(1).parse(data.workflow_id);
        } else if (event === 'response.delta') {
          const delta = deltaSchema.safeParse(data);
          if (!delta.success) continue;
          workflowId ??= delta.data.workflow_id;
          if (delta.data.attempt < attempt) continue;
          if (delta.data.attempt > attempt) text = '';
          attempt = delta.data.attempt;
          text += delta.data.delta;
          onText(text);
        } else if (event === 'workflow.completed') {
          const final = finalText(data.steps) ?? text;
          if (!final.trim())
            throw new Error('No text response in completed run');
          if (final !== text) onText(final);
          return;
        } else if (
          event === 'workflow.failed' ||
          event === 'workflow.cancelled' ||
          event === 'workflow.paused' ||
          event === 'stream.error'
        ) {
          throw new Error('Agent run ended without a completed answer');
        }
      }
    }
    throw new Error('Agent response stream ended before completion');
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

function createPreviewStream(
  workflowId: string,
  answer: string,
  signal: AbortSignal,
) {
  const words = answer.match(/\S+\s*/g) ?? [answer];
  const parts = Array.from(
    { length: Math.ceil(words.length / 3) },
    (_, index) => words.slice(index * 3, index * 3 + 3).join(''),
  );
  const events = [
    { event: 'workflow.started', data: { workflow_id: workflowId } },
    ...parts.map(delta => ({
      event: 'response.delta',
      data: {
        workflow_id: workflowId,
        output_key: 'result',
        attempt: 1,
        delta,
      },
    })),
    {
      event: 'workflow.completed',
      data: {
        workflow_id: workflowId,
        steps: [{ output: { response: answer } }],
      },
    },
  ];
  const encoder = new TextEncoder();
  let index = 0;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      // Allow the preview's simulated tool activity to be read before the first delta.
      await new Promise(resolve => setTimeout(resolve, index === 1 ? 650 : 90));
      if (signal.aborted) {
        controller.error(signal.reason);
        return;
      }
      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify(events[index++])}\n\n`),
      );
      if (index === events.length) controller.close();
    },
  });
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
      await readChatStream(
        createPreviewStream(
          receipt.workflow_id,
          receipt.preview_answer,
          signal,
        ),
        onReply,
      );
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
