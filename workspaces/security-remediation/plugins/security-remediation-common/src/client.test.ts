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

import type { DiscoveryApi, FetchApi } from '@backstage/core-plugin-api';

import { SecurityRemediationClient } from './client';

function createClient() {
  const fetchApi = {
    fetch: jest.fn(
      async () =>
        ({
          ok: true,
          status: 200,
          json: async () => ({ rows: [] }),
        } as unknown as Response),
    ),
  } as unknown as FetchApi;
  const discoveryApi = {
    getBaseUrl: jest.fn(
      async () => 'http://backend.local/api/security-remediation',
    ),
  } as unknown as DiscoveryApi;

  return {
    client: new SecurityRemediationClient({ discoveryApi, fetchApi }),
    fetchApi,
  };
}

describe('SecurityRemediationClient', () => {
  it('requests coverage from the backend', async () => {
    const { client, fetchApi } = createClient();

    await client.getCoverage();

    expect(fetchApi.fetch).toHaveBeenCalledWith(
      'http://backend.local/api/security-remediation/coverage',
      expect.anything(),
    );
    const [, init] = (fetchApi.fetch as jest.Mock).mock.calls[0];
    expect(
      new Headers(init.headers).has('x-security-remediation-user-token'),
    ).toBe(false);
  });
});
