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

import { computePassRate } from './computePassRate';

describe('computePassRate', () => {
  it('should throw when statuses are empty', () => {
    expect(() => computePassRate([])).toThrow(
      'Cannot compute pass rate for empty statuses',
    );
  });

  it('should calculate the percentage of SUCCESS first-push statuses', () => {
    expect(
      computePassRate([
        {
          createdAt: '2024-06-12T12:00:00.000Z',
          firstPushLastCommitState: 'SUCCESS',
        },
        {
          createdAt: '2024-06-13T12:00:00.000Z',
          firstPushLastCommitState: 'FAILURE',
        },
        {
          createdAt: '2024-06-14T12:00:00.000Z',
          firstPushLastCommitState: 'SUCCESS',
        },
      ]),
    ).toBe(67);
  });

  it('should treat non-SUCCESS states as failures', () => {
    expect(
      computePassRate([
        {
          createdAt: '2024-06-12T12:00:00.000Z',
          firstPushLastCommitState: 'PENDING',
        },
        {
          createdAt: '2024-06-13T12:00:00.000Z',
          firstPushLastCommitState: null,
        },
      ]),
    ).toBe(0);
  });
});
