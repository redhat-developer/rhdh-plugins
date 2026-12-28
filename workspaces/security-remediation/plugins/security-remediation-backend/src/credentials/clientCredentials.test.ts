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

import { ClientCredentialsTokenProvider } from './clientCredentials';
import { CredentialError } from './types';

function tokenResponse(token: string, expiresIn = 300) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ access_token: token, expires_in: expiresIn }),
  } as unknown as Response;
}

function provider(overrides: Record<string, unknown> = {}) {
  return new ClientCredentialsTokenProvider({
    tokenUrl: 'https://sso.example/token',
    clientId: 'client-id',
    clientSecret: 'client-secret',
    scopes: ['api.read'],
    timeoutMs: 1_000,
    ...overrides,
  });
}

describe('ClientCredentialsTokenProvider', () => {
  const fetchMock = jest.fn();
  let now = 1_000_000;

  beforeEach(() => {
    now = 1_000_000;
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('fetches once and caches the token', async () => {
    fetchMock.mockResolvedValue(tokenResponse('token-a'));
    const tokens = provider();

    await expect(tokens.getToken()).resolves.toBe('token-a');
    await expect(tokens.getToken()).resolves.toBe('token-a');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.headers.Authorization).toBe(
      `Basic ${Buffer.from('client-id:client-secret').toString('base64')}`,
    );
    expect(init.body).toBe('grant_type=client_credentials&scope=api.read');
  });

  it('supports client_secret_post', async () => {
    fetchMock.mockResolvedValue(tokenResponse('token-a'));
    const tokens = provider({
      tokenEndpointAuthMethod: 'client_secret_post',
    });

    await tokens.getToken();

    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers.Authorization).toBeUndefined();
    expect(init.body).toContain('client_id=client-id');
    expect(init.body).toContain('client_secret=client-secret');
  });

  it('refreshes ahead of expiry', async () => {
    fetchMock
      .mockResolvedValueOnce(tokenResponse('token-a', 120))
      .mockResolvedValueOnce(tokenResponse('token-b', 120));
    const tokens = provider();

    await expect(tokens.getToken()).resolves.toBe('token-a');
    now += 59_000;
    await expect(tokens.getToken()).resolves.toBe('token-a');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    now += 2_000;
    await expect(tokens.getToken()).resolves.toBe('token-b');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('collapses concurrent refreshes into one request', async () => {
    let resolveFetch!: (value: Response) => void;
    fetchMock.mockReturnValue(
      new Promise<Response>(resolve => {
        resolveFetch = resolve;
      }),
    );
    const tokens = provider();

    const first = tokens.getToken();
    const second = tokens.getToken();
    resolveFetch(tokenResponse('token-a'));

    await expect(first).resolves.toBe('token-a');
    await expect(second).resolves.toBe('token-a');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('refetches after invalidate', async () => {
    fetchMock
      .mockResolvedValueOnce(tokenResponse('token-a'))
      .mockResolvedValueOnce(tokenResponse('token-b'));
    const tokens = provider();

    await expect(tokens.getToken()).resolves.toBe('token-a');
    tokens.invalidate();
    await expect(tokens.getToken()).resolves.toBe('token-b');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('reports a rejected token request', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({}),
    } as unknown as Response);

    await expect(provider().getToken()).rejects.toBeInstanceOf(CredentialError);
  });

  it('reports a response without access_token', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ expires_in: 300 }),
    } as unknown as Response);

    await expect(provider().getToken()).rejects.toBeInstanceOf(CredentialError);
  });
});
