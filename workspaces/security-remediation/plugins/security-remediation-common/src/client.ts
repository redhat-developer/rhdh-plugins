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

import { SECURITY_REMEDIATION_PLUGIN_ID } from './constants';
import type {
  SecurityRemediationBinding,
  SecurityRemediationCoverage,
  SecurityRemediationErrorBody,
  SecurityRemediationSummary,
  SbomListItem,
  UploadSbomResponse,
} from './types';

/**
 * Error raised for non-2xx responses from the Security remediation backend.
 * @public
 */
export class SecurityRemediationClientError extends Error {
  constructor(message: string, readonly code: string, readonly status: number) {
    super(message);
    this.name = 'SecurityRemediationClientError';
  }
}

/** @public */
export interface SecurityRemediationClientOptions {
  discoveryApi: DiscoveryApi;
  fetchApi: FetchApi;
  pluginId?: string;
}

/**
 * Browser-side client for the Security remediation backend plugin.
 * @public
 */
export class SecurityRemediationClient {
  private readonly discoveryApi: DiscoveryApi;
  private readonly fetchApi: FetchApi;
  private readonly pluginId: string;

  constructor(options: SecurityRemediationClientOptions) {
    this.discoveryApi = options.discoveryApi;
    this.fetchApi = options.fetchApi;
    this.pluginId = options.pluginId ?? SECURITY_REMEDIATION_PLUGIN_ID;
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const headers = new Headers(init?.headers);

    const baseUrl = await this.discoveryApi.getBaseUrl(this.pluginId);
    const response = await this.fetchApi.fetch(`${baseUrl}${path}`, {
      ...init,
      headers,
    });

    if (!response.ok) {
      let body: SecurityRemediationErrorBody | undefined;
      try {
        body = await response.json();
      } catch {
        body = undefined;
      }
      throw new SecurityRemediationClientError(
        body?.error?.message ?? `Request failed with ${response.status}`,
        body?.error?.code ?? 'SECURITY_REMEDIATION_REQUEST_FAILED',
        response.status,
      );
    }

    if (response.status === 204) {
      return undefined as T;
    }
    return (await response.json()) as T;
  }

  /** Lists SBOMs known to TPA, for the picker. */
  async listSboms(query?: string, limit = 20): Promise<SbomListItem[]> {
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    params.set('limit', String(limit));
    const data = await this.request<{ items: SbomListItem[] }>(
      `/sboms?${params.toString()}`,
    );
    return data.items ?? [];
  }

  /** Loads the aggregated entity payload. */
  async getSummary(
    entityRef: string,
    sbomId: string,
  ): Promise<SecurityRemediationSummary> {
    const params = new URLSearchParams({ entityRef, sbomId });
    return this.request<SecurityRemediationSummary>(
      `/summary?${params.toString()}`,
    );
  }

  /** Loads the catalog-to-SBOM coverage report. */
  async getCoverage(refresh = false): Promise<SecurityRemediationCoverage> {
    return this.request<SecurityRemediationCoverage>(
      `/coverage${refresh ? '?refresh=1' : ''}`,
    );
  }

  /** Resolves the newest SBOM bound to one catalog entity. */
  async getBinding(
    entityRef: string,
    refresh = false,
  ): Promise<SecurityRemediationBinding> {
    const params = new URLSearchParams({ entityRef });
    if (refresh) {
      params.set('refresh', '1');
    }
    return this.request<SecurityRemediationBinding>(
      `/binding?${params.toString()}`,
    );
  }

  /** Uploads a CycloneDX document to TPA through the backend. */
  async uploadSbom(
    document: unknown,
    format: 'cyclonedx' | 'spdx' = 'cyclonedx',
  ): Promise<UploadSbomResponse> {
    return this.request<UploadSbomResponse>(`/sbom?format=${format}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(document),
    });
  }
}
