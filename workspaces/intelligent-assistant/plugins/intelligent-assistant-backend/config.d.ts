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

export interface Config {
  /**
   * Configuration required for using intelligent-assistant
   * @visibility frontend
   */
  'intelligent-assistant'?: {
    /**
     * configure the port number for the lightspeed service.
     * @visibility backend
     */
    servicePort?: number;
    /**
     * customize system prompt for the lightspeed service.
     * @visibility backend
     */
    systemPrompt?: string;
    /**
     * configure the MCP server for the lightspeed service.
     * @visibility backend
     */
    mcpServers?: Array<{
      /**
       * The name of the MCP server. Must match the name registered in LCS config.
       * The URL is fetched from LCS (GET /v1/mcp-servers) at startup.
       * @visibility backend
       */
      name: string;
      /**
       * The default access token for authenticating with this MCP server.
       * Optional — if omitted, users must provide their own token via the UI.
       * Users can also override this with a personal token via PATCH /mcp-servers/:name.
       * @visibility secret
       */
      token?: string;
      /**
       * Authentication mode for this MCP server.
       * Set to 'dcr' for Dynamic Client Registration (user-bound tokens minted per-request).
       * When omitted, falls back to static-token mode.
       * @visibility frontend
       */
      auth?: 'dcr';
    }>;
    /**
     * Process-wide MCP settings. Kept separate from `mcpServers`: that array
     * lists servers, while token encryption is one key for every per-user
     * token stored in the database.
     * @visibility backend
     */
    mcp?: {
      /**
       * Encryption of per-user MCP tokens stored in the Backstage database.
       * @visibility backend
       */
      tokenEncryption?: {
        /**
         * Secrets used to encrypt MCP user tokens at rest (AES-256-GCM).
         * Preferred over backend.auth.keys and over
         * backend.auth.externalAccess entries with type: legacy. The first
         * entry is used for encryption; additional entries are accepted for
         * decryption during key rotation.
         * @visibility backend
         */
        keys?: Array<{
          /**
           * Shared secret used to derive the AES-256-GCM key.
           * @visibility secret
           */
          secret: string;
        }>;
        /**
         * Allow plaintext storage when no encryption keys are configured.
         * When unset: allowed unless NODE_ENV is "production" (fail-closed).
         * Set true only for exceptional non-encrypted deployments.
         * @visibility backend
         */
        allowPlaintext?: boolean;
      };
    };
    /**
     * Per-user rate limiting for Lightspeed API endpoints.
     * @visibility backend
     */
    rateLimit?: {
      /**
       * Limits for expensive endpoints (LLM queries, document uploads).
       * @visibility backend
       */
      expensive?: {
        /**
         * Maximum requests per minute per user.
         * Set to 0 to disable rate limiting for this tier.
         * @default 25
         * @visibility backend
         */
        max?: number;
      };
      /**
       * Limits for all other authenticated endpoints.
       * @visibility backend
       */
      general?: {
        /**
         * Maximum requests per minute per user.
         * Set to 0 to disable rate limiting for this tier.
         * @default 200
         * @visibility backend
         */
        max?: number;
      };
    };
    /**
     * Configuration for Screen Context (deep context awareness).
     * Declared on the backend schema so RHDH includes it in the
     * frontend-injected config filter (frontend-only schemas are stripped).
     * @visibility frontend
     */
    'screen-context'?: {
      /**
       * Enable/disable the Screen Context feature.
       * When enabled, the assistant can capture the user's current RHDH screen
       * to provide context-aware responses. Users must still opt in via the kebab menu.
       * @default false
       * @visibility frontend
       */
      enabled?: boolean;
      /**
       * Screenshot capture configuration
       * @visibility frontend
       */
      screenshots?: {
        /**
         * Enable/disable screenshot capture within Screen Context.
         * Admin can disable screenshots org-wide while keeping DOM text context.
         * @default true
         * @visibility frontend
         */
        enabled?: boolean;
      };
      /**
       * DOM text extraction configuration
       * @visibility frontend
       */
      'dom-extraction'?: {
        /**
         * Enable/disable DOM text extraction within Screen Context.
         * When enabled, extracts structured page content (headings, tables, alerts, text)
         * and sends it as context alongside the user's message.
         * @default true
         * @visibility frontend
         */
        enabled?: boolean;
        /**
         * Maximum characters to extract from the page.
         * Higher values provide richer context but consume more LLM tokens.
         * @default 8000
         * @visibility frontend
         */
        maxChars?: number;
      };
    };
    /**
     * Configuration for AI Notebooks (Developer Preview)
     */
    notebooks?: {
      /**
       * Enable/disable AI Notebooks feature
       * When enabled, exposes AI Notebooks REST API endpoints for document-based conversations with RAG.
       * Requires Lightspeed service to be running (host and port default to 127.0.0.1 and 8080).
       * @default false
       * @visibility frontend
       */
      enabled: boolean;
      /**
       * Lightspeed configuration
       * @visibility backend
       */
      queryDefaults: {
        /**
         * Model to use for answering queries. Must map to a model available through the provider set in provider_id.
         * @visibility backend
         */
        model: string;
        /**
         * AI provider for the query model. Must map to a provider enabled in your Lightspeed config.
         * @visibility backend
         */
        provider_id: string;
      };
      /**
       * Chunking strategy for document processing
       * @visibility backend
       */
      chunkingStrategy?: {
        /**
         * Document chunking strategy - 'auto' (automatic, default) or 'static' (fixed size)
         * @visibility backend
         */
        type?: 'auto' | 'static';
        /**
         * Maximum chunk size in tokens for static chunking (default: 512)
         * @visibility backend
         */
        maxChunkSizeTokens?: number;
        /**
         * Token overlap between chunks for static chunking (default: 50)
         * @visibility backend
         */
        chunkOverlapTokens?: number;
      };
    };
  };
}
