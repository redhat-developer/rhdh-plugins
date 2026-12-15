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

/**
 * Default sun icon used by the light AppTheme entry.
 *
 * @public
 */
export { default as LightIcon } from '@mui/icons-material/WbSunnyRounded';
/**
 * Default moon icon used by the dark AppTheme entry.
 *
 * @public
 */
export { default as DarkIcon } from '@mui/icons-material/Brightness2Rounded';

import { injectRedHatFontFaces } from './fonts';

// Side-effect: inject Red Hat @font-face rules with webpack-resolved woff2 URLs.
injectRedHatFontFaces();

export * from './hooks';
export * from './themes';
export { LogoFull, LogoIcon } from './components';
export type {
  BackstageThemePalette,
  RHDHThemePalette,
  ThemeConfigPalette,
  ThemeConfigPageTheme,
  ThemeConfigOptions,
  ThemeConfig,
  BUITokens,
  Branding,
  Config,
} from './types';
