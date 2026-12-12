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

import { AppThemeSelector } from '@backstage/core-app-api';
import { configApiRef } from '@backstage/core-plugin-api';
import {
  ApiBlueprint,
  appThemeApiRef,
  createExtensionInput,
} from '@backstage/frontend-plugin-api';
import { ThemeBlueprint } from '@backstage/plugin-app-react';

import { applyDefaultThemeMode } from './applyDefaultThemeMode';

/**
 * Overrides `api:app/app-theme` so `app.defaultThemeMode` is applied to
 * localStorage before `AppThemeSelector.createWithStorage` reads it.
 *
 * Upstream Backstage is left unchanged; this only seeds the same `theme`
 * key that Appearance / `useLoaderTheme()` already use.
 *
 * @public
 */
export const appThemeApiExtension = ApiBlueprint.makeWithOverrides({
  name: 'app-theme',
  inputs: {
    themes: createExtensionInput([ThemeBlueprint.dataRefs.theme], {
      replaces: [{ id: 'app', input: 'themes' }],
      internal: true,
    }),
  },
  factory(originalFactory, { inputs }) {
    const themes = inputs.themes.map(i => i.get(ThemeBlueprint.dataRefs.theme));

    return originalFactory(defineParams =>
      defineParams({
        api: appThemeApiRef,
        deps: { configApi: configApiRef },
        factory: ({ configApi }) => {
          applyDefaultThemeMode(
            configApi,
            themes.map(theme => theme.id),
          );
          return AppThemeSelector.createWithStorage(themes);
        },
      }),
    );
  },
});
