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

import { useApi } from '@backstage/frontend-plugin-api';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import {
  ScmUserAccountTypes,
  type ListPullRequestsResponse,
  type PullRequest,
  type Source,
} from '@red-hat-developer-hub/backstage-plugin-pr-compass-common';
import { PrCompassPage } from './PrCompassPage';
import {
  PrCompassRequestError,
  type PrCompassApi,
  type ConnectionStatus,
} from '../api/prCompassApi';

jest.mock('@backstage/frontend-plugin-api', () => ({
  ...jest.requireActual('@backstage/frontend-plugin-api'),
  useApi: jest.fn(),
}));

const github: Source = {
  type: 'github',
  id: 'github:github.com',
  host: 'github.com',
  baseUrl: 'https://github.com',
  title: 'GitHub',
};
const enterprise: Source = {
  ...github,
  id: 'github:git.example',
  host: 'git.example',
  baseUrl: 'https://git.example',
  title: 'Enterprise',
};
const sources = [github, enterprise];
const repository = {
  id: 'github.com/acme/demo',
  name: 'acme/demo',
  host: github.host,
};
const contributor = {
  id: 'github.com:42',
  name: 'Maya Chen',
  host: github.host,
};
const updatedAt = '2026-01-01T12:00:00Z';
const items: PullRequest[] = Array.from({ length: 21 }, (_, i) => {
  const number = i + 1;
  return {
    id: `${repository.id}#${number}`,
    title: `Change ${number}`,
    number,
    updatedAt,
    url: `${github.baseUrl}/acme/demo/pull/${number}`,
    host: github.host,
    repo: repository.name,
    provider: 'github',
    badge: 'NeedsReview',
    author: {
      id: '42',
      username: 'maya',
      accountType: ScmUserAccountTypes.User,
      displayName: contributor.name,
    },
  };
});

function pageOf(
  matches = items,
  page = 1,
  pageSize = 20,
): ListPullRequestsResponse {
  const repositories = matches.length ? [repository] : [];
  return {
    items: matches.slice((page - 1) * pageSize, page * pageSize),
    total: matches.length,
    page,
    pageSize,
    sources: sources.map(source => ({ sourceId: source.id })),
    overview: {
      counts: {
        all: matches.length,
        NeedsReview: matches.length,
        InProgress: 0,
        MergeReady: 0,
      },
      filters: { repositories: [repository], contributors: [contributor] },
      summary: {
        repositories,
        contributors: matches.length
          ? [
              {
                ...contributor,
                pullRequestCount: matches.length,
                latestUpdatedAt: updatedAt,
                repositories,
              },
            ]
          : [],
        latestUpdatedAt: matches[0]?.updatedAt,
        oldestUpdatedAt: matches.at(-1)?.updatedAt,
      },
    },
  };
}

function setup() {
  const api: jest.Mocked<PrCompassApi> = {
    getSources: jest.fn().mockResolvedValue(sources),
    list: jest
      .fn()
      .mockImplementation(async (_sources, query) =>
        pageOf(items, query.page, query.pageSize),
      ),
    connect: jest.fn().mockResolvedValue(undefined),
  };
  jest.mocked(useApi).mockReturnValue(api);
  return {
    ...api,
    user: userEvent.setup(),
    mount: (initialEntry = '/pr-compass') => {
      const router = createMemoryRouter(
        [{ path: '/pr-compass', element: <PrCompassPage /> }],
        { initialEntries: [initialEntry] },
      );
      render(<RouterProvider router={router} />);
      return router;
    },
  };
}

