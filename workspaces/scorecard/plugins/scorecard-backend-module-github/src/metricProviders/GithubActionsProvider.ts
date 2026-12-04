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
  calculateRatio,
  DateHelper,
  MetricProvider,
} from '@red-hat-developer-hub/backstage-plugin-scorecard-node';
import { GithubClient } from '../github/GithubClient';
import { getRepositoryInformationFromEntity } from '../github/utils';
import {
  GITHUB_ACTIONS_METRIC_IDS,
  GITHUB_ACTIVITY_THRESHOLDS,
  GITHUB_FAILED_COUNT_THRESHOLDS,
  GITHUB_METRIC,
  GITHUB_PERCENTAGE_THRESHOLDS,
  GITHUB_PROVIDER_IDS,
} from './GithubConfig';
import { countByConclusionInWindow } from './utils/countByConclusionInWindow';
import { FETCH_LOOKBACK_DAYS } from './constants';
import { countStartedInWindow } from './utils/countStartedInWindow';

export class GithubActionsProvider implements MetricProvider<'number'> {
  private readonly githubClient: GithubClient;

  private constructor(githubClient: GithubClient) {
    this.githubClient = githubClient;
  }

  static create(githubClient: GithubClient): GithubActionsProvider {
    return new GithubActionsProvider(githubClient);
  }

  getProviderDatasourceId(): string {
    return GITHUB_METRIC;
  }

  getProviderId() {
    return GITHUB_PROVIDER_IDS.ACTIONS;
  }

  getMetrics(): Metric<'number'>[] {
    return [
      {
        id: GITHUB_ACTIONS_METRIC_IDS.STARTED_7D,
        title: 'GitHub Actions started (7d)',
        description:
          'Number of GitHub Actions workflow runs started in the last 7 days (runStartedAt).',
        type: 'number',
        thresholds: GITHUB_ACTIVITY_THRESHOLDS,
        history: true,
      },
      {
        id: GITHUB_ACTIONS_METRIC_IDS.SUCCESSFUL_7D,
        title: 'GitHub Actions successful (7d)',
        description:
          'Number of successfully completed GitHub Actions workflow runs in the last 7 days (updatedAt on completed runs).',
        type: 'number',
        thresholds: GITHUB_ACTIVITY_THRESHOLDS,
        history: true,
      },
      {
        id: GITHUB_ACTIONS_METRIC_IDS.FAILED_7D,
        title: 'GitHub Actions failed (7d)',
        description:
          'Number of failed GitHub Actions workflow runs in the last 7 days (updatedAt on completed runs).',
        type: 'number',
        thresholds: GITHUB_FAILED_COUNT_THRESHOLDS,
        history: true,
      },
      {
        id: GITHUB_ACTIONS_METRIC_IDS.SUCCESS_RATIO_7D,
        title: 'GitHub Actions success ratio (7d)',
        description:
          'Ratio of successful to successful+failed GitHub Actions workflow runs in the last 7 days (percentage). Cancelled and skipped runs are excluded.',
        type: 'number',
        thresholds: GITHUB_PERCENTAGE_THRESHOLDS,
        unit: '%',
        history: true,
      },
      {
        id: GITHUB_ACTIONS_METRIC_IDS.SUCCESS_RATIO_24H,
        title: 'GitHub Actions success ratio (24h)',
        description:
          'Ratio of successful to successful+failed GitHub Actions workflow runs in the last 24 hours (percentage). Cancelled and skipped runs are excluded.',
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
    const lookbackSince = today
      .getNthDaysAgo(FETCH_LOOKBACK_DAYS)
      .toISOStringWithoutTime();
    const since1d = today.getNthDaysAgo(1).toISOStringWithoutTime();
    const since7d = today.getNthDaysAgo(7).toISOStringWithoutTime();

    const runs = await this.githubClient.getWorkflowRunsSince(
      target,
      repository,
      { created: lookbackSince },
    );

    const started7d = countStartedInWindow(runs, since7d);
    const successful7d = countByConclusionInWindow(runs, since7d, 'success');
    const failed7d = countByConclusionInWindow(runs, since7d, 'failure');
    const successful24h = countByConclusionInWindow(runs, since1d, 'success');
    const failed24h = countByConclusionInWindow(runs, since1d, 'failure');

    const results = new Map<string, number>([
      [GITHUB_ACTIONS_METRIC_IDS.STARTED_7D, started7d],
      [GITHUB_ACTIONS_METRIC_IDS.SUCCESSFUL_7D, successful7d],
      [GITHUB_ACTIONS_METRIC_IDS.FAILED_7D, failed7d],
    ]);

    if (successful7d + failed7d > 0) {
      results.set(
        GITHUB_ACTIONS_METRIC_IDS.SUCCESS_RATIO_7D,
        calculateRatio(successful7d, failed7d),
      );
    }

    if (successful24h + failed24h > 0) {
      results.set(
        GITHUB_ACTIONS_METRIC_IDS.SUCCESS_RATIO_24H,
        calculateRatio(successful24h, failed24h),
      );
    }

    return results;
  }
}
