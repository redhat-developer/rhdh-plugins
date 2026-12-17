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

import type { ThemeConfig } from '../types';
import { customDarkTheme } from '../darkTheme';
import { customLightTheme } from '../lightTheme';
import { createComponents, type Components } from './createComponents';

interface TestCase {
  name: string;
  config: ThemeConfig;
  expected: Components;
}

const testCases: TestCase[] = [
  {
    name: 'No options defined',
    config: {},
    expected: expect.objectContaining({
      MuiButton: {
        defaultProps: {
          disableRipple: true,
        },
        styleOverrides: expect.any(Object),
      },
    }),
  },
  {
    name: 'No option parameters are defined',
    config: {
      options: {},
    },
    expected: expect.objectContaining({
      MuiButton: {
        defaultProps: {
          disableRipple: true,
        },
        styleOverrides: expect.any(Object),
      },
    }),
  },
  {
    name: 'Reenable ripple effect when rippleEffect=on',
    config: {
      options: {
        rippleEffect: 'on',
      },
    },
    expected: expect.objectContaining({
      MuiButton: {
        defaultProps: {
          disableRipple: false,
        },
        styleOverrides: expect.any(Object),
      },
    }),
  },
  {
    name: 'No components returned for components=backstage',
    config: {
      options: {
        components: 'backstage',
      },
    },
    expected: {},
  },
];

