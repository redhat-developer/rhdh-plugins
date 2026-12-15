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

import {
  PullRequestBadges,
  type PullRequest,
  type PullRequestContributor,
  type PullRequestContributorActivity,
  type PullRequestOverview,
  type PullRequestRepository,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';

import type { PullRequestFilters } from '../types';

const repositoryId = (pr: PullRequest) => `${pr.host}/${pr.repo}`;
const contributorId = (pr: PullRequest) => `${pr.host}:${pr.author.id}`;

function toRepository(pr: PullRequest): PullRequestRepository {
  return { id: repositoryId(pr), name: pr.repo, host: pr.host };
}

function toContributor(pr: PullRequest): PullRequestContributor {
  return {
    id: contributorId(pr),
    name: pr.author.displayName || pr.author.username,
    host: pr.host,
  };
}

export function filterPullRequests(
  items: PullRequest[],
  filters: PullRequestFilters,
) {
  const query = filters.q?.trim().toLowerCase() || '';
  const number = /^#?(\d+)$/.exec(query)?.[1];
  const pullRequestNumber = number === undefined ? undefined : Number(number);
  const numberOnly = number !== undefined && query.startsWith('#');
  return items.filter(
    pr =>
      (!filters.repo || repositoryId(pr) === filters.repo) &&
      (!filters.author || contributorId(pr) === filters.author) &&
      (!query ||
        pr.number === pullRequestNumber ||
        (!numberOnly &&
          (pr.title.toLowerCase().includes(query) ||
            pr.repo.toLowerCase().includes(query)))),
  );
}

function byName<T extends { name: string; id: string }>(a: T, b: T) {
  return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
}

export function buildOverview(
  candidates: PullRequest[],
  matches: PullRequest[],
  visible: PullRequest[],
): PullRequestOverview {
  const repositoryOptions = new Map<string, PullRequestRepository>();
  const contributorOptions = new Map<string, PullRequestContributor>();

  for (const pr of candidates) {
    repositoryOptions.set(repositoryId(pr), toRepository(pr));
    contributorOptions.set(contributorId(pr), toContributor(pr));
  }

  const counts = {
    all: matches.length,
    [PullRequestBadges.NeedsReview]: 0,
    [PullRequestBadges.InProgress]: 0,
    [PullRequestBadges.MergeReady]: 0,
  };
  for (const pr of matches) counts[pr.badge] += 1;

  const repositories = new Map<string, PullRequestRepository>();
  const authors = new Map<
    string,
    Omit<PullRequestContributorActivity, 'repositories'> & {
      repositories: Map<string, PullRequestRepository>;
    }
  >();
  let latestUpdatedAt: string | undefined;
  let oldestUpdatedAt: string | undefined;

  for (const pr of visible) {
    const timestamp = Date.parse(pr.updatedAt);
    const repo = toRepository(pr);
    repositories.set(repo.id, repo);
    const contributor = toContributor(pr);
    const author = authors.get(contributor.id) ?? {
      ...contributor,
      pullRequestCount: 0,
      latestUpdatedAt: pr.updatedAt,
      repositories: new Map(),
    };
    author.pullRequestCount += 1;
    if (timestamp > Date.parse(author.latestUpdatedAt))
      author.latestUpdatedAt = pr.updatedAt;
    author.repositories.set(repo.id, repo);
    authors.set(contributor.id, author);

    if (!latestUpdatedAt || timestamp > Date.parse(latestUpdatedAt))
      latestUpdatedAt = pr.updatedAt;
    if (!oldestUpdatedAt || timestamp < Date.parse(oldestUpdatedAt))
      oldestUpdatedAt = pr.updatedAt;
  }

  return {
    counts,
    filters: {
      repositories: Array.from(repositoryOptions.values()).sort(byName),
      contributors: Array.from(contributorOptions.values()).sort(byName),
    },
    summary: {
      repositories: Array.from(repositories.values()).sort(byName),
      contributors: Array.from(authors.values(), author => ({
        ...author,
        repositories: Array.from(author.repositories.values()).sort(byName),
      })).sort(
        (a, b) =>
          Date.parse(b.latestUpdatedAt) - Date.parse(a.latestUpdatedAt) ||
          byName(a, b),
      ),
      latestUpdatedAt,
      oldestUpdatedAt,
    },
  };
}
