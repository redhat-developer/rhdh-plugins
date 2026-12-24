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

/** Frequencies of the time-saved summary, one notification topic each. */
export const TIME_SAVED_FREQUENCIES = ['daily', 'weekly', 'monthly'] as const;

export type TimeSavedFrequency = (typeof TIME_SAVED_FREQUENCIES)[number];

/**
 * Smallest total, in minutes, that rounds to one minute. A smaller total would
 * read "0 minutes", so no summary is sent for it. The store leaves those users
 * out in SQL, and the formatter checks the same threshold.
 */
export const MIN_SUMMARY_MINUTES = 0.5;

/**
 * A finished summary period, `[start, end)`, as ISO 8601 UTC strings in the
 * `Date#toISOString()` format, the same format as stored event timestamps.
 */
export type SummaryPeriod = {
  start: string;
  end: string;
};

/** One user's Scaffolder create totals for a summary period. */
export type UserTimeSavedTotal = {
  userRef: string;
  runs: number;
  minutes: number;
};
