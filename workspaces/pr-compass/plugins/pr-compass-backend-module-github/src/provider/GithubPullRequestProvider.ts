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

import type { LoggerService } from '@backstage/backend-plugin-api';
import type { Config } from '@backstage/config';
import {
  SourceErrorCodes,
  type PullRequest,
  type PullRequestDetails,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import {
  PullRequestProviderError,
  type GetPullRequestOptions,
  type ListPullRequestsOptions,
  type ListPullRequestsResult,
  type PullRequestProvider,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-node';
import { GithubClient } from '../api/GithubClient';
import { toGithubPullRequestProviderError } from '../api/errors';
import {
  buildReviewedSearchQuery,
  buildReviewRequestsSearchQuery,
} from '../api/queries';
import {
  GITHUB_PROVIDER_TYPE,
  MAX_GATHER_REQUESTS,
  OPEN_PULL_REQUESTS_PER_REPOSITORY,
  OWNED_REPOSITORIES_PER_REQUEST,
  GITHUB_PAGE_SIZE,
} from '../constants';

/**
 * A pull request provider for GitHub.
 *
 * @internal
 */
export class GithubPullRequestProvider implements PullRequestProvider {
  readonly type = GITHUB_PROVIDER_TYPE;

  private readonly client: GithubClient;
  private readonly logger: LoggerService;

  private constructor(options: {
    client: GithubClient;
    logger: LoggerService;
  }) {
    this.client = options.client;
    this.logger = options.logger;
  }

  static fromConfig(
    config: Config,
    options: { logger: LoggerService },
  ): GithubPullRequestProvider {
    return new GithubPullRequestProvider({
      client: new GithubClient(config),
      logger: options.logger,
    });
  }

  async listPullRequests(
    options: ListPullRequestsOptions,
  ): Promise<ListPullRequestsResult> {
    const { host, token, limit, ownedRepositories } = options;
    try {
      const login = await this.client.getViewerLogin({ host, token });
      return await this.gatherPullRequests({
        host,
        token,
        login,
        limit,
        ownedRepositories,
      });
    } catch (error) {
      throw toGithubPullRequestProviderError(error, host);
    }
  }

  async getPullRequest(
    options: GetPullRequestOptions,
  ): Promise<PullRequestDetails> {
    const { host, token, repo, number, commentsLimit } = options;
    const id = `${host}/${repo}#${number}`;
    const [owner, name, ...extraSegments] = repo.split('/');
    if (!owner || !name || extraSegments.length > 0) {
      throw new PullRequestProviderError(
        SourceErrorCodes.NOT_FOUND,
        `Pull request not found: ${id}`,
      );
    }
    try {
      const details = await this.client.getPullRequest({
        host,
        token,
        owner,
        name,
        number,
        commentsLimit,
      });
      if (!details) {
        throw new PullRequestProviderError(
          SourceErrorCodes.NOT_FOUND,
          `Pull request not found: ${id}`,
        );
      }
      return details;
    } catch (error) {
      throw toGithubPullRequestProviderError(error, host);
    }
  }

  /**
   * Gathers review requests first, then pull requests the caller reviewed,
   * then the open pull requests of the owned repositories, within a
   * shared request budget. Pull requests are deduplicated across all
   * sources.
   */
  private async gatherPullRequests(options: {
    host: string;
    token: string;
    login: string;
    limit: number;
    ownedRepositories: string[];
  }): Promise<ListPullRequestsResult> {
    const { host, token, login, limit, ownedRepositories } = options;
    const items: PullRequest[] = [];
    const seenIds = new Set<string>();
    let requests = 0;
    let unusableCount = 0;

    const merge = (page: { items: PullRequest[]; skippedCount: number }) => {
      unusableCount += page.skippedCount;
      for (const pullRequest of page.items) {
        if (seenIds.has(pullRequest.id)) {
          continue;
        }
        if (items.length >= limit) {
          break;
        }
        seenIds.add(pullRequest.id);
        items.push(pullRequest);
      }
    };
    const logUnusable = () => {
      if (unusableCount > 0) {
        this.logger.warn(
          `Skipped ${unusableCount} unusable pull request(s) from GitHub host '${host}'`,
        );
      }
    };

    const searches: Array<[string, boolean]> = [
      [buildReviewRequestsSearchQuery(login), true],
      [buildReviewedSearchQuery(login), false],
    ];
    for (const [searchQuery, requestedReview] of searches) {
      if (items.length >= limit || requests >= MAX_GATHER_REQUESTS) {
        break;
      }

      let after: string | undefined;
      let hasNextPage = true;
      while (
        items.length < limit &&
        hasNextPage &&
        requests < MAX_GATHER_REQUESTS
      ) {
        const page = await this.client.searchPullRequests({
          host,
          token,
          searchQuery,
          requestedReview,
          first: Math.min(GITHUB_PAGE_SIZE, limit - items.length),
          after,
        });
        requests += 1;
        merge(page);

        hasNextPage = page.hasNextPage;
        after = page.endCursor;
      }

      // The search has more matches than were gathered.
      if (hasNextPage) {
        this.logger.debug(
          `GitHub search '${searchQuery}' for host '${host}' was truncated after ${items.length} gathered pull requests`,
        );
        logUnusable();
        return { items, truncated: true };
      }
    }

    const owned = ownedRepositories;
    let offset = 0;
    let truncated = false;
    while (
      offset < owned.length &&
      items.length < limit &&
      requests < MAX_GATHER_REQUESTS
    ) {
      const batch = owned.slice(
        offset,
        offset + OWNED_REPOSITORIES_PER_REQUEST,
      );
      const page = await this.client.getOwnedRepositoryPullRequests({
        host,
        token,
        repositories: batch,
        first: OPEN_PULL_REQUESTS_PER_REPOSITORY,
        viewerLogin: login,
      });
      requests += 1;
      offset += batch.length;
      merge(page);

      truncated = truncated || page.truncated;
    }

    logUnusable();
    return { items, truncated: truncated || offset < owned.length };
  }
}
