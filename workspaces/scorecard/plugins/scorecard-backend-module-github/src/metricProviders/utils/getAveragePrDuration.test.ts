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

import { PullRequestWithReviews } from '../../github/types';
import {
  getAverageTimeToFirstReview,
  getTimeToFirstApproval,
  getTimeToMerge,
} from './getAveragePrDuration';

function mockPullRequest(
  overrides: Partial<PullRequestWithReviews> &
    Pick<PullRequestWithReviews, 'createdAt'>,
): PullRequestWithReviews {
  return {
    mergedAt: null,
    reviews: { nodes: [] },
    ...overrides,
  };
}

describe('getAveragePrDuration', () => {
  const since = '2024-01-13T00:00:00.000Z';

  describe('getAverageTimeToFirstReview', () => {
    it('should average only PRs whose first review is in the window', () => {
      expect(
        getAverageTimeToFirstReview(
          [
            mockPullRequest({
              createdAt: '2024-01-17T10:00:00.000Z',
              reviews: {
                nodes: [
                  {
                    createdAt: '2024-01-18T10:00:00.000Z',
                    state: 'COMMENTED',
                  },
                  {
                    createdAt: '2024-01-18T22:00:00.000Z',
                    state: 'APPROVED',
                  },
                ],
              },
            }),
            mockPullRequest({
              createdAt: '2024-01-01T10:00:00.000Z',
              reviews: {
                nodes: [
                  {
                    createdAt: '2024-01-02T10:00:00.000Z',
                    state: 'APPROVED',
                  },
                ],
              },
            }),
          ],
          since,
        ),
      ).toBe(1);
    });

    it('should return undefined when no reviews fall in the window', () => {
      expect(
        getAverageTimeToFirstReview(
          [
            mockPullRequest({
              createdAt: '2024-01-01T10:00:00.000Z',
              reviews: { nodes: [] },
            }),
          ],
          since,
        ),
      ).toBeUndefined();
    });
  });

  describe('getTimeToFirstApproval', () => {
    it('should use the first APPROVED review only', () => {
      expect(
        getTimeToFirstApproval(
          [
            mockPullRequest({
              createdAt: '2024-01-17T10:00:00.000Z',
              reviews: {
                nodes: [
                  {
                    createdAt: '2024-01-18T10:00:00.000Z',
                    state: 'COMMENTED',
                  },
                  {
                    createdAt: '2024-01-18T22:00:00.000Z',
                    state: 'APPROVED',
                  },
                ],
              },
            }),
          ],
          since,
        ),
      ).toBe(1.5);
    });
  });

  describe('getTimeToMerge', () => {
    it('should average merge durations for merges in the window', () => {
      expect(
        getTimeToMerge(
          [
            mockPullRequest({
              createdAt: '2024-01-17T10:00:00.000Z',
              mergedAt: '2024-01-19T10:00:00.000Z',
            }),
            mockPullRequest({
              createdAt: '2024-01-01T10:00:00.000Z',
              mergedAt: '2024-01-03T10:00:00.000Z',
            }),
            mockPullRequest({
              createdAt: '2024-01-17T10:00:00.000Z',
              mergedAt: null,
            }),
          ],
          since,
        ),
      ).toBe(2);
    });
  });
});
