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
import { GithubPullRequestsProvider } from './GithubPullRequestsProvider';
import { GithubClient } from '../github/GithubClient';
import {
  GITHUB_PROVIDER_IDS,
  GITHUB_PULL_REQUESTS_METRIC_IDS,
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

describe('GithubPullRequestsProvider', () => {
  const githubClient = {
    getSearchCount: jest.fn(),
  } as unknown as GithubClient;

  let provider: GithubPullRequestsProvider;

  beforeEach(() => {
    jest.clearAllMocks();
    provider = GithubPullRequestsProvider.create(githubClient);
  });

  it('should return provider and metric ids', () => {
    expect(provider.getProviderId()).toBe(GITHUB_PROVIDER_IDS.PULL_REQUESTS);
    expect(provider.getMetrics().map(m => m.id)).toEqual([
      GITHUB_PULL_REQUESTS_METRIC_IDS.OPENED_PRS_7D,
      GITHUB_PULL_REQUESTS_METRIC_IDS.CLOSED_PRS_7D,
    ]);
  });

  it('should calculate opened and closed PR metrics', async () => {
    (githubClient.getSearchCount as jest.Mock)
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(1);

    const results = await provider.calculateMetrics(mockEntity);

    expect(results.get(GITHUB_PULL_REQUESTS_METRIC_IDS.OPENED_PRS_7D)).toBe(4);
    expect(results.get(GITHUB_PULL_REQUESTS_METRIC_IDS.CLOSED_PRS_7D)).toBe(1);
    expect(githubClient.getSearchCount).toHaveBeenCalledWith(
      'https://github.com/org/orgRepo/tree/main/',
      { owner: 'org', repo: 'orgRepo' },
      expect.stringContaining('is:pr created:>'),
    );
    expect(githubClient.getSearchCount).toHaveBeenCalledWith(
      'https://github.com/org/orgRepo/tree/main/',
      { owner: 'org', repo: 'orgRepo' },
      expect.stringContaining('is:pr is:closed closed:>'),
    );
  });
});
