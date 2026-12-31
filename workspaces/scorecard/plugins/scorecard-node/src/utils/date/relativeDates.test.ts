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

import { DateHelper } from './relativeDates';

describe('DateHelper', () => {
  const now = new DateHelper('2024-06-15T12:34:56.789Z');

  it('should return an ISO date without the time portion', () => {
    expect(now.toISOStringWithoutTime()).toBe('2024-06-15');
  });

  it('should return a DateHelper N days earlier', () => {
    const sevenDaysAgo = now.getNthDaysAgo(7);

    expect(sevenDaysAgo).toBeInstanceOf(DateHelper);
    expect(sevenDaysAgo.toISOString()).toBe('2024-06-08T12:34:56.789Z');
    expect(sevenDaysAgo.toISOStringWithoutTime()).toBe('2024-06-08');
  });
});
