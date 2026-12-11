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

import { useEffect, useState } from 'react';
import { Button, SearchField, Select } from '@backstage/ui';
import type { PullRequestOverview } from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import type { PullRequestQuery } from '../api/prCompassApi';
import styles from './PullRequests.module.css';

function facetOption({
  id,
  name,
  host,
}: {
  id: string;
  name: string;
  host: string;
}) {
  return { id, label: host === 'github.com' ? name : `${name} · ${host}` };
}

export function PullRequestFilters({
  filters,
  query,
  onChange,
  onClear,
}: {
  filters: PullRequestOverview['filters'];
  query: Pick<PullRequestQuery, 'repo' | 'author' | 'q' | 'badge' | 'sort'>;
  onChange: (filters: Pick<PullRequestQuery, 'repo' | 'author' | 'q'>) => void;
  onClear: () => void;
}) {
  const appliedSearch = query.q ?? '';
  const [search, setSearch] = useState(appliedSearch);
  useEffect(() => setSearch(appliedSearch), [appliedSearch]);

  function submit(value: string) {
    const q = value.trim() || undefined;
    setSearch(q ?? '');
    if (q !== query.q) onChange({ q });
  }
  const fields = [
    {
      key: 'repo',
      label: 'Repository',
      all: 'All repositories',
      items: filters.repositories,
    },
    {
      key: 'author',
      label: 'Contributor',
      all: 'All contributors',
      items: filters.contributors,
    },
  ] as const;

  return (
    <aside className={styles.filters} aria-label="Pull request filters">
      <SearchField
        size="medium"
        aria-label="Search pull requests"
        value={search}
        onChange={setSearch}
        onSubmit={submit}
        onClear={() => submit('')}
        placeholder="Search…"
      />
      <div className={styles.filterFields}>
        {fields.map(({ key, label, all, items }) => (
          <Select
            key={key}
            size="medium"
            aria-label={label}
            value={query[key] ?? ''}
            options={[{ id: '', label: all }, ...items.map(facetOption)]}
            onChange={value =>
              onChange({ [key]: value ? String(value) : undefined })
            }
          />
        ))}
        {(query.q ||
          query.repo ||
          query.author ||
          query.badge ||
          query.sort) && (
          <Button
            variant="tertiary"
            onPress={() => {
              setSearch('');
              onClear();
            }}
          >
            Clear filters
          </Button>
        )}
      </div>
    </aside>
  );
}
