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

import { pr } from '../../__fixtures__/mockPullRequest';
import { buildOverview, filterPullRequests } from './pullRequestOverview';

describe('filterPullRequests', () => {
  it('matches a bare number against PR numbers, titles, and repositories', () => {
    const exact = pr({ number: 42 });
    const ticket = pr({ number: 17, title: 'Fix RHIDP-42' });
    const repo = pr({ number: 19, repo: 'acme/tool42' });
    const differentNumber = pr({ number: 142 });

    expect(
      filterPullRequests([exact, ticket, repo, differentNumber], { q: '42' }),
    ).toEqual([exact, ticket, repo]);
  });

  it('matches a hash-prefixed number against PR numbers only', () => {
    const exact = pr({ number: 42 });
    const other = pr({
      number: 142,
      title: 'Track issue #42',
      repo: 'acme/tool42',
    });

    expect(filterPullRequests([other, exact], { q: '#42' })).toEqual([exact]);
  });

  it('matches text case-insensitively in titles and repositories', () => {
    const title = pr({ title: 'Update Compass' });
    const repo = pr({ repo: 'acme/Pr-Compass' });
    const other = pr();

    expect(filterPullRequests([title, repo, other], { q: 'COMPASS' })).toEqual([
      title,
      repo,
    ]);
  });
});

describe('buildOverview', () => {
  it('keeps broader options and badge counts while summarizing the selected results', () => {
    const oldest = pr({
      title: 'Update docs',
      updatedAt: '2026-10-01T12:00:00Z',
    });
    const latest = pr({
      ...oldest,
      id: 'github.com/acme/other#2',
      repo: 'acme/other',
      number: 2,
      updatedAt: '2026-10-03T12:00:00Z',
    });
    const inProgress = pr({
      number: 3,
      title: oldest.title,
      badge: 'InProgress',
    });
    const enterprise = pr({ host: 'git.example', author: oldest.author });
    const candidates = [oldest, latest, inProgress, enterprise];
    const matches = filterPullRequests(candidates, { q: 'docs' });

    const overview = buildOverview(candidates, matches, [latest, oldest]);

    expect(overview.counts).toEqual({
      all: 3,
      NeedsReview: 2,
      InProgress: 1,
      MergeReady: 0,
    });
    expect(overview.filters.repositories.map(repo => repo.id)).toEqual([
      'github.com/acme/other',
      'git.example/acme/repo',
      'github.com/acme/repo',
    ]);
    expect(overview.filters.contributors).toHaveLength(2);
    expect(overview.summary.repositories).toHaveLength(2);
    expect(overview.summary.contributors).toEqual([
      expect.objectContaining({
        pullRequestCount: 2,
        latestUpdatedAt: latest.updatedAt,
        repositories: overview.summary.repositories,
      }),
    ]);
    expect(overview.summary.latestUpdatedAt).toBe(latest.updatedAt);
    expect(overview.summary.oldestUpdatedAt).toBe(oldest.updatedAt);
  });
});
