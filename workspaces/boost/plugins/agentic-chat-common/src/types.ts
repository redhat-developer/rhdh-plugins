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

import type { z } from 'zod';
import type { runAgentRequestSchema } from './schemas';

/**
 * Browser request to submit a turn.
 *
 * @public
 */
export type RunAgentRequest = z.infer<typeof runAgentRequestSchema>;

/**
 * The execution mode exposed by an AI Catalog agent.
 *
 * @public
 */
export type AgentExecutionMode = 'in-process' | 'subprocess' | 'sandbox';

/**
 * Interpreted agent and turn input sent to the LCORE controller.
 *
 * @public
 */
export interface AgentExecutionInput {
  /** Catalog entity name of the agent to run. */
  agent: string;
  /** The user's message for this turn. */
  prompt: string;
  /** System instructions from the agent's catalog spec. */
  instructions?: string;
  /**
   * How LCORE runs the agent. Mapped from the catalog `executionMode`:
   * `in-process` to `none`, `subprocess` to `local`, `sandbox` to `ephemeral`.
   */
  spawn?: 'none' | 'local' | 'ephemeral';
  /** Inference provider and model selected for this turn. */
  inference_provider: {
    /** Provider name chosen by the user. */
    name: string;
    /** Model ID chosen by the user. */
    model: string;
    /**
     * Model settings from the agent's catalog spec. Only set when the chosen
     * provider and model match the agent's default inference provider.
     */
    modelConfig?: { temperature?: number; maxTokens?: number };
  };
  /** Tool identifiers the agent may call, from the agent's catalog spec. */
  tools?: string[];
  /** JSON Schema object for structured output, from the agent's catalog spec. */
  output_schema?: Record<string, unknown>;
  /** Existing conversation to continue. Omit it to start a new conversation. */
  conversation_id?: string;
  /** Always `true`. LCORE replies with a `text/event-stream` of run events. */
  streaming: true;
}
