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

import { ConfigReader } from '@backstage/config';
import {
  DEFAULT_MAX_PULL_REQUESTS,
  MAX_ALLOWED_PULL_REQUESTS,
} from './constants';
import { readMaxPullRequests } from './config';

describe('readMaxPullRequests', () => {
  it('returns the default when the key is absent', () => {
    expect(readMaxPullRequests(new ConfigReader({}))).toBe(
      DEFAULT_MAX_PULL_REQUESTS,
    );
  });

  it('returns the configured value', () => {
    const config = new ConfigReader({ prCompass: { maxPullRequests: 7 } });
    expect(readMaxPullRequests(config)).toBe(7);
  });

  it('returns the maximum allowed value', () => {
    const config = new ConfigReader({
      prCompass: { maxPullRequests: MAX_ALLOWED_PULL_REQUESTS },
    });
    expect(readMaxPullRequests(config)).toBe(MAX_ALLOWED_PULL_REQUESTS);
  });

  it.each([0, -1, -100, 1.5])('rejects %i', value => {
    const config = new ConfigReader({ prCompass: { maxPullRequests: value } });
    expect(() => readMaxPullRequests(config)).toThrow(
      /prCompass\.maxPullRequests configuration: must be an integer of at least 1/,
    );
  });

  it.each([MAX_ALLOWED_PULL_REQUESTS + 1, 100000, Number.MAX_SAFE_INTEGER])(
    'rejects %i as too large',
    value => {
      const config = new ConfigReader({
        prCompass: { maxPullRequests: value },
      });
      expect(() => readMaxPullRequests(config)).toThrow(
        `must be at most ${MAX_ALLOWED_PULL_REQUESTS}`,
      );
    },
  );
});
