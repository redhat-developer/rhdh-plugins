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

import { type UnifiedThemeOptions } from '@backstage/theme';

/**
 * Palette options from Backstage `UnifiedThemeOptions`.
 *
 * @public
 */
export type BackstageThemePalette = UnifiedThemeOptions['palette'];

/**
 * RHDH-specific palette tokens layered on top of the Backstage palette.
 *
 * @public
 */
export interface RHDHThemePalette {
  /** Shared layout and chrome colors used across RHDH surfaces. */
  general: {
    pageInset: string;
    pageInsetBackgroundColor: string;

    disabled: string;
    disabledBackground: string;

    paperBackgroundImage: string;
    paperBorderColor: string;

    popoverBoxShadow: string;

    cardBackgroundColor: string;
    cardBorderColor: string;

    mainSectionBackgroundColor: string;
    formControlBackgroundColor: string;

    sidebarBackgroundColor: string;
    sidebarDividerColor: string;
    sidebarItemSelectedBackgroundColor: string;

    tableTitleColor: string;
    tableSubtitleColor: string;
    tableColumnTitleColor: string;
    tableRowHover: string;
    tableBorderColor: string;
    tableBackgroundColor: string;
    tabsLinkHoverBackgroundColor: string;

    contrastText: string;

    appBarBackgroundScheme: 'light' | 'dark';

    appBarBackgroundColor: string;
    appBarForegroundColor: string;
    appBarBackgroundImage: string;

    starredItemsColor: string;
  };

  /** Primary brand color tokens. */
  primary: {
    main: string;
    focusVisibleBorder: string;
  };

  /** Secondary brand color tokens. */
  secondary: {
    main: string;
    focusVisibleBorder: string;
  };

  /** Optional card header styling tokens. */
  cards?: {
    headerTextColor: string;
    headerBackgroundColor: string;
    headerBackgroundImage: string;
  };
}

/**
 * Theme palette combining Backstage palette options with optional RHDH tokens.
 *
 * @public
 */
export type ThemeConfigPalette = BackstageThemePalette & {
  rhdh?: RHDHThemePalette;
};

/**
 * Page theme colors and shapes aligned with Backstage `PageTheme`.
 *
 * @public
 */
export interface ThemeConfigPageTheme {
  /** Page background color or gradient stops. */
  backgroundColor?: string | string[];
  /** Accent colors used by the page theme. */
  colors?: string | string[];
  /** Optional CSS shape / clip-path value. */
  shape?: string;
  /** Optional background image URL or CSS value. */
  backgroundImage?: string;
  /** Foreground / text color for the page header area. */
  fontColor?: string;
}

/**
 * Component-level style variant switches for the RHDH theme.
 *
 * @public
 */
export interface ThemeConfigOptions {
  /** Overall component style pack. */
  components?: 'rhdh' | 'backstage' | 'mui';

  /** Material UI ripple effect. */
  rippleEffect?: 'on' | 'off';

  /** Paper surface styling. */
  paper?: 'patternfly' | 'mui';

  /** Button styling. */
  buttons?: 'patternfly' | 'mui';

  /** Text field / input styling. */
  inputs?: 'patternfly' | 'mui';

  /** Checkbox styling. */
  checkbox?: 'patternfly' | 'mui';

  /** Accordion styling. */
  accordions?: 'patternfly' | 'mui';

  /** Sidebar styling. */
  sidebars?: 'patternfly' | 'mui';

  /** Page chrome styling. */
  pages?: 'patternfly' | 'mui';

  /** Header styling. */
  headers?: 'patternfly' | 'mui';

  /** Toolbar styling. */
  toolbars?: 'patternfly' | 'mui';

  /** Dialog styling. */
  dialogs?: 'patternfly' | 'mui';

  /** Card styling. */
  cards?: 'patternfly' | 'mui';

  /** Table styling. */
  tables?: 'patternfly' | 'mui';

  /** Tabs styling. */
  tabs?: 'patternfly' | 'mui';

  /** App bar styling. */
  appBar?: 'patternfly' | 'mui';

  /** Breadcrumb styling. */
  breadcrumbs?: 'patternfly' | 'mui';
}

/**
 * App-config theme customization for a named theme (for example `light` / `dark`).
 *
 * @public
 */
export interface ThemeConfig {
  /** Optional key to load different defaults. Fallbacks to the latest `rhdh` theme if not defined. */
  variant?: 'rhdh' | 'backstage';

  /** Light or dark theme. Automatically selects `dark` if the theme name contains the keyword "dark". */
  mode?: 'light' | 'dark';

  /** Palette overrides for this theme. */
  palette?: ThemeConfigPalette;

  /** CSS font-family stack. */
  fontFamily?: UnifiedThemeOptions['fontFamily'];

  /** Root HTML font size in pixels. */
  htmlFontSize?: UnifiedThemeOptions['htmlFontSize'];

  /** Typography scale overrides. */
  typography?: UnifiedThemeOptions['typography'];

  /** Default page theme key when a page does not specify one. */
  defaultPageTheme?: string;

  /** Named page themes keyed by page theme id. */
  pageTheme?: Record<string, ThemeConfigPageTheme>;

  /** Component style variant switches. */
  options?: ThemeConfigOptions;

  /** Backstage UI (BUI) token overrides. */
  bui?: {
    tokens?: BUITokens;
  };
}

/**
 * Structured BUI token overrides configurable via app-config.
 * Maps to BUI's CSS custom properties (--bui-*).
 *
 * @public
 */
export interface BUITokens {
  /** Primary accent color. */
  primary?: string;
  /** Warning color. */
  warning?: string;
  /** Error color. */
  error?: string;
  /** Success color. */
  success?: string;
  /** Informational color. */
  info?: string;
  /** Default font family. */
  fontFamily?: string;
  /** Monospace font family. */
  fontFamilyMonospace?: string;
  /** Default border color. */
  borderColor?: string;
  /** Default background color. */
  backgroundColor?: string;
  /** Primary foreground / text color. */
  foregroundPrimary?: string;
  /** Secondary foreground / text color. */
  foregroundSecondary?: string;
  /** Disabled foreground / text color. */
  foregroundDisabled?: string;
  /** Focus ring color. */
  focusRing?: string;
  /** Elevation / shadow token. */
  shadow?: string;
}

/**
 * Branding block from `app.branding` in app-config.
 *
 * @public
 */
export interface Branding {
  /** Per-theme customization keyed by theme id. */
  theme?: {
    [key: string]: ThemeConfig;
  };
  /** Raw CSS injected into the document (use with care). */
  customCSS?: string;
}

/**
 * Subset of app-config used by the theme package.
 *
 * @public
 */
export interface Config {
  /** Application configuration root. */
  app: {
    branding?: Branding;
  };
}