describe('PR Compass page', () => {
  it('shows setup instructions when no GitHub source exists', async () => {
    const { getSources, list, mount } = setup();
    getSources.mockResolvedValue([]);
    mount();
    expect(
      await screen.findByText('No GitHub source is configured for PR Compass.'),
    ).toBeVisible();
    expect(list).not.toHaveBeenCalled();
  });

  it('loads the applied filters, sort and pagination directly from a shared URL', async () => {
    const { list, mount } = setup();
    const params = new URLSearchParams({
      badge: 'NeedsReview',
      q: '#17',
      repo: repository.id,
      author: contributor.id,
      sort: 'oldest',
      page: '2',
      pageSize: '5',
    });
    mount(`/pr-compass?${params}`);
    expect(await screen.findByRole('searchbox')).toHaveValue('#17');
    expect(
      screen.getByRole('tab', { name: 'Needs your input (21)' }),
    ).toHaveAttribute('aria-selected', 'true');
    expect(
      screen.getByRole('button', { name: /acme\/demo Repository/ }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: /Maya Chen Contributor/ }),
    ).toBeVisible();
    expect(screen.getByText('6–10 of 21')).toBeVisible();
    expect(list).toHaveBeenCalledTimes(1);
    expect(list).toHaveBeenCalledWith(
      sources,
      { ...Object.fromEntries(params), page: 2, pageSize: 5 },
      expect.any(AbortSignal),
    );
  });

  it('falls back to the default pull request list for invalid status, sort and paging params', async () => {
    const { list, mount } = setup();
    mount('/pr-compass?badge=unknown&sort=unknown&page=-1&pageSize=999');
    expect(await screen.findByText('Change 1')).toBeVisible();
    expect(list).toHaveBeenCalledTimes(1);
    expect(list).toHaveBeenCalledWith(
      sources,
      { page: 1 },
      expect.any(AbortSignal),
    );
  });

  it('keeps an in-flight request when unrelated query parameters change', async () => {
    const { list, mount } = setup();
    let finish!: (result: ListPullRequestsResponse) => void;
    list.mockReturnValueOnce(
      new Promise(resolve => {
        finish = resolve;
      }),
    );
    const router = mount('/pr-compass?page=3&from=home');
    await waitFor(() => expect(list).toHaveBeenCalledTimes(1));
    const signal = list.mock.calls[0][2];

    await act(async () => router.navigate('/pr-compass?page=3&from=catalog'));
    expect(list).toHaveBeenCalledTimes(1);
    expect(signal.aborted).toBe(false);

    await act(async () => finish(pageOf(items, 3)));
    expect(await screen.findByText('Change 21')).toBeVisible();
    expect(list).toHaveBeenCalledTimes(2);
    expect(
      Object.fromEntries(new URLSearchParams(router.state.location.search)),
    ).toEqual({ page: '2', from: 'catalog' });
  });

  it('keeps drafts out of the URL and restores submitted search through history', async () => {
    const { list, user, mount } = setup();
    const router = mount('/pr-compass?from=home');
    await user.type(await screen.findByRole('searchbox'), 'demo');
    expect(list).toHaveBeenCalledTimes(1);
    expect(router.state.location.search).toBe('?from=home');
    await user.click(
      screen.getByRole('tab', { name: 'Needs your input (21)' }),
    );
    expect(screen.getByRole('searchbox')).toHaveValue('demo');
    await user.type(screen.getByRole('searchbox'), '{Enter}');
    expect(
      Object.fromEntries(new URLSearchParams(router.state.location.search)),
    ).toEqual({
      from: 'home',
      badge: 'NeedsReview',
      q: 'demo',
    });
    expect(list).toHaveBeenLastCalledWith(
      sources,
      { page: 1, q: 'demo', badge: 'NeedsReview' },
      expect.any(AbortSignal),
    );
    await act(async () => router.navigate(-1));
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(list).toHaveBeenLastCalledWith(
      sources,
      { page: 1, badge: 'NeedsReview' },
      expect.any(AbortSignal),
    );
    await act(async () => router.navigate(1));
    expect(screen.getByRole('searchbox')).toHaveValue('demo');
    expect(list).toHaveBeenLastCalledWith(
      sources,
      { page: 1, badge: 'NeedsReview', q: 'demo' },
      expect.any(AbortSignal),
    );
  });

  it('keeps search editable on a 503 and discards a superseded response', async () => {
    const { list, user, mount } = setup();
    mount();
    const input = await screen.findByRole('searchbox');
    list.mockRejectedValueOnce(new PrCompassRequestError(503));
    await user.type(input, 'broken{Enter}');
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeVisible();
    expect(input).toHaveValue('broken');
    expect(screen.queryByText('Change 1')).not.toBeInTheDocument();
    let finish!: (result: ListPullRequestsResponse) => void;
    list.mockReturnValueOnce(
      new Promise(resolve => {
        finish = resolve;
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    const oldSignal = list.mock.calls.at(-1)![2];
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByText('Change 1')).toBeVisible();
    expect(input).toHaveValue('');
    expect(oldSignal.aborted).toBe(true);
    await act(async () => finish(pageOf([])));
    expect(screen.getByText('Change 1')).toBeVisible();
  });

  it('shows the permission state when source discovery returns a 403', async () => {
    const { getSources, list, mount } = setup();
    getSources.mockRejectedValue(new PrCompassRequestError(403));
    mount();
    expect(
      await screen.findByRole('heading', { name: 'Permission missing' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Retry' }),
    ).not.toBeInTheDocument();
    expect(list).not.toHaveBeenCalled();
  });

  it.each([401, 403])(
    'clears previously visible rows and facets on HTTP %i',
    async status => {
      const { list, user, mount } = setup();
      mount();
      const input = await screen.findByRole('searchbox');
      list.mockRejectedValueOnce(new PrCompassRequestError(status));
      await user.type(input, 'demo{Enter}');
      expect(await screen.findByRole('alert')).toHaveTextContent(
        status === 403 ? 'permission' : 'Sign in',
      );
      expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
      expect(screen.queryByText('Change 1')).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Connect GitHub' }),
      ).not.toBeInTheDocument();
    },
  );

  it.each<[NonNullable<ConnectionStatus['error']>, string]>([
    ['SCM_SESSION_REQUIRED', 'Connect GitHub'],
    ['UNAUTHORIZED', 'Reconnect'],
  ])(
    'connects only the affected host for %s and keeps the selected badge',
    async (error, action) => {
      const { list, connect, user, mount } = setup();
      mount();
      await screen.findByText('Change 1');
      list.mockResolvedValueOnce({
        ...pageOf(),
        sources: [{ sourceId: github.id }, { sourceId: enterprise.id, error }],
      });
      await user.click(
        screen.getByRole('tab', { name: 'Needs your input (21)' }),
      );
      expect(screen.getByText('Change 1')).toBeVisible();
      await user.click(
        screen.getByRole('button', { name: 'Source connections' }),
      );
      const button = await screen.findByRole('button', { name: action });
      expect(connect).not.toHaveBeenCalled();
      await user.click(button);
      expect(connect).toHaveBeenCalledWith(enterprise);
      await waitFor(() => expect(list).toHaveBeenCalledTimes(3));
      expect(list).toHaveBeenLastCalledWith(
        sources,
        { page: 1, badge: 'NeedsReview' },
        expect.any(AbortSignal),
      );
    },
  );

  it.each<[NonNullable<ConnectionStatus['error']>, string, boolean]>([
    ['FORBIDDEN', 'permission to read pull requests from Enterprise', false],
    ['RATE_LIMITED', 'Enterprise reached its rate limit', true],
    [
      'CREDENTIAL_LOOKUP_FAILED',
      'couldn’t obtain credentials for Enterprise',
      true,
    ],
    [
      'SHARED_CREDENTIAL',
      'separate GitHub OAuth provider for Enterprise',
      false,
    ],
  ])(
    'offers the appropriate source action for %s',
    async (error, message, retry) => {
      const { list, user, mount } = setup();
      list.mockResolvedValue({
        ...pageOf([]),
        sources: [{ sourceId: github.id }, { sourceId: enterprise.id, error }],
      });
      mount();
      await user.click(
        await screen.findByRole('button', { name: 'Source connections' }),
      );
      const dialog = within(
        screen.getByRole('dialog', { name: 'Source connections' }),
      );
      expect(dialog.getByText(message, { exact: false })).toBeVisible();
      expect(dialog.getByText('Connected')).toBeVisible();
      expect(!!dialog.queryByRole('button', { name: 'Retry' })).toBe(retry);
      expect(
        dialog.queryByRole('button', { name: /Connect/i }),
      ).not.toBeInTheDocument();
    },
  );

  it('keeps the submitted search editable when every host fails', async () => {
    const { list, user, mount } = setup();
    mount();
    const input = await screen.findByRole('searchbox');
    list.mockResolvedValueOnce({
      ...pageOf([]),
      sources: sources.map(source => ({
        sourceId: source.id,
        error: 'FETCH_FAILED',
      })),
    });
    await user.type(input, 'demo{Enter}');
    const manage = await screen.findByRole('button', {
      name: 'Manage source connections',
    });
    await user.click(manage);
    expect(
      await screen.findByText('Couldn’t load pull requests from Enterprise.'),
    ).toBeVisible();
    await user.keyboard('{Escape}');
    expect(input).toHaveValue('demo');
    expect(
      screen.queryByRole('button', { name: 'Contributors' }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByText('Change 1')).toBeVisible();
  });

  it('keeps the search and tabs available when there are no matches', async () => {
    const { list, mount } = setup();
    list.mockResolvedValue(pageOf([]));
    mount('/pr-compass?q=unmatched');
    expect(
      await screen.findByRole('heading', { name: 'No pull requests found' }),
    ).toBeVisible();
    expect(
      screen.getByText('Try a different search or adjust the active filters.'),
    ).toBeVisible();
    expect(screen.getByRole('searchbox')).toHaveValue('unmatched');
    expect(screen.getByRole('tab', { name: 'Merge-ready (0)' })).toBeVisible();
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Next table page' }),
    ).not.toBeInTheDocument();
  });

  it.each(['failed', 'truncated'])(
    'qualifies empty results when a source is %s',
    async kind => {
      const { list, mount } = setup();
      list.mockResolvedValue({
        ...pageOf([]),
        sources: [
          { sourceId: github.id },
          kind === 'failed'
            ? { sourceId: enterprise.id, error: 'FETCH_FAILED' }
            : { sourceId: enterprise.id, truncated: true },
        ],
      });
      mount();
      expect(
        await screen.findByText(
          'No matching pull requests from the available sources.',
        ),
      ).toBeVisible();
      expect(
        screen.getByRole('tab', { name: 'All pull requests (0+)' }),
      ).toBeVisible();
      expect(
        screen.getByText(/Summary and counts reflect available results/),
      ).toBeVisible();
    },
  );

  it('paginates without losing keyboard focus and clamps a shrinking result set', async () => {
    const { list, user, mount } = setup();
    const router = mount();
    const next = await screen.findByRole('button', { name: 'Next table page' });
    next.focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByText('Change 21')).toBeVisible();
    expect(router.state.location.search).toBe('?page=2');
    expect(screen.getByRole('region', { name: 'Pull requests' })).toHaveFocus();
    expect(next).toBeDisabled();
    await user.click(
      screen.getByRole('button', { name: 'Previous table page' }),
    );
    list
      .mockResolvedValueOnce(pageOf(items.slice(0, 1), 2))
      .mockResolvedValueOnce(pageOf(items.slice(0, 1)));
    await user.click(
      await screen.findByRole('button', { name: 'Next table page' }),
    );
    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(
        sources,
        { page: 1 },
        expect.any(AbortSignal),
      ),
    );
    expect(await screen.findByText('1–1 of 1')).toBeVisible();
    expect(router.state.location.search).toBe('');
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('links to repositories under the integration base URL without selecting the row', async () => {
    const { getSources, list, user, mount } = setup();
    const baseUrl = 'https://github.com/git';
    getSources.mockResolvedValue([{ ...github, baseUrl }, enterprise]);
    mount();
    const link = await screen.findAllByRole('link', { name: 'acme/demo' });
    expect(link[0]).toHaveAttribute('href', `${baseUrl}/acme/demo`);

    await user.click(screen.getByRole('button', { name: 'Repositories' }));
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Repositories' }),
    );
    expect(
      dialog.getByText('1 repository is represented in the current PR view.'),
    ).toBeVisible();
    expect(
      dialog.getByRole('button', { name: /Select table page size/ }),
    ).toHaveTextContent('Show 5 results');
    expect(
      dialog.getByRole('button', { name: 'Next table page' }),
    ).toBeDisabled();

    const action = dialog.getByRole('link', { name: /Open acme\/demo/ });
    expect(action).toHaveAttribute('href', `${baseUrl}/acme/demo`);
    await user.click(action);
    expect(screen.getByRole('dialog', { name: 'Repositories' })).toBeVisible();
    expect(list).toHaveBeenCalledTimes(1);
    await user.click(dialog.getByText('acme/demo'));
    expect(list).toHaveBeenLastCalledWith(
      [{ ...github, baseUrl }, enterprise],
      { page: 1, repo: repository.id },
      expect.any(AbortSignal),
    );
  });

  it('filters the current status from the contributor dialog without fetching on open', async () => {
    const { list, user, mount } = setup();
    const router = mount();
    await user.click(
      await screen.findByRole('tab', { name: 'Needs your input (21)' }),
    );
    screen.getByRole('button', { name: 'Contributors' }).focus();
    await user.keyboard('{Enter}');
    const dialog = await screen.findByRole('dialog', { name: 'Contributors' });
    expect(list).toHaveBeenCalledTimes(2);
    expect(
      within(dialog).getByText('1 contributor has authored the current PRs.'),
    ).toBeVisible();
    expect(within(dialog).getByText(/^Latest update/)).toBeVisible();
    await user.click(within(dialog).getByText('Maya Chen', { exact: true }));
    expect(list).toHaveBeenLastCalledWith(
      sources,
      { page: 1, badge: 'NeedsReview', author: contributor.id },
      expect.any(AbortSignal),
    );
    expect(
      Object.fromEntries(new URLSearchParams(router.state.location.search)),
    ).toEqual({
      badge: 'NeedsReview',
      author: contributor.id,
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('returns to the first page at the chosen size and keeps it when filters are cleared', async () => {
    const { list, user, mount } = setup();
    const router = mount('/pr-compass?from=home');
    await user.click(
      await screen.findByRole('button', { name: 'Next table page' }),
    );
    await user.click(
      screen.getByRole('button', { name: /Select table page size/ }),
    );
    await user.click(
      await screen.findByRole('option', { name: 'Show 5 results' }),
    );
    expect(await screen.findByText('1–5 of 21')).toBeVisible();
    await user.type(screen.getByRole('searchbox'), 'demo{Enter}');
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(list).toHaveBeenLastCalledWith(
      sources,
      { page: 1, pageSize: 5 },
      expect.any(AbortSignal),
    );
    expect(
      Object.fromEntries(new URLSearchParams(router.state.location.search)),
    ).toEqual({
      from: 'home',
      pageSize: '5',
    });
  });

  it('shows source health without an overview and keeps it accessible when collapsed', async () => {
    const { list, user, mount } = setup();
    list.mockResolvedValue({
      ...pageOf(),
      overview: undefined,
      sources: [
        { sourceId: github.id, truncated: true },
        { sourceId: enterprise.id, error: 'SCM_SESSION_REQUIRED' },
      ],
    });
    mount();
    const card = await screen.findByRole('button', {
      name: 'Source connections',
    });
    expect(screen.getByText('1/2')).toBeVisible();
    const disclosure = screen.getByText('Summary', { selector: 'summary' });
    await user.click(disclosure);
    expect(disclosure.closest('details')).not.toHaveAttribute('open');
    expect(disclosure).toHaveTextContent('1 connection needs attention');
    await user.click(disclosure);
    await user.click(card);
    const dialog = within(
      screen.getByRole('dialog', { name: 'Source connections' }),
    );
    expect(dialog.getByText(/reached its pull request limit/)).toBeVisible();
    expect(
      dialog.getByRole('button', { name: 'Connect GitHub' }),
    ).toBeVisible();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(card).toHaveFocus());
    expect(list).toHaveBeenCalledTimes(1);
  });

  it('marks the first returned PR for each activity sort and leaves the drawer closed', async () => {
    const { list, user, mount } = setup();
    mount();
    const oldest = await screen.findByRole('button', {
      name: 'Oldest activity',
    });
    const latest = screen.getByRole('button', { name: 'Latest activity' });
    let finish!: (result: ListPullRequestsResponse) => void;
    list.mockReturnValueOnce(
      new Promise(resolve => {
        finish = resolve;
      }),
    );
    await user.click(oldest);
    expect(screen.getByText('Change 1')).not.toHaveAttribute('aria-current');
    await act(async () => finish(pageOf([...items].reverse())));
    expect(screen.getByText('Change 21')).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(oldest).toHaveFocus();
    await user.click(latest);
    expect(screen.getByText('Change 1')).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(screen.getByText('Change 2'));
    const dialog = await screen.findByRole('dialog', { name: /Change 2 #2/ });
    expect(screen.getByText('Change 2')).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(screen.getByText('Change 1')).not.toHaveAttribute('aria-current');
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.getByText('Change 1')).toHaveAttribute(
      'aria-current',
      'true',
    );
    await user.click(screen.getByRole('button', { name: 'Next table page' }));
    expect(screen.getByText('Change 21')).not.toHaveAttribute('aria-current');
    await user.click(latest);
    expect(list).toHaveBeenLastCalledWith(
      sources,
      { page: 1, sort: 'latest' },
      expect.any(AbortSignal),
    );
    await user.click(latest);
    expect(screen.getByText('Change 1')).not.toHaveAttribute('aria-current');
  });

  it('highlights a PR opened from the keyboard and returns focus without reloading', async () => {
    const { list, user, mount } = setup();
    mount();
    const row = (await screen.findByText('Change 2')).closest('tr')!;
    row.focus();
    await user.keyboard('{Enter}');
    const dialog = await screen.findByRole('dialog', { name: /Change 2 #2/ });
    expect(screen.getByText('Change 2')).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(within(dialog).getByRole('heading')).toHaveTextContent(
      repository.name,
    );
    expect(within(dialog).getByText(contributor.name)).toBeVisible();
    expect(within(dialog).getByText('Needs your input')).toBeVisible();
    expect(
      within(dialog).getByRole('link', { name: 'Open in GitHub' }),
    ).toHaveAttribute('href', items[1].url);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(row).toHaveFocus());
    expect(screen.getByText('Change 2')).not.toHaveAttribute('aria-current');
    expect(list).toHaveBeenCalledTimes(1);
  });

  it('keeps the GitHub row action independent of the details dialog', async () => {
    const { user, mount } = setup();
    mount();
    const link = await screen.findByRole('link', {
      name: 'Open Change 1 in GitHub (new tab)',
    });
    await user.click(link);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(screen.getByText('Change 1'));
    const dialog = await screen.findByRole('dialog', { name: /Change 1 #1/ });
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
