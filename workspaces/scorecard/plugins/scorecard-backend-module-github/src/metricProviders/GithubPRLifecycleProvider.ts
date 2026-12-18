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

import { getEntitySourceLocation, type Entity } from '@backstage/catalog-model';
import { CATALOG_FILTER_EXISTS } from '@backstage/catalog-client';
import { Metric } from '@red-hat-developer-hub/backstage-plugin-scorecard-common';
import {
  DateHelper,
  MetricProvider,
} from '@red-hat-developer-hub/backstage-plugin-scorecard-node';
import { GithubClient } from '../github/GithubClient';
import { getRepositoryInformationFromEntity } from '../github/utils';
import {
  GITHUB_DURATION_THRESHOLDS,
  GITHUB_METRIC,
  GITHUB_PROVIDER_IDS,
  GITHUB_PR_LIFECYCLE_METRIC_IDS,
} from './GithubConfig';
import {
  getAverageDaysToFirstApproval,
  getAverageDaysToFirstReview,
  getAverageDaysToMerge,
} from './utils/getAverageDays';
import { FETCH_LOOKBACK_DAYS } from './constants';

export class GithubPRLifecycleProvider implements MetricProvider<'number'> {
  private readonly githubClient: GithubClient;

  private constructor(githubClient: GithubClient) {
    this.githubClient = githubClient;
  }

  static create(githubClient: GithubClient): GithubPRLifecycleProvider {
    return new GithubPRLifecycleProvider(githubClient);
  }

  getProviderDatasourceId(): string {
    return GITHUB_METRIC;
  }

  getProviderId() {
    return GITHUB_PROVIDER_IDS.PR_LIFECYCLE;
  }

  getMetrics(): Metric<'number'>[] {
    return [
      {
        id: GITHUB_PR_LIFECYCLE_METRIC_IDS.TIME_TO_REVIEW,
        title: 'GitHub PR time to review (7d)',
        description:
          'Average days from PR creation to first review for PRs whose first review occurred in the last 7 days.',
        type: 'number',
        thresholds: GITHUB_DURATION_THRESHOLDS,
        unit: 'd',
        history: true,
      },
      {
        id: GITHUB_PR_LIFECYCLE_METRIC_IDS.TIME_TO_APPROVE,
        title: 'GitHub PR time to approve (7d)',
        description:
          'Average days from PR creation to first approval for PRs whose first approval occurred in the last 7 days.',
        type: 'number',
        thresholds: GITHUB_DURATION_THRESHOLDS,
        unit: 'd',
        history: true,
      },
      {
        id: GITHUB_PR_LIFECYCLE_METRIC_IDS.TIME_TO_MERGE,
        title: 'GitHub PR time to merge (7d)',
        description:
          'Average days from PR creation to merge for PRs merged in the last 7 days.',
        type: 'number',
        thresholds: GITHUB_DURATION_THRESHOLDS,
        unit: 'd',
        history: true,
      },
    ];
  }

  getCatalogFilter(): Record<string, string | symbol | (string | symbol)[]> {
    return {
      'metadata.annotations.github.com/project-slug': CATALOG_FILTER_EXISTS,
    };
  }

  async calculateMetrics(entity: Entity): Promise<Map<string, number>> {
    const repository = getRepositoryInformationFromEntity(entity);
    const { target } = getEntitySourceLocation(entity);

    const today = new DateHelper();
    const since7d = today.getNthDaysAgo(7);
    const lookbackSince = today
      .getNthDaysAgo(FETCH_LOOKBACK_DAYS)
      .toISOStringWithoutTime();

    const prs = await this.githubClient.getPullRequestsWithReviews(
      target,
      repository,
      `updated:>${lookbackSince}`,
    );

    const results = new Map<string, number>();

    const timeToReview = getAverageDaysToFirstReview(prs, since7d);
    if (timeToReview !== undefined) {
      results.set(GITHUB_PR_LIFECYCLE_METRIC_IDS.TIME_TO_REVIEW, timeToReview);
    }

    const timeToApprove = getAverageDaysToFirstApproval(prs, since7d);
    if (timeToApprove !== undefined) {
      results.set(
        GITHUB_PR_LIFECYCLE_METRIC_IDS.TIME_TO_APPROVE,
        timeToApprove,
      );
    }

    const timeToMerge = getAverageDaysToMerge(prs, since7d);
    if (timeToMerge !== undefined) {
      results.set(GITHUB_PR_LIFECYCLE_METRIC_IDS.TIME_TO_MERGE, timeToMerge);
    }

    return results;
  }
}
