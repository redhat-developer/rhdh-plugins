# Configuration

Theme appearance is controlled under `app.branding` in `app-config.yaml`. Schema
lives on `@red-hat-developer-hub/backstage-plugin-app-defaults` (`config.d.ts`).
Existing `app.branding` keys from the standalone theme package are unchanged.

## Theme overrides

Configure per theme id (for example `light` / `dark`, or custom names). Mode is
inferred as `dark` when the theme name contains `"dark"` unless you set
`mode` explicitly.

```yaml
app:
  branding:
    theme:
      light:
        variant: rhdh # or backstage
        mode: light
        palette:
          primary:
            main: '#0066CC'
          rhdh:
            general:
              sidebarBackgroundColor: '#1b1b1b'
        options:
          components: rhdh
          paper: patternfly
          buttons: patternfly
        bui:
          tokens:
            primary: '#0066CC'
            backgroundColor: '#ffffff'
      dark:
        mode: dark
        bui:
          tokens:
            backgroundColor: '#1b1b1b'
```

Useful keys under each theme entry:

| Key                              | Description                                                           |
| -------------------------------- | --------------------------------------------------------------------- |
| `variant`                        | Base defaults: `rhdh` (default) or `backstage`                        |
| `mode`                           | `light` or `dark`                                                     |
| `palette`                        | Backstage / MUI palette, plus optional `rhdh` extensions              |
| `typography`                     | Font family and heading sizes                                         |
| `defaultPageTheme` / `pageTheme` | Page header background colors and shapes                              |
| `options`                        | Component style presets (`patternfly` / `mui` / `rhdh` / `backstage`) |
| `bui.tokens`                     | Structured overrides for BUI CSS custom properties (`--bui-*`)        |

## Global custom CSS

Inject raw CSS with `app.branding.customCSS`. Use carefully — BUI class names
may change between Backstage releases.

```yaml
app:
  branding:
    customCSS: |
      .MuiPaper-root {
        border-radius: 0;
      }
```

## Logos

Theme-aware logos for the sidebar and global header:

```yaml
app:
  branding:
    fullLogo: 'data:image/svg+xml;base64,…' # all themes
    # or per theme / variant:
    # fullLogo:
    #   light: 'data:image/svg+xml;base64,…'
    #   dark: 'data:image/svg+xml;base64,…'
    iconLogo: 'data:image/svg+xml;base64,…'
    fullLogoWidth: 120px
```

For masthead logo behavior in the global header, see
[Company logo](../global-header/components/company-logo.md).

## Related

- [New Frontend System](new-frontend-system.md) — how themes are registered
- [Migrating from the standalone theme package](migration.md)
