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
  Skeleton,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Text,
} from '@backstage/ui';
import { RiAwardLine, RiLockLine } from '@remixicon/react';
import type {
  PullRequestOverview,
  Source,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import { PrCompassRequestError } from '../api/prCompassApi';
import { usePullRequests } from '../hooks/usePullRequests';
import { badgeLabels, tabKeys } from './pullRequestDisplay';
import { PullRequestFilters } from './PullRequestFilters';
import { PullRequestSummary } from './PullRequestSummary';
import { PullRequestTable } from './PullRequestTable';
import { SourceConnections } from './SourceConnections';
import styles from './PullRequests.module.css';

export function PullRequests({ sources }: { sources: Source[] }) {
  const [connectionsOpen, setConnectionsOpen] = useState(false);
  const {
    data,
    status,
    error,
    query,
    activitySort,
    reload,
    update,
    clear,
    changePage,
  } = usePullRequests(sources);

  if (status === 'error' && !data) {
    return <RequestError error={error} retry={reload} />;
  }

  const connected = data?.sources.filter(source => !source.error).length ?? 0;
  const available = connected > 0;
  const partial =
    connected < sources.length ||
    !!data?.sources.some(source => source.truncated);
  const overview = data?.overview;
  const visibleResults = status === 'error' ? undefined : data;
  const openConnections = () => setConnectionsOpen(true);

  let content: ReactNode;
  if (status === 'error') {
    content = <RequestError error={error} retry={reload} />;
  } else if (!data) {
    content = <LoadingPullRequests />;
  } else if (!available) {
    content = (
      <Notice>
        <Text>No GitHub source is available to load pull requests.</Text>
        <Button variant="secondary" onPress={openConnections}>
          Manage source connections
        </Button>
      </Notice>
    );
  } else if (status === 'ready' && !data.items.length) {
    const filtered = query.q || query.repo || query.author || query.badge;
    let description;
    if (partial) {
      description = 'No matching pull requests from the available sources.';
    } else if (filtered) {
      description = 'Try a different search or adjust the active filters.';
    }
    content = (
      <ResultMessage
        icon={<RiAwardLine aria-hidden />}
        title={
          filtered || partial
            ? 'No pull requests found'
            : 'No pull requests need your attention'
        }
        description={description}
      />
    );
  } else {
    content = (
      <PullRequestTable
        result={data}
        partial={partial}
        pending={status === 'loading'}
        activitySort={activitySort}
        onPageChange={changePage}
        onPageSizeChange={pageSize => update({ pageSize })}
      />
    );
  }

  return (
    <>
      {visibleResults && available && partial && (
        <Text as="p" role="status" color="secondary">
          Some sources are unavailable or reached their limit. Summary and
          counts reflect available results only.
        </Text>
      )}
      {visibleResults && (
        <>
          <PullRequestSummary
            summary={available ? overview?.summary : undefined}
            selection={query}
            onChange={update}
            connected={connected}
            totalSources={sources.length}
            openConnections={openConnections}
          />
          <SourceConnections
            isOpen={connectionsOpen}
            onOpenChange={setConnectionsOpen}
            sources={sources}
            statuses={visibleResults.sources}
            reload={reload}
          />
        </>
      )}
      <Tabs
        className={styles.statusTabs}
        selectedKey={query.badge ?? 'all'}
        onSelectionChange={key => {
          const tab = tabKeys.find(value => value === key);
          if (tab && tab !== (query.badge ?? 'all'))
            update({ badge: tab === 'all' ? undefined : tab });
        }}
      >
        <StatusTabList
          counts={visibleResults && available ? overview?.counts : undefined}
          partial={partial}
        />
        <TabPanel id={query.badge ?? 'all'} className={styles.tabPanel}>
          <div className={overview ? styles.listWithFilters : undefined}>
            {overview && (
              <PullRequestFilters
                filters={overview.filters}
                query={query}
                onChange={update}
                onClear={clear}
              />
            )}
            <div aria-busy={status === 'loading'} className={styles.results}>
              {content}
            </div>
          </div>
        </TabPanel>
      </Tabs>
    </>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return <div className={styles.notice}>{children}</div>;
}

export function LoadingPullRequests() {
  return (
    <div
      role="status"
      aria-label="Loading pull requests"
      className={styles.loading}
    >
      <Skeleton width="100%" height={52} />
      <Skeleton width="100%" height={52} />
      <Skeleton width="100%" height={52} />
    </div>
  );
}

function ResultMessage({
  icon,
  title,
  description,
  role,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  role?: 'alert';
}) {
  return (
    <div role={role} className={styles.resultMessage}>
      {icon}
      <Text as="h2" variant="title-small">
        {title}
      </Text>
      {description && (
        <Text as="p" color="secondary">
          {description}
        </Text>
      )}
    </div>
  );
}

export function RequestError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const status =
    error instanceof PrCompassRequestError ? error.status : undefined;
  let message = 'PR Compass couldn’t load pull requests.';
  if (status === 403) {
    return (
      <ResultMessage
        role="alert"
        icon={<RiLockLine aria-hidden />}
        title="Permission missing"
        description="You don’t have permission to view pull requests. Contact your administrator to request access."
      />
    );
  }
  if (status === 401)
    message = 'Sign in to Developer Hub to view pull requests.';

  return (
    <div role="alert" className={styles.notice}>
      <Text>{message}</Text>
      {status !== 401 && (
        <Button variant="secondary" onPress={retry}>
          Retry
        </Button>
      )}
    </div>
  );
}

function StatusTabList({
  counts,
  partial,
}: {
  counts?: PullRequestOverview['counts'];
  partial: boolean;
}) {
  return (
    <TabList aria-label="Pull request status" className={styles.tabs}>
      {tabKeys.map(key => {
        const { label, shortLabel, icon: Icon } = badgeLabels[key];
        const count = counts ? ` (${counts[key]}${partial ? '+' : ''})` : '';
        return (
          <Tab
            id={key}
            key={key}
            aria-label={label + count}
            className={styles.statusTab}
          >
            <Icon className={styles[key]} aria-hidden />
            <Text as="span" className={styles.wideTabLabel}>
              {label}
            </Text>
            <Text as="span" className={styles.smallTabLabel}>
              {shortLabel}
            </Text>
            {count && <Text as="span">{count.trim()}</Text>}
          </Tab>
        );
      })}
    </TabList>
  );
}
