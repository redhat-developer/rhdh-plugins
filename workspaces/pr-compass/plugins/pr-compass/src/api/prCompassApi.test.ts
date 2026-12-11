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

import { ScmAuth, type ScmAuthApi } from '@backstage/integration-react';
import type { Source } from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import { PrCompassClient, PrCompassRequestError } from './prCompassApi';

const github: Source = {
  id: 'github:github.com',
  type: 'github',
  host: 'github.com',
  title: 'GitHub',
  baseUrl: 'https://github.com',
};
const enterprise: Source = {
  ...github,
  id: 'github:github.example.test',
  host: 'github.example.test',
  baseUrl: 'https://github.example.test',
};

function setup(scmAuth?: ScmAuthApi) {
  const fetch = jest.fn();
  const getCredentials = jest.fn();
  const client = new PrCompassClient({
    discoveryApi: { getBaseUrl: async () => 'http://localhost/api/pr-compass' },
    fetchApi: { fetch },
    scmAuth: scmAuth ?? { getCredentials },
  });
  const signal = new AbortController().signal;
  const respond = (body: unknown, status = 200) => {
    fetch.mockResolvedValue({
      ok: status === 200,
      status,
      json: async () => body,
    });
  };
  return { client, fetch, getCredentials, respond, signal };
}

describe('PrCompassClient', () => {
  it('only discovers GitHub sources and reserves interactive auth for connect', async () => {
    const { client, respond, signal, getCredentials } = setup();
    respond({ sources: [github, { ...github, type: 'gitlab' }] });
    await expect(client.getSources(signal)).resolves.toEqual([github]);
    expect(getCredentials).not.toHaveBeenCalled();

    getCredentials.mockResolvedValue({ token: 'fixture' });
    await client.connect(github);
    expect(getCredentials).toHaveBeenCalledWith({
      url: github.baseUrl,
      instantPopup: true,
    });
  });

  it('uses silent SCM sessions and makes a paged request with available tokens', async () => {
    const { client, fetch, respond, signal, getCredentials } = setup();
    getCredentials
      .mockResolvedValueOnce({ token: 'fixture' })
      .mockRejectedValueOnce(new Error());
    respond({
      items: [],
      page: 2,
      pageSize: 20,
      total: 0,
      sources: [
        { sourceId: github.id },
        { sourceId: enterprise.id, error: 'SCM_SESSION_REQUIRED' },
        { sourceId: 'gitlab:gitlab.com' },
      ],
    });
    const result = await client.list(
      [github, enterprise],
      { page: 2, badge: 'NeedsReview' },
      signal,
    );

    expect(getCredentials.mock.calls).toEqual([
      [{ url: github.baseUrl, optional: true }],
      [{ url: enterprise.baseUrl, optional: true }],
    ]);
    expect(fetch).toHaveBeenCalledWith(
      'http://localhost/api/pr-compass/pull-requests?page=2&pageSize=20&includeOverview=true&badge=NeedsReview',
      {
        signal,
        headers: { 'x-scm-tokens': JSON.stringify({ [github.id]: 'fixture' }) },
      },
    );
    expect(result.sources).toEqual([
      { sourceId: github.id },
      { sourceId: enterprise.id, error: 'CREDENTIAL_LOOKUP_FAILED' },
    ]);
  });

  it('sends only the credential issued by the provider bound to each host', async () => {
    const scmAuth = ScmAuth.merge(
      ScmAuth.forGithub({ getAccessToken: async () => 'public-test' }),
      ScmAuth.forGithub(
        { getAccessToken: async () => 'enterprise-test' },
        { host: enterprise.host },
      ),
    );
    const { client, fetch, respond, signal } = setup(scmAuth);
    respond({ items: [], page: 1, pageSize: 20, total: 0, sources: [] });
    await client.list([github, enterprise], { page: 1 }, signal);
    expect(JSON.parse(fetch.mock.calls[0][1].headers['x-scm-tokens'])).toEqual({
      [github.id]: 'public-test',
      [enterprise.id]: 'enterprise-test',
    });
  });

  it('withholds ambiguous credentials and continues with independently authenticated hosts', async () => {
    const third = {
      ...github,
      id: 'github:other.test',
      host: 'other.test',
      baseUrl: 'https://other.test',
    };
    const { client, fetch, respond, getCredentials, signal } = setup();
    getCredentials.mockImplementation(async ({ url }) => ({
      token: url === third.baseUrl ? 'independent' : 'shared',
    }));
    respond({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
      sources: [
        { sourceId: github.id, error: 'SCM_SESSION_REQUIRED' },
        { sourceId: enterprise.id, error: 'SCM_SESSION_REQUIRED' },
        { sourceId: third.id },
      ],
    });
    const result = await client.list(
      [github, enterprise, third],
      { page: 1 },
      signal,
    );
    expect(JSON.parse(fetch.mock.calls[0][1].headers['x-scm-tokens'])).toEqual({
      [third.id]: 'independent',
    });
    expect(result.sources).toEqual([
      { sourceId: github.id, error: 'SHARED_CREDENTIAL' },
      { sourceId: enterprise.id, error: 'SHARED_CREDENTIAL' },
      { sourceId: third.id },
    ]);
  });

  it('encodes search and source-qualified filters as query parameters', async () => {
    const { client, fetch, respond, signal, getCredentials } = setup();
    getCredentials.mockResolvedValue({ token: 'fixture' });
    respond({ items: [], page: 1, pageSize: 20, total: 0, sources: [] });
    await client.list(
      [github],
      {
        page: 1,
        pageSize: 10,
        q: '#29',
        repo: 'github.com/acme/platform',
        author: 'github.com:42',
        sort: 'oldest',
      },
      signal,
    );

    const params = new URL(fetch.mock.calls[0][0]).searchParams;
    expect(Object.fromEntries(params)).toMatchObject({
      pageSize: '10',
      q: '#29',
      repo: 'github.com/acme/platform',
      author: 'github.com:42',
      sort: 'oldest',
      includeOverview: 'true',
    });
  });

  it('omits the SCM header for a missing session and preserves the RHDH status', async () => {
    const { client, fetch, respond, signal, getCredentials } = setup();
    getCredentials.mockResolvedValue({ token: '' });
    respond({}, 403);
    await expect(client.list([github], { page: 1 }, signal)).rejects.toEqual(
      new PrCompassRequestError(403),
    );
    expect(fetch.mock.calls[0][1].headers).toBeUndefined();
  });
});
