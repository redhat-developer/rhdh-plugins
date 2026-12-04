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

import type { Entity } from '@backstage/catalog-model';
import { DateHelper } from '@red-hat-developer-hub/backstage-plugin-scorecard-node';
import { GithubPRPassRateProvider } from './GithubPRPassRateProvider';
import { GithubClient } from '../github/GithubClient';
import {
  GITHUB_PROVIDER_IDS,
  GITHUB_PR_PASS_RATE_METRIC_IDS,
} from './GithubConfig';

jest.mock('@backstage/catalog-model', () => ({
  ...jest.requireActual('@backstage/catalog-model'),
  getEntitySourceLocation: jest.fn().mockReturnValue({
    type: 'url',
    target: 'https://github.com/org/orgRepo/tree/main/',
  }),
}));

const mockEntity: Entity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: {
    name: 'test-component',
    annotations: {
      'github.com/project-slug': 'org/orgRepo',
    },
  },
};

/** Timestamps aligned with DateHelper (avoids Jest fake-timer + Date subclass issues). */
function daysAgoAt(days: number, time: string): string {
  return `${new DateHelper()
    .getNthDaysAgo(days)
    .toISOStringWithoutTime()}T${time}`;
}

describe('GithubPRPassRateProvider', () => {
  const githubClient = {
    getPullRequestsWithCommitStatuses: jest.fn(),
  } as unknown as GithubClient;

  let provider: GithubPRPassRateProvider;

  beforeEach(() => {
    jest.clearAllMocks();
    provider = GithubPRPassRateProvider.create(githubClient);
  });

  it('should return provider ID', () => {
    expect(provider.getProviderId()).toBe(GITHUB_PROVIDER_IDS.PR_PASS_RATE);
  });

  it('should return metrics with percent unit', () => {
    const metrics = provider.getMetrics();
    expect(metrics.map(m => m.id)).toEqual([
      GITHUB_PR_PASS_RATE_METRIC_IDS.FTPR_7D,
      GITHUB_PR_PASS_RATE_METRIC_IDS.FTPR_24H,
    ]);

    for (const metric of metrics) {
      expect(metric.unit).toBe('%');
    }
  });

  it('calculates pass rates and omits empty windows', async () => {
    (
      githubClient.getPullRequestsWithCommitStatuses as jest.Mock
    ).mockResolvedValue([
      {
        createdAt: daysAgoAt(3, '12:00:00.000Z'),
        firstPushLastCommitState: 'SUCCESS',
      },
      {
        createdAt: daysAgoAt(2, '12:00:00.000Z'),
        firstPushLastCommitState: 'FAILURE',
      },
      {
        createdAt: daysAgoAt(0, '10:00:00.000Z'),
        firstPushLastCommitState: 'SUCCESS',
      },
      {
        createdAt: daysAgoAt(0, '11:00:00.000Z'),
        firstPushLastCommitState: null,
      },
    ]);

    const results = await provider.calculateMetrics(mockEntity);

    // 7d with CI: 2 success / 3 = 67
    expect(results.get(GITHUB_PR_PASS_RATE_METRIC_IDS.FTPR_7D)).toBe(67);
    // 1d calendar window: only today's SUCCESS with CI
    expect(results.get(GITHUB_PR_PASS_RATE_METRIC_IDS.FTPR_24H)).toBe(100);
    expect(githubClient.getPullRequestsWithCommitStatuses).toHaveBeenCalledWith(
      'https://github.com/org/orgRepo/tree/main/',
      { owner: 'org', repo: 'orgRepo' },
      expect.stringMatching(/^created:>\d{4}-\d{2}-\d{2}$/),
    );
  });

  it('omits metrics when no PRs have CI checks', async () => {
    (
      githubClient.getPullRequestsWithCommitStatuses as jest.Mock
    ).mockResolvedValue([
      {
        createdAt: daysAgoAt(0, '11:00:00.000Z'),
        firstPushLastCommitState: null,
      },
    ]);

    const results = await provider.calculateMetrics(mockEntity);

    expect(results.has(GITHUB_PR_PASS_RATE_METRIC_IDS.FTPR_7D)).toBe(false);
    expect(results.has(GITHUB_PR_PASS_RATE_METRIC_IDS.FTPR_24H)).toBe(false);
  });
});
