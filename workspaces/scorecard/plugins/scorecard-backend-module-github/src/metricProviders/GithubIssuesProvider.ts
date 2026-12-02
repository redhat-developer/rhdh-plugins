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
  INFORMATIONAL_NUMBER_THRESHOLD,
  Metric,
} from '@red-hat-developer-hub/backstage-plugin-scorecard-common';
import {
  MetricProvider,
  DateHelper,
} from '@red-hat-developer-hub/backstage-plugin-scorecard-node';
import { GithubClient } from '../github/GithubClient';
import { getRepositoryInformationFromEntity } from '../github/utils';
import {
  GITHUB_ISSUES_METRIC_IDS,
  GITHUB_METRIC,
  GITHUB_PROVIDER_IDS,
} from './GithubConfig';

export class GithubIssuesProvider implements MetricProvider<'number'> {
  private readonly githubClient: GithubClient;

  private constructor(githubClient: GithubClient) {
    this.githubClient = githubClient;
  }

  static create(githubClient: GithubClient): GithubIssuesProvider {
    return new GithubIssuesProvider(githubClient);
  }

  getProviderDatasourceId(): string {
    return GITHUB_METRIC;
  }

  getProviderId() {
    return GITHUB_PROVIDER_IDS.ISSUES;
  }

  getMetrics(): Metric<'number'>[] {
    return [
      {
        id: GITHUB_ISSUES_METRIC_IDS.OPEN_ISSUES,
        title: 'GitHub open issues',
        description:
          'Current count of open issues (not PRs) for a given GitHub repository.',
        type: 'number',
        thresholds: DEFAULT_NUMBER_THRESHOLDS,
        history: true,
      },
      {
        id: GITHUB_ISSUES_METRIC_IDS.OPENED_ISSUES_7D,
        title: 'GitHub opened issues (7d)',
        description:
          'Number of issues opened in the last 7 days for a given GitHub repository.',
        type: 'number',
        thresholds: INFORMATIONAL_NUMBER_THRESHOLD,
        history: true,
      },
      {
        id: GITHUB_ISSUES_METRIC_IDS.CLOSED_ISSUES_7D,
        title: 'GitHub closed issues (7d)',
        description:
          'Number of issues closed in the last 7 days for a given GitHub repository.',
        type: 'number',
        thresholds: INFORMATIONAL_NUMBER_THRESHOLD,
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
    const since7d = today.getNthDaysAgo(7).toISOStringWithoutTime();

    const [openIssues, openedIssues, closedIssues] = await Promise.all([
      this.githubClient.getOpenIssuesCount(target, repository),
      this.githubClient.getSearchCount(
        target,
        repository,
        `is:issue created:>${since7d}`,
      ),
      this.githubClient.getSearchCount(
        target,
        repository,
        `is:issue is:closed closed:>${since7d}`,
      ),
    ]);

    return new Map([
      [GITHUB_ISSUES_METRIC_IDS.OPEN_ISSUES, openIssues],
      [GITHUB_ISSUES_METRIC_IDS.OPENED_ISSUES_7D, openedIssues],
      [GITHUB_ISSUES_METRIC_IDS.CLOSED_ISSUES_7D, closedIssues],
    ]);
  }
}
