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

import { Agent } from 'undici';
import type { AccessTokenProvider, RhoaiMcpCatalogPage } from './types';

const MCP_SERVERS_PATH = 'api/mcp_catalog/v1alpha1/mcp_servers';

/** Narrow client for the RHOAI MCP Catalog contract validated by the spike. @public */
export class RhoaiMcpCatalogClient {
  constructor(
    private readonly baseUrl: string,
    private readonly tokenProvider: AccessTokenProvider,
    private readonly fetchApi: typeof fetch = fetch,
    private readonly dispatcher?: Agent,
  ) {}

  /** Reads one page without following the opaque continuation token. */
  async listMcpServers(options: {
    pageSize?: number;
    nextPageToken?: string;
  }): Promise<RhoaiMcpCatalogPage> {
    const url = new URL(MCP_SERVERS_PATH, ensureTrailingSlash(this.baseUrl));
    if (options.pageSize !== undefined) {
      url.searchParams.set('pageSize', String(options.pageSize));
    }
    if (options.nextPageToken) {
      url.searchParams.set('nextPageToken', options.nextPageToken);
    }

    const token = (await this.tokenProvider()).trim();
    if (!token) throw new Error('RHOAI MCP Catalog bearer token is empty');

    let response: Response;
    try {
      response = await this.fetchApi(url, {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        redirect: 'error',
        ...(this.dispatcher ? { dispatcher: this.dispatcher } : {}),
      } as RequestInit & { dispatcher?: Agent });
    } catch {
      // Transport and TLS errors can contain endpoint, proxy, or credential
      // details. Expose a stable operational message instead.
      throw new Error(
        'RHOAI MCP Catalog request failed before receiving an HTTP response',
      );
    }
    if (!response.ok) {
      throw new Error(
        `RHOAI MCP Catalog request failed with HTTP ${response.status}`,
      );
    }

    return parsePage(await response.json());
  }
}

/** Creates provider-scoped trust from KubeConfig-style CA data. */
export function createCaDispatcher(caData?: string): Agent | undefined {
  if (!caData) return undefined;
  const ca = Buffer.from(caData, 'base64').toString('utf8');
  if (!ca.includes('-----BEGIN CERTIFICATE-----')) {
    throw new Error(
      'catalog.providers.rhoaiMcpCatalog.default.caData must be a base64-encoded PEM CA certificate',
    );
  }
  return new Agent({ connect: { ca } });
}

function ensureTrailingSlash(value: string): string {
  return value.endsWith('/') ? value : `${value}/`;
}

function parsePage(value: unknown): RhoaiMcpCatalogPage {
  if (!value || typeof value !== 'object') {
    throw new Error('RHOAI MCP Catalog returned an invalid page');
  }
  const record = value as Record<string, unknown>;
  if (
    !Array.isArray(record.items) ||
    typeof record.nextPageToken !== 'string' ||
    typeof record.pageSize !== 'number' ||
    typeof record.size !== 'number'
  ) {
    throw new Error('RHOAI MCP Catalog returned an invalid page');
  }
  return {
    items: record.items,
    nextPageToken: record.nextPageToken,
    pageSize: record.pageSize,
    size: record.size,
  };
}
