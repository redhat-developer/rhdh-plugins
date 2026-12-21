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

import { z } from 'zod';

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

// Frames may be split across reads, including in the middle of a UTF-8 character.
async function* readEvents(stream: ReadableStream<Uint8Array>) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let pending = '';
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

        yield eventSchema.parse(JSON.parse(payload));
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export async function readChatStream(
  stream: ReadableStream<Uint8Array>,
  onText: (text: string) => void,
) {
  let text = '';
  let attempt = 0;
  let workflowId: string | undefined;

  for await (const { event, data } of readEvents(stream)) {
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
      if (!final.trim()) throw new Error('No text response in completed run');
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
  throw new Error('Agent response stream ended before completion');
}
