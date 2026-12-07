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
import { mockCredentials } from '@backstage/backend-test-utils';
import { RBAC_PLUGIN_ID, rbacRequest } from './rbacRequest';
import { createMockServices, mockFetch, RBAC_BASE_URL } from './testUtils';

describe('rbacRequest', () => {
  const credentials = mockCredentials.user('user:default/alice');

  it('resolves the RBAC backend and forwards the caller identity', async () => {
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch({ '/roles': { status: 200, body: [] } });

    const result = await rbacRequest({
      auth,
      discovery,
      fetchApi: fetchApi as any,
      credentials,
      path: ['roles'],
    });

    expect(result).toEqual({ status: 200, body: [] });
    expect(RBAC_PLUGIN_ID).toBe('permission');
    expect(discovery.getBaseUrl).toHaveBeenCalledWith('permission');
    expect(auth.getPluginRequestToken).toHaveBeenCalledWith({
      onBehalfOf: credentials,
      targetPluginId: 'permission',
    });
    expect(auth.getOwnServiceCredentials).not.toHaveBeenCalled();
    expect(fetchApi).toHaveBeenCalledWith(`${RBAC_BASE_URL}/roles`, {
      method: 'GET',
      headers: { Authorization: 'Bearer token-1' },
    });
  });

  it('mints a new token for every request', async () => {
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch({ '/roles': { status: 200, body: [] } });
    const options = {
      auth,
      discovery,
      fetchApi: fetchApi as any,
      credentials,
      path: ['roles'],
    };

    await rbacRequest(options);
    await rbacRequest(options);

    expect(auth.getPluginRequestToken).toHaveBeenCalledTimes(2);
    expect(fetchApi.mock.calls[0][1]).toMatchObject({
      headers: { Authorization: 'Bearer token-1' },
    });
    expect(fetchApi.mock.calls[1][1]).toMatchObject({
      headers: { Authorization: 'Bearer token-2' },
    });
  });

  it('encodes path segments and query values', async () => {
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch({
      '/roles/role/default/my%20role%3F%23': { status: 200, body: [] },
      '/policies?entityRef=role%3Adefault%2Fa%26b%3Dc': {
        status: 200,
        body: [],
      },
    });

    await rbacRequest({
      auth,
      discovery,
      fetchApi: fetchApi as any,
      credentials,
      path: ['roles', 'role', 'default', 'my role?#'],
    });
    await rbacRequest({
      auth,
      discovery,
      fetchApi: fetchApi as any,
      credentials,
      path: ['policies'],
      query: { entityRef: 'role:default/a&b=c' },
    });

    expect(fetchApi).toHaveBeenCalledTimes(2);
  });

  it('does not fall back to other credentials when token minting fails', async () => {
    const { auth, discovery } = createMockServices();
    auth.getPluginRequestToken.mockRejectedValueOnce(new Error('no token'));
    const fetchApi = mockFetch({ '/roles': { status: 200, body: [] } });

    await expect(
      rbacRequest({
        auth,
        discovery,
        fetchApi: fetchApi as any,
        credentials,
        path: ['roles'],
      }),
    ).rejects.toThrow('no token');
    expect(auth.getOwnServiceCredentials).not.toHaveBeenCalled();
    expect(fetchApi).not.toHaveBeenCalled();
  });

  it('sends JSON bodies and acknowledges no-content responses', async () => {
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch({ '/roles': { status: 204 } });

    const result = await rbacRequest({
      auth,
      discovery,
      fetchApi: fetchApi as any,
      credentials,
      method: 'POST',
      path: ['roles'],
      body: { name: 'role:default/x', memberReferences: [] },
    });

    expect(result).toEqual({ status: 204, body: undefined });
    expect(fetchApi).toHaveBeenCalledWith(`${RBAC_BASE_URL}/roles`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer token-1',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'role:default/x', memberReferences: [] }),
    });
  });

  it.each([
    [
      400,
      'InputError',
      'The RBAC backend rejected the request: bad field',
      true,
    ],
    [401, 'AuthenticationError', 'not authenticated', false],
    [403, 'NotAllowedError', 'not permitted', false],
    [404, 'NotFoundError', 'not found or is not visible to the caller', false],
    [
      409,
      'ConflictError',
      'The RBAC backend reported a conflict: bad field',
      true,
    ],
    [500, 'ServiceUnavailableError', 'failed to complete the request', false],
    [503, 'ServiceUnavailableError', 'failed to complete the request', false],
  ])(
    'maps status %s to %s',
    async (status, errorName, messagePart, forwardsDetail) => {
      const { auth, discovery } = createMockServices();
      const fetchApi = mockFetch({
        '/roles': {
          status,
          body: {
            error: { name: 'SomeError', message: 'bad field', stack: 'stk' },
          },
        },
      });

      const error = await rbacRequest({
        auth,
        discovery,
        fetchApi: fetchApi as any,
        credentials,
        path: ['roles'],
      }).catch(e => e);

      expect(error.name).toBe(errorName);
      expect(error.message).toContain(messagePart);
      expect(error.message).not.toContain('token-1');
      expect(error.message).not.toContain('stk');
      expect(error.message.includes('bad field')).toBe(forwardsDetail);
    },
  );

  it('includes the backend message in a 403 for writes only', async () => {
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch({
      '/roles': {
        status: 403,
        body: {
          error: { name: 'NotAllowedError', message: 'source mismatch' },
        },
      },
    });

    const error = await rbacRequest({
      auth,
      discovery,
      fetchApi: fetchApi as any,
      credentials,
      method: 'POST',
      path: ['roles'],
      body: {},
    }).catch(e => e);

    expect(error.name).toBe('NotAllowedError');
    expect(error.message).toBe(
      'The caller is not permitted to perform this RBAC operation: source mismatch',
    );
  });

  it('reports an unreachable backend for reads', async () => {
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch({
      '/roles': new Error('connect ECONNREFUSED 10.0.0.1:7007'),
    });

    const error = await rbacRequest({
      auth,
      discovery,
      fetchApi: fetchApi as any,
      credentials,
      path: ['roles'],
    }).catch(e => e);

    expect(error.name).toBe('ServiceUnavailableError');
    expect(error.message).toBe('The RBAC backend could not be reached.');
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it('reports an unknown outcome when a mutation response is lost', async () => {
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch({ '/roles': new Error('socket hang up') });

    const error = await rbacRequest({
      auth,
      discovery,
      fetchApi: fetchApi as any,
      credentials,
      method: 'POST',
      path: ['roles'],
      body: {},
    }).catch(e => e);

    expect(error.name).toBe('ServiceUnavailableError');
    expect(error.message).toContain('may already have taken effect');
    expect(error.message).not.toContain('socket hang up');
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it('reports a failed mutation status as a possibly applied change', async () => {
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch({ '/roles': { status: 502 } });

    const error = await rbacRequest({
      auth,
      discovery,
      fetchApi: fetchApi as any,
      credentials,
      method: 'DELETE',
      path: ['roles'],
    }).catch(e => e);

    expect(error.name).toBe('ServiceUnavailableError');
    expect(error.message).toContain('may already have taken effect');
  });

  it('reports a read whose response body cannot be read as unavailable', async () => {
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch({
      '/roles': { status: 200, bodyError: new Error('aborted by peer') },
    });

    const error = await rbacRequest({
      auth,
      discovery,
      fetchApi: fetchApi as any,
      credentials,
      path: ['roles'],
    }).catch(e => e);

    expect(error.name).toBe('ServiceUnavailableError');
    expect(error.message).toBe('The RBAC backend response could not be read.');
    expect(error.message).not.toContain('aborted by peer');
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it('reports an unknown outcome when a mutation response body cannot be read', async () => {
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch({
      '/roles': { status: 201, bodyError: new Error('aborted by peer') },
    });

    const error = await rbacRequest({
      auth,
      discovery,
      fetchApi: fetchApi as any,
      credentials,
      method: 'POST',
      path: ['roles'],
      body: {},
    }).catch(e => e);

    expect(error.name).toBe('ServiceUnavailableError');
    expect(error.message).toContain(
      'The RBAC backend response could not be read.',
    );
    expect(error.message).toContain('may already have taken effect');
    expect(error.message).not.toContain('aborted by peer');
    expect(fetchApi).toHaveBeenCalledTimes(1);
  });

  it('maps an error status whose body cannot be read without forwarding details', async () => {
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch({
      '/roles': { status: 400, bodyError: new Error('aborted by peer') },
    });

    const error = await rbacRequest({
      auth,
      discovery,
      fetchApi: fetchApi as any,
      credentials,
      path: ['roles'],
    }).catch(e => e);

    expect(error.name).toBe('InputError');
    expect(error.message).toBe(
      'The RBAC backend rejected the request as invalid.',
    );
  });

  it('rejects responses that are not JSON', async () => {
    const { auth, discovery } = createMockServices();
    const fetchApi = mockFetch({
      '/roles': { status: 200, rawBody: '<html>proxy</html>' },
    });

    const error = await rbacRequest({
      auth,
      discovery,
      fetchApi: fetchApi as any,
      credentials,
      path: ['roles'],
    }).catch(e => e);

    expect(error.name).toBe('ServiceUnavailableError');
    expect(error.message).toBe(
      'The RBAC backend returned an unexpected response.',
    );
  });
});
