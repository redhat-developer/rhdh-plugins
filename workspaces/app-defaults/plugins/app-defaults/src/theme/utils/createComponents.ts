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
  type UnifiedThemeOptions,
  defaultComponentThemes as backstageComponents,
} from '@backstage/theme';
import { type CSSObject } from '@mui/material/styles';

import { ThemeConfig, ThemeConfigOptions, RHDHThemePalette } from '../types';
import { redHatFontFaces, redHatFonts } from '../fonts';
import { contrastTextForBackground } from './contrastTextForBackground';
import { resolveNavigationSidebarColors } from './navigationSidebarColors';

export type Component = {
  defaultProps?: unknown;
  styleOverrides?: unknown;
  variants?: unknown;
};

export type Components = UnifiedThemeOptions['components'] & {
  BackstageHeaderTabs?: Component;
  BackstageSidebar?: Component;
  BackstageSidebarItem?: Component;
  BackstageSidebarSubmenuItem?: Component;
  BackstagePage?: Component;
  BackstageContent?: Component;
  BackstageContentHeader?: Component;
  BackstageHeader?: Component;
  BackstageItemCardHeader?: Component;
  BackstageTableToolbar?: Component;
  CatalogReactUserListPicker?: Component;
  PrivateTabIndicator?: Component;
  RHDHPageWithoutFixHeight?: Component;
};

