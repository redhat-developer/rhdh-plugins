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

import {
  fetchRegistryPage,
  buildServersEndpoint,
  buildPageRequestUrl,
  parseServersEndpointUrl,
  assertRequestHostAllowed,
  assertResponseUrlAllowed,
} from './client';

function reply(body: unknown, url = 'https://registry.example.com/v1/servers') {
  const response = new Response(JSON.stringify(body));
  Object.defineProperty(response, 'url', { value: url });
  return response;
}
const ENDPOINT = new URL('https://registry.example.com/v1/servers');

describe('single-page registry client', () => {
  it('normalizes slashes and encodes opaque cursor/query values without mutating its endpoint', () => {
    expect(buildServersEndpoint('https://registry.example.com///', 'v1')).toBe(
      ENDPOINT.toString(),
    );
    const url = buildPageRequestUrl(ENDPOINT, '+/%secret', 17, true);
    expect(url.searchParams.get('cursor')).toBe('+/%secret');
    expect(url.searchParams.get('limit')).toBe('17');
    expect(url.searchParams.get('version')).toBe('latest');
    expect(ENDPOINT.search).toBe('');
    expect(buildPageRequestUrl(ENDPOINT).search).toBe('');
    expect(() => parseServersEndpointUrl('broken', 'v1')).toThrow(
      /Invalid MCP Registry/,
    );
  });
  it('reads one validated page without following continuation itself', async () => {
    const body = { servers: [], metadata: { nextCursor: 'next' } };
    const fetchApi = jest.fn().mockResolvedValue(reply(body));
    expect(await fetchRegistryPage(fetchApi, ENDPOINT)).toEqual(body);
    expect(fetchApi).toHaveBeenCalledTimes(1);
    expect(fetchApi).toHaveBeenCalledWith(ENDPOINT.toString(), {
      redirect: 'manual',
    });
  });
  it.each([
    null,
    [],
    {},
    { servers: null, metadata: {} },
    { servers: [], metadata: null },
    { servers: [], metadata: [] },
    { servers: [], metadata: { nextCursor: 1 } },
  ])('rejects malformed collection envelopes %j', async body => {
    await expect(
      fetchRegistryPage(jest.fn().mockResolvedValue(reply(body)), ENDPOINT),
    ).rejects.toThrow(/response/);
  });
  it.each([undefined, null, ''])(
    'permits natural final-page cursor %s',
    async nextCursor => {
      expect(
        await fetchRegistryPage(
          jest
            .fn()
            .mockResolvedValue(
              reply({ servers: [], metadata: { nextCursor } }),
            ),
          ENDPOINT,
        ),
      ).toEqual({
        servers: [],
        metadata: nextCursor === undefined ? {} : { nextCursor },
      });
    },
  );
  it.each([429, 500, 503, 410])(
    'reports HTTP %s without retries, response payloads, credentials or cursor values',
    async status => {
      const fetchApi = jest
        .fn()
        .mockResolvedValue(new Response('TOP_SECRET_BODY', { status }));
      await expect(
        fetchRegistryPage(
          fetchApi,
          new URL(
            'https://user:password@registry.example.com/v1/servers?cursor=secret-token',
          ),
        ),
      ).rejects.toThrow(`HTTP ${status}`);
      expect(fetchApi).toHaveBeenCalledTimes(1);
      const error = await fetchRegistryPage(fetchApi, ENDPOINT).catch(
        failure => failure,
      );
      expect(String(error)).not.toMatch(
        /TOP_SECRET_BODY|password|secret-token/,
      );
    },
  );
  it('hides raw transport and JSON parser errors', async () => {
    await expect(
      fetchRegistryPage(
        jest.fn().mockRejectedValue(new Error('secret-token')),
        ENDPOINT,
      ),
    ).rejects.toThrow('Failed to reach MCP Registry; ingestion is incomplete');
    await expect(
      fetchRegistryPage(
        jest.fn().mockResolvedValue(new Response('secret-not-json')),
        ENDPOINT,
      ),
    ).rejects.toThrow('unparseable JSON');
  });
  it('rejects a request before fetch when its hostname is disallowed', async () => {
    const fetchApi = jest.fn();
    await expect(fetchRegistryPage(fetchApi, ENDPOINT, [])).rejects.toThrow(
      /hostAllowList/,
    );
    expect(fetchApi).not.toHaveBeenCalled();
  });
  it('fails closed for missing or disallowed response URLs with an allowlist', () => {
    expect(() =>
      assertResponseUrlAllowed(new Response(), ['registry.example.com']),
    ).toThrow(/missing response.url/);
    expect(() =>
      assertResponseUrlAllowed(reply({}, 'https://elsewhere.test'), [
        'registry.example.com',
      ]),
    ).toThrow(/hostAllowList/);
    expect(() =>
      assertRequestHostAllowed(ENDPOINT, ['registry.example.com']),
    ).not.toThrow();
  });
  it('checks every redirect target before issuing the next request', async () => {
    const fetchApi = jest.fn().mockResolvedValueOnce(
      Object.defineProperty(
        new Response(null, {
          status: 302,
          headers: { Location: 'https://disallowed.test/leak' },
        }),
        'url',
        { value: ENDPOINT.toString() },
      ),
    );
    await expect(
      fetchRegistryPage(fetchApi, ENDPOINT, ['registry.example.com']),
    ).rejects.toThrow(/hostAllowList/);
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });
  it.each([301, 302, 303, 307, 308])(
    'follows permitted %s redirects with the allowlist intact',
    async status => {
      const first = new Response(null, {
        status,
        headers: { Location: '/redirected' },
      });
      Object.defineProperty(first, 'url', { value: ENDPOINT.toString() });
      const fetchApi = jest
        .fn()
        .mockResolvedValueOnce(first)
        .mockResolvedValueOnce(
          reply(
            { servers: [], metadata: {} },
            'https://registry.example.com/redirected',
          ),
        );
      expect(
        await fetchRegistryPage(fetchApi, ENDPOINT, ['registry.example.com']),
      ).toEqual({ servers: [], metadata: {} });
      expect(fetchApi.mock.calls[1][0]).toBe(
        'https://registry.example.com/redirected',
      );
    },
  );
  it.each([undefined, 'file:///sensitive', 'http://[invalid'])(
    'rejects missing/unsafe redirect Location %s',
    async location => {
      const headers: Record<string, string> = location
        ? { Location: location }
        : {};
      const fetchApi = jest
        .fn()
        .mockResolvedValue(new Response(null, { status: 302, headers }));
      await expect(fetchRegistryPage(fetchApi, ENDPOINT)).rejects.toThrow();
      expect(fetchApi).toHaveBeenCalledTimes(1);
    },
  );
  it('bounds redirect chains independently of source pagination', async () => {
    const fetchApi = jest
      .fn()
      .mockImplementation(
        async () =>
          new Response(null, { status: 302, headers: { Location: '/loop' } }),
      );
    await expect(fetchRegistryPage(fetchApi, ENDPOINT)).rejects.toThrow(
      /exceeded 10 redirects/,
    );
    expect(fetchApi).toHaveBeenCalledTimes(11);
  });
  it('accepts a successful response after exactly ten allowed redirects', async () => {
    const fetchApi = jest.fn();
    for (let index = 0; index < 10; index++) {
      fetchApi.mockResolvedValueOnce(
        Object.defineProperty(
          new Response(null, {
            status: 302,
            headers: { Location: `/redirect-${index}` },
          }),
          'url',
          { value: ENDPOINT.toString() },
        ),
      );
    }
    fetchApi.mockResolvedValueOnce(reply({ servers: [], metadata: {} }));
    await expect(
      fetchRegistryPage(fetchApi, ENDPOINT, ['registry.example.com']),
    ).resolves.toEqual({ servers: [], metadata: {} });
    expect(fetchApi).toHaveBeenCalledTimes(11);
  });
});
