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

const BASE = 'http://backend.local/api/security-remediation';

function response(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

function createClient(
  fetchImpl: (
    url: string,
    init?: RequestInit,
  ) => Promise<Response> = async () => response({ items: [] }),
  pluginId?: string,
) {
  const fetchApi = { fetch: jest.fn(fetchImpl) } as unknown as FetchApi;
  const discoveryApi = {
    getBaseUrl: jest.fn(async () => BASE),
  } as unknown as DiscoveryApi;
  return {
    client: new SecurityRemediationClient({ discoveryApi, fetchApi, pluginId }),
    fetchApi,
    discoveryApi,
  };
}

function lastCall(fetchApi: FetchApi): [string, RequestInit] {
  const calls = (fetchApi.fetch as jest.Mock).mock.calls;
  return calls[calls.length - 1];
}

describe('SecurityRemediationClient', () => {
  it('lists SBOMs with a query and limit', async () => {
    const { client, fetchApi } = createClient(async () =>
      response({ items: [{ id: 's1' }] }),
    );

    await expect(client.listSboms('logback', 5)).resolves.toEqual([
      { id: 's1' },
    ]);
    expect(lastCall(fetchApi)[0]).toBe(`${BASE}/sboms?q=logback&limit=5`);
  });

  it('defaults the SBOM limit and tolerates a missing items field', async () => {
    const { client, fetchApi } = createClient(async () => response({}));

    await expect(client.listSboms()).resolves.toEqual([]);
    expect(lastCall(fetchApi)[0]).toBe(`${BASE}/sboms?limit=20`);
  });

  it('loads a summary for one entity and SBOM', async () => {
    const { client, fetchApi } = createClient(async () => response({}));

    await client.getSummary('component:default/app', 's1');

    expect(lastCall(fetchApi)[0]).toBe(
      `${BASE}/summary?entityRef=component%3Adefault%2Fapp&sbomId=s1`,
    );
  });

  it('loads coverage with and without a cache refresh', async () => {
    const { client, fetchApi } = createClient(async () => response({}));

    await client.getCoverage();
    expect(lastCall(fetchApi)[0]).toBe(`${BASE}/coverage`);

    await client.getCoverage(true);
    expect(lastCall(fetchApi)[0]).toBe(`${BASE}/coverage?refresh=1`);
  });

  it('loads a binding with and without a cache refresh', async () => {
    const { client, fetchApi } = createClient(async () => response({}));

    await client.getBinding('component:default/app');
    expect(lastCall(fetchApi)[0]).toBe(
      `${BASE}/binding?entityRef=component%3Adefault%2Fapp`,
    );

    await client.getBinding('component:default/app', true);
    expect(lastCall(fetchApi)[0]).toBe(
      `${BASE}/binding?entityRef=component%3Adefault%2Fapp&refresh=1`,
    );
  });

  it('uploads an SBOM with the selected format', async () => {
    const { client, fetchApi } = createClient(async () =>
      response({ id: 'u1' }),
    );

    await client.uploadSbom({ bomFormat: 'CycloneDX' });
    expect(lastCall(fetchApi)[0]).toBe(`${BASE}/sbom?format=cyclonedx`);
    expect(lastCall(fetchApi)[1]).toMatchObject({
      method: 'POST',
      body: JSON.stringify({ bomFormat: 'CycloneDX' }),
    });

    await client.uploadSbom({ spdxVersion: 'SPDX-2.3' }, 'spdx');
    expect(lastCall(fetchApi)[0]).toBe(`${BASE}/sbom?format=spdx`);
  });

  it('uses a custom plugin id for discovery', async () => {
    const { client, discoveryApi } = createClient(
      async () => response({}),
      'custom-plugin',
    );

    await client.getCoverage();

    expect(discoveryApi.getBaseUrl).toHaveBeenCalledWith('custom-plugin');
  });

  it('throws the backend error code and message', async () => {
    const { client } = createClient(async () =>
      response(
        { error: { code: 'SOURCE_UNAVAILABLE', message: 'TPA is down' } },
        502,
      ),
    );

    await expect(client.getCoverage()).rejects.toMatchObject({
      name: 'SecurityRemediationClientError',
      code: 'SOURCE_UNAVAILABLE',
      message: 'TPA is down',
      status: 502,
    });
  });

  it('falls back to a generic error when the body is not JSON', async () => {
    const { client } = createClient(
      async () =>
        ({
          ok: false,
          status: 500,
          json: async () => {
            throw new Error('not json');
          },
        } as unknown as Response),
    );

    await expect(client.getCoverage()).rejects.toMatchObject({
      code: 'SECURITY_REMEDIATION_REQUEST_FAILED',
      message: 'Request failed with 500',
      status: 500,
    });
  });

  it('returns undefined for a 204 response', async () => {
    const { client } = createClient(async () => response(undefined, 204));

    await expect(client.getCoverage()).resolves.toBeUndefined();
  });
});
