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

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  discoveryApiRef,
  fetchApiRef,
  useApi,
} from '@backstage/core-plugin-api';
import { runAgentRequestSchema } from '@red-hat-developer-hub/backstage-plugin-agentic-chat-common';

import { createChatRunApi } from './chatRunApi';
import type { ChatAgent } from './useChatAgents';

type Turn = {
  id: number;
  query: string;
  agent: string;
  answer: string;
  timestamp: string;
  simulated: boolean;
  status: 'running' | 'submitted' | 'completed' | 'error';
};

export function useChatRun({
  chosen,
  simulateResponses,
  openingHistory,
  onBusyChange,
}: {
  chosen?: ChatAgent;
  simulateResponses: boolean;
  openingHistory: boolean;
  onBusyChange: (busy: boolean) => void;
}) {
  const discovery = useApi(discoveryApiRef);
  const fetchApi = useApi(fetchApiRef);
  const run = useMemo(
    () => createChatRunApi(discovery, fetchApi),
    [discovery, fetchApi],
  );
  const [prompt, setPrompt] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const request = useRef<AbortController>();
  const busy = turns.at(-1)?.status === 'running';
  useEffect(() => () => request.current?.abort(), []);

  async function send(query: string | number) {
    if (request.current || openingHistory || !chosen?.inference) return;
    const input = runAgentRequestSchema.safeParse({
      agentRef: chosen.ref,
      query: String(query).trim(),
      provider: chosen.inference.name,
      model: chosen.inference.model,
    });
    if (!input.success) return;

    const controller = new AbortController();
    request.current = controller;
    const id = turns.length + 1;
    function updateTurn(changes: Partial<Turn>) {
      if (controller.signal.aborted) return;
      setTurns(previous =>
        previous.map(item => (item.id === id ? { ...item, ...changes } : item)),
      );
    }

    onBusyChange(true);
    setPrompt('');
    setTurns(previous => [
      ...previous,
      {
        id,
        query: input.data.query,
        agent: chosen.title,
        answer: '',
        timestamp: new Date().toLocaleString(),
        simulated: false,
        status: 'running',
      },
    ]);
    try {
      const status = await run(input.data, {
        simulateResponses,
        signal: controller.signal,
        onPreviewStart: () => updateTurn({ simulated: true }),
        onReply: answer => updateTurn({ answer }),
      });
      updateTurn({ status });
    } catch {
      updateTurn({ status: 'error' });
    } finally {
      if (request.current === controller) {
        request.current = undefined;
        if (!controller.signal.aborted) onBusyChange(false);
      }
    }
  }

  return { busy, prompt, setPrompt, turns, send };
}
