# Theme

Red Hat Developer Hub ships PatternFly-inspired light and dark themes as part of
the **app-defaults** workspace. The theme covers MUI / Backstage Unified Theme
styling, Red Hat fonts, and Backstage UI (BUI) CSS tokens.

Themes are registered for the **New Frontend System** as `ThemeBlueprint`
extensions via `rhdhThemeModule`. The app-defaults **feature loader** includes
that module by default, so hosts that already load app-defaults get the RHDH
themes with no extra import.

Customize colors, component styles, and BUI tokens through `app.branding` in
`app-config.yaml`. See [Configuration](configuration.md).

Old Frontend System (OFS) helpers such as `getThemes` / `useThemes` remain
available from the `/theme-legacy` package subpath. See
[New Frontend System](new-frontend-system.md).

The standalone `@red-hat-developer-hub/backstage-plugin-theme` package is
soft-deprecated. Do not register it alongside the app-defaults feature loader —
theme blueprints will overlap. See
[Migrating from the standalone theme package](migration.md).
