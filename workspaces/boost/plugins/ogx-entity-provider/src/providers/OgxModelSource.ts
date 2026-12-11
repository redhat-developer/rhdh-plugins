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

import type { LoggerService } from '@backstage/backend-plugin-api';
import { Agent } from 'undici';

import type { OgxEntityProviderConfig, OgxModelEntry } from '../types';

/**
 * Error for a failed `/v1/models` collection read: network failure, non-2xx
 * response or a body that is not a model list. The message names only the
 * endpoint and status, never credentials or the response payload.
 * @internal
 */
export class OgxModelReadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OgxModelReadError';
  }
}

/**
 * Client for the nonpaged OGX `/v1/models` collection.
 *
 * `readModels()` either returns the complete valid model list (possibly
 * empty) or throws {@link OgxModelReadError}. It never turns a failed read
 * into an empty list and performs no retry; callers return control to the
 * Backstage scheduler instead.
 * @internal
 */
export class OgxModelSource {
  private readonly config: OgxEntityProviderConfig;
  private readonly logger: LoggerService;
  /** Lazily-initialized TLS dispatcher — created once and reused across reads. */
  private cachedTlsDispatcher: Agent | null | undefined;

  constructor(options: {
    config: OgxEntityProviderConfig;
    logger: LoggerService;
  }) {
    this.config = options.config;
    this.logger = options.logger;
  }

  /** The `/v1/models` URL derived from the configured base URL. */
  get modelsUrl(): string {
    let baseUrl = this.config.baseUrl;
    while (baseUrl.endsWith('/')) baseUrl = baseUrl.slice(0, -1);
    return `${baseUrl}/v1/models`;
  }

  /**
   * Read the complete model list. Accepts a `data` array envelope or a
   * direct array. Individual malformed entries (not an object with a
   * nonempty string `id`) are logged by index and skipped; valid peers are
   * returned.
   */
  async readModels(): Promise<OgxModelEntry[]> {
    const url = this.modelsUrl;

    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (this.config.apiKey) {
      headers.Authorization = `Bearer ${this.config.apiKey}`;
    }

    const fetchOptions: RequestInit & { dispatcher?: Agent } = { headers };
    const dispatcher = this.getTlsDispatcher();
    if (dispatcher) {
      fetchOptions.dispatcher = dispatcher;
    }

    let response: Response;
    try {
      response = await fetch(url, fetchOptions);
    } catch (error) {
      throw new OgxModelReadError(
        `OGX model list request to ${url} failed: ${
          error instanceof Error ? error.name : 'network error'
        }`,
      );
    }

    if (!response.ok) {
      throw new OgxModelReadError(
        `OGX API returned ${response.status} from ${url}`,
      );
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new OgxModelReadError(
        `OGX API returned an unreadable model list from ${url}`,
      );
    }

    let entries: unknown[];
    if (Array.isArray(body)) {
      entries = body;
    } else if (
      typeof body === 'object' &&
      body !== null &&
      Array.isArray((body as { data?: unknown }).data)
    ) {
      entries = (body as { data: unknown[] }).data;
    } else {
      throw new OgxModelReadError(
        `OGX API returned an unexpected model list shape from ${url}`,
      );
    }

    const models: OgxModelEntry[] = [];
    entries.forEach((entry, index) => {
      if (isModelEntry(entry)) {
        models.push({
          id: entry.id,
          owned_by:
            typeof entry.owned_by === 'string' ? entry.owned_by : undefined,
        });
      } else {
        this.logger.warn(
          `Skipping malformed OGX model entry at index ${index}: expected an object with a nonempty string id`,
        );
      }
    });
    return models;
  }

  /**
   * Return the cached TLS dispatcher, creating it on first call.
   *
   * - skipTLSVerify takes precedence: sets rejectUnauthorized=false and logs a warning (once).
   * - caData alone: validates PEM markers, then sets the custom CA with rejectUnauthorized=true.
   * - Neither: returns undefined (use default fetch behavior).
   */
  private getTlsDispatcher(): Agent | undefined {
    // undefined = not yet initialized; null = initialized, no TLS needed
    if (this.cachedTlsDispatcher !== undefined) {
      return this.cachedTlsDispatcher ?? undefined;
    }

    const { caData, skipTLSVerify } = this.config;

    if (!caData && !skipTLSVerify) {
      this.cachedTlsDispatcher = null;
      return undefined;
    }

    if (skipTLSVerify) {
      this.logger.warn(
        'TLS certificate verification is disabled for OGX endpoint — this should only be used in development environments',
      );
      this.cachedTlsDispatcher = new Agent({
        connect: { rejectUnauthorized: false },
      });
      return this.cachedTlsDispatcher;
    }

    // caData only — validate PEM markers before passing to undici
    if (caData && !isValidPem(caData)) {
      this.logger.error(
        'caData does not contain valid PEM certificate markers (expected -----BEGIN CERTIFICATE----- / -----END CERTIFICATE-----) — TLS connections to the OGX endpoint may fail',
      );
      this.cachedTlsDispatcher = null;
      return undefined;
    }

    this.cachedTlsDispatcher = new Agent({
      connect: { ca: caData, rejectUnauthorized: true },
    });
    return this.cachedTlsDispatcher;
  }
}

function isModelEntry(
  entry: unknown,
): entry is { id: string; owned_by?: unknown } {
  if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
    return false;
  }
  const { id } = entry as Record<string, unknown>;
  return typeof id === 'string' && id.trim() !== '';
}

const PEM_HEADER = '-----BEGIN CERTIFICATE-----';
const PEM_FOOTER = '-----END CERTIFICATE-----';

/**
 * Check whether a string contains at least one complete PEM certificate block.
 * Mirrors the logic in ai-catalog-connector-utils/src/ca-bundle.ts.
 */
function isValidPem(content: string): boolean {
  if (!content.includes(PEM_HEADER) || !content.includes(PEM_FOOTER)) {
    return false;
  }
  const beginCount = content.split(PEM_HEADER).length - 1;
  const endCount = content.split(PEM_FOOTER).length - 1;
  return beginCount > 0 && beginCount === endCount;
}
