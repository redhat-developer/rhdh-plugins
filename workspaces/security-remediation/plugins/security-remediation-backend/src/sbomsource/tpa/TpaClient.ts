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

import { trimTrailingSlashes } from '../../trimTrailingSlashes';

import type {
  TpaAdvisory,
  TpaAdvisorySummary,
  TpaPackage,
  TpaRecommendEntry,
  TpaSbom,
  TpaSbomUploadResponse,
} from './tpaTypes';

/** Error raised when TPA returns a non-2xx response or cannot be reached. */
type FetchFailure = Error & {
  code?: string;
  cause?: { code?: string; name?: string };
};

/** Turns undici/node fetch failures into actionable, subjectless sentences. */
function networkErrorMessage(error: unknown, timeoutMs: number): string {
  const failure = error as FetchFailure;
  const code = failure?.cause?.code ?? failure?.code;
  switch (code) {
    case 'ECONNREFUSED':
      return 'The connection was refused. Check that the service is running and reachable from the backend.';
    case 'ENOTFOUND':
    case 'EAI_AGAIN':
      return 'The host could not be resolved. Check the configured base URL and DNS.';
    case 'ETIMEDOUT':
    case 'UND_ERR_CONNECT_TIMEOUT':
      return 'The request timed out. Check connectivity from the backend.';
    case 'CERT_HAS_EXPIRED':
    case 'DEPTH_ZERO_SELF_SIGNED_CERT':
    case 'SELF_SIGNED_CERT_IN_CHAIN':
      return 'The TLS certificate could not be verified.';
    default:
      break;
  }
  if (failure?.name === 'TimeoutError' || failure?.name === 'AbortError') {
    return `The request timed out after ${timeoutMs}ms. Check connectivity from the backend.`;
  }
  return 'The connection could not be established. Check the base URL and that the service is running.';
}

/** Turns an HTTP status into an actionable sentence without response bodies. */
function responseErrorMessage(status: number): string {
  switch (status) {
    case 401:
      return 'The configured credentials were rejected (401).';
    case 403:
      return 'Access to the SBOM inventory was denied (403).';
    case 404:
      return 'The SBOM API was not found (404). Check that the base URL does not include /api/v3.';
    default:
      if (status >= 500) {
        return `The server returned an error (${status}).`;
      }
      return `The request was rejected with status ${status}.`;
  }
}

export class TpaError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly code = 'TPA_ERROR',
  ) {
    super(message);
    this.name = 'TpaError';
  }
}

export interface TpaClientOptions {
  baseUrl: string;
  token?: string;
  timeoutMs?: number;
}

const DEFAULT_PACKAGE_LIMIT = 5_000;
const DEFAULT_SBOM_INVENTORY_LIMIT = 5_000;

/** Minimal Trustify/TPA v3 client used by the aggregation layer. */
export class TpaClient {
  private readonly baseUrl: string;
  private readonly token?: string;
  private readonly timeoutMs: number;

