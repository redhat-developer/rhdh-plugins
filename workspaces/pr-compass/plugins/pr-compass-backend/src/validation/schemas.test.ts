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

import { ScmUserAccountTypes } from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import { pr, prDetails } from '../../__fixtures__';
import {
  isValidRepoPath,
  pullRequestDetailsSchema,
  pullRequestSchema,
} from './schemas';

describe('isValidRepoPath', () => {
  it.each(['acme/repo', 'group/subgroup/repo', 'a-b.c_d/e.f-g_h'])(
    'accepts %s',
    repo => {
      expect(isValidRepoPath(repo)).toBe(true);
    },
  );

  it.each([
    'repo',
    './repo',
    '../repo',
    'acme//repo',
    '/acme/repo',
    'acme/repo/',
    'acme/repo?x=1',
    'acme/re#po',
    'acme/re po',
    'acme/r\x07epo',
    '',
  ])('rejects %j', repo => {
    expect(isValidRepoPath(repo)).toBe(false);
  });
});

describe('pullRequestSchema', () => {
  it('accepts a pull request with consistent parts', () => {
    const pullRequest = pr({ updatedAt: '2026-01-01T00:00:00Z' });

    expect(pullRequestSchema.safeParse(pullRequest).success).toBe(true);
  });

  it('accepts the largest safe integer', () => {
    const pullRequest = pr({
      number: 9007199254740991,
      updatedAt: '2026-01-01T00:00:00Z',
    });

    expect(pullRequestSchema.safeParse(pullRequest).success).toBe(true);
  });

  it('accepts a human and a bot author account type', () => {
    const human = pr({ updatedAt: '2026-01-01T00:00:00Z' });
    const bot = pr(
      { number: 2, updatedAt: '2026-01-01T00:00:00Z' },
      {
        username: 'fullsend-ai-coder[bot]',
        accountType: ScmUserAccountTypes.Bot,
      },
    );

    expect(pullRequestSchema.safeParse(human).success).toBe(true);
    expect(pullRequestSchema.safeParse(bot).success).toBe(true);
  });

  it.each([
    ['a timestamp with an offset', { updatedAt: '2026-01-02T00:00:00+02:00' }],
    ['an unknown badge', { badge: 'unknown' }],
    ['an invalid URL', { url: 'not-a-url' }],
    ['an empty host', { host: '', id: '/acme/repo#1' }],
    ['an empty provider', { provider: '' }],
    ['a single-segment repo', { repo: 'repo', id: 'github.com/repo#1' }],
    ['a zero number', { number: 0, id: 'github.com/acme/repo#0' }],
    [
      'an unsafe number',
      { number: 9007199254740992, id: 'github.com/acme/repo#9007199254740992' },
    ],
    [
      'an id inconsistent with host, repo and number',
      { id: 'github.com/other/repo#1' },
    ],
    ['a missing author', { author: undefined }],
    [
      'an author without an id',
      { author: { username: 'jdoe', accountType: 'User' } },
    ],
    [
      'an author without a username',
      { author: { id: 'github.com/123', avatarUrl: 'https://a.example/x' } },
    ],
    [
      'a blank author username',
      { author: { id: 'github.com/123', username: '' } },
    ],
    [
      'an author without an account type',
      { author: { id: 'github.com/123', username: 'jdoe' } },
    ],
    [
      'an unknown author account type',
      {
        author: {
          id: 'github.com/123',
          username: 'jdoe',
          accountType: 'Organization',
        },
      },
    ],
  ])('rejects %s', (_name, overrides: Record<string, unknown>) => {
    const pullRequest = {
      ...pr({ updatedAt: '2026-01-01T00:00:00Z' }),
      ...overrides,
    };

    expect(pullRequestSchema.safeParse(pullRequest).success).toBe(false);
  });
});

describe('pullRequestDetailsSchema', () => {
  it('accepts details with consistent parts', () => {
    const details = prDetails({
      number: 1,
      updatedAt: '2026-01-01T00:00:00Z',
    });

    expect(pullRequestDetailsSchema.safeParse(details).success).toBe(true);
  });

  it('rejects an id inconsistent with host, repo and number', () => {
    const details = {
      ...prDetails({ number: 1, updatedAt: '2026-01-01T00:00:00Z' }),
      id: 'github.com/other/repo#1',
    };

    expect(pullRequestDetailsSchema.safeParse(details).success).toBe(false);
  });

  it.each([
    ['a missing description', { description: undefined }],
    ['a missing comments truncation flag', { commentsTruncated: undefined }],
    ['an unknown CI state', { ciStatus: { state: 'Error' } }],
    [
      'a comment with an invalid timestamp',
      {
        comments: [
          {
            id: 'github.com/acme/repo#1/comment/1',
            author: prDetails().author,
            body: 'Comment body',
            createdAt: 'yesterday',
          },
        ],
      },
    ],
  ])('rejects %s', (_name, overrides: Record<string, unknown>) => {
    const details = {
      ...prDetails({ number: 1, updatedAt: '2026-01-01T00:00:00Z' }),
      ...overrides,
    };

    expect(pullRequestDetailsSchema.safeParse(details).success).toBe(false);
  });

  it('sorts comments chronologically', () => {
    const base = prDetails({ number: 1, updatedAt: '2026-01-01T00:00:00Z' });
    const details = {
      ...base,
      comments: [
        {
          id: `${base.id}/comment/2`,
          author: base.author,
          body: 'Comment 2',
          createdAt: '2026-01-02T00:00:00Z',
        },
        {
          id: `${base.id}/comment/1`,
          author: base.author,
          body: 'Comment 1',
          createdAt: '2026-01-01T00:00:00Z',
        },
      ],
    };

    const result = pullRequestDetailsSchema.safeParse(details);

    expect(result.success).toBe(true);
    expect(
      result.success ? result.data.comments.map(comment => comment.id) : [],
    ).toEqual([`${base.id}/comment/1`, `${base.id}/comment/2`]);
  });
});
