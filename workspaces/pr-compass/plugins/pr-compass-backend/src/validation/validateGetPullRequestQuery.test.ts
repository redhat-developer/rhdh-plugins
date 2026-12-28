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

import { InputError } from '@backstage/errors';
import {
  parsePullRequestId,
  validateGetPullRequestQuery,
} from './validateGetPullRequestQuery';
import { isValidRepoPath } from './schemas';

jest.mock('./schemas', () => {
  const actual = jest.requireActual('./schemas');
  return { ...actual, isValidRepoPath: jest.fn(actual.isValidRepoPath) };
});

describe('validateGetPullRequestQuery', () => {
  it('parses a pull request ID and provider into their parts', () => {
    expect(
      validateGetPullRequestQuery({
        id: 'github.com/acme/repo#42',
        provider: 'github',
      }),
    ).toEqual({
      id: 'github.com/acme/repo#42',
      provider: 'github',
      parts: { host: 'github.com', repo: 'acme/repo', number: 42 },
    });
  });

  it('parses a pull request ID with a nested repo', () => {
    expect(
      validateGetPullRequestQuery({
        id: 'gitlab.com/group/subgroup/repo#7',
        provider: 'gitlab',
      }).parts,
    ).toEqual({
      host: 'gitlab.com',
      repo: 'group/subgroup/repo',
      number: 7,
    });
  });

  it.each(['github.com', 'ghe.example.com:8443'])(
    'parses a pull request ID with host %s',
    host => {
      expect(
        validateGetPullRequestQuery({
          id: `${host}/acme/repo#42`,
          provider: 'github',
        }).parts,
      ).toEqual({ host, repo: 'acme/repo', number: 42 });
    },
  );

  it('parses the largest safe integer', () => {
    expect(
      validateGetPullRequestQuery({
        id: 'github.com/acme/repo#9007199254740991',
        provider: 'github',
      }).parts,
    ).toEqual({
      host: 'github.com',
      repo: 'acme/repo',
      number: 9007199254740991,
    });
  });

  it('validates the repo path', () => {
    const mocked = jest.mocked(isValidRepoPath);
    mocked.mockClear();

    validateGetPullRequestQuery({
      id: 'github.com/acme/repo#42',
      provider: 'github',
    });

    expect(mocked).toHaveBeenCalledWith('acme/repo');
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['without a number', 'github.com/acme/repo'],
    ['without a repo', 'github.com/#42'],
    ['with a non-numeric number', 'github.com/acme/repo#abc'],
    ['with a query string', 'github.com/acme/repo#42?x=1'],
    ['with a single-segment repo', 'github.com/repo#42'],
    ['with a dot segment', 'github.com/./repo#42'],
    ['with a dot-dot segment', 'github.com/../repo#42'],
    ['with an empty repo segment', 'github.com//repo#42'],
    ['with a newline in the host', 'github.com\nINJECTED/acme/repo#42'],
    ['with a space in the host', 'gith ub.com/acme/repo#42'],
    ['with a dot-dot host', '../acme/repo#42'],
    ['with consecutive dots in the host', 'github..com/acme/repo#42'],
    ['with a leading hyphen in the host', '-ghe.example.com/acme/repo#42'],
    ['with a trailing hyphen in a host label', 'ghe-.example.com/acme/repo#42'],
    ['with a non-numeric port', 'github.com:abc/acme/repo#42'],
    ['with a control character in the host', 'gith\x07ub.com/acme/repo#42'],
    ['with a control character in the repo', 'github.com/acme/r\x07epo#42'],
    ['with a query delimiter in the repo', 'github.com/acme/repo?x=1#42'],
    ['with a fragment delimiter in the repo', 'github.com/acme/re#po#42'],
    ['with zero', 'github.com/acme/repo#0'],
    ['with leading zeros', 'github.com/acme/repo#007'],
    [
      'with an out-of-range number',
      'github.com/acme/repo#99999999999999999999',
    ],
  ])('rejects id: %s', (_name, id) => {
    expect(() =>
      validateGetPullRequestQuery({ id, provider: 'github' }),
    ).toThrow(InputError);
  });

  it('rejects a missing provider', () => {
    expect(() =>
      validateGetPullRequestQuery({ id: 'github.com/acme/repo#42' }),
    ).toThrow(InputError);
  });

  it('rejects an empty provider', () => {
    expect(() =>
      validateGetPullRequestQuery({
        id: 'github.com/acme/repo#42',
        provider: '',
      }),
    ).toThrow(InputError);
  });

  describe('parsePullRequestId', () => {
    it('parses a pull request ID', () => {
      expect(parsePullRequestId('github.com/acme/repo#42')).toEqual({
        host: 'github.com',
        repo: 'acme/repo',
        number: 42,
      });
    });

    it('rejects a malformed pull request ID', () => {
      expect(() => parsePullRequestId('not-an-id')).toThrow(InputError);
    });
  });
});
