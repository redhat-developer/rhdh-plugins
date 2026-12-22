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

import { isTimestampInWindow } from './isTimestampInWindow';

describe('isTimestampInWindow', () => {
  const since = new Date('2024-06-08T12:00:00.000Z');

  it('returns true when timestamp is on or after since', () => {
    expect(isTimestampInWindow('2024-06-08T12:00:00.000Z', since)).toBe(true);
    expect(isTimestampInWindow('2024-06-10T00:00:00.000Z', since)).toBe(true);
  });

  it('returns false when timestamp is before since', () => {
    expect(isTimestampInWindow('2024-06-08T11:59:59.000Z', since)).toBe(false);
  });

  it('returns false for null or undefined', () => {
    expect(isTimestampInWindow(null, since)).toBe(false);
    expect(isTimestampInWindow(undefined, since)).toBe(false);
  });
});
