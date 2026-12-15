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

import type {
  BackstageCredentials,
  LoggerService,
} from '@backstage/backend-plugin-api';
import {
  SourceErrorCodes,
  type PullRequest,
  type ListPullRequestsResponse,
  type PullRequestSort,
  type SourceStatus,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import { PullRequestProviderError } from '@red-hat-developer-hub/backstage-plugin-pr-compass-node';
import type { PullRequestFilters } from '../types';
import { sortPullRequests } from '../utils';
import { validatePullRequests } from '../validation';
import type { CatalogRepositoryService } from './CatalogRepositoryService';
import { buildOverview, filterPullRequests } from './pullRequestOverview';
import type { SourceResolver } from './SourceResolver';
import type { PullRequestProvidersRegistry } from '../providers/PullRequestProvidersRegistry';

export interface PullRequestServiceOptions {
  sourceResolver: SourceResolver;
  providersRegistry: PullRequestProvidersRegistry;
  catalogRepositoryService: CatalogRepositoryService;
  logger: LoggerService;
  /** Maximum number of pull requests fetched across all sources. */
  maxPullRequests: number;
}

export interface ListPullRequestsOptions {
  /** Source id to token */
  scmTokens: Record<string, string>;
  /** Credentials of the requesting user. */
  userCredentials: BackstageCredentials;
  /** Whether to also fetch pull requests in repositories the user owns. */
  includeOwnedRepositories: boolean;
  filters: PullRequestFilters;
  sort?: PullRequestSort;
  includeOverview?: boolean;
  page: number;
  pageSize: number;
}

export class PullRequestService {
  private readonly sourceResolver: SourceResolver;
  private readonly providersRegistry: PullRequestProvidersRegistry;
  private readonly catalogRepositoryService: CatalogRepositoryService;
  private readonly logger: LoggerService;
  private readonly maxPullRequests: number;

  constructor(options: PullRequestServiceOptions) {
    this.sourceResolver = options.sourceResolver;
    this.providersRegistry = options.providersRegistry;
    this.catalogRepositoryService = options.catalogRepositoryService;
    this.logger = options.logger;
    this.maxPullRequests = options.maxPullRequests;
  }

  async list(
    options: ListPullRequestsOptions,
  ): Promise<ListPullRequestsResponse> {
    const {
      scmTokens,
      userCredentials,
      includeOwnedRepositories,
      filters,
      page,
      pageSize,
      sort,
      includeOverview,
    } = options;
    const gatheredPRs: PullRequest[] = [];

    const sources = this.sourceResolver.listSources();
    const fetchableSources = sources.filter(
      source =>
        this.providersRegistry.getProvider(source.type) !== undefined &&
        scmTokens[source.id] !== undefined,
    );
    let perSourceLimit = this.maxPullRequests;
    if (fetchableSources.length > 0) {
      perSourceLimit = Math.floor(
        this.maxPullRequests / fetchableSources.length,
      );
      if (perSourceLimit < 1) {
        const message = `Invalid 'prCompass.maxPullRequests' configuration: must be at least the number of sources being queried (${fetchableSources.length}), got ${this.maxPullRequests}.`;
        this.logger.error(message);
        throw new Error(message);
      }
    }

    const ownedRepositories =
      includeOwnedRepositories && fetchableSources.length > 0
        ? await this.catalogRepositoryService.getOwnedRepositories(
            userCredentials,
          )
        : new Map<string, Set<string>>();

    const sourceStatuses = await Promise.all(
      sources.map(async (source): Promise<SourceStatus | undefined> => {
        const { id: sourceId } = source;
        const provider = this.providersRegistry.getProvider(source.type);
        if (!provider) {
          return undefined;
        }

        const token = scmTokens[sourceId];
        if (!token) {
          return { sourceId, error: SourceErrorCodes.SCM_SESSION_REQUIRED };
        }

        try {
          const result = await provider.listPullRequests({
            host: source.host,
            token,
            limit: perSourceLimit,
            ownedRepositories: [
              ...(ownedRepositories.get(source.host.toLowerCase()) ?? []),
            ],
          });
          const { valid, invalidCount } = validatePullRequests(result.items);
          if (invalidCount > 0) {
            this.logger.warn(
              `Discarded ${invalidCount} invalid pull request(s) from source '${sourceId}'`,
            );
          }
          gatheredPRs.push(...valid);
          return { sourceId, truncated: result.truncated };
        } catch (error) {
          const code = PullRequestProviderError.is(error)
            ? error.code
            : SourceErrorCodes.FETCH_FAILED;
          this.logger.error('Failed to list pull requests', {
            source: sourceId,
            code,
          });
          return { sourceId, error: code };
        }
      }),
    );

    // Handle duplicates
    const seenIds = new Set<string>();
    const uniquePRs = gatheredPRs.filter(pr => {
      if (seenIds.has(pr.id)) {
        return false;
      }
      seenIds.add(pr.id);
      return true;
    });
    if (uniquePRs.length < gatheredPRs.length) {
      this.logger.warn(
        `Discarded ${
          gatheredPRs.length - uniquePRs.length
        } duplicate pull request(s)`,
      );
    }

    const matches = filterPullRequests(uniquePRs, filters);
    const visible = filters.badge
      ? matches.filter(pr => pr.badge === filters.badge)
      : matches;
    const sortedPRs = sortPullRequests(visible, sort);
    const start = (page - 1) * pageSize;

    return {
      items: sortedPRs.slice(start, start + pageSize),
      page,
      pageSize,
      total: sortedPRs.length,
      ...(includeOverview && {
        overview: buildOverview(uniquePRs, matches, visible),
      }),
      sources: sourceStatuses.filter(
        (status): status is SourceStatus => status !== undefined,
      ),
    };
  }
}
