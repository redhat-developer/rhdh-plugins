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

import { ConfigApi } from '@backstage/core-plugin-api';

/**
 * localStorage key used by Backstage `AppThemeSelector` (`STORAGE_KEY` in
 * `@backstage/core-app-api`) and by RHDH `useLoaderTheme()`.
 */
export const THEME_STORAGE_KEY = 'theme';

const DEFAULT_THEME_MODE_CONFIG_KEY = 'app.defaultThemeMode';

/**
 * Seeds the Backstage theme localStorage key from app-config when the user
 * has no saved preference.
 *
 * Precedence: saved localStorage value > `app.defaultThemeMode` > auto
 * (OS preference / unset theme id). Never overwrites an existing saved
 * preference. `auto`, empty, unset, or unknown theme ids leave localStorage
 * untouched so Backstage keeps its auto fallback.
 *
 * Must run before `AppThemeSelector.createWithStorage` reads localStorage.
 */
export function applyDefaultThemeMode(
  configApi: ConfigApi,
  installedThemeIds: readonly string[],
): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }

  if (window.localStorage.getItem(THEME_STORAGE_KEY) !== null) {
    return;
  }

  let configured: string | undefined;
  try {
    configured = configApi.getOptionalString(DEFAULT_THEME_MODE_CONFIG_KEY);
  } catch {
    // Invalid config type → leave unset; AppThemeSelector falls back to auto.
    return;
  }

  if (configured === undefined) {
    return;
  }

  const themeId = configured.trim();
  if (!themeId || themeId.toLowerCase() === 'auto') {
    return;
  }

  if (!installedThemeIds.includes(themeId)) {
    return;
  }

  window.localStorage.setItem(THEME_STORAGE_KEY, themeId);
}
