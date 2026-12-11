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

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApi } from '@backstage/frontend-plugin-api';
import {
  PullRequestBadges,
  type Source,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  prCompassApiRef,
  PrCompassRequestError,
  type PullRequestQuery,
  type PullRequestList,
} from '../api/prCompassApi';

function readQuery(params: URLSearchParams): PullRequestQuery {
  const page = Number(params.get('page'));
  const pageSize = Number(params.get('pageSize'));
  const badge = params.get('badge');
  const sort = params.get('sort');
  return {
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    pageSize: PAGE_SIZE_OPTIONS.includes(pageSize) ? pageSize : undefined,
    badge: Object.values(PullRequestBadges).find(value => value === badge),
    q: params.get('q')?.trim() || undefined,
    repo: params.get('repo')?.trim() || undefined,
    author: params.get('author')?.trim() || undefined,
    sort: sort === 'latest' || sort === 'oldest' ? sort : undefined,
  };
}

function writeQuery(
  next: PullRequestQuery,
  searchParams?: URLSearchParams,
): URLSearchParams {
  const params = new URLSearchParams(searchParams);
  const values = {
    page: next.page === 1 ? undefined : next.page,
    pageSize: next.pageSize === DEFAULT_PAGE_SIZE ? undefined : next.pageSize,
    badge: next.badge,
    q: next.q,
    repo: next.repo,
    author: next.author,
    sort: next.sort === 'ranked' ? undefined : next.sort,
  };
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) params.delete(key);
    else params.set(key, String(value));
  }
  return params;
}

type RequestState = {
  status: 'loading' | 'ready' | 'error';
  data?: PullRequestList;
  query?: PullRequestQuery;
  error?: unknown;
};

export function usePullRequests(sources: Source[]) {
  const api = useApi(prCompassApiRef);
  const [searchParams, setSearchParams] = useSearchParams();
  const queryKey = writeQuery(readQuery(searchParams)).toString();
  const query = useMemo(
    () => readQuery(new URLSearchParams(queryKey)),
    [queryKey],
  );
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<RequestState>({ status: 'loading' });

  const setQuery = useCallback(
    (next: PullRequestQuery, replace = false) => {
      const params = writeQuery(next, searchParams);
      if (params.toString() !== searchParams.toString())
        setSearchParams(params, { replace, preventScrollReset: true });
    },
    [searchParams, setSearchParams],
  );

  // Page clamping must preserve the current URL even if unrelated params
  // changed while a request was pending.
  const setCurrentQuery = useRef(setQuery);
  useEffect(() => {
    setCurrentQuery.current = setQuery;
  }, [setQuery]);

  useEffect(() => {
    const controller = new AbortController();
    setState(previous => ({ status: 'loading', data: previous.data }));
    api.list(sources, query, controller.signal).then(
      data => {
        if (controller.signal.aborted) return;
        const lastPage = Math.max(1, Math.ceil(data.total / data.pageSize));
        if (query.page > lastPage) {
          setCurrentQuery.current({ ...query, page: lastPage }, true);
          return;
        }
        setState({ status: 'ready', data, query });
      },
      error => {
        if (controller.signal.aborted) return;
        const denied =
          error instanceof PrCompassRequestError &&
          [401, 403].includes(error.status);
        setState(previous => ({
          status: 'error',
          error,
          data: denied ? undefined : previous.data,
        }));
      },
    );
    return () => controller.abort();
  }, [api, sources, query, revision]);

  return {
    ...state,
    activitySort:
      state.query === query && query.page === 1 && query.sort !== 'ranked'
        ? query.sort
        : undefined,
    query,
    reload: () => setRevision(n => n + 1),
    update: (filters: Partial<Omit<PullRequestQuery, 'page'>>) =>
      setQuery({ ...query, ...filters, page: 1 }),
    changePage: (page: number) => setQuery({ ...query, page }),
    clear: () => setQuery({ page: 1, pageSize: query.pageSize }),
  };
}
