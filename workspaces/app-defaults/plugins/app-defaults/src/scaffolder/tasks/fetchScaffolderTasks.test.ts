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

import { fetchScaffolderTasks } from './fetchScaffolderTasks';

function createApis(response: Partial<Response>) {
  const fetch = jest.fn().mockResolvedValue(response);
  return {
    fetch,
    apis: {
      discoveryApi: {
        getBaseUrl: jest
          .fn()
          .mockResolvedValue('http://localhost/api/scaffolder'),
      },
      fetchApi: { fetch },
      identityApi: {
        getBackstageIdentity: jest
          .fn()
          .mockResolvedValue({ userEntityRef: 'user:default/guest' }),
      } as any,
    },
  };
}

describe('fetchScaffolderTasks', () => {
  it('requests the owned tasks with paging and ordering', async () => {
    const { apis, fetch } = createApis({
      ok: true,
      json: async () => ({ tasks: [{ id: 'a' }], totalTasks: 12 }),
    });

    const result = await fetchScaffolderTasks(apis, {
      ownership: 'owned',
      limit: 5,
      offset: 10,
      order: { field: 'status', direction: 'asc' },
    });

    expect(result).toEqual({ tasks: [{ id: 'a' }], totalTasks: 12 });
    const url = new URL(fetch.mock.calls[0][0]);
    expect(url.pathname).toBe('/api/scaffolder/v2/tasks');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      createdBy: 'user:default/guest',
      limit: '5',
      offset: '10',
      order: 'asc:status',
    });
  });

  it('does not filter by creator when listing all tasks', async () => {
    const { apis, fetch } = createApis({
      ok: true,
      json: async () => ({ tasks: [] }),
    });

    const result = await fetchScaffolderTasks(apis, {
      ownership: 'all',
      limit: 20,
      offset: 0,
    });

    expect(result).toEqual({ tasks: [], totalTasks: 0 });
    const url = new URL(fetch.mock.calls[0][0]);
    expect(url.searchParams.has('createdBy')).toBe(false);
    expect(url.searchParams.has('order')).toBe(false);
    expect(apis.identityApi.getBackstageIdentity).not.toHaveBeenCalled();
  });

  it('passes every selected status to the backend', async () => {
    const { apis, fetch } = createApis({
      ok: true,
      json: async () => ({ tasks: [], totalTasks: 0 }),
    });

    await fetchScaffolderTasks(apis, {
      ownership: 'all',
      statuses: ['failed', 'cancelled'],
      limit: 10,
      offset: 0,
    });

    const url = new URL(fetch.mock.calls[0][0]);
    expect(url.searchParams.getAll('status')).toEqual(['failed', 'cancelled']);
  });

  it('throws when the backend responds with an error', async () => {
    const { apis } = createApis({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
      text: async () => 'boom',
      headers: new Headers(),
    } as any);

    await expect(
      fetchScaffolderTasks(apis, { ownership: 'all', limit: 5, offset: 0 }),
    ).rejects.toThrow(/500/);
  });
});
