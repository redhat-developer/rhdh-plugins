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

import { useEffect, useMemo, useState, type ReactElement } from 'react';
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
  RiAlertLine,
  RiCheckLine,
  RiCloseCircleLine,
  RiForbid2Line,
  RiHourglass2Line,
  RiLoader2Line,
  RiGroup3Line,
  RiUser3Line,
} from '@remixicon/react';
import {
  Cell,
  CellText,
  Flex,
  Grid,
  Select,
  Table,
  Text,
  useTable,
  type ColumnConfig,
  type SortDescriptor,
  type TextColorStatus,
} from '@backstage/ui';
import { appDefaultsTranslationRef } from '../../translations/ref';
import {
  fetchScaffolderTasks,
  scaffolderTaskStatuses,
  type ScaffolderTaskOrderField,
  type ScaffolderTaskOwnership,
  type ScaffolderTaskRow,
  type ScaffolderTaskStatus,
} from './fetchScaffolderTasks';

/**
 * Delays of the first background refreshes after the table was loaded, the
 * query changed or the browser tab became active again.
 *
 * @internal
 */
export const TASKS_POLL_INITIAL_DELAYS_MS = [2000, 3000];

/**
 * How often the visible page of tasks is refreshed after the initial delays.
 *
 * @internal
 */
export const TASKS_POLL_INTERVAL_MS = 5000;

/**
 * How long the background refresh keeps running before it stops.
 *
 * @internal
 */
export const TASKS_POLL_DURATION_MS = 60000;

type TasksFilter = {
  ownership: ScaffolderTaskOwnership;
  statuses: ScaffolderTaskStatus[];
};

const initialFilter: TasksFilter = { ownership: 'owned', statuses: [] };

const statusIcons: Record<ScaffolderTaskStatus, ReactElement> = {
  open: <RiHourglass2Line size={16} aria-hidden="true" />,
  processing: <RiLoader2Line size={16} aria-hidden="true" />,
  completed: <RiCheckLine size={16} aria-hidden="true" />,
  failed: <RiAlertLine size={16} aria-hidden="true" />,
  cancelled: <RiCloseCircleLine size={16} aria-hidden="true" />,
  skipped: <RiForbid2Line size={16} aria-hidden="true" />,
};

// Text colour of each status in the table.
const statusSeverity: Record<ScaffolderTaskStatus, TextColorStatus> = {
  open: 'info',
  processing: 'info',
  completed: 'success',
  failed: 'danger',
  cancelled: 'warning',
  skipped: 'warning',
};

