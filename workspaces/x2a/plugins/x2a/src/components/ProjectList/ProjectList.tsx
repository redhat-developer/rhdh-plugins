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
import { useCallback, useState } from 'react';

import { Progress, ResponseErrorPanel } from '@backstage/core-components';

import {
  DEFAULT_PAGE_SIZE,
  ProjectsGet200Response,
} from '@red-hat-developer-hub/backstage-plugin-x2a-common';
import { useClientService } from '../../ClientService';
import { EmptyProjectList } from './EmptyProjectList';
import { PortfolioStrip } from './PortfolioStrip';
import { usePolledFetch } from '../../hooks/usePolledFetch';

import { mapOrderByToSort, ProjectTable } from './ProjectTable';
import { OrderDirection } from './types';

/**
 * Responsible for loading the project list and delegating view logic to the ProjectTable component.
 *
 */
export const ProjectList = () => {
  const clientService = useClientService();

  const [orderBy, setOrderBy] = useState<number>(1);
  const [orderDirection, setOrderDirection] = useState<OrderDirection>('asc');
  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  // Debouncing is done by the Table toolbar (options.debounceInterval).
  const [searchTerm, setSearchTerm] = useState<string>('');

  const handleSearchChange = useCallback((term: string) => {
    setSearchTerm(term);
    setPage(0);
  }, []);

  const {
    data: value,
    loading,
    error,
    refetch: forceRefresh,
  } = usePolledFetch(async (): Promise<ProjectsGet200Response> => {
    const response = await clientService.projectsGet({
      query: {
        order: orderDirection || 'asc',
        sort: mapOrderByToSort(orderBy),
        page,
        pageSize,
        ...(searchTerm.trim() ? { search: searchTerm.trim() } : {}),
      },
    });
    return await response.json();
  }, [clientService, orderBy, orderDirection, page, pageSize, searchTerm]);

  // Only the initial load replaces the table; later refetches (paging, sorting,
  // searching) keep it mounted so the search box keeps focus and nothing flickers.
  if (loading && !value) {
    return <Progress />;
  }
  // Without any data the error is all there is to show. With stale data (a
  // failed poll) keep the table and search box usable and show the error above.
  if (error && !value) {
    return <ResponseErrorPanel error={error} />;
  }
  const errorPanel = error ? <ResponseErrorPanel error={error} /> : null;

  const hasSearch = searchTerm.trim().length > 0;
  if ((!value?.items || value.items.length === 0) && !hasSearch) {
    return (
      <>
        {errorPanel}
        <EmptyProjectList />
      </>
    );
  }
  if (!value) {
    return <Progress />;
  }

  return (
    <>
      {errorPanel}
      {/* totalCount is the filtered count; the portfolio is not filtered, so keep
          showing it when a search has zero hits. */}
      {(hasSearch || (value.totalCount && value.totalCount > 0)) &&
      value.portfolio ? (
        <PortfolioStrip portfolio={value.portfolio} />
      ) : null}
      <ProjectTable
        projects={value.items ?? []}
        totalCount={value?.totalCount || 0}
        forceRefresh={forceRefresh}
        orderBy={orderBy}
        orderDirection={orderDirection}
        setOrderBy={setOrderBy}
        setOrderDirection={setOrderDirection}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onRowsPerPageChange={setPageSize}
        searchTerm={searchTerm}
        onSearchChange={handleSearchChange}
        isLoading={loading}
      />
    </>
  );
};
