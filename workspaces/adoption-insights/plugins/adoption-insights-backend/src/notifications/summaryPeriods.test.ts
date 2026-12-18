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

import { getSummaryPeriod } from './summaryPeriods';

const at = (iso: string) => new Date(iso);

describe('getSummaryPeriod', () => {
  describe('daily', () => {
    it.each([
      [
        '2026-12-09T13:45:00.000Z',
        '2026-12-08T00:00:00.000Z',
        '2026-12-09T00:00:00.000Z',
      ],
      [
        '2026-12-09T00:00:00.000Z',
        '2026-12-08T00:00:00.000Z',
        '2026-12-09T00:00:00.000Z',
      ],
      [
        '2026-12-08T23:59:59.999Z',
        '2026-12-07T00:00:00.000Z',
        '2026-12-08T00:00:00.000Z',
      ],
      [
        '2027-01-01T05:00:00.000Z',
        '2026-12-31T00:00:00.000Z',
        '2027-01-01T00:00:00.000Z',
      ],
    ])('at %s covers %s to %s', (now, start, end) => {
      expect(getSummaryPeriod('daily', at(now))).toEqual({ start, end });
    });
  });

  describe('weekly', () => {
    it.each([
      // Monday shortly after midnight: the week that just ended.
      [
        '2026-12-07T00:30:00.000Z',
        '2026-11-30T00:00:00.000Z',
        '2026-12-07T00:00:00.000Z',
      ],
      // Wednesday: still the previous Monday-to-Sunday week.
      [
        '2026-12-09T10:00:00.000Z',
        '2026-11-30T00:00:00.000Z',
        '2026-12-07T00:00:00.000Z',
      ],
      // Sunday: the week before, because the current week has not ended.
      [
        '2026-12-13T23:00:00.000Z',
        '2026-11-30T00:00:00.000Z',
        '2026-12-07T00:00:00.000Z',
      ],
      // A week that spans the turn of the year.
      [
        '2027-01-04T01:00:00.000Z',
        '2026-12-28T00:00:00.000Z',
        '2027-01-04T00:00:00.000Z',
      ],
    ])('at %s covers %s to %s', (now, start, end) => {
      expect(getSummaryPeriod('weekly', at(now))).toEqual({ start, end });
    });
  });

  describe('monthly', () => {
    it.each([
      [
        '2027-01-01T01:00:00.000Z',
        '2026-12-01T00:00:00.000Z',
        '2027-01-01T00:00:00.000Z',
      ],
      [
        '2028-03-01T01:00:00.000Z',
        '2028-02-01T00:00:00.000Z',
        '2028-03-01T00:00:00.000Z',
      ],
      [
        '2026-12-15T12:00:00.000Z',
        '2026-11-01T00:00:00.000Z',
        '2026-12-01T00:00:00.000Z',
      ],
      [
        '2026-12-31T23:59:59.999Z',
        '2026-11-01T00:00:00.000Z',
        '2026-12-01T00:00:00.000Z',
      ],
    ])('at %s covers %s to %s', (now, start, end) => {
      expect(getSummaryPeriod('monthly', at(now))).toEqual({ start, end });
    });
  });

  it('uses UTC regardless of the offset of the input', () => {
    // 2026-12-09T01:30 at UTC+05:00 is 2026-12-08T20:30Z.
    expect(
      getSummaryPeriod('daily', new Date('2026-12-09T01:30:00+05:00')),
    ).toEqual({
      start: '2026-12-07T00:00:00.000Z',
      end: '2026-12-08T00:00:00.000Z',
    });
  });
});
