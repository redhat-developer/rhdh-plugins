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
import { GithubPRLifecycleProvider } from './GithubPRLifecycleProvider';
import { GithubClient } from '../github/GithubClient';
import {
  GITHUB_PROVIDER_IDS,
  GITHUB_PR_LIFECYCLE_METRIC_IDS,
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

describe('GithubPRLifecycleProvider', () => {
  const githubClient = {
    getPullRequestsWithReviews: jest.fn(),
  } as unknown as GithubClient;

  let provider: GithubPRLifecycleProvider;

  beforeEach(() => {
    jest.clearAllMocks();
    provider = GithubPRLifecycleProvider.create(githubClient);
  });

  it('should return metrics with day unit', () => {
    const metrics = provider.getMetrics();
    expect(provider.getProviderId()).toBe(GITHUB_PROVIDER_IDS.PR_LIFECYCLE);
    expect(metrics.map(m => m.id)).toEqual([
      GITHUB_PR_LIFECYCLE_METRIC_IDS.TIME_TO_REVIEW,
      GITHUB_PR_LIFECYCLE_METRIC_IDS.TIME_TO_APPROVE,
      GITHUB_PR_LIFECYCLE_METRIC_IDS.TIME_TO_MERGE,
    ]);
    for (const metric of metrics) {
      expect(metric.unit).toBe('d');
    }
  });

  it('should average only PRs whose event falls in the 7d window', async () => {
    (githubClient.getPullRequestsWithReviews as jest.Mock).mockResolvedValue([
      {
        createdAt: daysAgoAt(3, '10:00:00.000Z'),
        mergedAt: daysAgoAt(1, '10:00:00.000Z'),
        reviews: {
          nodes: [
            {
              createdAt: daysAgoAt(2, '10:00:00.000Z'),
              state: 'COMMENTED',
            },
            {
              createdAt: daysAgoAt(2, '22:00:00.000Z'),
              state: 'APPROVED',
            },
          ],
        },
      },
      {
        createdAt: daysAgoAt(20, '10:00:00.000Z'),
        mergedAt: null,
        reviews: {
          nodes: [
            {
              createdAt: daysAgoAt(19, '10:00:00.000Z'),
              state: 'APPROVED',
            },
          ],
        },
      },
    ]);

    const results = await provider.calculateMetrics(mockEntity);

    expect(results.get(GITHUB_PR_LIFECYCLE_METRIC_IDS.TIME_TO_REVIEW)).toBe(1);
    expect(results.get(GITHUB_PR_LIFECYCLE_METRIC_IDS.TIME_TO_APPROVE)).toBe(
      1.5,
    );
    expect(results.get(GITHUB_PR_LIFECYCLE_METRIC_IDS.TIME_TO_MERGE)).toBe(2);
    expect(githubClient.getPullRequestsWithReviews).toHaveBeenCalledWith(
      'https://github.com/org/orgRepo/tree/main/',
      { owner: 'org', repo: 'orgRepo' },
      expect.stringMatching(/^updated:>\d{4}-\d{2}-\d{2}$/),
    );
  });

  it('should return 0 when no events fall in the window', async () => {
    (githubClient.getPullRequestsWithReviews as jest.Mock).mockResolvedValue([
      {
        createdAt: daysAgoAt(20, '10:00:00.000Z'),
        mergedAt: null,
        reviews: { nodes: [] },
      },
    ]);

    const results = await provider.calculateMetrics(mockEntity);

    expect(results.get(GITHUB_PR_LIFECYCLE_METRIC_IDS.TIME_TO_REVIEW)).toBe(0);
    expect(results.get(GITHUB_PR_LIFECYCLE_METRIC_IDS.TIME_TO_APPROVE)).toBe(0);
    expect(results.get(GITHUB_PR_LIFECYCLE_METRIC_IDS.TIME_TO_MERGE)).toBe(0);
  });
});
