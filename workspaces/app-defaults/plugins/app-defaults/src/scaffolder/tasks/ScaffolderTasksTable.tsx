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

import { useEffect, useId, useMemo, useState, type ReactElement } from 'react';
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
} from '@remixicon/react';
import {
  Box,
  Cell,
  CellText,
  Flex,
  List,
  ListRow,
  Table,
  Text,
  useTable,
  type ColumnConfig,
  type SortDescriptor,
  type TextColorStatus,
} from '@backstage/ui';
import { AllTasksIcon, OwnedTasksIcon } from './icons';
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
 * How often the visible page of tasks is refreshed in the background.
 *
 * @internal
 */
export const TASKS_POLL_INTERVAL_MS = 5000;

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

// A selected list row gets a leading check mark. Unselected rows reserve the
// same space (check width plus the row gap) so labels stay aligned and do not
// shift when the selection changes.
const reserveCheckSpace = ({ isSelected }: { isSelected: boolean }) =>
  isSelected
    ? {}
    : {
        paddingInlineStart:
          'calc(var(--bui-space-2) + 1rem + var(--bui-space-3))',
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
        // Keep showing the last known data; the next tick tries again.
      } finally {
        inFlight = false;
      }
    }, TASKS_POLL_INTERVAL_MS);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [apis, isPending, ownership, statuses, sort, offset, pageSize, queryKey]);

  const fresh =
    !isPending && polled?.queryKey === queryKey ? polled : undefined;

  const ownerLabelId = useId();
  const statusLabelId = useId();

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
    <Flex align="start" gap="6">
      {/* The page content is the first neutral surface, so boxes inside the
          filter column render one level darker and stand out from it. */}
      <Flex
        bg="neutral"
        direction="column"
        gap="4"
        style={{ width: 240, flexShrink: 0 }}
      >
        <Box bg="neutral" p="3" style={{ borderRadius: 'var(--bui-radius-3)' }}>
          <Flex direction="column" gap="1">
            <Text id={ownerLabelId} variant="body-small" weight="bold">
              {t('scaffolder.tasks.filter.label')}
            </Text>
            <List
              aria-labelledby={ownerLabelId}
              selectionMode="single"
              disallowEmptySelection
              selectedKeys={[ownership]}
              onSelectionChange={keys => {
                const [selected] = [...keys];
                if (selected === 'owned' || selected === 'all') {
                  filter.onChange({ ownership: selected, statuses });
                }
              }}
            >
              <ListRow
                style={reserveCheckSpace}
                id="owned"
                icon={<OwnedTasksIcon />}
                textValue={t('scaffolder.tasks.filter.owned')}
              >
                {t('scaffolder.tasks.filter.owned')}
              </ListRow>
              <ListRow
                style={reserveCheckSpace}
                id="all"
                icon={<AllTasksIcon />}
                textValue={t('scaffolder.tasks.filter.all')}
              >
                {t('scaffolder.tasks.filter.all')}
              </ListRow>
            </List>
          </Flex>
        </Box>
        <Box bg="neutral" p="3" style={{ borderRadius: 'var(--bui-radius-3)' }}>
          <Flex direction="column" gap="1">
            <Text id={statusLabelId} variant="body-small" weight="bold">
              {t('scaffolder.tasks.columns.status')}
            </Text>
            <List
              aria-labelledby={statusLabelId}
              selectionMode="multiple"
              selectedKeys={statuses}
              onSelectionChange={keys =>
                filter.onChange({
                  ownership,
                  statuses:
                    keys === 'all'
                      ? [...scaffolderTaskStatuses]
                      : scaffolderTaskStatuses.filter(status =>
                          keys.has(status),
                        ),
                })
              }
            >
              {scaffolderTaskStatuses.map(status => (
                <ListRow
                  key={status}
                  style={reserveCheckSpace}
                  id={status}
                  textValue={t(`scaffolder.tasks.status.${status}`)}
                  icon={statusIcons[status]}
                >
                  {t(`scaffolder.tasks.status.${status}`)}
                </ListRow>
              ))}
            </List>
          </Flex>
        </Box>
      </Flex>
      <Box style={{ flex: 1, minWidth: 0 }}>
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
      </Box>
    </Flex>
  );
}
