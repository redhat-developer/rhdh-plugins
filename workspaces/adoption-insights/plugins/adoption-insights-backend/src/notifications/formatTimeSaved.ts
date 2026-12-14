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

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

const pluralize = (count: number, unit: string): string =>
  `${count} ${unit}${count === 1 ? '' : 's'}`;

/**
 * Formats a total estimated time saved, in minutes, as English days, hours,
 * and minutes, for example `1 day 2 hours` or `45 minutes`.
 *
 * Returns `undefined` when the total rounds to less than one minute, so no
 * zero-minute summary can be produced.
 */
export function formatEstimatedTimeSaved(minutes: number): string | undefined {
  if (!Number.isFinite(minutes)) {
    return undefined;
  }

  const rounded = Math.round(minutes);
  if (rounded < 1) {
    return undefined;
  }

  const days = Math.floor(rounded / MINUTES_PER_DAY);
  const hours = Math.floor((rounded % MINUTES_PER_DAY) / MINUTES_PER_HOUR);
  const remainingMinutes = rounded % MINUTES_PER_HOUR;

  const parts: string[] = [];
  if (days > 0) {
    parts.push(pluralize(days, 'day'));
  }
  if (hours > 0) {
    parts.push(pluralize(hours, 'hour'));
  }
  if (remainingMinutes > 0) {
    parts.push(pluralize(remainingMinutes, 'minute'));
  }
  return parts.join(' ');
}
