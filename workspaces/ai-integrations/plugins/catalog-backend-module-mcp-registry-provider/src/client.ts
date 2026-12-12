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

import type { McpServerDocument } from '@red-hat-developer-hub/backstage-plugin-catalog-mcp-registry-server-mapping';
import { stripTrailingSlashes } from './util';

const MAX_REDIRECTS = 10;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

/** One individually mapped registry record. */
export interface McpRegistryServerEntry {
  server: McpServerDocument;
}
/** Validated collection envelope; individual documents are validated by mapping. */
export interface McpRegistryListResponse {
  servers: McpRegistryServerEntry[];
  metadata: { count?: number; nextCursor?: string | null };
}
export class McpRegistryClientError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'McpRegistryClientError';
  }
}
export function buildServersEndpoint(
  baseUrl: string,
  apiVersion: string,
): string {
  return `${stripTrailingSlashes(baseUrl)}/${apiVersion}/servers`;
}
export function parseServersEndpointUrl(
  baseUrl: string,
  apiVersion: string,
): URL {
  try {
    return new URL(buildServersEndpoint(baseUrl, apiVersion));
  } catch {
    throw new McpRegistryClientError('Invalid MCP Registry endpoint URL');
  }
}
export function buildPageRequestUrl(
  endpoint: URL,
  cursor?: string,
  pageSize?: number,
  latestVersion?: boolean,
): URL {
  const url = new URL(endpoint);
  if (cursor) url.searchParams.set('cursor', cursor);
  if (pageSize !== undefined) url.searchParams.set('limit', String(pageSize));
  if (latestVersion) url.searchParams.set('version', 'latest');
  return url;
}
export function isRedirectStatus(status: number): boolean {
  return REDIRECT_STATUSES.has(status);
}
export function resolveRedirectUrl(currentUrl: URL, location: string): URL {
  try {
    return new URL(location, currentUrl);
  } catch {
    throw new McpRegistryClientError(
      'MCP Registry returned an invalid redirect Location',
    );
  }
}
export function assertRequestHostAllowed(
  url: URL,
  hostAllowList: string[] | undefined,
): void {
  if (hostAllowList && !hostAllowList.includes(url.hostname.toLowerCase())) {
    throw new McpRegistryClientError(
      'MCP Registry request blocked: hostname is not in the configured hostAllowList',
    );
  }
}
export function validateRedirectTarget(
  targetUrl: URL,
  hostAllowList?: string[],
): void {
  if (targetUrl.protocol !== 'http:' && targetUrl.protocol !== 'https:') {
    throw new McpRegistryClientError(
      'MCP Registry redirect uses a disallowed protocol; only http and https are permitted',
    );
  }
  assertRequestHostAllowed(targetUrl, hostAllowList);
}
export function assertResponseUrlAllowed(
  response: Response,
  hostAllowList: string[] | undefined,
  _requestUrl?: string,
): void {
  if (!hostAllowList) return;
  if (!response.url)
    throw new McpRegistryClientError(
      'MCP Registry response is missing response.url while hostAllowList is configured',
    );
  let responseUrl: URL;
  try {
    responseUrl = new URL(response.url);
  } catch {
    throw new McpRegistryClientError(
      'MCP Registry returned an invalid response URL',
    );
  }
  validateRedirectTarget(responseUrl, hostAllowList);
}
async function fetchOnce(
  doFetch: typeof fetch,
  url: URL,
  hostAllowList?: string[],
): Promise<Response> {
  validateRedirectTarget(url, hostAllowList);
  let response: Response;
  try {
    response = await doFetch(url.toString(), { redirect: 'manual' });
  } catch {
    throw new McpRegistryClientError(
      'Failed to reach MCP Registry; ingestion is incomplete',
    );
  }
  assertResponseUrlAllowed(response, hostAllowList);
  return response;
}

/** Fetch exactly one source page. Redirects are bounded; source errors are not retried. */
export async function fetchRegistryPage(
  doFetch: typeof fetch,
  url: URL,
  hostAllowList?: string[],
): Promise<McpRegistryListResponse> {
  let currentUrl = url;
  let response = await fetchOnce(doFetch, currentUrl, hostAllowList);
  for (let hops = 0; isRedirectStatus(response.status); hops++) {
    if (hops >= MAX_REDIRECTS) {
      await response.body?.cancel();
      throw new McpRegistryClientError('MCP Registry exceeded 10 redirects');
    }
    const location = response.headers.get('Location');
    await response.body?.cancel();
    if (!location)
      throw new McpRegistryClientError(
        'MCP Registry redirect is missing its Location header',
      );
    currentUrl = resolveRedirectUrl(currentUrl, location);
    validateRedirectTarget(currentUrl, hostAllowList);
    response = await fetchOnce(doFetch, currentUrl, hostAllowList);
  }
  if (!response.ok) {
    await response.body?.cancel();
    throw new McpRegistryClientError(
      `MCP Registry returned HTTP ${response.status}; ingestion is incomplete`,
    );
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new McpRegistryClientError(
      'MCP Registry returned unparseable JSON; ingestion is incomplete',
    );
  }
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    !('servers' in body) ||
    !Array.isArray(body.servers) ||
    !('metadata' in body) ||
    !body.metadata ||
    typeof body.metadata !== 'object' ||
    Array.isArray(body.metadata)
  ) {
    throw new McpRegistryClientError(
      'MCP Registry response requires a servers array and metadata object; ingestion is incomplete',
    );
  }
  const metadata = body.metadata;
  if (
    'nextCursor' in metadata &&
    metadata.nextCursor !== undefined &&
    metadata.nextCursor !== null &&
    typeof metadata.nextCursor !== 'string'
  ) {
    throw new McpRegistryClientError(
      'MCP Registry response has an invalid nextCursor; ingestion is incomplete',
    );
  }
  return body as McpRegistryListResponse;
}
