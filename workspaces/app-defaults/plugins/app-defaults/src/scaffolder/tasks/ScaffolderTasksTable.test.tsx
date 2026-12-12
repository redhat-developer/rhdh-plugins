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

import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import {
  discoveryApiRef,
  fetchApiRef,
  identityApiRef,
} from '@backstage/frontend-plugin-api';
import {
  ScaffolderTasksTable,
  TASKS_POLL_DURATION_MS,
  TASKS_POLL_INITIAL_DELAYS_MS,
  TASKS_POLL_INTERVAL_MS,
} from './ScaffolderTasksTable';

jest.mock('@backstage/frontend-plugin-api', () => ({
  ...jest.requireActual('@backstage/frontend-plugin-api'),
  useRouteRef: () => () => '/create',
}));

jest.mock('@backstage/plugin-catalog-react', () => ({
  EntityRefLink: (props: { entityRef: string }) => (
    <span>{props.entityRef}</span>
  ),
}));

function task(id: string, status: string) {
  return {
    id,
    status,
    createdAt: '2026-01-02T03:04:05.000Z',
    createdBy: 'user:default/guest',
    spec: {
      templateInfo: { entityRef: 'template:default/example' },
      user: { ref: 'user:default/guest' },
    },
  };
}

function renderTable(fetch: jest.Mock) {
  return renderInTestApp(
    <TestApiProvider
      apis={[
        [
          discoveryApiRef,
          { getBaseUrl: async () => 'http://localhost/api/scaffolder' },
        ],
        [fetchApiRef, { fetch }],
        [
          identityApiRef,
          {
            getBackstageIdentity: async () => ({
              userEntityRef: 'user:default/guest',
            }),
          } as any,
        ],
      ]}
    >
      <ScaffolderTasksTable />
    </TestApiProvider>,
  );
}

function table() {
  return within(screen.getByRole('grid', { name: /Table|tasks/i }));
}

function respondWith(tasks: object[]) {
  return { ok: true, json: async () => ({ tasks, totalTasks: tasks.length }) };
}

function requestedQueries(fetch: jest.Mock) {
  return fetch.mock.calls.map(([url]) =>
    Object.fromEntries(new URL(url).searchParams),
  );
}

describe('ScaffolderTasksTable', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('lists the owned tasks, newest first', async () => {
    const fetch = jest
      .fn()
      .mockResolvedValue(respondWith([task('task-1', 'completed')]));
    await renderTable(fetch);

    const link = await screen.findByRole('link', { name: 'task-1' });
    expect(link).toHaveAttribute('href', '/create/tasks/task-1');
    expect(screen.getByText('template:default/example')).toBeInTheDocument();
    expect(table().getByText('Completed')).toBeInTheDocument();
    expect(requestedQueries(fetch)[0]).toMatchObject({
      createdBy: 'user:default/guest',
      limit: '10',
      offset: '0',
      order: 'desc:created_at',
    });
  });

  it('sorts on the server when a column header is clicked', async () => {
    const user = userEvent.setup();
    const fetch = jest
      .fn()
      .mockResolvedValue(respondWith([task('task-1', 'completed')]));
    await renderTable(fetch);
    await screen.findByRole('link', { name: 'task-1' });

    await user.click(screen.getByRole('columnheader', { name: /Status/ }));

    await waitFor(() =>
      expect(requestedQueries(fetch).map(q => q.order)).toContain('asc:status'),
    );
  });

  it('lists all tasks when the filter is switched', async () => {
    const user = userEvent.setup();
    const fetch = jest
      .fn()
      .mockResolvedValue(respondWith([task('task-1', 'completed')]));
    await renderTable(fetch);
    await screen.findByRole('link', { name: 'task-1' });

    await user.click(screen.getByRole('button', { name: /Task owner/ }));
    await user.click(await screen.findByRole('option', { name: 'All' }));

    await waitFor(() =>
      expect(requestedQueries(fetch).some(q => !('createdBy' in q))).toBe(true),
    );
  });

  it('filters by status on the server', async () => {
    const user = userEvent.setup();
    const fetch = jest
      .fn()
      .mockResolvedValue(respondWith([task('task-1', 'completed')]));
    await renderTable(fetch);
    await screen.findByRole('link', { name: 'task-1' });

    await user.click(screen.getByRole('button', { name: /Status/ }));
    await user.click(await screen.findByRole('option', { name: 'Failed' }));

    await waitFor(() =>
      expect(
        fetch.mock.calls.some(([url]) =>
          new URL(url).searchParams.getAll('status').includes('failed'),
        ),
      ).toBe(true),
    );
  });

  it('refreshes the visible page in the background', async () => {
    jest.useFakeTimers();
    const fetch = jest
      .fn()
      .mockResolvedValueOnce(respondWith([task('task-1', 'processing')]))
      .mockResolvedValue(
        respondWith([task('task-2', 'open'), task('task-1', 'completed')]),
      );
    await renderTable(fetch);
    await table().findByText('Processing');
    expect(fetch).toHaveBeenCalledTimes(1);

    await act(async () => {
      await jest.advanceTimersByTimeAsync(TASKS_POLL_INITIAL_DELAYS_MS[0]);
    });

    expect(await table().findByText('Completed')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'task-2' })).toBeInTheDocument();
    expect(table().queryByText('Processing')).not.toBeInTheDocument();
    expect(requestedQueries(fetch)[1]).toEqual(requestedQueries(fetch)[0]);
  });

  it('refreshes faster at first, stops after a minute and follows the tab visibility', async () => {
    jest.useFakeTimers();
    const fetch = jest
      .fn()
      .mockImplementation(async () =>
        respondWith([task('task-1', 'processing')]),
      );
    const advance = (ms: number) =>
      act(async () => {
        await jest.advanceTimersByTimeAsync(ms);
      });
    const setHidden = (hidden: boolean) =>
      act(async () => {
        Object.defineProperty(document, 'hidden', {
          configurable: true,
          value: hidden,
        });
        document.dispatchEvent(new Event('visibilitychange'));
      });

    try {
      await renderTable(fetch);
      await table().findByText('Processing');
      expect(fetch).toHaveBeenCalledTimes(1);

      await advance(TASKS_POLL_INITIAL_DELAYS_MS[0]);
      expect(fetch).toHaveBeenCalledTimes(2);
      await advance(TASKS_POLL_INITIAL_DELAYS_MS[1]);
      expect(fetch).toHaveBeenCalledTimes(3);
      await advance(TASKS_POLL_INTERVAL_MS - 1);
      expect(fetch).toHaveBeenCalledTimes(3);
      await advance(1);
      expect(fetch).toHaveBeenCalledTimes(4);

      // 2s, 5s, then every 5s up to and including 60s.
      await advance(TASKS_POLL_DURATION_MS - 10000);
      expect(fetch).toHaveBeenCalledTimes(14);
      await advance(TASKS_POLL_DURATION_MS);
      expect(fetch).toHaveBeenCalledTimes(14);

      await setHidden(true);
      await advance(TASKS_POLL_DURATION_MS);
      expect(fetch).toHaveBeenCalledTimes(14);

      await setHidden(false);
      await advance(TASKS_POLL_INITIAL_DELAYS_MS[0]);
      expect(fetch).toHaveBeenCalledTimes(15);

      await setHidden(true);
      await advance(TASKS_POLL_DURATION_MS);
      expect(fetch).toHaveBeenCalledTimes(15);
    } finally {
      Object.defineProperty(document, 'hidden', {
        configurable: true,
        value: false,
      });
    }
  });
});