describe('createComponents', () => {
  testCases.forEach(testCase => {
    // eslint-disable-next-line jest/valid-title
    it(testCase.name, () => {
      const actual = createComponents(testCase.config);
      expect(actual).toEqual(testCase.expected);
    });
  });

  it('sets BackstageSidebarPage minHeight to fill the viewport', () => {
    const actual = createComponents({});
    expect(actual.BackstageSidebarPage?.styleOverrides?.root).toEqual(
      expect.objectContaining({
        minHeight: '100vh',
      }),
    );
  });

  it('lets BackstageSidebarItem labels fill remaining row width', () => {
    const actual = createComponents({});
    const item = actual.BackstageSidebarItem?.styleOverrides as
      | Record<string, Record<string, unknown>>
      | undefined;
    expect(item?.label).toEqual(
      expect.objectContaining({
        fontSize: 12,
        width: 'auto',
        flex: '1 1 0',
        minWidth: 0,
      }),
    );
    expect(item?.label?.['&[class*="MuiTypography-subtitle2"]']).toEqual(
      expect.objectContaining({
        fontSize: 12,
        fontWeight: 'normal',
      }),
    );
    expect(item?.secondaryAction).toEqual(
      expect.objectContaining({
        width: 'auto',
        minWidth: 0,
      }),
    );
  });

  it('paints BackstageSidebarPage with mainSectionBackgroundColor on all viewports', () => {
    const actual = createComponents({ palette: customDarkTheme() });
    expect(actual.BackstageSidebarPage?.styleOverrides?.root).toEqual(
      expect.objectContaining({
        backgroundColor: '#292929',
      }),
    );
  });

  it('uses a darker containedError fill in dark mode for WCAG AA white labels', () => {
    const dark = createComponents({ palette: customDarkTheme() });
    const light = createComponents({ palette: customLightTheme() });
    expect(dark.MuiButton?.styleOverrides).toEqual(
      expect.objectContaining({
        containedError: expect.objectContaining({
          backgroundColor: '#C62828',
          color: '#ffffff',
        }),
      }),
    );
    expect(light.MuiButton?.styleOverrides).not.toHaveProperty(
      'containedError',
    );
  });

  it('clips the SidebarPage scrollport so the scrollbar follows the rounded well', () => {
    const actual = createComponents({ palette: customDarkTheme() });
    const root = actual.BackstageSidebarPage?.styleOverrides?.root as
      | Record<string, unknown>
      | undefined;
    const desktop = root?.['@media (min-width: 600px)'] as
      | Record<string, unknown>
      | undefined;
    expect(desktop).toEqual(
      expect.objectContaining({
        boxSizing: 'border-box',
        overflowY: 'auto',
        width: 'calc(100% - 1.5rem) !important',
        marginTop: '1.5rem',
        marginRight: '1.5rem',
        marginBottom: '1.5rem',
        marginLeft: 0,
        height: 'calc(100vh - 2 * 1.5rem)',
        maxHeight: 'calc(100vh - 2 * 1.5rem)',
        overscrollBehavior: 'none',
        // Left border-box corners stay square (drawer spacer); content-edge
        // left curves come from sticky ::before masks.
        borderRadius: '0 1rem 1rem 0',
        clipPath: 'inset(0 round 0 1rem 1rem 0)',
      }),
    );
    expect(desktop?.['&::before']).toEqual(
      expect.objectContaining({
        position: 'sticky',
        top: 0,
        pointerEvents: 'none',
        zIndex: 101,
      }),
    );
    expect(
      desktop?.["& > [class*='MuiLinearProgress-root'], & > main"],
    ).toEqual(
      expect.objectContaining({
        backgroundColor: '#292929',
        borderRadius: 0,
        overflow: 'visible',
      }),
    );
    expect(desktop?.['& .fullscreen']).toEqual(
      expect.objectContaining({
        position: 'relative',
      }),
    );
    expect(
      desktop?.[
        '& .fullscreen > .MuiIconButton-root, & .fullscreen .MuiIconButton-root[class*="fullscreenButton"]'
      ],
    ).toEqual(
      expect.objectContaining({
        top: '0.5rem !important',
        right: '0.5rem !important',
      }),
    );
  });

  it('lets the TechDocs scrollport reach the viewport edge without a direct <main>', () => {
    const actual = createComponents({ palette: customDarkTheme() });
    const root = actual.BackstageSidebarPage?.styleOverrides?.root as
      | Record<string, unknown>
      | undefined;
    const desktop = root?.['@media (min-width: 600px)'] as
      | Record<string, unknown>
      | undefined;

    // The shadow host must be matched at any depth: NFS renders TechDocs under
    // a BUI container, not necessarily as a direct <main> child.
    expect(
      desktop?.["&:has([data-testid='techdocs-native-shadowroot'])"],
    ).toEqual(
      expect.objectContaining({
        width: '100% !important',
        marginRight: 0,
      }),
    );
    expect(desktop).not.toHaveProperty(
      "&:has(> main [data-testid='techdocs-native-shadowroot'])",
    );
  });

  it('keeps the page inset on the direct child that hosts TechDocs', () => {
    const actual = createComponents({ palette: customDarkTheme() });
    const root = actual.BackstageSidebarPage?.styleOverrides?.root as
      | Record<string, unknown>
      | undefined;
    const desktop = root?.['@media (min-width: 600px)'] as
      | Record<string, unknown>
      | undefined;

    // <main> in the classic DOM, a BUI container/wrapper in NFS. Only one
    // direct child can contain the shadow host, so the inset applies once.
    expect(
      desktop?.["& > *:has([data-testid='techdocs-native-shadowroot'])"],
    ).toEqual(
      expect.objectContaining({
        height: 'auto !important',
        maxHeight: 'none !important',
        marginRight: '1.5rem',
      }),
    );
  });

  it('does not require a PageMainContainer wrapper for the content well', () => {
    const actual = createComponents({ palette: customDarkTheme() });
    const root = actual.BackstageSidebarPage?.styleOverrides?.root as
      | Record<string, unknown>
      | undefined;
    const desktop = root?.['@media (min-width: 600px)'] as
      | Record<string, unknown>
      | undefined;
    expect(JSON.stringify(desktop)).not.toContain('RHDHPageMainContainer');
  });
  it('offsets BUI dialogs below the masthead so Inspect Entity stays visible', () => {
    const actual = createComponents({});
    const overrides = actual.MuiCssBaseline?.styleOverrides;
    expect(typeof overrides).toBe('function');
    expect(String(overrides)).toContain('bui-DialogOverlay');
    expect(String(overrides)).toContain('--rhdh-global-header-height');
  });

  it('caps BUI dialog max-height without forcing full viewport height', () => {
    const actual = createComponents({});
    const overrides = actual.MuiCssBaseline?.styleOverrides;
    expect(typeof overrides).toBe('function');
    // Source of the styleOverrides factory includes these declarations.
    expect(String(overrides)).toContain('maxHeight:');
    expect(String(overrides)).toContain(
      'maxHeight: `calc(100vh - ${dialogMastheadOffset} - 3rem) !important`',
    );
    expect(String(overrides)).not.toContain(
      'height: `calc(100vh - ${dialogMastheadOffset} - 3rem) !important`',
    );
  });

  it('publishes masthead height and hides sidebar logos when global-header is present', () => {
    const actual = createComponents({});
    const overrides = actual.MuiCssBaseline?.styleOverrides;
    expect(typeof overrides).toBe('function');
    // Source of the styleOverrides factory includes these selectors/tokens.
    expect(String(overrides)).toContain('#global-header');
    expect(String(overrides)).toContain('--rhdh-global-header-height');
    expect(String(overrides)).toContain('sidebar-company-logo');
    expect(String(overrides)).toContain('sidebar-home-logo');
  });

  it('drops SidebarPage top inset and subtracts header from height when global-header is present', () => {
    const actual = createComponents({ palette: customDarkTheme() });
    const root = actual.BackstageSidebarPage?.styleOverrides?.root as
      | Record<string, unknown>
      | undefined;
    const desktop = root?.['@media (min-width: 600px)'] as
      | Record<string, unknown>
      | undefined;
    const withHeader = desktop?.[':root:has(#global-header) &'] as
      | Record<string, unknown>
      | undefined;
    expect(withHeader).toEqual(
      expect.objectContaining({
        marginTop: '0 !important',
        height:
          'calc(100vh - var(--rhdh-global-header-height, 64px) - 1.5rem) !important',
        maxHeight:
          'calc(100vh - var(--rhdh-global-header-height, 64px) - 1.5rem) !important',
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: '1rem',
        clipPath: 'inset(0 round 0 0 1rem 0)',
      }),
    );
  });

  it('applies OFS contained primary fill and hover colors', () => {
    const actual = createComponents({ palette: customLightTheme() });
    const overrides = actual.MuiButton?.styleOverrides as Record<
      string,
      Record<string, unknown>
    >;
    expect(overrides?.containedPrimary).toEqual(
      expect.objectContaining({
        borderRadius: '99em',
        color: '#ffffff !important',
        backgroundColor: '#0066CC !important',
        padding: '6px 16px !important',
        '&:hover, &:focus-visible, &:active': expect.objectContaining({
          color: '#ffffff !important',
          backgroundColor: '#00478e !important',
        }),
      }),
    );
  });

  it('uses dark label on default dark primary fill (#92c5f9)', () => {
    const actual = createComponents({ palette: customDarkTheme() });
    const overrides = actual.MuiButton?.styleOverrides as Record<
      string,
      Record<string, unknown>
    >;
    expect(overrides?.containedPrimary).toEqual(
      expect.objectContaining({
        color: '#151515 !important',
        backgroundColor: '#92c5f9 !important',
        '&:hover, &:focus-visible, &:active': expect.objectContaining({
          color: '#151515 !important',
          backgroundColor: '#b9dafc !important',
        }),
      }),
    );
  });

  it('recomputes contrast when app-config overrides primary.main on dark', () => {
    // Deep-merge leaves contrastText #151515 from dark defaults; label must
    // still be white on saturated brand blues like #0093F0 (RHDHBUGS-4042).
    const actual = createComponents({
      palette: {
        ...customDarkTheme(),
        primary: {
          main: '#0093F0',
          dark: '#006FCC',
          contrastText: '#151515',
        },
      },
    });
    const overrides = actual.MuiButton?.styleOverrides as Record<
      string,
      Record<string, unknown>
    >;
    expect(overrides?.containedPrimary).toEqual(
      expect.objectContaining({
        color: '#ffffff !important',
        backgroundColor: '#0093F0 !important',
        '&:hover, &:focus-visible, &:active': expect.objectContaining({
          color: '#ffffff !important',
          backgroundColor: '#006FCC !important',
        }),
      }),
    );
  });

  it('forces CreateButton <a> contained look when ButtonBase resets win', () => {
    const actual = createComponents({ palette: customLightTheme() });
    const overrides = actual.MuiCssBaseline?.styleOverrides;
    expect(typeof overrides).toBe('function');
    // Factory closes over palette colors; source must force fill/padding so NFS
    // HeaderPage CreateButton is not left as a bare link (ButtonBase resets).
    const source = String(overrides);
    expect(source).toContain('a.MuiButton-containedPrimary');
    expect(source).toContain('primaryMain');
    expect(source).toContain('primaryDark');
    expect(source).toContain('primaryContrast');
    expect(source).toContain('6px 16px');
    expect(source).toContain('minHeight');
  });

  it('paints shell chrome (html/body/header) with pageInsetBackgroundColor', () => {
    const dark = createComponents({ palette: customDarkTheme() });
    const light = createComponents({ palette: customLightTheme() });
    const overrides = dark.MuiCssBaseline?.styleOverrides;
    expect(typeof overrides).toBe('function');
    // CssBaseline factory paints html/body/#root/#global-header from the
    // closed-over chrome token (pageInsetBackgroundColor).
    expect(String(overrides)).toContain('#global-header');
    expect(String(overrides)).toContain('shellBackground');
    expect(String(overrides)).toContain('--bui-redhat-theme-page-inset-bg');
    expect(dark.MuiAppBar?.styleOverrides?.root).toEqual(
      expect.objectContaining({
        backgroundColor: '#151515',
      }),
    );
    expect(light.MuiAppBar?.styleOverrides?.root).toEqual(
      expect.objectContaining({
        backgroundColor: '#f2f2f2',
      }),
    );
  });

  it('syncs customized pageInsetBackgroundColor onto BUI shell CSS vars', () => {
    const customized = createComponents({
      palette: {
        ...customDarkTheme(),
        rhdh: {
          ...customDarkTheme().rhdh!,
          general: {
            ...customDarkTheme().rhdh!.general!,
            pageInsetBackgroundColor: '#212830',
            appBarBackgroundColor: '#212830',
            sidebarBackgroundColor: '#212830',
          },
        },
      },
    });
    const overrides = customized.MuiCssBaseline?.styleOverrides;
    expect(typeof overrides).toBe('function');
    // Closed-over branding chrome must drive BUI page-inset vars (not the
    // hardcoded tokens.css defaults), so customized dark shells match
    // sidebar / global-header.
    expect(String(overrides)).toContain('#212830');
    expect(String(overrides)).toContain('--bui-redhat-theme-page-inset-bg');
    expect(String(overrides)).toContain('--bui-bg-app');
    expect(String(overrides)).toContain('!important');
  });

  it('offsets the fixed sidebar root below the full-width masthead', () => {
    const actual = createComponents({});
    const overrides = actual.MuiCssBaseline?.styleOverrides;
    expect(typeof overrides).toBe('function');
    expect(String(overrides)).toContain('[data-testid="sidebar-root"]');
    expect(String(overrides)).toContain(
      'calc(100vh - var(--rhdh-global-header-height, 64px))',
    );
    expect(actual.BackstageSidebar?.styleOverrides?.drawer).toEqual(
      expect.objectContaining({
        top: '0 !important',
        height: '100% !important',
        bottom: '0 !important',
      }),
    );
  });

  it('reserves a stable scrollbar gutter so sidebar items do not shift', () => {
    const actual = createComponents({});
    const overrides = actual.MuiCssBaseline?.styleOverrides;
    expect(typeof overrides).toBe('function');
    expect(String(overrides)).toContain('sidebar-menu-scroll');
    expect(String(overrides)).toContain('scrollbarGutter');
  });

  it('paints BUI content Containers with mainSectionBackgroundColor', () => {
    const actual = createComponents({ palette: customDarkTheme() });
    const root = actual.BackstageSidebarPage?.styleOverrides?.root as
      | Record<string, unknown>
      | undefined;
    const desktop = root?.['@media (min-width: 600px)'] as
      | Record<string, unknown>
      | undefined;
    expect(
      desktop?.["& > [class*='bui-Container']:not([class*='bui-Header'])"],
    ).toEqual(
      expect.objectContaining({
        backgroundColor: '#292929',
      }),
    );
  });

  it('paints BackstageContent article with mainSectionBackgroundColor', () => {
    const actual = createComponents({ palette: customDarkTheme() });
    const root = actual.BackstageSidebarPage?.styleOverrides?.root as
      | Record<string, unknown>
      | undefined;
    const desktop = root?.['@media (min-width: 600px)'] as
      | Record<string, unknown>
      | undefined;
    expect(
      desktop?.['& > article, & > [class*="BackstageContent-root"]'],
    ).toEqual(
      expect.objectContaining({
        backgroundColor: '#292929',
      }),
    );
  });

  it('wraps MuiToggleButtonGroup to prevent overflow', () => {
    const actual = createComponents({ palette: customDarkTheme() });
    expect(actual.MuiToggleButtonGroup?.styleOverrides?.root).toEqual(
      expect.objectContaining({
        flexWrap: 'wrap',
      }),
    );
  });
});
