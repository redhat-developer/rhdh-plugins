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

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ButtonLink,
  Cell,
  Table,
  Text,
  type ColumnConfig,
} from '@backstage/ui';
import type { PullRequest } from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import { RiGithubLine } from '@remixicon/react';
import { PAGE_SIZE_OPTIONS, type PullRequestList } from '../api/prCompassApi';
import { PullRequestDetails } from './PullRequestDetails';
import {
  relativeTime,
  PullRequestStatus,
  RepositoryLink,
} from './pullRequestDisplay';
import styles from './PullRequests.module.css';

type PullRequestRow = PullRequest & { current?: boolean };

function PullRequestCell({
  pr,
  compact = false,
}: {
  pr: PullRequestRow;
  compact?: boolean;
}) {
  const author = pr.author.displayName || pr.author.username;
  return (
    <Cell>
      <div className={styles.prCell}>
        <Text
          as="span"
          weight="bold"
          className={styles.prTitle}
          aria-current={pr.current}
        >
          {pr.title}
        </Text>
        <Text as="span" color="secondary" variant="body-small">
          {author} · Updated {relativeTime(pr.updatedAt)}
        </Text>
        {compact && (
          <div className={styles.compactMeta}>
            <PullRequestStatus badge={pr.badge} />
            <RepositoryLink
              host={pr.host}
              name={pr.repo}
              label={
                pr.host === 'github.com' ? pr.repo : `${pr.host}/${pr.repo}`
              }
            />
          </div>
        )}
      </div>
    </Cell>
  );
}

const titleColumn: ColumnConfig<PullRequest> = {
  id: 'title',
  label: 'Pull request',
  width: '44%',
  isRowHeader: true,
  cell: pr => <PullRequestCell pr={pr} />,
};

const sourceColumn: ColumnConfig<PullRequest> = {
  id: 'source',
  label: 'Source',
  width: '24%',
  cell: pr => (
    <Cell>
      <div className={styles.prCell}>
        <Text as="span" variant="body-small" color="secondary">
          {pr.host === 'github.com' ? 'GitHub' : pr.host}
        </Text>
        <RepositoryLink host={pr.host} name={pr.repo} />
      </div>
    </Cell>
  ),
};

const statusColumn: ColumnConfig<PullRequest> = {
  id: 'badge',
  label: 'Status',
  width: '22%',
  cell: pr => (
    <Cell>
      <PullRequestStatus badge={pr.badge} />
    </Cell>
  ),
};

const actionsColumn: ColumnConfig<PullRequest> = {
  id: 'actions',
  label: 'Actions',
  width: '10%',
  minWidth: 72,
  cell: pr => (
    <Cell>
      <ButtonLink
        className={styles.githubAction}
        href={pr.url}
        size="small"
        variant="tertiary"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open ${pr.title} in GitHub (new tab)`}
      >
        <RiGithubLine aria-hidden />
      </ButtonLink>
    </Cell>
  ),
};

const columns = [titleColumn, sourceColumn, statusColumn, actionsColumn];
const compactColumns = [
  {
    ...titleColumn,
    width: '1fr',
    cell: (pr: PullRequest) => <PullRequestCell pr={pr} compact />,
  },
  { ...actionsColumn, label: 'GitHub', width: 84 },
] satisfies ColumnConfig<PullRequest>[];

export function PullRequestTable({
  result,
  partial,
  pending,
  activitySort,
  emptyState,
  onPageChange,
  onPageSizeChange,
}: {
  result: Pick<PullRequestList, 'items' | 'page' | 'pageSize' | 'total'>;
  partial: boolean;
  pending: boolean;
  activitySort?: 'latest' | 'oldest';
  emptyState: ReactNode;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}) {
  const { items, page, total, pageSize } = result;
  const tablePanel = useRef<HTMLElement>(null);
  const [compact, setCompact] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const selected = items.find(item => item.id === selectedId);
  const highlightedId =
    selected?.id ?? (activitySort ? items[0]?.id : undefined);
  const rows = useMemo(
    () =>
      highlightedId
        ? items.map(item =>
            item.id === highlightedId ? { ...item, current: true } : item,
          )
        : items,
    [items, highlightedId],
  );

  useEffect(() => {
    const panel = tablePanel.current;
    if (!panel || typeof ResizeObserver === 'undefined') return undefined;

    const observer = new ResizeObserver(([entry]) => {
      setCompact(entry.contentRect.width < 560);
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (selectedId && !selected) setSelectedId(undefined);
  }, [selected, selectedId]);

  const offset = (page - 1) * pageSize;
  function goToPage(next: number) {
    // The activated pager button can become disabled on the first or last page.
    tablePanel.current?.focus({ preventScroll: true });
    onPageChange(next);
  }

  return (
    <section
      ref={tablePanel}
      tabIndex={-1}
      className={styles.tablePanel}
      aria-label="Pull requests"
    >
      <Table<PullRequestRow>
        className={styles.table}
        columnConfig={compact ? compactColumns : columns}
        rowConfig={{ onClick: pr => setSelectedId(pr.id) }}
        data={rows}
        isPending={pending}
        isStale={pending}
        emptyState={emptyState}
        pagination={{
          type: 'page',
          pageSize,
          offset,
          totalCount: total,
          pageSizeOptions: PAGE_SIZE_OPTIONS,
          showPageSizeOptions: true,
          onPageSizeChange,
          hasPreviousPage: page > 1,
          hasNextPage: offset + pageSize < total,
          onPreviousPage: () => goToPage(page - 1),
          onNextPage: () => goToPage(page + 1),
          getLabel: () =>
            total === 0
              ? '0 results'
              : `${offset + 1}–${offset + items.length} of ${total}${
                  partial ? ' available' : ''
                }`,
        }}
      />
      {selected && (
        <PullRequestDetails
          pr={selected}
          onClose={() => setSelectedId(undefined)}
        />
      )}
    </section>
  );
}