function isTaskStatus(value: unknown): value is ScaffolderTaskStatus {
  return scaffolderTaskStatuses.includes(value as ScaffolderTaskStatus);
}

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

  const { tableProps, filter } = useTable<ScaffolderTaskRow, TasksFilter>({
    mode: 'offset',
    initialSort: { column: 'created_at', direction: 'descending' },
    initialFilter,
    paginationOptions: { pageSize: 10 },
    getData: async params => {
      const { tasks, totalTasks } = await fetchScaffolderTasks(apis, {
        ownership: (params.filter ?? initialFilter).ownership,
        statuses: (params.filter ?? initialFilter).statuses,
        limit: params.pageSize,
        offset: params.offset,
        order: toOrder(params.sort),
        signal: params.signal,
      });
      return { data: tasks, totalCount: totalTasks };
    },
  });

  const { ownership, statuses } = filter.value ?? initialFilter;
  const sort = tableProps.sort?.descriptor ?? null;
  const { pagination, isPending } = tableProps;
  const offset = pagination.type === 'page' ? pagination.offset ?? 0 : 0;
  const pageSize = pagination.type === 'page' ? pagination.pageSize : undefined;
  const queryKey = JSON.stringify([
    ownership,
    statuses,
    sort,
    offset,
    pageSize,
  ]);

  // Background refresh of the visible page. `useTable`'s own reload jumps
  // back to the first page and marks the table as loading, so the polled
  // result is kept here and shown in place of the table's data while it still
  // matches the current page, sorting and filter.
  //
  // The refresh starts with short delays, continues at a fixed interval and
  // stops after a while. It starts over when the query changes or the browser
  // tab becomes active again, and is paused while the tab is hidden.
  const [polled, setPolled] = useState<PolledPage>();
  useEffect(() => {
    if (isPending || pageSize === undefined) {
      return undefined;
    }
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let run = 0;

    const poll = async () => {
      try {
        const result = await fetchScaffolderTasks(apis, {
          ownership,
          statuses,
          limit: pageSize,
          offset,
          order: toOrder(sort),
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setPolled({ queryKey, ...result });
        }
      } catch {
        // Keep showing the last known data; the next refresh tries again.
      }
    };

    const stop = () => {
      run += 1;
      clearTimeout(timer);
      timer = undefined;
    };

    const start = () => {
      stop();
      if (document.hidden) {
        return;
      }
      const currentRun = run;
      const startedAt = Date.now();
      let step = 0;
      const schedule = () => {
        const delay =
          TASKS_POLL_INITIAL_DELAYS_MS[step] ?? TASKS_POLL_INTERVAL_MS;
        if (Date.now() - startedAt + delay > TASKS_POLL_DURATION_MS) {
          return;
        }
        timer = setTimeout(async () => {
          step += 1;
          await poll();
          if (currentRun === run && !controller.signal.aborted) {
            schedule();
          }
        }, delay);
      };
      schedule();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    };

    start();
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', start);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', start);
      controller.abort();
      stop();
    };
  }, [apis, isPending, ownership, statuses, sort, offset, pageSize, queryKey]);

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
        <Cell>
          <Text>{new Date(task.createdAt).toLocaleString()}</Text>
        </Cell>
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
      cell: task => {
        if (!isTaskStatus(task.status)) {
          return <CellText title={task.status} color="secondary" />;
        }
        const severity = statusSeverity[task.status];
        return (
          <Cell>
            <Text
              color={severity}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--bui-space-1)',
              }}
            >
              {statusIcons[task.status]}
              {t(`scaffolder.tasks.status.${task.status}`)}
            </Text>
          </Cell>
        );
      },
    },
  ];

  return (
    <Grid.Root columns="12" gap="6">
      <Grid.Item colSpan={{ initial: '12', md: '2' }}>
        <Flex direction="column" gap="4">
          <Text variant="title-x-small">
            {t('scaffolder.tasks.filter.title')}
          </Text>
          <Select
            label={t('scaffolder.tasks.filter.label')}
            options={[
              {
                id: 'owned',
                label: t('scaffolder.tasks.filter.owned'),
                leadingIcon: <RiUser3Line size={16} />,
              },
              {
                id: 'all',
                label: t('scaffolder.tasks.filter.all'),
                leadingIcon: <RiGroup3Line size={16} />,
              },
            ]}
            value={ownership}
            onChange={selected => {
              if (selected === 'owned' || selected === 'all') {
                filter.onChange({ ownership: selected, statuses });
              }
            }}
          />
          <Select
            label={t('scaffolder.tasks.columns.status')}
            selectionMode="multiple"
            placeholder={t('scaffolder.tasks.filter.allStatuses')}
            options={scaffolderTaskStatuses.map(status => ({
              id: status,
              label: t(`scaffolder.tasks.status.${status}`),
              leadingIcon: statusIcons[status],
            }))}
            value={statuses}
            onChange={keys =>
              filter.onChange({
                ownership,
                statuses: scaffolderTaskStatuses.filter(status =>
                  keys.includes(status),
                ),
              })
            }
          />
        </Flex>
      </Grid.Item>
      <Grid.Item colSpan={{ initial: '12', md: '10' }} style={{ minWidth: 0 }}>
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
      </Grid.Item>
    </Grid.Root>
  );
}
