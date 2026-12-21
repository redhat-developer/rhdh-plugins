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

import { useEffect } from 'react';
import { appThemeApiRef, useApi } from '@backstage/core-plugin-api';

export function usePatternFlyTheme() {
  const themes = useApi(appThemeApiRef);
  useEffect(() => {
    const root = document.documentElement;
    const darkClass = 'pf-v6-theme-dark';
    const startedDark = root.classList.contains(darkClass);
    const systemTheme = window.matchMedia?.('(prefers-color-scheme: dark)');
    const update = () => {
      const selected = themes
        .getInstalledThemes()
        .find(theme => theme.id === themes.getActiveThemeId());
      // PatternFly emits its dark theme tokens on :root.
      root.classList.toggle(
        darkClass,
        selected ? selected.variant === 'dark' : !!systemTheme?.matches,
      );
    };
    const subscription = themes.activeThemeId$().subscribe(update);
    systemTheme?.addEventListener('change', update);
    update();
    return () => {
      subscription.unsubscribe();
      systemTheme?.removeEventListener('change', update);
      root.classList.toggle(darkClass, startedDark);
    };
  }, [themes]);
}
