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

import { withCredentialRetry } from './index';
import { StaticTokenProvider } from './static';
import type { TokenProvider } from './types';

class RefreshableProvider implements TokenProvider {
  private token = 'stale';
  private calls = 0;

  async getToken(): Promise<string | undefined> {
    return this.token;
  }

  invalidate(): void {
    this.calls += 1;
    this.token = 'fresh';
  }

  get invalidations(): number {
    return this.calls;
  }
}

const isAuth = (error: unknown) => (error as Error)?.message === 'unauthorized';

describe('withCredentialRetry', () => {
  it('retries once with a fresh token on an auth error', async () => {
    const tokens = new RefreshableProvider();
    const seen: Array<string | undefined> = [];

    const result = await withCredentialRetry(
      tokens,
      async token => {
        seen.push(token);
        if (token === 'stale') throw new Error('unauthorized');
        return 'ok';
      },
      isAuth,
    );

    expect(result).toBe('ok');
    expect(seen).toEqual(['stale', 'fresh']);
    expect(tokens.invalidations).toBe(1);
  });

  it('does not retry without a refreshable provider', async () => {
    const tokens = new StaticTokenProvider('stale');
    const fn = jest.fn(async () => {
      throw new Error('unauthorized');
    });

    await expect(withCredentialRetry(tokens, fn, isAuth)).rejects.toThrow(
      'unauthorized',
    );
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('does not retry non-auth errors', async () => {
    const tokens = new RefreshableProvider();
    const fn = jest.fn(async () => {
      throw new Error('boom');
    });

    await expect(withCredentialRetry(tokens, fn, isAuth)).rejects.toThrow(
      'boom',
    );
    expect(fn).toHaveBeenCalledTimes(1);
    expect(tokens.invalidations).toBe(0);
  });
});
