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

import { Text } from '@backstage/ui';
import type { PullRequestOverview } from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import type { PullRequestQuery } from '../api/prCompassApi';
import { activityAge } from './pullRequestDisplay';
import {
  ContributorFacet,
  RepositoryFacet,
  SummaryCard,
} from './OverviewFacets';
import styles from './PullRequests.module.css';

export function PullRequestSummary({
  summary,
  selection,
  onChange,
  connected,
  totalSources,
  openConnections,
}: {
  summary?: PullRequestOverview['summary'];
  selection: Pick<PullRequestQuery, 'repo' | 'author' | 'sort' | 'page'>;
  onChange: (
    selection: Pick<PullRequestQuery, 'repo' | 'author' | 'sort'>,
  ) => void;
  connected: number;
  totalSources: number;
  openConnections: () => void;
}) {
  const issues = totalSources - connected;
  const sourceDescription = issues
    ? `${issues} ${
        issues === 1 ? 'connection needs' : 'connections need'
      } attention`
    : 'All connections ready';

  function activityCard(
    label: string,
    timestamp: string | undefined,
    order: 'latest' | 'oldest',
  ) {
    const className = order === 'oldest' ? styles.oldest : styles.summaryCard;
    const selected = selection.sort === order;
    return (
      <SummaryCard
        className={className}
        selected={selected}
        onPress={
          timestamp
            ? () =>
                onChange({
                  sort: selected && selection.page === 1 ? 'ranked' : order,
                })
            : undefined
        }
        label={label}
        value={timestamp ? activityAge(timestamp) : '—'}
        description={
          order === 'latest'
            ? 'Show most recently updated PRs'
            : 'Show longest-waiting PRs'
        }
      />
    );
  }

  return (
    <details open className={styles.summary}>
      <summary>
        Summary{' '}
        {issues > 0 && (
          <Text as="span" className={styles.connectionIssue}>
            {sourceDescription}
          </Text>
        )}
      </summary>
      <div className={styles.summaryCards}>
        <SummaryCard
          label="Source connections"
          value={`${connected}/${totalSources}`}
          description={sourceDescription}
          onPress={openConnections}
        />
        {summary && (
          <>
            <RepositoryFacet
              items={summary.repositories}
              value={selection.repo}
              onChange={repo => onChange({ repo })}
            />
            <ContributorFacet
              items={summary.contributors}
              value={selection.author}
              onChange={author => onChange({ author })}
            />
            {activityCard('Latest activity', summary.latestUpdatedAt, 'latest')}
            {activityCard('Oldest activity', summary.oldestUpdatedAt, 'oldest')}
          </>
        )}
      </div>
    </details>
  );
}
