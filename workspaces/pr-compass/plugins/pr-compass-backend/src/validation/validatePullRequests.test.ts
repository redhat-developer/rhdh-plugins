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

import type { PullRequest } from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import { pr } from '../../__fixtures__';
import { pullRequestSchema } from './schemas';
import { validatePullRequests } from './validatePullRequests';

describe('validatePullRequests', () => {
  const expected = { provider: 'github', host: 'github.com' };

  it('accepts pull requests matching schema', () => {
    const pullRequest = pr({ updatedAt: '2026-01-01T00:00:00.500Z' });

    expect(validatePullRequests([pullRequest], 100, expected)).toEqual({
      valid: [pullRequest],
      invalidCount: 0,
      excessCount: 0,
    });
  });

  it('validates each item with the pull request schema', () => {
    const safeParse = jest.spyOn(pullRequestSchema, 'safeParse');

    validatePullRequests([pr({ number: 1 }), pr({ number: 2 })], 100, expected);

    expect(safeParse).toHaveBeenCalledTimes(2);
    safeParse.mockRestore();
  });

  it.each(['github.com/acme/repo#1', 42, null, true])(
    'drops a non-object item (%j)',
    item => {
      const { valid, invalidCount } = validatePullRequests(
        [item],
        100,
        expected,
      );

      expect(valid).toEqual([]);
      expect(invalidCount).toBe(1);
    },
  );

  it.each([
    ['provider', { provider: 'gitlab' }],
    ['provider differs in casing', { provider: 'GitHub' }],
    ['host', { host: 'scm.example', id: 'scm.example/acme/repo#1' }],
  ])(
    'drops a pull request describing a different source (%s)',
    (_dimension, overrides: Partial<PullRequest>) => {
      const pullRequest = {
        ...pr({ updatedAt: '2026-01-01T00:00:00Z' }),
        ...overrides,
      };

      const { valid, invalidCount } = validatePullRequests(
        [pullRequest],
        100,
        expected,
      );

      expect(valid).toEqual([]);
      expect(invalidCount).toBe(1);
    },
  );

  it('accepts a pull request whose host differs only in casing', () => {
    const pullRequest = pr({ host: 'GitHub.com' });

    const { valid, invalidCount } = validatePullRequests(
      [pullRequest],
      100,
      expected,
    );

    expect(valid).toEqual([pullRequest]);
    expect(invalidCount).toBe(0);
  });

  it('keeps valid items alongside dropped ones', () => {
    const good = pr({ number: 1 });
    const bad = pr({ number: 2, updatedAt: 'yesterday' });

    const { valid, invalidCount } = validatePullRequests(
      [good, bad],
      100,
      expected,
    );

    expect(valid).toEqual([good]);
    expect(invalidCount).toBe(1);
  });

  it('counts multiple invalid pull requests', () => {
    const { invalidCount } = validatePullRequests(
      [
        { ...pr({ number: 1 }), badge: 'invalid' },
        {
          ...pr({ number: 2, updatedAt: 'bad' }),
          badge: '',
        },
      ],
      100,
      expected,
    );

    expect(invalidCount).toBe(2);
  });

  it('bounds the result to the limit and reports the excess', () => {
    const pullRequests = [
      pr({ number: 1 }),
      pr({ number: 2 }),
      pr({ number: 3 }),
    ];

    const { valid, invalidCount, excessCount } = validatePullRequests(
      pullRequests,
      2,
      expected,
    );

    expect(valid).toEqual(pullRequests.slice(0, 2));
    expect(invalidCount).toBe(0);
    expect(excessCount).toBe(1);
  });

  it('does not validate items beyond the limit', () => {
    const first = pr({ number: 1 });

    const { valid, invalidCount } = validatePullRequests(
      [first, { ...pr({ number: 2 }), badge: 'invalid' }],
      1,
      expected,
    );

    expect(valid).toEqual([first]);
    expect(invalidCount).toBe(0);
  });

  it.each([undefined, null, 'not-an-array', { length: 0 }])(
    'throws when items is not an array (%j)',
    items => {
      expect(() => validatePullRequests(items, 100, expected)).toThrow(
        TypeError,
      );
      expect(() => validatePullRequests(items, 100, expected)).toThrow(
        'Expected an array of pull requests',
      );
    },
  );
});
