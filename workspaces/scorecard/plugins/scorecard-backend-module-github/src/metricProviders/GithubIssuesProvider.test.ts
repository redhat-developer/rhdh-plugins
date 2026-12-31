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

import { DEFAULT_NUMBER_THRESHOLDS } from '@red-hat-developer-hub/backstage-plugin-scorecard-common';
import { mockEntity } from '../../__fixtures__/mockEntity';
import { GithubIssuesProvider } from './GithubIssuesProvider';
import { GithubClient } from '../github/GithubClient';
import {
  GITHUB_ISSUES_METRIC_IDS,
  GITHUB_PROVIDER_IDS,
  GITHUB_THROUGHPUT_THRESHOLDS,
} from './GithubConfig';

jest.mock('@backstage/catalog-model', () => ({
  ...jest.requireActual('@backstage/catalog-model'),
  getEntitySourceLocation: jest.fn().mockReturnValue({
    type: 'url',
    target: 'https://github.com/org/orgRepo/tree/main/',
  }),
}));

describe('GithubIssuesProvider', () => {
  const githubClient = {
    getOpenIssuesCount: jest.fn(),
    getSearchCount: jest.fn(),
  } as unknown as GithubClient;

  let provider: GithubIssuesProvider;

  beforeEach(() => {
    jest.clearAllMocks();
    provider = GithubIssuesProvider.create(githubClient);
  });

  it('should return provider and metric ids', () => {
    expect(provider.getProviderId()).toBe(GITHUB_PROVIDER_IDS.ISSUES);
    const metrics = provider.getMetrics();
    expect(metrics.map(m => m.id)).toEqual([
      GITHUB_ISSUES_METRIC_IDS.OPEN_ISSUES,
      GITHUB_ISSUES_METRIC_IDS.OPENED_ISSUES_7D,
      GITHUB_ISSUES_METRIC_IDS.CLOSED_ISSUES_7D,
    ]);
    expect(metrics[0].thresholds).toEqual(DEFAULT_NUMBER_THRESHOLDS);
    expect(metrics[1].thresholds).toEqual(DEFAULT_NUMBER_THRESHOLDS);
    expect(metrics[2].thresholds).toEqual(GITHUB_THROUGHPUT_THRESHOLDS);
  });

  it('should calculate open, opened, and closed issue metrics', async () => {
    (githubClient.getOpenIssuesCount as jest.Mock).mockResolvedValue(5);
    (githubClient.getSearchCount as jest.Mock)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(2);

    const results = await provider.calculateMetrics(mockEntity());

    expect(results.get(GITHUB_ISSUES_METRIC_IDS.OPEN_ISSUES)).toBe(5);
    expect(results.get(GITHUB_ISSUES_METRIC_IDS.OPENED_ISSUES_7D)).toBe(3);
    expect(results.get(GITHUB_ISSUES_METRIC_IDS.CLOSED_ISSUES_7D)).toBe(2);
    expect(githubClient.getSearchCount).toHaveBeenCalledWith(
      'https://github.com/org/orgRepo/tree/main/',
      { owner: 'org', repo: 'orgRepo' },
      expect.stringContaining('is:issue created:>'),
    );
    expect(githubClient.getSearchCount).toHaveBeenCalledWith(
      'https://github.com/org/orgRepo/tree/main/',
      { owner: 'org', repo: 'orgRepo' },
      expect.stringContaining('is:issue is:closed closed:>'),
    );
  });
});
