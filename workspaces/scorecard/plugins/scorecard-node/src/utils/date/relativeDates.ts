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

/**
 * Date helper for rolling metric windows with calendar-day formatting.
 * @public
 */
export class DateHelper extends Date {
  private readonly millisecondsPerDay = 24 * 60 * 60 * 1000;

  /**
   * Returns the ISO date portion (`YYYY-MM-DD`) without the time.
   * @public
   */
  toISOStringWithoutTime() {
    return this.toISOString().split('T')[0];
  }

  /**
   * Returns a new DateHelper that is the given number of days before this date.
   * @public
   */
  getNthDaysAgo(days: number) {
    const daysToMilliseconds = days * this.millisecondsPerDay;
    return new DateHelper(this.getTime() - daysToMilliseconds);
  }
}
