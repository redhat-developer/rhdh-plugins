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

import { mockServices } from '@backstage/backend-test-utils';
import { NotificationService } from '@backstage/plugin-notifications-node';
import {
  SummaryPeriod,
  TimeSavedFrequency,
  UserTimeSavedTotal,
} from '../types/notification';
import {
  MAX_CONSECUTIVE_SEND_FAILURES,
  TimeSavedNotificationSender,
} from './TimeSavedNotificationSender';

// Wednesday: daily = 2026-12-08, weekly = 2026-11-30..2026-12-07,
// monthly = November 2026.
const NOW = new Date('2026-12-09T01:00:00.000Z');

type ListOptions = {
  frequency: TimeSavedFrequency;
  period: SummaryPeriod;
};

/**
 * In-memory store that returns fixed totals per frequency and drops users
 * once they are marked sent, like the database query does.
 */
class FakeStore {
  readonly sent = new Map<string, string>();
  readonly listCalls: ListOptions[] = [];
  listError?: (options: ListOptions) => Error | undefined;
  markError?: Error;

  constructor(
    private readonly totals: Partial<
      Record<TimeSavedFrequency, UserTimeSavedTotal[]>
    >,
  ) {}

  listDueTotals = jest.fn(async (options: ListOptions) => {
    this.listCalls.push(options);
    const error = this.listError?.(options);
    if (error) {
      throw error;
    }
    return (this.totals[options.frequency] ?? [])
      .filter(
        user =>
          this.sent.get(`${options.frequency}:${user.userRef}`) !==
          options.period.end,
      )
      .sort((a, b) => a.userRef.localeCompare(b.userRef));
  });

  markSent = jest.fn(
    async (options: {
      userRef: string;
      frequency: TimeSavedFrequency;
      periodEnd: string;
      sentAt: string;
    }) => {
      if (this.markError) {
        throw this.markError;
      }
      this.sent.set(
        `${options.frequency}:${options.userRef}`,
        options.periodEnd,
      );
    },
  );
}

const total = (userRef: string, runs = 2, minutes = 30) => ({
  userRef,
  runs,
  minutes,
});