export const createComponents = (themeConfig: ThemeConfig): Components => {
  // Short hands to ensure that the code doesn't break if one of the properties is not defined.

  const options = themeConfig.options ?? ({} as ThemeConfigOptions);
  const disableRipple = options?.rippleEffect !== 'on'; // by default ripple effect is disabled

  const palette = themeConfig.palette ?? {};

  const general = palette.rhdh?.general || ({} as RHDHThemePalette['general']);
  const rhdhPrimary =
    palette.rhdh?.primary || ({} as RHDHThemePalette['primary']);
  const rhdhSecondary =
    palette.rhdh?.secondary || ({} as RHDHThemePalette['secondary']);
  const isDarkMode =
    palette.mode === 'dark' || (palette as { type?: string }).type === 'dark';

  // MUI primary palette (OFS CreateButton fill / hover / label).
  const primaryPalette = palette.primary as
    | { main?: string; dark?: string; contrastText?: string }
    | undefined;
  const primaryMain = primaryPalette?.main ?? rhdhPrimary.main ?? '#0066CC';
  const primaryDark = primaryPalette?.dark ?? '#00478e';
  // Derive label color from the fill — do not trust merged contrastText alone.
  const primaryContrast = contrastTextForBackground(primaryMain);
  const primaryDarkContrast = contrastTextForBackground(primaryDark);

  // PatternFly shell chrome (page inset + masthead + sidebar). Prefer
  // pageInsetBackgroundColor, then app-bar / sidebar tokens from app-config.
  const chromeBackgroundColor =
    general.pageInsetBackgroundColor ??
    general.appBarBackgroundColor ??
    general.sidebarBackgroundColor;
  const appBarBackgroundColor =
    general.appBarBackgroundColor ?? chromeBackgroundColor;
  const pageInset = general.pageInset || '1.5rem';

  const components: Components = {};
  if (options.components === 'backstage' || options.components === 'mui') {
    return components;
  }

  //
  // MUI components
  //
  components.MuiCssBaseline = {
    styleOverrides: theme => {
      const backstageOverrides =
        backstageComponents!.MuiCssBaseline!.styleOverrides!;
      const backstageStyles =
        typeof backstageOverrides === 'function'
          ? (backstageOverrides(theme) as CSSObject)
          : (backstageOverrides as CSSObject);

      // Sticky AppBar is z-index 1100. BUI Dialog overlay is 1000 and
      // InspectEntityDialog uses height 100vh, so the masthead covers the
      // title and close control (RHDHBUGS-3603). Cap max-height only — do not
      // force height, or content-sized dialogs (e.g. Scorecard data sources)
      // fill the viewport. 64px fallback matches the MUI Toolbar default when
      // --rhdh-global-header-height is unset.
      const dialogMastheadOffset = 'var(--rhdh-global-header-height, 64px)';
      // Prefer branding chrome tokens; fall back to MUI default for empty configs.
      const shellBackground =
        chromeBackgroundColor ?? theme.palette.background.default;

      return {
        ...backstageStyles,
        '@font-face': redHatFontFaces,
        // Full-width PF/OFS masthead: publish height for fixed sidebar + overlays.
        ':root:has(#global-header)': {
          '--rhdh-global-header-height': '64px',
        },
        // Offset the fixed sidebar root below the masthead; drawer fills root.
        // (Do not offset the absolute drawer by header height — that stacks
        // with the root offset and leaves a gap under the header.)
        ':root:has(#global-header) [data-testid="sidebar-root"]': {
          top: 'var(--rhdh-global-header-height, 64px) !important',
          height:
            'calc(100vh - var(--rhdh-global-header-height, 64px)) !important',
          bottom: 'auto !important',
        },
        ':root:has(#global-header) [data-testid="sidebar-root"] > *': {
          top: '0 !important',
          height: '100% !important',
          bottom: '0 !important',
        },
        // Branding lives in the masthead; hide the sidebar mark to avoid a
        // duplicate company logo (PatternFly header + nav pattern).
        ':root:has(#global-header) [data-testid="sidebar-company-logo"], :root:has(#global-header) [data-testid="sidebar-home-logo"]':
          {
            display: 'none',
          },
        ':root:has(#global-header) [class*="bui-DialogOverlay"]': {
          top: `${dialogMastheadOffset} !important`,
          height: `calc(100% - ${dialogMastheadOffset}) !important`,
          zIndex: 1300,
        },
        ':root:has(#global-header) [class*="bui-DialogOverlay"] > [class*="bui-Dialog"]':
          {
            maxHeight: `calc(100vh - ${dialogMastheadOffset} - 3rem) !important`,
          },
        // Masthead shares the shell chrome color (config or RHDH defaults).
        '#global-header': {
          backgroundColor: `${
            appBarBackgroundColor ?? shellBackground
          } !important`,
          backgroundImage: `${
            general.appBarBackgroundImage ?? 'none'
          } !important`,
        },
        // Sidebar menu scroller: keep item alignment stable when the classic
        // scrollbar appears (app-defaults uses data-testid="sidebar-menu-scroll";
        // also cover Backstage's hover-to-scroll wrapper as a fallback).
        '[data-testid="sidebar-menu-scroll"]': {
          overflowY: 'auto',
          scrollbarGutter: 'stable',
        },
        // Shell chrome (page-inset gutter). BUI tokens.css hardcodes
        // --bui-redhat-theme-page-inset-bg (#f2f2f2 / #151515) and
        // component-overrides.css paints body with that var using a high-
        // specificity attribute selector — which otherwise ignores branding
        // pageInsetBackgroundColor / appBar / sidebar overrides from
        // app-config. Sync the vars and use !important so customized dark
        // chrome (e.g. #212830) matches sidebar + global-header.
        html: {
          backgroundColor: `${shellBackground} !important`,
          '--bui-redhat-theme-page-inset-bg': shellBackground,
          '--bui-bg-app': shellBackground,
          '@media (min-width: 600px)': {
            height: '100%',
            overflow: 'hidden',
            overscrollBehavior: 'none',
          },
        },
        body: {
          ...(backstageStyles.body as CSSObject),
          fontFamily: redHatFonts.text,
          backgroundColor: `${shellBackground} !important`,
          '--bui-redhat-theme-page-inset-bg': shellBackground,
          '--bui-bg-app': shellBackground,
          '@media (min-width: 600px)': {
            height: '100%',
            overflow: 'hidden',
            overscrollBehavior: 'none',
          },
        },
        '#root': {
          backgroundColor: `${shellBackground} !important`,
          '@media (min-width: 600px)': {
            height: '100%',
            overflow: 'hidden',
            // Shows through SidebarPage's page-inset margin (clip-path well).
          },
        },
        '#rhdh-sidebar-layout': {
          '@media (min-width: 600px)': {
            backgroundColor: `${shellBackground} !important`,
          },
        },
        'h1, h2, h3, h4, h5, h6': {
          fontFamily: redHatFonts.heading,
        },
        'pre, code': {
          fontFamily: redHatFonts.monospace,
        },
        "[class*='BackstagePage-root-'] > [class*='MuiToolbar-root']": {
          backgroundColor: theme.palette.background.paper,
        },
        // NFS: CreateButton → <a class="MuiButton-containedPrimary"> in BUI
        // HeaderPage. StyledEngineProvider injectFirst + MuiButtonBase
        // (background:transparent; padding:0) win over containedPrimary, so the
        // control renders as a bare link. Force OFS contained look (!important).
        'a.MuiButton-containedPrimary, a[class*="MuiButton-containedPrimary"]':
          {
            color: `${primaryContrast} !important`,
            backgroundColor: `${primaryMain} !important`,
            backgroundImage: 'none !important',
            border: '0 !important',
            borderRadius: '99em !important',
            boxShadow: 'none !important',
            padding: '6px 16px !important',
            minHeight: '36px !important',
            minWidth: '64px',
            lineHeight: 1.75,
            textDecoration: 'none !important',
            textTransform: 'none',
          },
        'a.MuiButton-containedPrimary:hover, a.MuiButton-containedPrimary:focus-visible, a[class*="MuiButton-containedPrimary"]:hover, a[class*="MuiButton-containedPrimary"]:focus-visible':
          {
            color: `${primaryDarkContrast} !important`,
            backgroundColor: `${primaryDark} !important`,
            backgroundImage: 'none !important',
            border: '0 !important',
            boxShadow: 'none !important',
            textDecoration: 'none !important',
          },
        'a.MuiButton-containedPrimary:active, a[class*="MuiButton-containedPrimary"]:active':
          {
            color: `${primaryDarkContrast} !important`,
            backgroundColor: `${primaryDark} !important`,
          },
      };
    },
  };

  // MUI base
  if (options.buttons !== 'mui') {
    components.MuiTypography = {
      styleOverrides: {
        root: {
          fontFamily: redHatFonts.text,
          fontWeight: 'normal',
          letterSpacing: '0.01em',
          // This is required to override the default MUI styles
          // that set the `font-weight` to `500` for the `h1` element.
          '&.MuiTypography-h1': {
            fontWeight: 'normal',
          },
        },
        button: {
          textTransform: 'none',
        },
      },
    };
  }

  // MUI container
  if (options.paper !== 'mui') {
    const elevationStyle = {
      boxShadow: 'none',
      outline: `1px solid ${general.paperBorderColor}`,
      '& > hr[class|="MuiDivider-root"]': {
        backgroundColor: general.paperBorderColor,
      },
    };
    const noElevationStyle = {
      boxShadow: 'none',
      outline: 'none',
    };

    components.MuiPaper = {
      styleOverrides: {
        root: {
          // This works for all MUI v5 components, but in MUI v4
          boxShadow: 'none',
          outline: `1px solid ${general.paperBorderColor}`,
          // Required only for MUI v5 components because a gradient `backgroundImage`
          // overrides the default background.paper color otherwise.
          backgroundImage: general.paperBackgroundImage,
          // hide the first child element which is a divider with MuiDivider-root classname in MuiPaper
          '& > hr:first-child[class|="MuiDivider-root"]': {
            height: 0,
          },
        },
        rounded: {
          '& > :last-child': {
            borderBottomLeftRadius: 16,
            borderBottomRightRadius: 16,
          },
        },
        elevation0: noElevationStyle,
      },
    };
    components.MuiPopover = {
      styleOverrides: {
        paper: {
          // Box shadow from PatternFly 5 (--pf-v5-global--BoxShadow--sm)
          boxShadow: general.popoverBoxShadow,
          // `Popover` has no outline by default, but since we're adding it to the `Paper`
          // components, this ensures that the `Popover` doesn't has a shadow and an outline.
          outline: 0,
        },
      },
    };

    // Required for MUI v4, not MUI v5
    const elevations = Array.from(
      { length: 24 },
      (_, i) => `elevation${i + 1}`,
    ) as 'elevation1'[];
    elevations.forEach(elevation => {
      components.MuiPaper!.styleOverrides![elevation] = elevationStyle;
    });
  }

  // MUI AppBar (global-header masthead uses this)
  components.MuiAppBar = {
    styleOverrides: {
      root: {
        boxShadow: 'none',
        ...(options.appBar !== 'mui' && {
          backgroundColor: appBarBackgroundColor,
          backgroundImage: general.appBarBackgroundImage,
          outline: 'none',
        }),
      },
    },
  };

  // MUI buttons
  // Don't disableRipple for MuiButtonBase as it will affect all the buttons
  // and we need to ensure that the buttons have a right touch and focus styling.
  if (options.buttons !== 'mui') {
    components.MuiButton = {
      defaultProps: {
        disableRipple,
      },
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: '3px',
          fontWeight: 'normal',
        },
        contained: {
          border: '0',
          borderRadius: '99em',
          boxShadow: 'none',
          '&:hover, &:focus-visible': {
            border: '0',
            boxShadow: 'none',
          },
          '&:-webkit-any-link:focus-visible': {
            outlineOffset: '0',
          },
        },
        // OFS CreateButton look: solid primary.main, hover primary.dark.
        // !important beats MuiButtonBase (transparent; padding:0) when
        // StyledEngineProvider injectFirst puts Emotion sheets first (NFS).
        containedPrimary: {
          borderRadius: '99em',
          color: `${primaryContrast} !important`,
          backgroundColor: `${primaryMain} !important`,
          backgroundImage: 'none !important',
          boxShadow: 'none',
          padding: '6px 16px !important',
          '&:hover, &:focus-visible, &:active': {
            color: `${primaryDarkContrast} !important`,
            backgroundColor: `${primaryDark} !important`,
            backgroundImage: 'none !important',
            boxShadow: 'none',
          },
          '&:focus-visible': {
            boxShadow: `inset 0 0 0 1px ${rhdhPrimary.focusVisibleBorder}`,
            outline: `${rhdhPrimary.focusVisibleBorder} solid 1px`,
          },
          '&:disabled': {
            color: general.disabled,
            backgroundColor: general.disabledBackground,
          },
        },
        containedSecondary: {
          '&:focus-visible': {
            boxShadow: `inset 0 0 0 1px ${rhdhSecondary.focusVisibleBorder}`,
            outline: `${rhdhSecondary.focusVisibleBorder} solid 1px`,
          },
          '&:disabled': {
            color: general.disabled,
            backgroundColor: general.disabledBackground,
          },
        },
        // Dark error.main is light enough for outlined/text on #292929; contained
        // needs a darker fill so white labels stay AA (RHDHBUGS-2242).
        ...(isDarkMode
          ? {
              containedError: {
                backgroundColor: '#C62828',
                color: '#ffffff',
                '&:hover, &:focus-visible': {
                  backgroundColor: '#B71C1C',
                },
              },
            }
          : {}),
        outlined: {
          borderRadius: '99em',
          border: `1px solid color-mix(in srgb, currentColor 50%, transparent)`,
          '&:hover, &:focus-visible': {
            backgroundColor: 'transparent',
            border: `1px solid`,
          },
          '&:disabled': {
            color: general.disabled,
            backgroudColor: general.disabledBackground,
            border: `1px solid ${general.disabledBackground}`,
          },
        },
        outlinedPrimary: {
          '&:hover, &:focus-visible': {
            backgroundColor: 'transparent',
          },
        },
        outlinedSecondary: {
          '&:hover, &:focus-visible': {
            backgroundColor: 'transparent',
          },
        },
        text: {
          '&:focus-visible': {
            boxShadow: `inset 0 0 0 2px ${rhdhPrimary.main}`,
            outline: `${rhdhPrimary.focusVisibleBorder} solid 1px`,
          },
        },
      },
    };
    components.MuiToggleButton = {
      styleOverrides: {
        root: {
          textTransform: 'none',
        },
      },
    };
    components.MuiToggleButtonGroup = {
      styleOverrides: {
        root: {
          flexWrap: 'wrap',
          rowGap: '8px',
          maxWidth: '100%',
        },
      },
    };
    components.MuiIconButton = {
      styleOverrides: {
        root: {
          '&:disabled': {
            color: general.disabled,
          },
        },
      },
    };
    components.MuiLink = {
      styleOverrides: {
        underlineHover: {
          '&:hover, &:focus-visible': {
            textDecoration: 'none',
          },
        },
      },
    };
  }

  // MUI input fields
  if (options.inputs !== 'mui') {
    components.MuiInputBase = {
      styleOverrides: {
        input: {
          '&::placeholder': {
            color: general.disabled,
            opacity: 1,
          },
        },
      },
    };
    components.MuiOutlinedInput = {
      styleOverrides: {
        input: {
          '&:autofill': {
            boxShadow: `0 0 0 100px ${general.formControlBackgroundColor} inset`,
            borderRadius: 'unset',
          },
        },
      },
    };
  }

  if (options.checkbox !== 'mui') {
    components.MuiCheckbox = {
      defaultProps: {
        color: 'primary',
      },
    };
  }

  // MUI accordion
  if (options.accordions !== 'mui') {
    components.MuiAccordion = {
      styleOverrides: {
        root: {
          boxShadow: 'none',
        },
        rounded: {
          '&:first-child': {
            borderTopLeftRadius: '0',
            borderTopRightRadius: '0',
          },
          '&:last-child': {
            borderBottomLeftRadius: '0',
            borderBottomRightRadius: '0',
          },
        },
      },
    };
  }

  // MUI cards
  if (options.cards !== 'mui') {
    components.MuiCard = {
      styleOverrides: {
        root: {
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: general.cardBackgroundColor,
          borderRadius: '16px',
        },
      },
    };
    components.MuiCardHeader = {
      styleOverrides: {
        content: {
          '& > span > nav span': {
            textTransform: 'unset',
            letterSpacing: 'normal',
            fountweight: 'normal',
          },
        },
        title: {
          fontSize: '1.125rem',
        },
        action: {
          '& > a > span > svg': {
            fontSize: '1.125rem',
          },
          '& > a[class*="MuiIconButton-root"]:hover': {
            backgroundColor: 'transparent',
          },
        },
      },
    };
    components.MuiCardContent = {
      styleOverrides: {
        root: {
          flexGrow: '1',
          backgroundColor: general.cardBackgroundColor,
          '& > div > div > h2[class*="MuiTypography-h2-"]': {
            textTransform: 'unset',
            opacity: '40%',
          },
          '& > div > div > div[class*="MuiChip-sizeSmall"]': {
            backgroundColor: 'transparent',
            borderRadius: '8px',
            outline: `1px solid ${general.disabled}`,
          },
          '& > div[class*="Mui-expanded"]': {
            margin: 'auto',
          },
          '& > div[class*="MuiAccordion-root"]:before': {
            height: 0,
          },
          // Override the default line-clamp from 10 to 2 for the Software template catalog
          '& > div[class*="MuiGrid-root-"][class*="MuiGrid-container-"][class*="MuiGrid-spacing-xs-2-"] > div[class*="MuiGrid-root-"][class*="MuiGrid-item-"][class*="MuiGrid-grid-xs-12-"] > div[class*="MuiBox-root-"]':
            {
              '-webkit-line-clamp': '2',
            },
        },
      },
    };
  }

  // MUI table
  if (options.tables !== 'mui') {
    components.MuiTable = {
      styleOverrides: {
        root: {
          backgroundColor: general.tableBackgroundColor,
        },
      },
    };
    components.MuiTableRow = {
      styleOverrides: {
        root: {
          backgroundColor: general.tableBackgroundColor,
          '&:not([class*="MuiTableRow-footer"]):hover': {
            backgroundColor: `${general.tableRowHover} !important`,
          },
          '& > th[class*="MuiTableCell-head"]': {
            backgroundColor: general.tableBackgroundColor,
          },
        },
      },
    };
    components.MuiTableCell = {
      styleOverrides: {
        root: {
          textTransform: 'none',
          '&[class*="BackstageTableHeader-header"]': {
            borderTop: 'unset',
            borderBottom: `1px solid ${general.tableBorderColor}`,
          },
        },
        head: {
          textTransform: 'unset !important',
          color: `${general.tableColumnTitleColor} !important`,
          '& > span[class*="MuiTableSortLabel-active"]': {
            color: `${rhdhPrimary.main} !important`,
          },
          '& > span > svg[class*="MuiTableSortLabel-icon"]': {
            color: 'inherit !important',
          },
        },
        body: {
          color: general.tableTitleColor,
          '& > div[class*="MuiChip-sizeSmall"]': {
            margin: '2px',
          },
        },
      },
    };
    components.MuiTableFooter = {
      styleOverrides: {
        root: {
          '& > tr > td': {
            borderBottom: 'none',
          },
        },
      },
    };
  }

  // MUI toolbar
  if (options.toolbars !== 'mui') {
    components.MuiToolbar = {
      styleOverrides: {
        regular: {
          '& > div > h2[class*="MuiTypography-h5"]': {
            fontSize: '1.25rem',
            color: general.tableTitleColor,
          },
        },
      },
    };
  }

  // MUI dialogs
  if (options.dialogs !== 'mui') {
    components.MuiDialogContent = {
      styleOverrides: {
        root: {
          '& > div': {
            backgroundColor: general.cardBackgroundColor,
          },
        },
      },
    };
  }

  // MUI tabs
  if (options.tabs !== 'mui') {
    components.MuiTabs = {
      defaultProps: {
        indicatorColor: 'primary',
      },
      styleOverrides: {
        root: {
          borderBottom: `1px solid ${general.paperBorderColor}`,
          padding: '0 1.5rem',
        },
        vertical: {
          '& > div > div > button[class*="v5"]': {
            alignItems: 'baseline',
            textAlign: 'left',
          },
          '& > div > div > button > span': {
            alignItems: 'baseline',
            textAlign: 'left',
          },
          borderBottom: `none`,
          borderLeft: `1px solid ${general.paperBorderColor}`,
          padding: 0,
          "& span[class*='MuiTabs-indicator']": {
            width: '3px',
          },
        },
        indicator: {
          left: 0,
          height: '3px',
        },
      },
    };
    components.MuiTab = {
      defaultProps: {
        disableRipple,
      },
      styleOverrides: {
        root: {
          fontWeight: '400',
          minWidth: 'initial !important',
          padding: '0.25em 1em',
          position: 'relative',
          textTransform: 'none',
          zIndex: 1,
          '&:before': {
            content: '""',
            display: 'block',
            position: 'absolute',
            top: '0.75em',
            left: '0.5em',
            right: '0.5em',
            bottom: '0.75em',
            borderRadius: '4px',
            zIndex: -1,
          },
          '&.Mui-selected': {
            color: `${palette.text?.primary} !important`,
          },
          '&[class*="v5"]': {
            lineHeight: 1.75,
          },
          '&:hover, &:focus-visible': {
            backgroundColor: 'transparent !important',
            '&:before': {
              backgroundColor: general.tabsLinkHoverBackgroundColor,
            },
          },
          '&:disabled': {
            color: general.disabled,
            '&:before': {
              backgroundColor: general.disabledBackground,
            },
          },
        },
      },
    };

    // MUI Breadcrumbs
    if (options.breadcrumbs !== 'mui') {
      components.MuiBreadcrumbs = {
        defaultProps: {
          separator: '>',
        },
        styleOverrides: {
          separator: {
            fontWeight: 'bold',
          },
          root: {
            fontWeight: '400',
          },
          li: {
            fontSize: '0.875rem !important',
            fontStyle: 'normal !important',
          },
        },
      };
    }
  }

  //
  // Backstage
  //
  if (options.tabs !== 'mui') {
    components.BackstageHeaderTabs = {
      styleOverrides: {
        tabsWrapper: {
          paddingLeft: '0',
          backgroundColor: general.mainSectionBackgroundColor,
        },
        defaultTab: {
          textTransform: 'none',
          fontSize: '0.875rem',
          fontWeight: '400',
          color: 'unset',
          padding: '0.25em 1em',
        },
      },
    };
  }

  if (options.sidebars !== 'mui') {
    const {
      sidebarBackgroundColor,
      sidebarItemInteractionBackgroundColor,
      navigationItemColor,
      navigationSelectedColor,
    } = resolveNavigationSidebarColors(themeConfig);

    components.BackstageSidebar = {
      styleOverrides: {
        drawer: {
          gap: '0.25rem',
          paddingBottom: '1.5rem',
          backgroundColor: sidebarBackgroundColor,
          alignItems: 'stretch',
          // Drawer is position:absolute inside the fixed sidebar-root.
          // Masthead clearance is applied on the root (CssBaseline); keep the
          // drawer filling the root so offsets do not stack.
          top: '0 !important',
          height: '100% !important',
          bottom: '0 !important',
          '& hr': {
            backgroundColor: general.sidebarDividerColor,
          },
          '#rhdh-sidebar-layout & a[aria-current="page"], & a[aria-current="page"]':
            {
              background: `${sidebarItemInteractionBackgroundColor} !important`,
              backgroundColor: `${sidebarItemInteractionBackgroundColor} !important`,
              color: `${navigationSelectedColor} !important`,
              '& .MuiTypography-root': {
                color: 'inherit !important',
              },
            },
        },
      },
    };
    components.BackstageSidebarItem = {
      styleOverrides: {
        root: {
          borderRadius: '6px',
          width: 'calc(100% - 1rem) !important',
          marginLeft: '0.5rem !important',
          textDecorationLine: 'none',
          '&:hover, &:focus-visible': {
            backgroundColor: sidebarItemInteractionBackgroundColor,
          },
        },
        label: {
          fontSize: 12,
          width: 'auto',
          flex: '1 1 0',
          minWidth: 0, // needed for flex + ellipsis
          // Matches today's Backstage SidebarItem Typography (subtitle2).
          '&[class*="MuiTypography-subtitle2"]': {
            fontSize: 12,
            fontWeight: 'normal',
          },
        },
        // Collapse when empty; grow when an expand/flyout arrow is present.
        secondaryAction: {
          width: 'auto',
          minWidth: 0,
        },
        selected: {
          backgroundColor: `${sidebarItemInteractionBackgroundColor} !important`,
          color: `${navigationSelectedColor} !important`,
        },
      },
    };
    components.BackstageSidebarSubmenuItem = {
      styleOverrides: {
        selected: {
          background: `${sidebarItemInteractionBackgroundColor} !important`,
          color: `${navigationSelectedColor} !important`,
        },
      },
    };
    components.MuiBottomNavigation = {
      styleOverrides: {
        root: {
          backgroundColor: `${sidebarBackgroundColor} !important`,
          borderColor: `${sidebarBackgroundColor} !important`,
        },
      },
    };
    components.MuiBottomNavigationAction = {
      defaultProps: {
        disableRipple,
      },
      styleOverrides: {
        root: {
          color: `${navigationItemColor} !important`,
          backgroundColor: `${sidebarBackgroundColor} !important`,
          borderRadius: '6px',
          borderTop: '3px solid transparent !important', // default mui selected styling
          paddingTop: '6px !important', // default mui selected styling
          marginTop: '-1px !important', // default mui selected styling
          '&:hover, &:focus-visible': {
            backgroundColor: `${sidebarItemInteractionBackgroundColor} !important`,
          },
          '&.Mui-selected': {
            backgroundColor: `${sidebarItemInteractionBackgroundColor} !important`,
            color: `${navigationSelectedColor} !important`,
          },
        },
      },
    };
    components.MuiDrawer = {
      styleOverrides: {
        root: {
          // undocumented Backstage makeStyles
          "& [class*='makeStyles-overlay-']": {
            backgroundColor: `${sidebarBackgroundColor} !important`,
          },
          '& hr': {
            backgroundColor: general.sidebarDividerColor,
          },
        },
      },
    };
  }

  if (options.pages !== 'mui') {
    components.RHDHPageWithoutFixHeight = {
      styleOverrides: {
        root: {
          // Cancel out the spacing produced by the page inset border when
          // the global header is present in the above-sidebar position.
          '@media (min-width: 600px)': {
            '#rhdh-above-sidebar-header-container:has(*) ~ #rhdh-sidebar-layout':
              {
                // Page inset is margin on SidebarPage; don't double-gap under the masthead.
                "& [class*='BackstageSidebarPage-root']": {
                  marginTop: '0 !important',
                },
                "& main, & [class*='MuiLinearProgress-root']": {
                  marginTop: '0 !important',
                },
              },
          },
        },
        sidebarLayout: {
          // Cancel out the spacing produced by the page inset border when
          // the global header is present in the above-main-content position.
          '@media (min-width: 600px)': {
            '#rhdh-above-main-content-header-container:has(*)': {
              "& ~ main, & ~ [class*='MuiLinearProgress-root']": {
                marginTop: '0 !important',
              },
            },
          },
        },
      },
    };
    components.BackstageIconLinkVertical = {
      styleOverrides: {
        label: {
          textTransform: 'none',
        },
      },
    };
    components.BackstageSidebarPage = {
      styleOverrides: {
        root: {
          // Fill the viewport so short pages don't leave a gap below the shell.
          // App root wrappers (e.g. ApplicationDrawer) can collapse to content
          // height; without a min-height here the page-inset background stops
          // early and body/html shows through (RHDHBUGS-3498).
          minHeight: '100vh',
          // All viewports: paint the content well. Page-inset chrome below is
          // desktop-only; without this, mobile falls through to body
          // (--bui-bg-app / page-inset) instead of mainSectionBackgroundColor.
          backgroundColor: general.mainSectionBackgroundColor,
          // Controls the page inset as in PF6 -- only in desktop view.
          // CSS-only: SidebarPage is the sole scrollport so BUI siblings
          // (PluginHeader + Containers) and classic <main> share one rounded
          // well without an extra DOM wrapper (PageMainContainer).
          //
          // Scrollbar clipping: border-radius alone does not clip Chromium
          // scrollbars. clip-path on this same scrollport does. Margin (not
          // border) forms the page inset so the clipped edge is the well
          // edge — the overflow/scrollbar edge — not the outer border-box.
          //
          // Backstage SidebarPage sets width:100%; horizontal margins would
          // otherwise overflow and get clipped (right gutter disappears).
          '@media (min-width: 600px)': {
            boxSizing: 'border-box',
            // Override Backstage `width: 100%` so margin-right is not pushed
            // off-screen by the parent overflow:hidden.
            width: `calc(100% - ${pageInset}) !important`,
            // Default: top + bottom page inset (no masthead).
            marginTop: pageInset,
            marginRight: pageInset,
            marginBottom: pageInset,
            marginLeft: 0,
            height: `calc(100vh - 2 * ${pageInset})`,
            maxHeight: `calc(100vh - 2 * ${pageInset})`,
            minHeight: '0 !important',
            overflowX: 'hidden',
            overflowY: 'auto',
            // `contain` still allows rubber-band overscroll, which reveals an
            // empty rounded well above the content. `none` disables that.
            overscrollBehavior: 'none',
            // Round only the free (right) edge of the border-box. Left corners
            // stay square so clip-path does not bite the drawer spacer under
            // the fixed sidebar. Left curves of the *content* well are painted
            // by the sticky ::before masks below (after paddingLeft).
            borderRadius: '0 1rem 1rem 0',
            // Clips the scrollbar into the rounded well (border-radius cannot).
            clipPath: 'inset(0 round 0 1rem 1rem 0)',
            // Masthead (or any #global-header) sits above this well in-flow.
            // Drop the top inset and subtract only the header + bottom inset
            // from 100vh so the bottom margin remains visible.
            ':root:has(#global-header) &': {
              marginTop: '0 !important',
              height: `calc(100vh - var(--rhdh-global-header-height, 64px) - ${pageInset}) !important`,
              maxHeight: `calc(100vh - var(--rhdh-global-header-height, 64px) - ${pageInset}) !important`,
              borderTopLeftRadius: 0,
              borderTopRightRadius: 0,
              borderBottomLeftRadius: 0,
              borderBottomRightRadius: '1rem',
              // Only bottom-right on the border-box; left content curve is ::before.
              clipPath: 'inset(0 round 0 0 1rem 0)',
              '&::before': {
                height: `calc(100vh - var(--rhdh-global-header-height, 64px) - ${pageInset})`,
                marginBottom: `calc(0px - (100vh - var(--rhdh-global-header-height, 64px) - ${pageInset}))`,
              },
            },
            // Sticky masks sit in the content box (after paddingLeft), so their
            // left tiles round the main well against the sidebar without
            // clipping the drawer spacer. Right tiles match the free edge.
            // Keep overscroll-behavior: none so rubber-band does not show a
            // second well. z-index must sit above Backstage Header (100).
            '&::before': {
              content: '""',
              position: 'sticky',
              top: 0,
              display: 'block',
              width: '100%',
              height: `calc(100vh - 2 * ${pageInset})`,
              marginBottom: `calc(0px - (100vh - 2 * ${pageInset}))`,
              pointerEvents: 'none',
              zIndex: 101,
              // Prefer branding chrome hex; fall back to the CSS var synced
              // on html/body above so customized dark themes stay consistent.
              backgroundImage: [
                `radial-gradient(circle at 100% 100%, transparent 1rem, ${
                  chromeBackgroundColor ??
                  'var(--bui-redhat-theme-page-inset-bg)'
                } 1.01rem)`,
                `radial-gradient(circle at 0% 100%, transparent 1rem, ${
                  chromeBackgroundColor ??
                  'var(--bui-redhat-theme-page-inset-bg)'
                } 1.01rem)`,
                `radial-gradient(circle at 100% 0%, transparent 1rem, ${
                  chromeBackgroundColor ??
                  'var(--bui-redhat-theme-page-inset-bg)'
                } 1.01rem)`,
                `radial-gradient(circle at 0% 0%, transparent 1rem, ${
                  chromeBackgroundColor ??
                  'var(--bui-redhat-theme-page-inset-bg)'
                } 1.01rem)`,
              ].join(', '),
              backgroundPosition:
                'top left, top right, bottom left, bottom right',
              backgroundRepeat: 'no-repeat',
              backgroundSize: '1rem 1rem',
            },
            // No nested scroll/radius on children — the shell scrolls as one.
            "& > [class*='MuiLinearProgress-root'], & > main": {
              margin: 0,
              borderRadius: 0,
              clipPath: 'none',
              backgroundColor: general.mainSectionBackgroundColor,
              overflow: 'visible',
              height: 'auto',
              maxHeight: 'none',
            },
            "& > [class*='bui-Container']:not([class*='bui-Header'])": {
              backgroundColor: general.mainSectionBackgroundColor,
            },
            // When a BackstagePage-root is present, the MUI page already has
            // its own header; hide the sibling BUI PluginHeader to avoid duplication.
            "&:has([class*='BackstagePage-root']) > .bui-PluginHeader": {
              display: 'none',
            },
            '& > article, & > [class*="BackstageContent-root"]': {
              backgroundColor: general.mainSectionBackgroundColor,
            },
            // TechDocs pins its ToC scrollbar pageInset (24px) from the
            // viewport edge, the same offset as the page inset, so the two
            // scrollbars stack. Let the scrollport reach the edge on TechDocs
            // pages instead. Match the shadow host at any depth: NFS mounts
            // TechDocs under a BUI container, not always directly under <main>.
            "&:has([data-testid='techdocs-native-shadowroot'])": {
              width: '100% !important',
              marginRight: 0,
            },
            // Keep the content inset on whichever direct child hosts TechDocs:
            // <main> in the classic DOM, a BUI container/wrapper in NFS. Only
            // one direct child can contain the shadow host, so the inset is
            // applied exactly once. Let that child size to content so the ToC
            // does not get a second nested scroll well.
            "& > *:has([data-testid='techdocs-native-shadowroot'])": {
              height: 'auto !important',
              maxHeight: 'none !important',
              marginRight: pageInset,
            },
            "& > [class*='MuiLinearProgress-root']": {
              "& > [class*='MuiLinearProgress-']": {
                height: '0.5rem !important',
              },
            },
            // DependencyGraph's IconButton is `position:absolute; right:0` but
            // `.fullscreen` is not positioned. Our clip-path on SidebarPage
            // becomes the absolute containing block, so the control sticks to
            // the page-well corner. Re-contain it to the graph, then inset it
            // slightly so the 1rem curve does not shear the icon.
            '& .fullscreen': {
              position: 'relative',
            },
            '& .fullscreen > .MuiIconButton-root, & .fullscreen .MuiIconButton-root[class*="fullscreenButton"]':
              {
                top: '0.5rem !important',
                right: '0.5rem !important',
                zIndex: 3,
              },
          },
        },
      },
    };
    components.BackstageContent = {
      styleOverrides: {
        root: {
          backgroundColor: general.mainSectionBackgroundColor,
        },
      },
    };
    components.BackstageContentHeader = {
      styleOverrides: {
        leftItemsBox: {
          '& > h2[class*="BackstageContentHeader-title-"][class*="MuiTypography-h4-"]':
            {
              fontWeight: 'bold',
              fontSize: '1.75rem',
            },
        },
      },
    };
  }

  if (options.headers !== 'mui') {
    components.BackstageHeader = {
      styleOverrides: {
        header: {
          boxShadow: 'none',
        },
        title: {
          '&[class*="MuiTypography-h1-"]': {
            fontWeight: '500',
            fontSize: '1.5rem',
          },
        },
        subtitle: {
          '&[class*="BackstageHeader-subtitle-"]': {
            fontWeight: 'normal',
            fontSize: '0.875rem',
            opacity: 1,
          },
        },
        breadcrumb: {
          marginBottom: '0.5rem',
        },
      },
    };
    components.BreadcrumbsCurrentPage = {
      styleOverrides: {
        root: {
          '& p': {
            fontStyle: 'normal',
            fontSize: 'inherit',
          },
        },
      },
    };
    components.BackstageBreadcrumbsStyledBox = {
      styleOverrides: {
        root: {
          textDecoration: 'underline !important',
          color: palette.rhdh?.primary.main,
          '&:hover': {
            color: `color-mix(in srgb, ${palette.rhdh?.primary.main} 50%, ${palette.text?.primary})`,
          },
        },
      },
    };
    components.BackstageItemCardHeader = {
      styleOverrides: {
        root: {
          // This is required to increase the css specificity, to OVERRIDE the styles from
          // BackstageItemCardHeader (https://github.com/backstage/backstage/blob/master/packages/core-components/src/layout/ItemCard/ItemCardHeader.tsx)
          // These are applied with a CSS class as well.

          // This variant is used when running the Storybook locally (dev mode) and in Backstage/RHDH!
          '&[class*="MuiBox-root-"]': {
            color: palette.rhdh?.cards?.headerTextColor,
            backgroundColor: palette.rhdh?.cards?.headerBackgroundColor,
            backgroundImage: palette.rhdh?.cards?.headerBackgroundImage,
            borderBottom: `1px solid ${general.cardBorderColor}`,
          },
          // This variant is used when building a static Storybook (`storybook:build`)
          '&[class~="MuiBox-root"]': {
            color: palette.rhdh?.cards?.headerTextColor,
            backgroundColor: palette.rhdh?.cards?.headerBackgroundColor,
            backgroundImage: palette.rhdh?.cards?.headerBackgroundImage,
            borderBottom: `1px solid ${general.cardBorderColor}`,
          },
          '& > h3[class*="MuiTypography-subtitle2-"] > div > div:first-child': {
            textTransform: 'capitalize',
          },
        },
      },
    };
  }

  if (options.toolbars !== 'mui') {
    components.BackstageTableToolbar = {
      styleOverrides: {
        root: {
          '& h2': {
            fontWeight: 'bold',
          },
        },
        title: {
          '& > h2': {
            fontWeight: 'bold',
          },
        },
      },
    };
  }

  //
  // Others
  //
  components.CatalogReactUserListPicker = {
    styleOverrides: {
      root: {
        borderRadius: '4px',
      },
      title: {
        textTransform: 'none',
      },
    },
  };

  if (options.tabs !== 'mui') {
    components.PrivateTabIndicator = {
      styleOverrides: {
        root: {
          height: '3px',
          zIndex: 1,
        },
        vertical: {
          width: '3px',
        },
      },
    };
  }

  return components;
};
