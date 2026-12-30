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

import type { Config } from '@backstage/config';
import { ScmIntegrations } from '@backstage/integration';
import { graphql } from '@octokit/graphql';
import { Octokit } from '@octokit/rest';
import type {
  PullRequest,
  PullRequestDetails,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import {
  toPullRequest,
  toPullRequestDetails,
  toRequestedReview,
} from './mappers';
import { GITHUB_PAGE_SIZE, MAX_TEAM_PAGES } from '../constants';
import {
  buildOwnedRepositoriesQuery,
  PULL_REQUESTS_SEARCH_QUERY,
  PULL_REQUEST_QUERY,
  VIEWER_LOGIN_QUERY,
} from './queries';
import type {
  GithubOwnedRepositoriesResponse,
  GithubPullRequestResponse,
  GithubSearchResponse,
  GithubViewerResponse,
} from './types';

type GithubGraphqlClient = typeof graphql;

/** Options for a GitHub request. */
export type GithubRequestOptions = {
  /** Hostname of the configured GitHub integration. */
  host: string;
  /** Access token of the caller. Used for this request only. */
  token: string;
};

/** Options for a pull request search. */
export type GithubSearchOptions = GithubRequestOptions & {
  /** GitHub search query for open pull requests. */
  searchQuery: string;
  /** Whether the pull requests request the viewer's review. */
  requestedReview: boolean;
  /** Number of pull requests to fetch, at most the search page size. */
  first: number;
  /** Cursor of the page to continue from. */
  after?: string;
};

/** A page of mapped pull request search results. */
export type GithubSearchPage = {
  /** Mapped pull requests of the page. */
  items: PullRequest[];
  /** Nodes that could not be mapped, e.g. without a resolvable repository. */
  skippedCount: number;
  /** Whether the search reports more matching pull requests. */
  hasNextPage: boolean;
  /** Cursor of the next page, when {@link hasNextPage} is set. */
  endCursor?: string;
};

/** Options for fetching the open pull requests of owned repositories. */
export type GithubOwnedRepositoriesOptions = GithubRequestOptions & {
  /** Repositories in the form of `owner/repo`. */
  repositories: string[];
  /** Open pull requests fetched per repository. */
  first: number;
  /** Login of the caller, their own pull requests are excluded. */
  viewerLogin: string;
};

/** Open pull requests of a batch of owned repositories. */
export type GithubOwnedRepositoriesPage = {
  items: PullRequest[];
  /** Unresolvable repositories and unmapped nodes. */
  skippedCount: number;
  /** Whether any repository has more open pull requests than fetched. */
  truncated: boolean;
};

/** Options for fetching a single pull request. */
export type GithubPullRequestOptions = GithubRequestOptions & {
  owner: string;
  name: string;
  number: number;
  /** Number of recent comments to fetch. */
  commentsLimit: number;
};

/**
 * PR Compass GraphQL client against the configured integration of each host with the caller's token.
 *
 * @internal
 */
export class GithubClient {
  private readonly integrations: ScmIntegrations;

  constructor(config: Config) {
    this.integrations = ScmIntegrations.fromConfig(config);
  }

  /** Resolves the login of the caller. */
  async getViewerLogin(options: GithubRequestOptions): Promise<string> {
    const client = this.createClient(options);
    const response = await client<GithubViewerResponse>(VIEWER_LOGIN_QUERY);
    return response.viewer.login;
  }

  /** Searches the open pull requests matching the given search query. */
  async searchPullRequests(
    options: GithubSearchOptions,
  ): Promise<GithubSearchPage> {
    const { host, token, searchQuery, requestedReview, first, after } = options;
    const client = this.createClient({ host, token });
    const response = await client<GithubSearchResponse>(
      PULL_REQUESTS_SEARCH_QUERY,
      {
        searchQuery,
        first,
        after,
      },
    );

    const items: PullRequest[] = [];
    let skippedCount = 0;
    for (const node of response.search.nodes ?? []) {
      const pullRequest = node
        ? toPullRequest(node, host, requestedReview)
        : null;
      if (pullRequest) {
        items.push(pullRequest);
      } else {
        skippedCount += 1;
      }
    }
    return {
      items,
      skippedCount,
      hasNextPage: response.search.pageInfo.hasNextPage,
      endCursor: response.search.pageInfo.endCursor ?? undefined,
    };
  }

  /** Fetches a single pull request with its recent comments. */
  async getPullRequest(
    options: GithubPullRequestOptions,
  ): Promise<PullRequestDetails | null> {
    const { host, token, owner, name, number, commentsLimit } = options;
    const client = this.createClient({ host, token });
    const commentsFirst = Math.min(
      Math.max(commentsLimit, 1),
      GITHUB_PAGE_SIZE,
    );
    const response = await client<GithubPullRequestResponse>(
      PULL_REQUEST_QUERY,
      {
        owner,
        name,
        number,
        commentsFirst,
      },
    );
    const node = response.repository?.pullRequest;
    if (!node) {
      return null;
    }

    const requests = node.reviewRequests?.nodes ?? [];
    // enterprise teams use for membership isViewerMember
    // plain team request needs the caller's teams
    const hasTeamRequest = requests.some(
      request =>
        request?.requestedReviewer?.combinedSlug !== undefined &&
        request.requestedReviewer.isViewerMember === undefined,
    );
    const teams = hasTeamRequest
      ? await this.getUserTeams({ host, token })
      : new Set<string>();
    const requestedReview = toRequestedReview(
      requests,
      response.viewer.login,
      teams,
    );
    return toPullRequestDetails(node, host, requestedReview);
  }

  /**
   * Fetches the most recently updated open pull requests of a batch of
   * owned repositories.
   */
  async getOwnedRepositoryPullRequests(
    options: GithubOwnedRepositoriesOptions,
  ): Promise<GithubOwnedRepositoriesPage> {
    const { host, token, repositories, first, viewerLogin } = options;

    const parsed: Array<{ owner: string; name: string }> = [];
    let skippedCount = 0;
    for (const repository of repositories) {
      const [owner, name, ...extraSegments] = repository.split('/');
      if (!owner || !name || extraSegments.length > 0) {
        skippedCount += 1;
        continue;
      }
      parsed.push({ owner, name });
    }
    if (parsed.length === 0) {
      return { items: [], skippedCount, truncated: false };
    }

    const { query, variables } = buildOwnedRepositoriesQuery(parsed, first);
    const client = this.createClient({ host, token });
    const response = await client<GithubOwnedRepositoriesResponse>(
      query,
      variables,
    );

    const items: PullRequest[] = [];
    let truncated = false;
    parsed.forEach((_, index) => {
      const pullRequests = response[`r${index}`]?.pullRequests;
      if (!pullRequests) {
        skippedCount += 1;
        return;
      }
      if (pullRequests.totalCount > (pullRequests.nodes?.length ?? 0)) {
        truncated = true;
      }
      for (const node of pullRequests.nodes ?? []) {
        if (node?.author?.login === viewerLogin) {
          continue;
        }
        const pullRequest = node ? toPullRequest(node, host, false) : null;
        if (pullRequest) {
          items.push(pullRequest);
        } else {
          skippedCount += 1;
        }
      }
    });

    return { items, skippedCount, truncated };
  }

  /**
   * Fetches the combined team slugs of the caller, `org/slug`, bounded to
   * MAX_TEAM_PAGES pages.
   */
  private async getUserTeams(
    options: GithubRequestOptions,
  ): Promise<Set<string>> {
    const octokit = this.createRestClient(options);
    let pages = 0;
    const teams = await octokit.paginate(
      'GET /user/teams',
      { per_page: GITHUB_PAGE_SIZE },
      (response, done) => {
        pages += 1;
        if (pages >= MAX_TEAM_PAGES) {
          done();
        }
        return response.data;
      },
    );
    return new Set(
      teams.map(team => `${team.organization.login}/${team.slug}`),
    );
  }

  private apiBaseUrl(host: string): string {
    const integration = this.integrations.github.byHost(host);
    if (!integration) {
      throw new Error(`No GitHub integration configured for host '${host}'`);
    }
    return (
      integration.config.apiBaseUrl ??
      (host === 'github.com'
        ? 'https://api.github.com'
        : `https://${host}/api/v3`)
    );
  }

  private createClient({
    host,
    token,
  }: GithubRequestOptions): GithubGraphqlClient {
    return graphql.defaults({
      baseUrl: this.apiBaseUrl(host),
      headers: { authorization: `Bearer ${token}` },
    });
  }

  private createRestClient({ host, token }: GithubRequestOptions): Octokit {
    return new Octokit({
      auth: token,
      baseUrl: this.apiBaseUrl(host),
    });
  }
}
