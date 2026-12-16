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

import { MIN_SUMMARY_MINUTES } from '../types/notification';
import { formatEstimatedTimeSaved } from './formatTimeSaved';

describe('formatEstimatedTimeSaved', () => {
  it('starts at the same threshold the store filters on', () => {
    expect(formatEstimatedTimeSaved(MIN_SUMMARY_MINUTES)).toBe('1 minute');
    expect(
      formatEstimatedTimeSaved(MIN_SUMMARY_MINUTES - 0.01),
    ).toBeUndefined();
  });

  it.each([0, 0.4, -5, Number.NaN, Number.POSITIVE_INFINITY])(
    'returns undefined for %s',
    minutes => {
      expect(formatEstimatedTimeSaved(minutes)).toBeUndefined();
    },
  );

  it.each([
    [0.5, '1 minute'],
    [1, '1 minute'],
    [2, '2 minutes'],
    [45, '45 minutes'],
    [59.6, '1 hour'],
    [60, '1 hour'],
    [61, '1 hour 1 minute'],
    [121, '2 hours 1 minute'],
    [200, '3 hours 20 minutes'],
    [1440, '1 day'],
    [1441, '1 day 1 minute'],
    [1500, '1 day 1 hour'],
    [2880, '2 days'],
    [3180, '2 days 5 hours'],
    [3062, '2 days 3 hours 2 minutes'],
  ])('formats %s minutes as "%s"', (minutes, expected) => {
    expect(formatEstimatedTimeSaved(minutes)).toBe(expected);
  });
});
