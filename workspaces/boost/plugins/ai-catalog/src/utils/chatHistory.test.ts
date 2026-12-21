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

import { getHistoryDate } from './chatHistory';

it('reads ISO timestamps and Unix seconds without inventing missing dates', () => {
  const date = new Date('2026-07-04T18:30:00Z');
  expect(getHistoryDate(date.toISOString())).toEqual(date);
  expect(getHistoryDate(String(date.getTime() / 1000))).toEqual(date);
  expect(getHistoryDate('  ')).toBeUndefined();
  expect(getHistoryDate('invalid')).toBeUndefined();
});
