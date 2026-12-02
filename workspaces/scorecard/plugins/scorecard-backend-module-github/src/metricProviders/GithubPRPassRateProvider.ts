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
  isTimestampInWindow,
  MetricProvider,
} from '@red-hat-developer-hub/backstage-plugin-scorecard-node';
import { GithubClient } from '../github/GithubClient';
import { getRepositoryInformationFromEntity } from '../github/utils';
import {
  GITHUB_METRIC,
  GITHUB_PERCENTAGE_THRESHOLDS,
  GITHUB_PROVIDER_IDS,
  GITHUB_PR_PASS_RATE_METRIC_IDS,
} from './GithubConfig';
import { computePassRate } from './utils/computePassRate';

export class GithubPRPassRateProvider implements MetricProvider<'number'> {
  private readonly githubClient: GithubClient;

  private constructor(githubClient: GithubClient) {
    this.githubClient = githubClient;
  }

  static create(githubClient: GithubClient): GithubPRPassRateProvider {
    return new GithubPRPassRateProvider(githubClient);
  }

  getProviderDatasourceId(): string {
    return GITHUB_METRIC;
  }

  getProviderId() {
    return GITHUB_PROVIDER_IDS.PR_PASS_RATE;
  }

  getMetrics(): Metric<'number'>[] {
    return [
      {
        id: GITHUB_PR_PASS_RATE_METRIC_IDS.FTPR_7D,
        title: 'GitHub PR CI first time pass rate (7d)',
        description:
          'First time pass rate: percentage of PRs opened in the last 7 days where all CI statuses passed on the first push (percentage). PRs without CI checks are excluded. Omitted when no PRs with CI exist in the window.',
        type: 'number',
        thresholds: GITHUB_PERCENTAGE_THRESHOLDS,
        unit: '%',
        history: true,
      },
      {
        id: GITHUB_PR_PASS_RATE_METRIC_IDS.FTPR_24H,
        title: 'GitHub PR CI first time pass rate (24h)',
        description:
          'First time pass rate: percentage of PRs opened in the last 24 hours where all CI statuses passed on the first push (percentage). PRs without CI checks are excluded. Omitted when no PRs with CI exist in the window.',
        type: 'number',
        thresholds: GITHUB_PERCENTAGE_THRESHOLDS,
        unit: '%',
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
    const since1d = today.getNthDaysAgo(1).toISOStringWithoutTime();
    const since7d = today.getNthDaysAgo(7).toISOStringWithoutTime();

    const prsWithCI = await this.githubClient.getPullRequestsWithCommitStatuses(
      target,
      repository,
      `created:>${since7d}`,
    );

    const statuses7d = prsWithCI.filter(
      s => s.firstPushLastCommitState !== null,
    );

    const results = new Map<string, number>();

    if (statuses7d.length !== 0) {
      const rate7d = computePassRate(statuses7d);
      results.set(GITHUB_PR_PASS_RATE_METRIC_IDS.FTPR_7D, rate7d);

      const statuses24h = statuses7d.filter(s =>
        isTimestampInWindow(s.createdAt, since1d),
      );

      if (statuses24h.length !== 0) {
        const rate24h = computePassRate(statuses24h);
        results.set(GITHUB_PR_PASS_RATE_METRIC_IDS.FTPR_24H, rate24h);
      }
    }

    return results;
  }
}
