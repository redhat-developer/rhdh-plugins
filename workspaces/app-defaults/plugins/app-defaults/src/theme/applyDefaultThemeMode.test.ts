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

import { mockApis } from '@backstage/test-utils';

import {
  applyDefaultThemeMode,
  THEME_STORAGE_KEY,
} from './applyDefaultThemeMode';

const INSTALLED = ['light', 'dark', 'light-customized', 'dark-customized'];

describe('applyDefaultThemeMode', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('does nothing when the config key is unset', () => {
    applyDefaultThemeMode(mockApis.config({ data: {} }), INSTALLED);

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it('does nothing when the config value is auto', () => {
    applyDefaultThemeMode(
      mockApis.config({ data: { app: { defaultThemeMode: 'auto' } } }),
      INSTALLED,
    );

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it('seeds localStorage with light from app.defaultThemeMode', () => {
    applyDefaultThemeMode(
      mockApis.config({ data: { app: { defaultThemeMode: 'light' } } }),
      INSTALLED,
    );

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('seeds localStorage with dark from app.defaultThemeMode', () => {
    applyDefaultThemeMode(
      mockApis.config({ data: { app: { defaultThemeMode: 'dark' } } }),
      INSTALLED,
    );

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('seeds a customized installed theme id', () => {
    applyDefaultThemeMode(
      mockApis.config({
        data: { app: { defaultThemeMode: 'light-customized' } },
      }),
      INSTALLED,
    );

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe(
      'light-customized',
    );
  });

  it('does not overwrite an existing saved preference', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    applyDefaultThemeMode(
      mockApis.config({ data: { app: { defaultThemeMode: 'light' } } }),
      INSTALLED,
    );

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('leaves localStorage unset for an unknown theme id', () => {
    applyDefaultThemeMode(
      mockApis.config({ data: { app: { defaultThemeMode: 'sepia' } } }),
      INSTALLED,
    );

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it('leaves localStorage unset when reading the config value throws', () => {
    const configApi = mockApis.config({ data: {} });
    jest.spyOn(configApi, 'getOptionalString').mockImplementation(() => {
      throw new Error('Invalid type in config for key app.defaultThemeMode');
    });

    expect(() => applyDefaultThemeMode(configApi, INSTALLED)).not.toThrow();
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });
});
