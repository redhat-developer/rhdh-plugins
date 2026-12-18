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

import { mapCommitsPullRequests, toWorkflowRun } from './mappers';

describe('mappers', () => {
  describe('mapCommitsPullRequests', () => {
    it('should map associated pull requests onto each SHA by commit index', () => {
      const result = mapCommitsPullRequests(
        {
          commit0: {
            associatedPullRequests: {
              nodes: [
                {
                  number: 10,
                  commits: {
                    nodes: [
                      {
                        commit: { committedDate: '2024-06-01T10:00:00.000Z' },
                      },
                    ],
                  },
                },
                {
                  number: 11,
                  commits: {
                    nodes: [
                      {
                        commit: { committedDate: '2024-06-02T10:00:00.000Z' },
                      },
                    ],
                  },
                },
              ],
            },
          },
          commit1: {
            associatedPullRequests: {
              nodes: [
                {
                  number: 20,
                  commits: {
                    nodes: [
                      {
                        commit: { committedDate: '2024-06-03T10:00:00.000Z' },
                      },
                    ],
                  },
                },
              ],
            },
          },
        },
        ['sha-a', 'sha-b'],
      );

      expect(Object.fromEntries(result)).toEqual({
        'sha-a': [
          { number: 10, firstCommitAt: '2024-06-01T10:00:00.000Z' },
          { number: 11, firstCommitAt: '2024-06-02T10:00:00.000Z' },
        ],
        'sha-b': [{ number: 20, firstCommitAt: '2024-06-03T10:00:00.000Z' }],
      });
    });

    it('should return an empty list when a commit has no associated pull requests', () => {
      const result = mapCommitsPullRequests(
        {
          commit0: null,
        },
        ['sha-missing'],
      );

      expect(result.get('sha-missing')).toEqual([]);
    });

    it('should skip null PR nodes and null firstCommitAt when commit date is missing', () => {
      const result = mapCommitsPullRequests(
        {
          commit0: {
            associatedPullRequests: {
              nodes: [
                null,
                {
                  number: 42,
                  commits: { nodes: [{ commit: {} }] },
                },
                {
                  number: 43,
                  commits: { nodes: [] },
                },
              ],
            },
          },
        },
        ['sha-partial'],
      );

      expect(result.get('sha-partial')).toEqual([
        { number: 42, firstCommitAt: null },
        { number: 43, firstCommitAt: null },
      ]);
    });
  });

  describe('toWorkflowRun', () => {
    it('should map REST DTO fields to the domain model and normalize nullables', () => {
      expect(
        toWorkflowRun({
          status: null,
          conclusion: 'success',
          created_at: '2024-06-15T10:00:00.000Z',
          run_started_at: undefined,
          updated_at: '2024-06-15T11:00:00.000Z',
        }),
      ).toEqual({
        status: '',
        conclusion: 'success',
        createdAt: '2024-06-15T10:00:00.000Z',
        runStartedAt: null,
        updatedAt: '2024-06-15T11:00:00.000Z',
      });
    });
  });
});