  constructor(options: TpaClientOptions) {
    this.baseUrl = trimTrailingSlashes(options.baseUrl);
    this.token = options.token;
    this.timeoutMs = options.timeoutMs ?? 10_000;
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(init?.headers as Record<string, string> | undefined),
    };
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers,
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      throw new TpaError(
        networkErrorMessage(error, this.timeoutMs),
        undefined,
        'TPA_UNAVAILABLE',
      );
    }

    if (!response.ok) {
      throw new TpaError(
        responseErrorMessage(response.status),
        response.status,
      );
    }

    return (await response.json()) as T;
  }

  /** Lists SBOM documents, newest first. */
  async listSboms(
    options: { q?: string; limit?: number } = {},
  ): Promise<TpaSbom[]> {
    const params = new URLSearchParams();
    if (options.q) params.set('q', options.q);
    params.set('limit', String(options.limit ?? 20));
    const data = await this.request<{ items: TpaSbom[] }>(
      `/api/v3/sbom?${params.toString()}`,
    );
    return data.items ?? [];
  }

  /** Loads one SBOM, including its labels and root component. */
  getSbom(id: string): Promise<TpaSbom> {
    return this.request<TpaSbom>(`/api/v3/sbom/${encodeURIComponent(id)}`);
  }

  /** Loads SBOMs up to a safety cap, without reporting whether more exist. */
  async listAllSboms(
    options: { pageSize?: number; maxItems?: number } = {},
  ): Promise<TpaSbom[]> {
    const pageSize = options.pageSize ?? 100;
    const maxItems = options.maxItems ?? DEFAULT_SBOM_INVENTORY_LIMIT;
    const items: TpaSbom[] = [];

    while (items.length < maxItems) {
      const params = new URLSearchParams({
        limit: String(pageSize),
        offset: String(items.length),
        total: 'true',
        advisories: 'true',
      });
      const page = await this.request<{ items: TpaSbom[] }>(
        `/api/v3/sbom?${params.toString()}`,
      );
      const batch = page.items ?? [];
      items.push(...batch);
      if (batch.length < pageSize) {
        break;
      }
    }

    return items.slice(0, maxItems);
  }

  /** Loads a bounded inventory and checks one extra entry for truncation. */
  async listSbomInventory(
    options: { pageSize?: number; maxItems?: number } = {},
  ): Promise<{ items: TpaSbom[]; truncated: boolean }> {
    const maxItems = options.maxItems ?? DEFAULT_SBOM_INVENTORY_LIMIT;
    const items = await this.listAllSboms({
      pageSize: options.pageSize,
      maxItems: maxItems + 1,
    });
    return {
      items: items.slice(0, maxItems),
      truncated: items.length > maxItems,
    };
  }

  /**
   * Loads every package in an SBOM.
   *
   * TPA pages this endpoint, so a single 500-item request silently dropped the
   * rest of a larger SBOM. Pages are followed up to a safety cap.
   */
  async getPackages(
    sbomId: string,
    options: { pageSize?: number; maxItems?: number } = {},
  ): Promise<TpaPackage[]> {
    const pageSize = options.pageSize ?? 500;
    const maxItems = options.maxItems ?? DEFAULT_PACKAGE_LIMIT;
    const path = `/api/v3/sbom/${encodeURIComponent(sbomId)}/packages`;
    const items: TpaPackage[] = [];

    while (items.length < maxItems) {
      const params = new URLSearchParams({
        limit: String(pageSize),
        offset: String(items.length),
      });
      const page = await this.request<{ items: TpaPackage[] }>(
        `${path}?${params.toString()}`,
      );
      const batch = page.items ?? [];
      items.push(...batch);
      if (batch.length < pageSize) {
        break;
      }
    }

    return items.slice(0, maxItems);
  }

  /** Lists advisories with optional sorting, filtering and total count. */
  async listAdvisories(options: {
    limit: number;
    sort?: string;
    q?: string;
    total?: boolean;
  }): Promise<{ total?: number; items: TpaAdvisorySummary[] }> {
    const params = new URLSearchParams({ limit: String(options.limit) });
    if (options.sort) {
      params.set('sort', options.sort);
    }
    if (options.q) {
      params.set('q', options.q);
    }
    if (options.total) {
      params.set('total', 'true');
    }
    return this.request(`/api/v3/advisory?${params.toString()}`);
  }

  /** Loads the advisories that affect an SBOM. */
  getAdvisories(sbomId: string): Promise<TpaAdvisory[]> {
    return this.request<TpaAdvisory[]>(
      `/api/v3/sbom/${encodeURIComponent(sbomId)}/advisory`,
    );
  }

  /** Asks TPA for the recommended replacement of each affected purl. */
  async recommend(
    purls: string[],
  ): Promise<Record<string, TpaRecommendEntry[]>> {
    if (purls.length === 0) {
      return {};
    }
    const data = await this.request<{
      recommendations: Record<string, TpaRecommendEntry[]>;
    }>('/api/v3/purl/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ purls }),
    });
    return data.recommendations ?? {};
  }

  /** Uploads a CycloneDX document. */
  async uploadSbom(
    document: unknown,
    format: 'cyclonedx' | 'spdx' = 'cyclonedx',
  ): Promise<TpaSbomUploadResponse> {
    return this.request<TpaSbomUploadResponse>(
      `/api/v3/sbom?format=${format}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(document),
      },
    );
  }
}
