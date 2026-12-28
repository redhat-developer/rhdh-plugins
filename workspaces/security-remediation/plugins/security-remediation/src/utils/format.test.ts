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

import { formatAge, formatTimestamp } from './format';

describe('formatTimestamp', () => {
  it('returns a dash for an empty value', () => {
    expect(formatTimestamp()).toBe('—');
    expect(formatTimestamp('')).toBe('—');
  });

  it('returns the original value when it cannot be parsed', () => {
    expect(formatTimestamp('not-a-date')).toBe('not-a-date');
  });

  it('formats a valid timestamp', () => {
    const formatted = formatTimestamp('2026-10-29T00:00:00Z');
    expect(formatted).not.toBe('2026-10-29T00:00:00Z');
    expect(formatted).not.toBe('—');
  });
});

describe('formatAge', () => {
  it('formats unknown, hours and days', () => {
    expect(formatAge(null)).toBe('unknown');
    expect(formatAge(0.5)).toBe('< 1 h');
    expect(formatAge(5)).toBe('5 h');
    expect(formatAge(72)).toBe('3 d');
  });
});
