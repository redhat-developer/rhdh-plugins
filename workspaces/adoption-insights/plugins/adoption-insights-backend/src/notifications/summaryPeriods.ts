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

import { DateTime } from 'luxon';
import { SummaryPeriod, TimeSavedFrequency } from '../types/notification';

const toIso = (dateTime: DateTime): string => dateTime.toJSDate().toISOString();

/**
 * Returns the latest calendar period for `frequency` that has fully ended by
 * `now`, in UTC: the previous day, the previous Monday-to-Sunday week, or the
 * previous calendar month.
 *
 * Every run until the next period ends gets the same period, so a retry on a
 * later run targets the same notification scope.
 */
export function getSummaryPeriod(
  frequency: TimeSavedFrequency,
  now: Date,
): SummaryPeriod {
  const utcNow = DateTime.fromJSDate(now, { zone: 'utc' });

  let end: DateTime;
  let start: DateTime;
  switch (frequency) {
    case 'daily':
      end = utcNow.startOf('day');
      start = end.minus({ days: 1 });
      break;
    case 'weekly':
      // Luxon weeks are ISO weeks, which start on Monday.
      end = utcNow.startOf('week');
      start = end.minus({ weeks: 1 });
      break;
    case 'monthly':
      end = utcNow.startOf('month');
      start = end.minus({ months: 1 });
      break;
    default:
      throw new Error(`Unknown time-saved frequency: ${frequency}`);
  }

  return { start: toIso(start), end: toIso(end) };
}
