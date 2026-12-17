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

import { useState, type ReactNode } from 'react';
import {
  Button,
  Card,
  CardBody,
  Cell,
  DialogTrigger,
  Table,
  Text,
  useTable,
  type CardProps,
  type ColumnConfig,
} from '@backstage/ui';
import type {
  PullRequestContributorActivity,
  PullRequestRepository,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import { RiGitRepositoryLine, RiUserLine } from '@remixicon/react';
import { relativeTime, RepositoryLink } from './pullRequestDisplay';
import { SidePanel } from './SidePanel';
import styles from './PullRequests.module.css';
import panelStyles from './PullRequestPanels.module.css';

export function SummaryCard({
  label,
  value,
  description,
  className = styles.summaryCard,
  selected,
  onPress,
}: {
  label: string;
  value: number | string;
  description: string;
  className?: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  const button: CardProps = onPress
    ? {
        label: selected ? `${label}, current sort` : label,
        onPress: event => {
          // Body clicks forwarded by BUI must focus the trigger for focus return.
          if (event.target instanceof HTMLElement) event.target.focus();
          onPress();
        },
      }
    : {};
  return (
    <Card
      {...button}
      className={className}
      data-selected={selected || undefined}
    >
      <CardBody className={styles.summaryValue}>
        <Text as="span" variant="title-medium" className={styles.metric}>
          {value}
        </Text>
        <Text as="span" weight="bold" variant="body-small">
          {label}
        </Text>
        <Text as="span" color="secondary" variant="body-small">
          {description}
        </Text>
      </CardBody>
    </Card>
  );
}

const SUMMARY_PAGE_SIZE = 5;

type FacetProps<T> = {
  items: T[];
  value?: string;
  onChange: (id?: string) => void;
};

function FacetTable<T extends { id: string }>({
  items,
  columns,
  choose,
}: {
  items: T[];
  columns: ColumnConfig<T>[];
  choose: (id: string) => void;
}) {
  const { tableProps } = useTable({
    mode: 'complete',
    data: items,
    paginationOptions: {
      type: 'page',
      pageSize: SUMMARY_PAGE_SIZE,
      pageSizeOptions: [SUMMARY_PAGE_SIZE, 10, 20],
    },
  });
  return (
    <Table
      {...tableProps}
      className={panelStyles.pickerTable}
      columnConfig={columns}
      rowConfig={{ onClick: item => choose(item.id) }}
      emptyState={<Text>No results in this view.</Text>}
    />
  );
}

function SummaryFacet<T extends { id: string }>({
  label,
  description,
  icon,
  summary,
  className,
  items,
  value,
  columns,
  onChange,
}: {
  label: string;
  description: string;
  icon: ReactNode;
  summary: string;
  className?: string;
  items: T[];
  value?: string;
  columns: ColumnConfig<T>[];
  onChange: (id?: string) => void;
}) {
  const [open, setOpen] = useState(false);
  function choose(id: string | undefined) {
    if (id !== value) onChange(id);
    setOpen(false);
  }

  return (
    <DialogTrigger isOpen={open} onOpenChange={setOpen}>
      <SummaryCard
        label={label}
        value={items.length}
        description={description}
        className={className}
        onPress={() => setOpen(true)}
      />
      <SidePanel
        title={
          <>
            {icon}
            {label}
          </>
        }
        footer={
          value && (
            <Button
              size="small"
              variant="secondary"
              onPress={() => choose(undefined)}
            >
              Clear filter
            </Button>
          )
        }
      >
        <Text as="p" color="secondary" className={panelStyles.facetSummary}>
          {summary}
        </Text>
        <FacetTable items={items} columns={columns} choose={choose} />
      </SidePanel>
    </DialogTrigger>
  );
}

const repositoryColumns: ColumnConfig<PullRequestRepository>[] = [
  {
    id: 'repository',
    label: 'Repository',
    width: '64%',
    isRowHeader: true,
    cell: item => (
      <Cell>
        <div className={panelStyles.filterItem}>
          <Text as="span">{item.name}</Text>
          {item.host !== 'github.com' && (
            <Text as="span" variant="body-small" color="secondary">
              {item.host}
            </Text>
          )}
        </div>
      </Cell>
    ),
  },
  {
    id: 'actions',
    label: 'Actions',
    width: '36%',
    cell: item => (
      <Cell>
        <RepositoryLink host={item.host} name={item.name} iconOnly />
      </Cell>
    ),
  },
];

const contributorColumns: ColumnConfig<PullRequestContributorActivity>[] = [
  {
    id: 'contributor',
    label: 'Contributor',
    width: '68%',
    isRowHeader: true,
    cell: item => (
      <Cell>
        <div className={panelStyles.filterItem}>
          <Text as="span">{item.name}</Text>
          <Text as="span" variant="body-small" color="secondary">
            {item.host !== 'github.com' && `${item.host} · `}
            Latest update {relativeTime(item.latestUpdatedAt)}
          </Text>
          <div className={panelStyles.controls}>
            {item.repositories.map(repository => (
              <RepositoryLink
                key={repository.id}
                host={repository.host}
                name={repository.name}
              />
            ))}
          </div>
        </div>
      </Cell>
    ),
  },
  {
    id: 'activity',
    label: 'Activity',
    width: '32%',
    cell: item => (
      <Cell>
        <Text as="span">
          {item.pullRequestCount}{' '}
          {item.pullRequestCount === 1 ? 'pull request' : 'pull requests'}
        </Text>
      </Cell>
    ),
  },
];

export function RepositoryFacet(props: FacetProps<PullRequestRepository>) {
  const count = props.items.length;
  return (
    <SummaryFacet
      {...props}
      label="Repositories"
      description="In current results"
      icon={
        <RiGitRepositoryLine className={panelStyles.facetIcon} aria-hidden />
      }
      summary={`${count} ${
        count === 1 ? 'repository is' : 'repositories are'
      } represented in the current PR view.`}
      columns={repositoryColumns}
    />
  );
}

export function ContributorFacet(
  props: FacetProps<PullRequestContributorActivity>,
) {
  return (
    <SummaryFacet
      {...props}
      label="Contributors"
      description="Unique authors in current results"
      icon={<RiUserLine className={panelStyles.facetIcon} aria-hidden />}
      summary={`${props.items.length} ${
        props.items.length === 1 ? 'contributor has' : 'contributors have'
      } authored the current PRs.`}
      className={styles.contributors}
      columns={contributorColumns}
    />
  );
}
