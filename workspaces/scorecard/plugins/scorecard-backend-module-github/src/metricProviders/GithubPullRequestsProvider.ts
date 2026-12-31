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
import {
  DEFAULT_NUMBER_THRESHOLDS,
  Metric,
} from '@red-hat-developer-hub/backstage-plugin-scorecard-common';
import {
  DateHelper,
  MetricProvider,
} from '@red-hat-developer-hub/backstage-plugin-scorecard-node';
import { GithubClient } from '../github/GithubClient';
import { getRepositoryInformationFromEntity } from '../github/utils';
import {
  GITHUB_METRIC,
  GITHUB_PROVIDER_IDS,
  GITHUB_PULL_REQUESTS_METRIC_IDS,
  GITHUB_THROUGHPUT_THRESHOLDS,
} from './GithubConfig';

export class GithubPullRequestsProvider implements MetricProvider<'number'> {
  private readonly githubClient: GithubClient;

  private constructor(githubClient: GithubClient) {
    this.githubClient = githubClient;
  }

  static create(githubClient: GithubClient): GithubPullRequestsProvider {
    return new GithubPullRequestsProvider(githubClient);
  }

  getProviderDatasourceId(): string {
    return GITHUB_METRIC;
  }

  getProviderId() {
    return GITHUB_PROVIDER_IDS.PULL_REQUESTS;
  }

  getMetrics(): Metric<'number'>[] {
    return [
      {
        id: GITHUB_PULL_REQUESTS_METRIC_IDS.OPENED_PRS_7D,
        title: 'GitHub opened PRs (7d)',
        description:
          'Number of pull requests opened in the last 7 days for a given GitHub repository.',
        type: 'number',
        thresholds: DEFAULT_NUMBER_THRESHOLDS,
        history: true,
      },
      {
        id: GITHUB_PULL_REQUESTS_METRIC_IDS.CLOSED_PRS_7D,
        title: 'GitHub closed PRs (7d)',
        description:
          'Number of pull requests closed in the last 7 days for a given GitHub repository.',
        type: 'number',
        thresholds: GITHUB_THROUGHPUT_THRESHOLDS,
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
    const since7d = new DateHelper().getNthDaysAgo(7).toISOStringWithoutTime();

    const [openedPRs, closedPRs] = await Promise.all([
      this.githubClient.getSearchCount(
        target,
        repository,
        `is:pr created:>${since7d}`,
      ),
      this.githubClient.getSearchCount(
        target,
        repository,
        `is:pr is:closed closed:>${since7d}`,
      ),
    ]);

    return new Map([
      [GITHUB_PULL_REQUESTS_METRIC_IDS.OPENED_PRS_7D, openedPRs],
      [GITHUB_PULL_REQUESTS_METRIC_IDS.CLOSED_PRS_7D, closedPRs],
    ]);
  }
}
