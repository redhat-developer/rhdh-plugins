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
import {
  AuthService,
  BackstageCredentials,
  DiscoveryService,
} from '@backstage/backend-plugin-api';
import { ActionsRegistryService } from '@backstage/backend-plugin-api/alpha';
import {
  AuthenticationError,
  ConflictError,
  InputError,
  NotAllowedError,
  NotFoundError,
  ServiceUnavailableError,
} from '@backstage/errors';

export type FetchApi = typeof import('node-fetch').default;

/** Plugin ID of the RBAC backend (`@backstage-community/plugin-rbac-backend`). */
export const RBAC_PLUGIN_ID = 'permission';

const MAX_DETAIL_LENGTH = 300;

const UNKNOWN_OUTCOME =
  'The outcome is unknown: the change may already have taken effect. Inspect the current state before deciding whether to retry.';

/**
 * Message for a missing RBAC resource. Hidden resources are reported the same
 * way so that their existence is not disclosed.
 */
export const NOT_FOUND_OR_NOT_VISIBLE =
  'The requested RBAC resource was not found or is not visible to the caller.';

export type RbacActionOptions = {
  actionsRegistry: ActionsRegistryService;
  auth: AuthService;
  discovery: DiscoveryService;
  fetchApi?: FetchApi;
};

export type RbacRequestOptions = {
  auth: AuthService;
  discovery: DiscoveryService;
  fetchApi?: FetchApi;
  /** Credentials of the action caller. Never substituted with service credentials. */
  credentials: BackstageCredentials;
  /**
   * HTTP method. Defaults to `GET`. For other methods, failures after the
   * request was sent are reported as an unknown outcome.
   */
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  /** Path segments relative to the RBAC backend base URL; each one is URL-encoded. */
  path: string[];
  query?: Record<string, string>;
  body?: unknown;
};

export type RbacResponse = {
  status: number;
  /** Parsed JSON body, or `undefined` when the backend returned no content. */
  body: unknown;
};

function buildUrl(
  baseUrl: string,
  path: string[],
  query?: Record<string, string>,
): string {
  const encodedPath = path.map(segment => encodeURIComponent(segment));
  const url = `${baseUrl}/${encodedPath.join('/')}`;
  const search = new URLSearchParams(query ?? {}).toString();
  return search ? `${url}?${search}` : url;
}

/**
 * Error for a response that does not match the expected RBAC contract. For
 * mutations, the backend has already accepted the request, so the change may
 * have taken effect.
 */
export function unexpectedResponseError(method: string = 'GET'): Error {
  const message = 'The RBAC backend returned an unexpected response.';
  return new ServiceUnavailableError(
    method === 'GET' ? message : `${message} ${UNKNOWN_OUTCOME}`,
  );
}

/**
 * Extracts the backend's own error message, which carries safe validation
 * details. Other response content is never forwarded.
 */
async function readSafeDetail(response: {
  text: () => Promise<string>;
}): Promise<string | undefined> {
  try {
    const parsed = JSON.parse(await response.text());
    const message = parsed?.error?.message;
    if (typeof message === 'string' && message.trim()) {
      return message.trim().slice(0, MAX_DETAIL_LENGTH);
    }
  } catch {
    // ignore unparsable bodies
  }
  return undefined;
}

async function toActionError(
  response: { status: number; text: () => Promise<string> },
  method: string,
): Promise<Error> {
  switch (response.status) {
    case 400: {
      const detail = await readSafeDetail(response);
      return new InputError(
        detail
          ? `The RBAC backend rejected the request: ${detail}`
          : 'The RBAC backend rejected the request as invalid.',
      );
    }
    case 401:
      return new AuthenticationError(
        'The caller is not authenticated for the RBAC backend.',
      );
    case 403: {
      // For writes, the backend's message tells apart rejections such as a
      // denied permission, a non-user principal or a role managed by another
      // source. Reads keep the generic message.
      const detail =
        method === 'GET' ? undefined : await readSafeDetail(response);
      return new NotAllowedError(
        detail
          ? `The caller is not permitted to perform this RBAC operation: ${detail}`
          : 'The caller is not permitted to perform this RBAC operation.',
      );
    }
    case 404:
      return new NotFoundError(NOT_FOUND_OR_NOT_VISIBLE);
    case 409: {
      const detail = await readSafeDetail(response);
      return new ConflictError(
        detail
          ? `The RBAC backend reported a conflict: ${detail}`
          : 'The RBAC backend reported a conflict.',
      );
    }
    default: {
      const message = `The RBAC backend failed to complete the request (status ${response.status}).`;
      return new ServiceUnavailableError(
        method === 'GET' ? message : `${message} ${UNKNOWN_OUTCOME}`,
      );
    }
  }
}

/**
 * Calls the RBAC backend on behalf of the action caller.
 *
 * The URL is resolved through discovery and a new plugin request token is
 * minted for every call from the caller's credentials. Backend failures are
 * mapped to the standard Backstage error types understood by the MCP
 * framework, without exposing credentials or internal response payloads.
 * Requests are never retried.
 */
export async function rbacRequest(
  options: RbacRequestOptions,
): Promise<RbacResponse> {
  const { auth, discovery, fetchApi, credentials, path, query, body } = options;
  const method = options.method ?? 'GET';

  const baseUrl = await discovery.getBaseUrl(RBAC_PLUGIN_ID);
  const { token } = await auth.getPluginRequestToken({
    onBehalfOf: credentials,
    targetPluginId: RBAC_PLUGIN_ID,
  });

  const fetch = fetchApi ?? (await import('node-fetch')).default;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response: Awaited<ReturnType<FetchApi>>;
  try {
    response = await fetch(buildUrl(baseUrl, path, query), {
      method,
      headers,
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  } catch {
    if (method === 'GET') {
      throw new ServiceUnavailableError(
        'The RBAC backend could not be reached.',
      );
    }
    throw new ServiceUnavailableError(
      `The RBAC backend request failed before a response was received. ${UNKNOWN_OUTCOME}`,
    );
  }

  if (!response.ok) {
    throw await toActionError(response, method);
  }

  if (response.status === 204) {
    return { status: response.status, body: undefined };
  }

  // The connection can still drop while the body is read after the headers
  // arrived. For mutations, the backend has already responded, so the change
  // may have taken effect.
  let text: string;
  try {
    text = await response.text();
  } catch {
    const message = 'The RBAC backend response could not be read.';
    throw new ServiceUnavailableError(
      method === 'GET' ? message : `${message} ${UNKNOWN_OUTCOME}`,
    );
  }
  if (!text) {
    return { status: response.status, body: undefined };
  }
  try {
    return { status: response.status, body: JSON.parse(text) };
  } catch {
    throw unexpectedResponseError(method);
  }
}
