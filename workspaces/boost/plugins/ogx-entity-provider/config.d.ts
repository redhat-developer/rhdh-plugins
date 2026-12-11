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

/**
 * Configuration schema for the OGX entity provider module.
 *
 * Declares the config paths read by readOgxEntityProviderConfig so that
 * Backstage validates and enforces visibility on these keys even if
 * the module is loaded independently of the deferred Boost backend.
 */
export interface Config {
  'ai-catalog'?: {
    /** Entity-provider-specific config (standalone deployment). */
    entityProviders?: {
      /** OGX entity provider connection. */
      ogx?: {
        /**
         * Base URL of the OGX API endpoint. Required when this ogx block is present;
         * localhost:8321 is used only when the entire block is absent.
         * @configScope yaml-only
         */
        baseUrl: string;
        /**
         * API key for authenticated endpoints.
         * @visibility secret
         */
        apiKey?: string;
        /**
         * Raw version of the OGX model server (for example `0.2.1`). Used
         * as the source token for the model entity's version annotations.
         * When absent, the entity uses `0.0.0-unknown` with scheme `unknown`.
         * @configScope yaml-only
         */
        serverVersion?: string;
        /**
         * PEM-encoded CA certificate or certificate bundle used to verify the OGX endpoint.
         * @visibility backend
         */
        caData?: string;
        /**
         * Disable TLS certificate verification. Development use only.
         * @configScope yaml-only
         */
        skipTLSVerify?: boolean;
        /**
         * Native rest length after a completed model ingestion, in seconds (default 60).
         * Previously a scheduler refresh interval; total cadence now also includes
         * ingestion time and platform backoff. Values must be finite and nonnegative;
         * zero means no rest after a completed scan.
         * @configScope yaml-only
         */
        modelRefreshIntervalSeconds?: number;
        /**
         * Native rest length after a completed agent ingestion, in seconds (default 300).
         * Previously a scheduler refresh interval; total cadence now also includes
         * ingestion time and platform backoff. Values must be finite and nonnegative;
         * zero means no rest after a completed scan.
         * @configScope yaml-only
         */
        agentRefreshIntervalSeconds?: number;
        /** Native model burst/backoff/removal overrides; omitted values keep current defaults.
         * restLength uses modelRefreshIntervalSeconds.
         * @visibility backend
         */
        modelIngestion?: NativeIngestionConfig;
        /** Native agent burst/backoff/removal overrides; omitted values keep current defaults.
         * restLength uses agentRefreshIntervalSeconds.
         * @visibility backend
         */
        agentIngestion?: NativeIngestionConfig;
        /** ID of the default/entry-point agent.
         * @configScope yaml-only
         */
        defaultAgent?: string;
        /** Maximum number of agent turns in a conversation.
         * @configScope yaml-only
         */
        maxAgentTurns?: number;
        /** Static agents to publish as catalog entities.
         * @configScope yaml-only
         */
        agents?: Array<{
          id: string;
          name: string;
          version?: string;
          description?: string;
          instructions?: string;
          model?: string;
          tools?: string[];
          handoffs?: string[];
          handoffDescription?: string;
          enableRAG?: boolean;
          createdBy?: string;
          lifecycleStage?: 'draft' | 'pending' | 'published' | 'archived';
        }>;
      };
    };
  };
}

/** Backstage HumanDuration object; values must be finite and nonnegative. */
interface NativeDuration {
  years?: number;
  months?: number;
  weeks?: number;
  days?: number;
  hours?: number;
  minutes?: number;
  seconds?: number;
  milliseconds?: number;
}

interface NativeIngestionConfig {
  /** Time between bursts; Backstage enforces a minimum of 5 seconds. */
  burstInterval?: NativeDuration;
  /** Positive burst time budget; defaults to 2 minutes for models, 4 for agents. */
  burstLength?: NativeDuration;
  /** Nonempty Backstage-owned error backoff sequence; defaults to 1m, 5m, 30m, 3h. */
  backoff?: NativeDuration[];
  /** Default false; the upstream check includes passive Locations in entity counts. */
  rejectEmptySourceCollections?: boolean;
  /** Nonnegative percentage threshold. Unset or 0 disables the upstream guard.
   * Upstream divides removed count by current scan count, so the ratio can exceed 100. */
  rejectRemovalsAbovePercentage?: number;
}
