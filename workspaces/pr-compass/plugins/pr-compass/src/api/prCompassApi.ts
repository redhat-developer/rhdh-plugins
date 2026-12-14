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
  createApiRef,
  type DiscoveryApi,
  type FetchApi,
} from '@backstage/frontend-plugin-api';
import type { ScmAuthApi } from '@backstage/integration-react';
import {
  SourceErrorCodes,
  type ListPullRequestsResponse,
  type PullRequestBadge,
  type PullRequestSort,
  type Source,
  type SourceStatus,
  type SourcesResponse,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';

export type PullRequestQuery = {
  page: number;
  pageSize?: number;
  badge?: PullRequestBadge;
  q?: string;
  repo?: string;
  author?: string;
  sort?: PullRequestSort;
};

export const DEFAULT_PAGE_SIZE = 20;
export const PAGE_SIZE_OPTIONS = [5, 10, DEFAULT_PAGE_SIZE, 30, 40, 50];

type CredentialError = 'CREDENTIAL_LOOKUP_FAILED' | 'SHARED_CREDENTIAL';
export type ConnectionStatus = Omit<SourceStatus, 'error'> & {
  error?: SourceStatus['error'] | CredentialError;
};
export type PullRequestList = Omit<ListPullRequestsResponse, 'sources'> & {
  sources: ConnectionStatus[];
};

export interface PrCompassApi {
  getSources(signal: AbortSignal): Promise<Source[]>;
  list(
    sources: readonly Source[],
    query: PullRequestQuery,
    signal: AbortSignal,
  ): Promise<PullRequestList>;
  connect(source: Source): Promise<void>;
}

export const prCompassApiRef = createApiRef<PrCompassApi>().with({
  id: 'plugin.pr-compass.service',
});

export class PrCompassRequestError extends Error {
  constructor(readonly status: number) {
    super('PR Compass request failed');
  }
}

export class PrCompassClient implements PrCompassApi {
  constructor(
    private readonly deps: {
      discoveryApi: DiscoveryApi;
      fetchApi: FetchApi;
      scmAuth: ScmAuthApi;
    },
  ) {}

  async getSources(signal: AbortSignal): Promise<Source[]> {
    const { sources } = await this.request<SourcesResponse>('sources', {
      signal,
    });
    return sources.filter(source => source.type === 'github');
  }

  async list(
    sources: readonly Source[],
    query: PullRequestQuery,
    signal: AbortSignal,
  ): Promise<PullRequestList> {
    const sourcesByToken = new Map<string, string[]>();
    const credentialErrors = new Map<string, CredentialError>();
    await Promise.all(
      sources.map(async source => {
        try {
          const { token } = await this.deps.scmAuth.getCredentials({
            url: source.baseUrl,
            optional: true,
          });
          if (token)
            sourcesByToken.set(token, [
              ...(sourcesByToken.get(token) ?? []),
              source.id,
            ]);
        } catch {
          credentialErrors.set(source.id, 'CREDENTIAL_LOOKUP_FAILED');
        }
      }),
    );
    signal.throwIfAborted();

    // A shared token has no unambiguous host. Omit it from the entire request.
    const tokens: Record<string, string> = {};
    for (const [token, ids] of sourcesByToken) {
      if (ids.length === 1) {
        tokens[ids[0]] = token;
      } else {
        for (const id of ids) credentialErrors.set(id, 'SHARED_CREDENTIAL');
      }
    }
    const params = new URLSearchParams({
      page: String(query.page),
      pageSize: String(query.pageSize ?? DEFAULT_PAGE_SIZE),
      includeOverview: 'true',
    });
    for (const key of ['badge', 'q', 'repo', 'author', 'sort'] as const) {
      if (query[key]) params.set(key, query[key]);
    }

    const result = await this.request<ListPullRequestsResponse>(
      `pull-requests?${params.toString()}`,
      {
        signal,
        headers: Object.keys(tokens).length
          ? { 'x-scm-tokens': JSON.stringify(tokens) }
          : undefined,
      },
    );
    return {
      ...result,
      sources: result.sources
        .filter(status => sources.some(source => source.id === status.sourceId))
        .map(status => {
          const error = credentialErrors.get(status.sourceId);
          return error && status.error === SourceErrorCodes.SCM_SESSION_REQUIRED
            ? { ...status, error }
            : status;
        }),
    };
  }

  async connect(source: Source): Promise<void> {
    const { token } = await this.deps.scmAuth.getCredentials({
      url: source.baseUrl,
      instantPopup: true,
    });
    if (!token) throw new Error('GitHub session was not established');
  }

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    const baseUrl = await this.deps.discoveryApi.getBaseUrl('pr-compass');
    const response = await this.deps.fetchApi.fetch(`${baseUrl}/${path}`, init);
    if (!response.ok) throw new PrCompassRequestError(response.status);
    return response.json();
  }
}
