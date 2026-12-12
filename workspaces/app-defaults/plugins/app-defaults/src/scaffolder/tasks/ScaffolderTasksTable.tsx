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

import { useEffect, useMemo, useState } from 'react';
import {
  discoveryApiRef,
  fetchApiRef,
  identityApiRef,
  useApi,
  useRouteRef,
  useTranslationRef,
} from '@backstage/frontend-plugin-api';
import { Link } from '@backstage/core-components';
import { EntityRefLink } from '@backstage/plugin-catalog-react';
import scaffolderPlugin from '@backstage/plugin-scaffolder/alpha';
import {
  Cell,
  CellText,
  Flex,
  Table,
  Text,
  ToggleButton,
  ToggleButtonGroup,
  useTable,
  type ColumnConfig,
  type SortDescriptor,
  type TextColorStatus,
  type TextColors,
} from '@backstage/ui';
import { appDefaultsTranslationRef } from '../../translations/ref';
import {
  fetchScaffolderTasks,
  type ScaffolderTaskOrderField,
  type ScaffolderTaskOwnership,
  type ScaffolderTaskRow,
} from './fetchScaffolderTasks';

/**
 * How often the visible page of tasks is refreshed in the background.
 *
 * @internal
 */
export const TASKS_POLL_INTERVAL_MS = 5000;

const statusColors: Record<string, TextColors | TextColorStatus> = {
  completed: 'success',
  failed: 'danger',
  processing: 'info',
};

function toOrder(sort: SortDescriptor | null) {
  if (!sort) {
    return undefined;
  }
  return {
    // The sortable column ids are the backend order fields.
    field: sort.column as ScaffolderTaskOrderField,
    direction: sort.direction === 'ascending' ? 'asc' : 'desc',
  } as const;
}

type PolledPage = {
  queryKey: string;
  tasks: ScaffolderTaskRow[];
  totalTasks: number;
};

/**
 * List of scaffolder tasks built on the Backstage UI table. Paging and
 * sorting happen on the server, and the visible page is refreshed in the
 * background so status changes and new tasks show up without a reload.
 *
 * @internal
 */
export function ScaffolderTasksTable() {
  const { t } = useTranslationRef(appDefaultsTranslationRef);
  const discoveryApi = useApi(discoveryApiRef);
  const fetchApi = useApi(fetchApiRef);
  const identityApi = useApi(identityApiRef);
  const apis = useMemo(
    () => ({ discoveryApi, fetchApi, identityApi }),
    [discoveryApi, fetchApi, identityApi],
  );
  const rootLink = useRouteRef(scaffolderPlugin.routes.root);
  const tasksPath = `${rootLink?.() ?? '/create'}/tasks`;

  const { tableProps, filter } = useTable<
    ScaffolderTaskRow,
    ScaffolderTaskOwnership
  >({
    mode: 'offset',
    initialSort: { column: 'created_at', direction: 'descending' },
    initialFilter: 'owned',
    paginationOptions: { pageSize: 10 },
    getData: async params => {
      const { tasks, totalTasks } = await fetchScaffolderTasks(apis, {
        ownership: params.filter ?? 'owned',
        limit: params.pageSize,
        offset: params.offset,
        order: toOrder(params.sort),
        signal: params.signal,
      });
      return { data: tasks, totalCount: totalTasks };
    },
  });

  const ownership = filter.value ?? 'owned';
  const sort = tableProps.sort?.descriptor ?? null;
  const { pagination, isPending } = tableProps;
  const offset = pagination.type === 'page' ? pagination.offset ?? 0 : 0;
  const pageSize = pagination.type === 'page' ? pagination.pageSize : undefined;
  const queryKey = JSON.stringify([ownership, sort, offset, pageSize]);

  // Background refresh of the visible page. `useTable`'s own reload jumps
  // back to the first page and marks the table as loading, so the polled
  // result is kept here and shown in place of the table's data while it still
  // matches the current page, sorting and filter.
  const [polled, setPolled] = useState<PolledPage>();
  useEffect(() => {
    if (isPending || pageSize === undefined) {
      return undefined;
    }
    const controller = new AbortController();
    let inFlight = false;
    const timer = setInterval(async () => {
      if (inFlight || document.hidden) {
        return;
      }
      inFlight = true;
      try {
        const result = await fetchScaffolderTasks(apis, {
          ownership,
          limit: pageSize,
          offset,
          order: toOrder(sort),
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setPolled({ queryKey, ...result });
        }
      } catch {
        // Keep showing the last known data; the next tick tries again.
      } finally {
        inFlight = false;
      }
    }, TASKS_POLL_INTERVAL_MS);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [apis, isPending, ownership, sort, offset, pageSize, queryKey]);

  const fresh =
    !isPending && polled?.queryKey === queryKey ? polled : undefined;

  const columnConfig: ColumnConfig<ScaffolderTaskRow>[] = [
    {
      id: 'id',
      label: t('scaffolder.tasks.columns.taskId'),
      isRowHeader: true,
      cell: task => (
        <Cell>
          <Link to={`${tasksPath}/${task.id}`}>{task.id}</Link>
        </Cell>
      ),
    },
    {
      id: 'template',
      label: t('scaffolder.tasks.columns.template'),
      cell: task => {
        const templateRef = task.spec?.templateInfo?.entityRef;
        return (
          <Cell>
            {templateRef ? <EntityRefLink entityRef={templateRef} /> : null}
          </Cell>
        );
      },
    },
    {
      id: 'created_at',
      label: t('scaffolder.tasks.columns.created'),
      isSortable: true,
      cell: task => (
        <CellText title={new Date(task.createdAt).toLocaleString()} />
      ),
    },
    {
      id: 'created_by',
      label: t('scaffolder.tasks.columns.owner'),
      isSortable: true,
      cell: task => {
        const ownerRef = task.spec?.user?.ref ?? task.createdBy;
        return (
          <Cell>
            {ownerRef ? (
              <EntityRefLink entityRef={ownerRef} />
            ) : (
              <Text color="secondary">
                {t('scaffolder.tasks.unknownOwner')}
              </Text>
            )}
          </Cell>
        );
      },
    },
    {
      id: 'status',
      label: t('scaffolder.tasks.columns.status'),
      isSortable: true,
      cell: task => (
        <Cell>
          <Text color={statusColors[task.status] ?? 'secondary'}>
            {task.status}
          </Text>
        </Cell>
      ),
    },
  ];

  return (
    <Flex direction="column" gap="4">
      <ToggleButtonGroup
        aria-label={t('scaffolder.tasks.filter.label')}
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[ownership]}
        onSelectionChange={keys => {
          const [selected] = [...keys];
          if (selected === 'owned' || selected === 'all') {
            filter.onChange(selected);
          }
        }}
      >
        <ToggleButton id="owned">
          {t('scaffolder.tasks.filter.owned')}
        </ToggleButton>
        <ToggleButton id="all">{t('scaffolder.tasks.filter.all')}</ToggleButton>
      </ToggleButtonGroup>
      <Table
        {...tableProps}
        data={fresh?.tasks ?? tableProps.data}
        pagination={
          fresh && pagination.type === 'page'
            ? { ...pagination, totalCount: fresh.totalTasks }
            : pagination
        }
        columnConfig={columnConfig}
        emptyState={<Text>{t('scaffolder.tasks.emptyState')}</Text>}
      />
    </Flex>
  );
}