describe('TimeSavedNotificationSender', () => {
  const logger = mockServices.logger.mock();
  let send: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    send = jest.fn().mockResolvedValue(undefined);
  });

  // Retries are off unless a test is about them, so one rejected send is one
  // failed user. Concurrency keeps its default; tests about the order of
  // failures send to one user at a time.
  const createSender = (
    store: FakeStore,
    options: { retryDelaysMs?: readonly number[]; concurrency?: number } = {},
  ) =>
    new TimeSavedNotificationSender({
      store,
      notifications: { send } as unknown as NotificationService,
      logger,
      retryDelaysMs: options.retryDelaysMs ?? [],
      concurrency: options.concurrency,
    });

  const recipients = () =>
    send.mock.calls.map(
      ([options]) => `${options.payload.topic}:${options.recipients.entityRef}`,
    );

  it('sends one notification per due user and frequency, then records it', async () => {
    const store = new FakeStore({
      daily: [total('user:default/alice', 3, 45)],
      weekly: [total('user:default/alice'), total('user:default/bob')],
      monthly: [total('user:default/bob', 12, 200)],
    });

    const result = await createSender(store).run({ now: NOW });

    expect(result).toEqual({ sent: 4, failed: 0, stoppedEarly: false });
    expect(recipients()).toEqual([
      'daily-time-saved-summary:user:default/alice',
      'weekly-time-saved-summary:user:default/alice',
      'weekly-time-saved-summary:user:default/bob',
      'monthly-time-saved-summary:user:default/bob',
    ]);
    expect(send).toHaveBeenCalledWith({
      recipients: { type: 'entity', entityRef: 'user:default/bob' },
      payload: expect.objectContaining({
        title: 'Your monthly time-saved summary',
        description:
          'You completed 12 self-service actions in November 2026, saving an estimated 3 hours 20 minutes of time.',
        scope: 'adoption-insights:time-saved:monthly:2026-11-01',
      }),
    });
    expect(store.markSent).toHaveBeenCalledWith({
      userRef: 'user:default/alice',
      frequency: 'daily',
      periodEnd: '2026-12-09T00:00:00.000Z',
      sentAt: expect.any(String),
    });
    expect(store.listCalls.map(call => [call.frequency, call.period])).toEqual([
      [
        'daily',
        {
          start: '2026-12-08T00:00:00.000Z',
          end: '2026-12-09T00:00:00.000Z',
        },
      ],
      [
        'weekly',
        {
          start: '2026-11-30T00:00:00.000Z',
          end: '2026-12-07T00:00:00.000Z',
        },
      ],
      [
        'monthly',
        {
          start: '2026-11-01T00:00:00.000Z',
          end: '2026-12-01T00:00:00.000Z',
        },
      ],
    ]);
  });

  it('does not send the same period again on a later run', async () => {
    const store = new FakeStore({ weekly: [total('user:default/alice')] });
    const sender = createSender(store);

    await sender.run({ now: NOW });
    const second = await sender.run({
      now: new Date('2026-12-10T01:00:00.000Z'),
    });

    expect(second.sent).toBe(0);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('skips totals that round to less than one minute', async () => {
    const store = new FakeStore({
      daily: [total('user:default/alice', 1, 0.2)],
    });

    const result = await createSender(store).run({ now: NOW });

    expect(result.sent).toBe(0);
    expect(send).not.toHaveBeenCalled();
    expect(store.markSent).not.toHaveBeenCalled();
  });

  it("reads each frequency's due totals once, however many users are due", async () => {
    const users = ['a', 'b', 'c', 'd', 'e'].map(name =>
      total(`user:default/${name}`),
    );
    const store = new FakeStore({ daily: users, monthly: users });

    const result = await createSender(store).run({ now: NOW });

    expect(result.sent).toBe(10);
    expect(store.listCalls.map(c => c.frequency)).toEqual([
      'daily',
      'weekly',
      'monthly',
    ]);
  });

  it('keeps a user due when the send fails and continues with the next user', async () => {
    const store = new FakeStore({
      daily: [total('user:default/alice'), total('user:default/bob')],
    });
    send.mockRejectedValueOnce(new Error('rejected'));

    const result = await createSender(store).run({ now: NOW });

    expect(result).toEqual({ sent: 1, failed: 1, stoppedEarly: false });
    expect(store.markSent).toHaveBeenCalledTimes(1);
    expect(store.markSent).toHaveBeenCalledWith(
      expect.objectContaining({ userRef: 'user:default/bob' }),
    );
    expect(logger.warn).toHaveBeenCalledWith(
      'Failed to send time-saved notification',
      {
        userRef: 'user:default/alice',
        frequency: 'daily',
        error: 'rejected',
      },
    );
  });

  it('stops the run when the notifications service keeps failing', async () => {
    const store = new FakeStore({
      daily: [
        total('user:default/a'),
        total('user:default/b'),
        total('user:default/c'),
        total('user:default/d'),
      ],
      weekly: [total('user:default/a')],
    });
    send.mockRejectedValue(new Error('unavailable'));

    const result = await createSender(store, { concurrency: 1 }).run({
      now: NOW,
    });

    expect(result).toEqual({
      sent: 0,
      failed: MAX_CONSECUTIVE_SEND_FAILURES,
      stoppedEarly: true,
    });
    expect(send).toHaveBeenCalledTimes(MAX_CONSECUTIVE_SEND_FAILURES);
    expect(store.listCalls.map(c => c.frequency)).toEqual(['daily']);
    expect(logger.error).toHaveBeenCalledWith(
      expect.stringContaining('appears to be unavailable'),
    );
  });

  it('resets the failure count after a successful send', async () => {
    const store = new FakeStore({
      daily: [
        total('user:default/a'),
        total('user:default/b'),
        total('user:default/c'),
        total('user:default/d'),
        total('user:default/e'),
      ],
    });
    send
      .mockRejectedValueOnce(new Error('x'))
      .mockRejectedValueOnce(new Error('x'))
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('x'))
      .mockRejectedValueOnce(new Error('x'));

    const result = await createSender(store, { concurrency: 1 }).run({
      now: NOW,
    });

    expect(result).toEqual({ sent: 1, failed: 4, stoppedEarly: false });
  });

  it('continues with other frequencies when reading totals fails', async () => {
    const store = new FakeStore({
      daily: [total('user:default/alice')],
      monthly: [total('user:default/alice')],
    });
    store.listError = options =>
      options.frequency === 'daily' ? new Error('db down') : undefined;

    const result = await createSender(store).run({ now: NOW });

    expect(result).toEqual({ sent: 1, failed: 0, stoppedEarly: false });
    expect(recipients()).toEqual([
      'monthly-time-saved-summary:user:default/alice',
    ]);
    expect(logger.error).toHaveBeenCalledWith(
      'Failed to read time-saved totals',
      {
        frequency: 'daily',
        error: 'db down',
        stack: expect.stringContaining('Error: db down'),
      },
    );
  });

  it('logs and continues when recording a send fails', async () => {
    const store = new FakeStore({
      daily: [total('user:default/alice'), total('user:default/bob')],
    });
    store.markError = new Error('write failed');

    const result = await createSender(store).run({ now: NOW });

    expect(result).toEqual({ sent: 2, failed: 0, stoppedEarly: false });
    expect(logger.error).toHaveBeenCalledWith(
      'Sent a time-saved notification but failed to record it',
      {
        userRef: 'user:default/alice',
        frequency: 'daily',
        error: 'write failed',
        stack: expect.stringContaining('Error: write failed'),
      },
    );
  });

  it('sends the same scope again when the previous send was not recorded', async () => {
    const store = new FakeStore({ weekly: [total('user:default/alice')] });
    store.markError = new Error('write failed');
    const sender = createSender(store);

    await sender.run({ now: NOW });
    await sender.run({ now: new Date('2026-12-10T01:00:00.000Z') });

    expect(send).toHaveBeenCalledTimes(2);
    const [first, second] = send.mock.calls.map(
      ([options]) => options.payload.scope,
    );
    expect(first).toBe('adoption-insights:time-saved:weekly:2026-11-30');
    expect(second).toBe(first);
  });

  it('retries a failed daily summary on the next hourly run the same day', async () => {
    const store = new FakeStore({
      daily: [total('user:default/alice'), total('user:default/bob')],
    });
    const sender = createSender(store);
    send
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('unavailable'));

    const firstRun = await sender.run({
      now: new Date('2026-12-09T00:15:00.000Z'),
    });
    const secondRun = await sender.run({
      now: new Date('2026-12-09T01:15:00.000Z'),
    });

    expect(firstRun).toEqual({ sent: 1, failed: 1, stoppedEarly: false });
    // Alice was already sent this period, so only Bob's send is retried.
    expect(secondRun).toEqual({ sent: 1, failed: 0, stoppedEarly: false });
    expect(recipients()).toEqual([
      'daily-time-saved-summary:user:default/alice',
      'daily-time-saved-summary:user:default/bob',
      'daily-time-saved-summary:user:default/bob',
    ]);
    expect(
      new Set(send.mock.calls.map(([options]) => options.payload.scope)),
    ).toEqual(new Set(['adoption-insights:time-saved:daily:2026-12-08']));
  });

  it('drops a failed daily summary once the UTC day is over, but keeps retrying the weekly one', async () => {
    // Alice ran templates only on 2026-12-08, so the next day's daily query
    // finds nothing for her.
    const totals = {
      daily: [total('user:default/alice')],
      weekly: [total('user:default/alice')],
    };
    const store = new FakeStore(totals);
    const sender = createSender(store);
    send
      .mockRejectedValueOnce(new Error('unavailable'))
      .mockRejectedValueOnce(new Error('unavailable'));

    const firstRun = await sender.run({ now: NOW });
    const firstRunListCalls = store.listCalls.length;
    totals.daily = [];
    const secondRun = await sender.run({
      now: new Date('2026-12-10T01:00:00.000Z'),
    });

    expect(firstRun).toEqual({ sent: 0, failed: 2, stoppedEarly: false });
    expect(secondRun).toEqual({ sent: 1, failed: 0, stoppedEarly: false });
    // The second run reads the next day, so 2026-12-08 is never retried.
    const secondRunDaily = store.listCalls
      .slice(firstRunListCalls)
      .find(call => call.frequency === 'daily');
    expect(secondRunDaily?.period.start).toBe('2026-12-09T00:00:00.000Z');
    // The latest finished week is unchanged, so its summary is retried with
    // the same scope.
    expect(
      send.mock.calls.slice(2).map(([options]) => options.payload.scope),
    ).toEqual(['adoption-insights:time-saved:weekly:2026-11-30']);
  });

  it('stops when the task is aborted', async () => {
    const store = new FakeStore({ daily: [total('user:default/alice')] });
    const controller = new AbortController();
    controller.abort();

    const result = await createSender(store).run({
      now: NOW,
      signal: controller.signal,
    });

    expect(result).toEqual({ sent: 0, failed: 0, stoppedEarly: true });
    expect(store.listDueTotals).not.toHaveBeenCalled();
  });

  it('stops between users when aborted mid-run', async () => {
    const store = new FakeStore({
      daily: [total('user:default/alice'), total('user:default/bob')],
    });
    const controller = new AbortController();
    send.mockImplementationOnce(async () => controller.abort());

    const result = await createSender(store).run({
      now: NOW,
      signal: controller.signal,
    });

    expect(result).toEqual({ sent: 1, failed: 0, stoppedEarly: true });
    expect(send).toHaveBeenCalledTimes(1);
  });

  describe('concurrent sends', () => {
    const tenUsers = Array.from({ length: 10 }, (_, i) =>
      total(`user:default/u${i}`),
    );

    it('sends to several users at a time, up to the limit', async () => {
      const store = new FakeStore({ daily: tenUsers });
      let inFlight = 0;
      let maxInFlight = 0;
      send.mockImplementation(async () => {
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await new Promise(resolve => setImmediate(resolve));
        inFlight--;
      });

      const result = await createSender(store, { concurrency: 3 }).run({
        now: NOW,
      });

      expect(result).toEqual({ sent: 10, failed: 0, stoppedEarly: false });
      expect(maxInFlight).toBe(3);
      expect(store.markSent).toHaveBeenCalledTimes(10);
    });

    it('stops taking new users at the failure limit and counts sends already in flight', async () => {
      const store = new FakeStore({ daily: tenUsers, weekly: tenUsers });
      send.mockRejectedValue(new Error('unavailable'));
      const concurrency = 2;

      const result = await createSender(store, { concurrency }).run({
        now: NOW,
      });

      expect(result.stoppedEarly).toBe(true);
      expect(result.sent).toBe(0);
      // The limit is reached while up to concurrency - 1 other sends are
      // still in flight; those finish and are counted too.
      expect(result.failed).toBeGreaterThanOrEqual(
        MAX_CONSECUTIVE_SEND_FAILURES,
      );
      expect(result.failed).toBeLessThan(
        MAX_CONSECUTIVE_SEND_FAILURES + concurrency,
      );
      expect(send).toHaveBeenCalledTimes(result.failed);
      expect(store.listCalls.map(c => c.frequency)).toEqual(['daily']);
      // The stop is logged once, not once per worker.
      expect(logger.error).toHaveBeenCalledTimes(1);
    });
  });

  it('logs a run that found nobody due at debug level', async () => {
    await createSender(new FakeStore({})).run({ now: NOW });

    expect(logger.debug).toHaveBeenCalledWith(
      'Time-saved notification run finished',
      { sent: 0, failed: 0, stoppedEarly: false },
    );
    expect(logger.info).not.toHaveBeenCalledWith(
      'Time-saved notification run finished',
      expect.anything(),
    );
  });

  it('logs a run that sent summaries at info level', async () => {
    const store = new FakeStore({ daily: [total('user:default/alice')] });

    await createSender(store).run({ now: NOW });

    expect(logger.info).toHaveBeenCalledWith(
      'Time-saved notification run finished',
      { sent: 1, failed: 0, stoppedEarly: false },
    );
  });

  it('never rejects', async () => {
    const store = new FakeStore({});
    store.listError = () => new Error('everything is broken');

    await expect(createSender(store).run({ now: NOW })).resolves.toEqual({
      sent: 0,
      failed: 0,
      stoppedEarly: false,
    });
  });

  describe('send retries', () => {
    it('retries a failed send with the same payload and records it once a retry succeeds', async () => {
      const store = new FakeStore({ daily: [total('user:default/alice')] });
      send
        .mockRejectedValueOnce(new Error('blip'))
        .mockRejectedValueOnce(new Error('blip'));

      const result = await createSender(store, {
        retryDelaysMs: [0, 0],
      }).run({ now: NOW });

      expect(result).toEqual({ sent: 1, failed: 0, stoppedEarly: false });
      expect(send).toHaveBeenCalledTimes(3);
      const [first, ...retries] = send.mock.calls.map(([options]) => options);
      for (const retry of retries) {
        expect(retry).toEqual(first);
      }
      expect(store.markSent).toHaveBeenCalledTimes(1);
      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('counts a send as failed only after every retry fails', async () => {
      const store = new FakeStore({
        daily: [total('user:default/alice'), total('user:default/bob')],
      });
      send
        .mockRejectedValueOnce(new Error('first'))
        .mockRejectedValueOnce(new Error('second'))
        .mockRejectedValueOnce(new Error('last'));

      const result = await createSender(store, {
        retryDelaysMs: [0, 0],
        concurrency: 1,
      }).run({ now: NOW });

      expect(result).toEqual({ sent: 1, failed: 1, stoppedEarly: false });
      // Three attempts for alice, then one for bob.
      expect(send).toHaveBeenCalledTimes(4);
      expect(store.markSent).toHaveBeenCalledTimes(1);
      expect(store.markSent).toHaveBeenCalledWith(
        expect.objectContaining({ userRef: 'user:default/bob' }),
      );
      expect(logger.warn).toHaveBeenCalledWith(
        'Failed to send time-saved notification',
        { userRef: 'user:default/alice', frequency: 'daily', error: 'last' },
      );
    });

    it('stops the run after failed users in a row, not failed attempts', async () => {
      const store = new FakeStore({
        daily: [
          total('user:default/a'),
          total('user:default/b'),
          total('user:default/c'),
          total('user:default/d'),
        ],
      });
      send.mockRejectedValue(new Error('unavailable'));

      const result = await createSender(store, {
        retryDelaysMs: [0],
        concurrency: 1,
      }).run({ now: NOW });

      expect(result).toEqual({
        sent: 0,
        failed: MAX_CONSECUTIVE_SEND_FAILURES,
        stoppedEarly: true,
      });
      expect(send).toHaveBeenCalledTimes(MAX_CONSECUTIVE_SEND_FAILURES * 2);
    });

    it('stops without waiting out the backoff when the task is aborted', async () => {
      const store = new FakeStore({
        daily: [total('user:default/alice'), total('user:default/bob')],
      });
      const controller = new AbortController();
      send.mockImplementationOnce(async () => {
        controller.abort();
        throw new Error('unavailable');
      });

      // A one-minute backoff would exceed the test timeout if the abort did
      // not end the wait.
      const result = await createSender(store, {
        retryDelaysMs: [60_000],
      }).run({ now: NOW, signal: controller.signal });

      expect(result).toEqual({ sent: 0, failed: 0, stoppedEarly: true });
      expect(send).toHaveBeenCalledTimes(1);
      expect(store.markSent).not.toHaveBeenCalled();
    });
  });
});
