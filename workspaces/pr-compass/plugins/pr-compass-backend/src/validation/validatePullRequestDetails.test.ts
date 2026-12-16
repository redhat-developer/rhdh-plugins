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

import type { PullRequestDetails } from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import { prDetails } from '../../__fixtures__';
import { pullRequestDetailsSchema } from './schemas';
import { validatePullRequestDetails } from './validatePullRequestDetails';

const expected = {
  provider: 'github',
  host: 'github.com',
  repo: 'acme/repo',
  number: 1,
  commentsLimit: 50,
};

function comments(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `github.com/acme/repo#1/comment/${i + 1}`,
    author: prDetails({ number: 1 }).author,
    body: `Comment ${i + 1}`,
    createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, i + 1)).toISOString(),
  }));
}

describe('validatePullRequestDetails', () => {
  it('accepts details of the expected pull request', () => {
    const details = prDetails({
      number: 1,
      updatedAt: '2026-01-01T00:00:00Z',
    });

    expect(validatePullRequestDetails(details, expected)).toEqual({
      valid: details,
      commentsExcessCount: 0,
    });
  });

  it('validates the payload with the pull request details schema', () => {
    const safeParse = jest.spyOn(pullRequestDetailsSchema, 'safeParse');

    const details = prDetails({
      number: 1,
      updatedAt: '2026-01-01T00:00:00Z',
    });
    validatePullRequestDetails(details, expected);

    expect(safeParse).toHaveBeenCalledTimes(1);
    expect(safeParse).toHaveBeenCalledWith(details);
    safeParse.mockRestore();
  });

  it.each([
    {
      name: 'provider casing',
      requested: { host: 'github.com', repo: 'acme/repo' },
      providerCasing: { host: 'GitHub.com', repo: 'Acme/Repo' },
    },
    {
      name: 'caller casing',
      requested: { host: 'GitHub.com', repo: 'Acme/Repo' },
      providerCasing: { host: 'GitHub.com', repo: 'Acme/Repo' },
    },
    {
      name: 'provider lowercasing',
      requested: { host: 'GitHub.com', repo: 'Acme/Repo' },
      providerCasing: { host: 'github.com', repo: 'acme/repo' },
    },
  ])(
    'accepts and echoes the requested host, repo and id back regardless of casing ($name)',
    ({ requested, providerCasing }) => {
      const casing = (host: string, repo: string) => ({
        host,
        repo,
        id: `${host}/${repo}#1`,
      });

      const detailsFromProvider = {
        ...prDetails({ number: 1 }),
        ...casing(providerCasing.host, providerCasing.repo),
      };

      expect(
        validatePullRequestDetails(detailsFromProvider, {
          ...expected,
          ...requested,
        }),
      ).toEqual({
        valid: {
          ...detailsFromProvider,
          ...casing(requested.host, requested.repo),
        },
        commentsExcessCount: 0,
      });
    },
  );

  it.each([
    ['provider', { provider: 'gitlab' }],
    ['provider differs in casing', { provider: 'GitHub' }],
    ['host', { host: 'scm.example', id: 'scm.example/acme/repo#1' }],
    ['repository', { repo: 'acme/other', id: 'github.com/acme/other#1' }],
    ['number', { number: 2, id: 'github.com/acme/repo#2' }],
  ])(
    'rejects details describing a different pull request (%s)',
    (_dimension, overrides: Partial<PullRequestDetails>) => {
      const details = { ...prDetails({ number: 1 }), ...overrides };

      expect(validatePullRequestDetails(details, expected)).toBeUndefined();
    },
  );

  it('rejects a non-object payload', () => {
    expect(
      validatePullRequestDetails('github.com/acme/repo#1', expected),
    ).toBeUndefined();
  });

  it('keeps the newest comments when the provider returns more than the limit', () => {
    const details = {
      ...prDetails({ number: 1 }),
      comments: comments(3),
      commentsTruncated: false,
    };

    const result = validatePullRequestDetails(details, {
      ...expected,
      commentsLimit: 2,
    });

    expect(result?.valid.comments.map(comment => comment.id)).toEqual([
      'github.com/acme/repo#1/comment/2',
      'github.com/acme/repo#1/comment/3',
    ]);
    expect(result?.valid.commentsTruncated).toBe(true);
    expect(result?.commentsExcessCount).toBe(1);
  });

  it('passes comments within the limit through unchanged', () => {
    const details = {
      ...prDetails({ number: 1 }),
      comments: comments(2),
      commentsTruncated: false,
    };

    expect(
      validatePullRequestDetails(details, {
        ...expected,
        commentsLimit: 2,
      }),
    ).toEqual({ valid: details, commentsExcessCount: 0 });
  });
});
