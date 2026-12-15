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

import { Settings } from 'luxon';
import {
  buildSummaryScope,
  buildTimeSavedNotification,
  describeSummaryPeriod,
  TIME_SAVED_TOPICS,
} from './buildTimeSavedNotification';

const DAY = {
  start: '2026-12-08T00:00:00.000Z',
  end: '2026-12-09T00:00:00.000Z',
};
const WEEK = {
  start: '2026-11-30T00:00:00.000Z',
  end: '2026-12-07T00:00:00.000Z',
};
const MONTH = {
  start: '2026-11-01T00:00:00.000Z',
  end: '2026-12-01T00:00:00.000Z',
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
        'You completed 12 self-service actions from 30 November to 6 December 2026, saving an estimated 3 hours 20 minutes of time.',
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
    ['daily', DAY, 'Your daily time-saved summary', 'on 8 December 2026'],
    [
      'weekly',
      WEEK,
      'Your weekly time-saved summary',
      'from 30 November to 6 December 2026',
    ],
    ['monthly', MONTH, 'Your monthly time-saved summary', 'in November 2026'],
  ] as const)(
    'uses the %s title, dates, and topic',
    (frequency, period, title, dates) => {
      const payload = buildTimeSavedNotification({
        frequency,
        period,
        runs: 2,
        minutes: 30,
      });

      expect(payload?.title).toBe(title);
      expect(payload?.description).toBe(
        `You completed 2 self-service actions ${dates}, saving an estimated 30 minutes of time.`,
      );
      expect(payload?.topic).toBe(TIME_SAVED_TOPICS[frequency]);
    },
  );

  it('uses the singular for one run', () => {
    expect(
      buildTimeSavedNotification({
        frequency: 'daily',
        period: DAY,
        runs: 1,
        minutes: 15,
      })?.description,
    ).toBe(
      'You completed 1 self-service action on 8 December 2026, saving an estimated 15 minutes of time.',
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

describe('describeSummaryPeriod', () => {
  it.each([
    [DAY, 'on 8 December 2026'],
    [
      { start: '2027-01-01T00:00:00.000Z', end: '2027-01-02T00:00:00.000Z' },
      'on 1 January 2027',
    ],
  ])('describes the day %o', (period, expected) => {
    expect(describeSummaryPeriod('daily', period)).toBe(expected);
  });

  it.each([
    [WEEK, 'from 30 November to 6 December 2026'],
    [
      { start: '2026-12-07T00:00:00.000Z', end: '2026-12-14T00:00:00.000Z' },
      'from 7 December to 13 December 2026',
    ],
    // A week across New Year names both years.
    [
      { start: '2026-12-28T00:00:00.000Z', end: '2027-01-04T00:00:00.000Z' },
      'from 28 December 2026 to 3 January 2027',
    ],
  ])('describes the week %o by its first and last day', (period, expected) => {
    expect(describeSummaryPeriod('weekly', period)).toBe(expected);
  });

  it.each([
    [MONTH, 'in November 2026'],
    [
      { start: '2026-12-01T00:00:00.000Z', end: '2027-01-01T00:00:00.000Z' },
      'in December 2026',
    ],
  ])('describes the month %o', (period, expected) => {
    expect(describeSummaryPeriod('monthly', period)).toBe(expected);
  });

  describe('on a backend with another default locale and time zone', () => {
    const { defaultLocale, defaultZone } = Settings;

    beforeEach(() => {
      Settings.defaultLocale = 'de-DE';
      Settings.defaultZone = 'America/New_York';
    });

    afterEach(() => {
      Settings.defaultLocale = defaultLocale;
      Settings.defaultZone = defaultZone;
    });

    it('still uses English month names and UTC dates', () => {
      expect(describeSummaryPeriod('daily', DAY)).toBe('on 8 December 2026');
      expect(describeSummaryPeriod('monthly', MONTH)).toBe('in November 2026');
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
