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

import { toStringData } from './toStringData';

describe('toStringData', () => {
  it('preserves strings and converts valid scalar values', () => {
    expect(
      toStringData({
        STRING: ' value with spaces ',
        EMPTY: '',
        LARGE_INTEGER_STRING: '9007199254740993',
        MAX_TOKENS: 32000,
        ZERO: 0,
        TEMPERATURE: 0.5,
        STREAMING: false,
        ENABLED: true,
        MAX_SAFE_INTEGER: Number.MAX_SAFE_INTEGER,
        MIN_SAFE_INTEGER: Number.MIN_SAFE_INTEGER,
      }),
    ).toEqual({
      STRING: ' value with spaces ',
      EMPTY: '',
      LARGE_INTEGER_STRING: '9007199254740993',
      MAX_TOKENS: '32000',
      ZERO: '0',
      TEMPERATURE: '0.5',
      STREAMING: 'false',
      ENABLED: 'true',
      MAX_SAFE_INTEGER: '9007199254740991',
      MIN_SAFE_INTEGER: '-9007199254740991',
    });
  });

  it('omits null and undefined values', () => {
    expect(toStringData({ UNUSED: null, UNSET: undefined })).toEqual({});
  });

  it.each([NaN, Infinity, -Infinity])(
    'rejects a non-finite number: %s',
    value => {
      expect(() => toStringData({ TEMPERATURE: value })).toThrow(
        'Secret value "TEMPERATURE" must be a finite number',
      );
    },
  );

  it.each([Number.MAX_SAFE_INTEGER + 1, Number.MIN_SAFE_INTEGER - 1])(
    'rejects an unsafe integer: %s',
    value => {
      expect(() => toStringData({ MAX_TOKENS: value })).toThrow(
        'Secret value "MAX_TOKENS" is an integer outside the safe range. Quote it in app-config so the digits are preserved.',
      );
    },
  );

  it.each([{ value: { model: 'x' } }, { value: ['a', 'b'] }])(
    'rejects a non-scalar value: $value',
    ({ value }) => {
      expect(() => toStringData({ NESTED: value })).toThrow(
        'Secret value "NESTED" must be a string, number, or boolean',
      );
    },
  );
});
