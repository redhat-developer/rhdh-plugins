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

import { useEffect, useRef, useState } from 'react';
import { runAgentRequestSchema } from '@red-hat-developer-hub/backstage-plugin-agentic-chat-common';

import type { ChatRunApi } from '../api/chatRunApi';
import type { ChatAgent } from './useChatAgents';

export type ChatTurnData = {
  id: number;
  query: string;
  agent: string;
  answer: string;
  timestamp: string;
  simulated: boolean;
  status: 'running' | 'submitted' | 'completed' | 'error';
};

export function useChatRun({
  runAgent,
  agent,
  simulateResponses,
  openingHistory,
}: {
  runAgent: ChatRunApi;
  agent?: ChatAgent;
  simulateResponses: boolean;
  openingHistory: boolean;
}) {
  const [prompt, setPrompt] = useState('');
  const [turns, setTurns] = useState<ChatTurnData[]>([]);
  const request = useRef<AbortController>();
  const busy = turns.at(-1)?.status === 'running';
  useEffect(() => () => request.current?.abort(), []);

  const inference = agent?.inference;
  const canSend = !busy && !openingHistory && !!inference && !!prompt.trim();

  function reset() {
    setTurns([]);
    setPrompt('');
  }

  async function send() {
    if (!canSend || request.current) return;
    const input = runAgentRequestSchema.safeParse({
      agentRef: agent.ref,
      query: prompt.trim(),
      provider: inference.name,
      model: inference.model,
    });
    if (!input.success) return;

    const controller = new AbortController();
    request.current = controller;
    const id = turns.length + 1;
    function updateTurn(changes: Partial<ChatTurnData>) {
      if (controller.signal.aborted) return;
      setTurns(previous =>
        previous.map(item => (item.id === id ? { ...item, ...changes } : item)),
      );
    }

    setPrompt('');
    setTurns(previous => [
      ...previous,
      {
        id,
        query: input.data.query,
        agent: agent.title,
        answer: '',
        timestamp: new Date().toLocaleString(),
        simulated: false,
        status: 'running',
      },
    ]);
    try {
      const status = await runAgent(input.data, {
        simulateResponses,
        signal: controller.signal,
        onPreviewStart: () => updateTurn({ simulated: true }),
        onReply: answer => updateTurn({ answer }),
      });
      updateTurn({ status });
    } catch {
      updateTurn({ status: 'error' });
    } finally {
      request.current = undefined;
    }
  }

  return { busy, canSend, prompt, setPrompt, turns, send, reset };
}
