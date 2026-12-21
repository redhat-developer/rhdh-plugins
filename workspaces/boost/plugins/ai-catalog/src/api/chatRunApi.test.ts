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
import { createChatRunApi } from './chatRunApi';

const input = {
  agentRef: 'airesource:default/legal-chat',
  query: 'What should I review?',
  provider: 'openai',
  model: 'gpt-4o',
};
const signal = new AbortController().signal;

function setup() {
  const fetch: jest.MockedFunction<FetchApi['fetch']> = jest.fn();
  const discovery = {
    getBaseUrl: jest.fn().mockResolvedValue('/api/agentic-chat'),
  };
  return { fetch, run: createChatRunApi(discovery, { fetch }) };
}

it('submits the selected agent and prompt and leaves a normal receipt in the submitted state', async () => {
  const { fetch, run } = setup();
  fetch.mockResolvedValue(
    new Response(JSON.stringify({ workflow_id: 'workflow-1' }), {
      status: 202,
    }),
  );
  const onReply = jest.fn();

  await expect(
    run(input, { simulateResponses: false, signal, onReply }),
  ).resolves.toBe('submitted');
  expect(fetch).toHaveBeenCalledWith('/api/agentic-chat/v1/agent/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    signal,
  });
  expect(onReply).not.toHaveBeenCalled();
});

it('streams a labeled fixture reply only when simulation is enabled', async () => {
  const { fetch, run } = setup();
  const receipt = {
    workflow_id: 'workflow-1',
    preview_answer: 'Review the applicability of your team policy.',
  };
  fetch.mockImplementation(
    async () => new Response(JSON.stringify(receipt), { status: 202 }),
  );
  const onReply = jest.fn();

  await expect(
    run(input, { simulateResponses: false, signal, onReply }),
  ).resolves.toBe('submitted');
  expect(onReply).not.toHaveBeenCalled();
  await expect(
    run(input, { simulateResponses: true, signal, onReply }),
  ).resolves.toBe('completed');
  expect(onReply).toHaveBeenCalledWith('Review the applicability ');
  expect(onReply).toHaveBeenLastCalledWith(receipt.preview_answer);
});
