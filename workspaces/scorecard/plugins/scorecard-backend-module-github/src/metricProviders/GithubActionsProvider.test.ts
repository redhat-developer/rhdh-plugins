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
import { GithubActionsProvider } from './GithubActionsProvider';
import { GithubClient } from '../github/GithubClient';
import { GITHUB_ACTIONS_METRIC_IDS, GITHUB_PROVIDER_IDS } from './GithubConfig';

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

describe('GithubActionsProvider', () => {
  const githubClient = {
    getWorkflowRunsSince: jest.fn(),
  } as unknown as GithubClient;

  let provider: GithubActionsProvider;

  beforeEach(() => {
    jest.clearAllMocks();
    provider = GithubActionsProvider.create(githubClient);
  });

  it('should return provider and metric ids with units', () => {
    expect(provider.getProviderId()).toBe(GITHUB_PROVIDER_IDS.ACTIONS);
    const metrics = provider.getMetrics();
    expect(metrics.map(m => m.id)).toEqual([
      GITHUB_ACTIONS_METRIC_IDS.STARTED_7D,
      GITHUB_ACTIONS_METRIC_IDS.SUCCESSFUL_7D,
      GITHUB_ACTIONS_METRIC_IDS.FAILED_7D,
      GITHUB_ACTIONS_METRIC_IDS.SUCCESS_RATIO_7D,
      GITHUB_ACTIONS_METRIC_IDS.SUCCESS_RATIO_24H,
    ]);
    expect(
      metrics.find(m => m.id === GITHUB_ACTIONS_METRIC_IDS.SUCCESS_RATIO_7D)
        ?.unit,
    ).toBe('%');
  });

  it('should count by runStartedAt and updatedAt and calculates ratios', async () => {
    (githubClient.getWorkflowRunsSince as jest.Mock).mockResolvedValue([
      {
        status: 'completed',
        conclusion: 'success',
        createdAt: daysAgoAt(5, '10:00:00.000Z'),
        runStartedAt: daysAgoAt(5, '10:01:00.000Z'),
        updatedAt: daysAgoAt(5, '11:00:00.000Z'),
      },
      {
        status: 'completed',
        conclusion: 'failure',
        createdAt: daysAgoAt(3, '10:00:00.000Z'),
        runStartedAt: daysAgoAt(3, '10:01:00.000Z'),
        updatedAt: daysAgoAt(3, '11:00:00.000Z'),
      },
      {
        status: 'completed',
        conclusion: 'success',
        createdAt: daysAgoAt(0, '08:00:00.000Z'),
        runStartedAt: daysAgoAt(0, '08:01:00.000Z'),
        updatedAt: daysAgoAt(0, '09:00:00.000Z'),
      },
      {
        status: 'completed',
        conclusion: 'failure',
        createdAt: daysAgoAt(0, '10:00:00.000Z'),
        runStartedAt: daysAgoAt(0, '10:01:00.000Z'),
        updatedAt: daysAgoAt(0, '10:30:00.000Z'),
      },
      {
        status: 'in_progress',
        conclusion: null,
        createdAt: daysAgoAt(0, '11:00:00.000Z'),
        runStartedAt: daysAgoAt(0, '11:01:00.000Z'),
        updatedAt: daysAgoAt(0, '11:01:00.000Z'),
      },
      {
        status: 'completed',
        conclusion: 'cancelled',
        createdAt: daysAgoAt(1, '10:00:00.000Z'),
        runStartedAt: daysAgoAt(1, '10:01:00.000Z'),
        updatedAt: daysAgoAt(1, '10:05:00.000Z'),
      },
    ]);

    const results = await provider.calculateMetrics(mockEntity);

    // started: all with runStartedAt in 7d (includes cancelled + in_progress)
    expect(results.get(GITHUB_ACTIONS_METRIC_IDS.STARTED_7D)).toBe(6);
    expect(results.get(GITHUB_ACTIONS_METRIC_IDS.SUCCESSFUL_7D)).toBe(2);
    expect(results.get(GITHUB_ACTIONS_METRIC_IDS.FAILED_7D)).toBe(2);
    // 2/(2+2)=50
    expect(results.get(GITHUB_ACTIONS_METRIC_IDS.SUCCESS_RATIO_7D)).toBe(50);
    // 24h: 1 success + 1 failure = 50
    expect(results.get(GITHUB_ACTIONS_METRIC_IDS.SUCCESS_RATIO_24H)).toBe(50);
  });

  it('should omit ratio metrics when there are no success or failure completions', async () => {
    (githubClient.getWorkflowRunsSince as jest.Mock).mockResolvedValue([
      {
        status: 'in_progress',
        conclusion: null,
        createdAt: daysAgoAt(0, '11:00:00.000Z'),
        runStartedAt: daysAgoAt(0, '11:01:00.000Z'),
        updatedAt: daysAgoAt(0, '11:01:00.000Z'),
      },
    ]);

    const results = await provider.calculateMetrics(mockEntity);

    expect(results.get(GITHUB_ACTIONS_METRIC_IDS.STARTED_7D)).toBe(1);
    expect(results.has(GITHUB_ACTIONS_METRIC_IDS.SUCCESS_RATIO_7D)).toBe(false);
    expect(results.has(GITHUB_ACTIONS_METRIC_IDS.SUCCESS_RATIO_24H)).toBe(
      false,
    );
  });
});
