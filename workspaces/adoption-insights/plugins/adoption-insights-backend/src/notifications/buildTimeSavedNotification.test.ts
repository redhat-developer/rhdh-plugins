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
  buildSummaryScope,
  buildTimeSavedNotification,
  TIME_SAVED_TOPICS,
} from './buildTimeSavedNotification';

const WEEK = {
  start: '2026-11-30T00:00:00.000Z',
  end: '2026-12-07T00:00:00.000Z',
};

describe('buildTimeSavedNotification', () => {
  it('builds the weekly summary', () => {
    expect(
      buildTimeSavedNotification({
        frequency: 'weekly',
        period: WEEK,
        runs: 12,
        minutes: 200.4,
      }),
    ).toEqual({
      title: 'Your weekly time-saved summary',
      description:
        'You completed 12 self-service actions last week, saving an estimated 3 hours 20 minutes of time.',
      severity: 'low',
      topic: 'weekly-time-saved-summary',
      scope: 'adoption-insights:time-saved:weekly:2026-11-30',
      metadata: {
        frequency: 'weekly',
        periodStart: WEEK.start,
        periodEnd: WEEK.end,
        runs: 12,
        minutes: 200,
      },
    });
  });

  it.each([
    ['daily', 'Your daily time-saved summary', 'yesterday'],
    ['weekly', 'Your weekly time-saved summary', 'last week'],
    ['monthly', 'Your monthly time-saved summary', 'last month'],
  ] as const)('uses the %s wording and topic', (frequency, title, period) => {
    const payload = buildTimeSavedNotification({
      frequency,
      period: WEEK,
      runs: 2,
      minutes: 30,
    });

    expect(payload?.title).toBe(title);
    expect(payload?.description).toBe(
      `You completed 2 self-service actions ${period}, saving an estimated 30 minutes of time.`,
    );
    expect(payload?.topic).toBe(TIME_SAVED_TOPICS[frequency]);
  });

  it('uses the singular for one run', () => {
    expect(
      buildTimeSavedNotification({
        frequency: 'daily',
        period: WEEK,
        runs: 1,
        minutes: 15,
      })?.description,
    ).toBe(
      'You completed 1 self-service action yesterday, saving an estimated 15 minutes of time.',
    );
  });

  it.each([0, 0.4])('returns undefined for %s minutes', minutes => {
    expect(
      buildTimeSavedNotification({
        frequency: 'daily',
        period: WEEK,
        runs: 3,
        minutes,
      }),
    ).toBeUndefined();
  });

  it('has one distinct topic per frequency', () => {
    expect(TIME_SAVED_TOPICS).toEqual({
      daily: 'daily-time-saved-summary',
      weekly: 'weekly-time-saved-summary',
      monthly: 'monthly-time-saved-summary',
    });
  });
});

describe('buildSummaryScope', () => {
  it('is stable for the same frequency and period', () => {
    expect(buildSummaryScope('weekly', WEEK)).toBe(
      buildSummaryScope('weekly', { ...WEEK }),
    );
  });

  it('differs across frequencies and periods', () => {
    const nextWeek = {
      start: '2026-12-07T00:00:00.000Z',
      end: '2026-12-14T00:00:00.000Z',
    };

    expect(buildSummaryScope('weekly', WEEK)).not.toBe(
      buildSummaryScope('weekly', nextWeek),
    );
    expect(buildSummaryScope('weekly', WEEK)).not.toBe(
      buildSummaryScope('daily', WEEK),
    );
  });
});
