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

import {
  customErrorNameFromOption,
  isCustomErrorOption,
  selectedErrorOptionId,
  withCustomErrorOption,
} from './errorOptions';

const httpOptions = [
  { id: '400', label: '400' },
  { id: '.*', label: 'Any error (.*)' },
];

describe('errorOptions', () => {
  it('appends the custom name without hiding Any error', () => {
    const options = withCustomErrorOption(httpOptions, 'Error on Action');

    expect(options.map(option => option.id)).toEqual([
      '400',
      '.*',
      'custom:Error on Action',
    ]);
    expect(options.find(option => option.id === '.*')?.label).toBe(
      'Any error (.*)',
    );
    expect(options.at(-1)?.label).toBe('Error on Action');
  });

  it('selects the custom option when a name is present', () => {
    expect(selectedErrorOptionId('.*', 'Error on Action')).toBe(
      'custom:Error on Action',
    );
    expect(selectedErrorOptionId('500', undefined)).toBe('500');
  });

  it('parses custom option ids', () => {
    expect(isCustomErrorOption('custom:Error on Action')).toBe(true);
    expect(customErrorNameFromOption('custom:Error on Action')).toBe(
      'Error on Action',
    );
    expect(isCustomErrorOption('503')).toBe(false);
  });
});
