---
'@red-hat-developer-hub/backstage-plugin-app-defaults': minor
---

Move the RHDH theme into the app-defaults plugin (`src/theme`) so light/dark
`ThemeBlueprint` extensions, Red Hat fonts, and BUI tokens ship with the default
feature loader. Remove the standalone `workspaces/theme` workspace;
`@red-hat-developer-hub/backstage-plugin-theme` is soft-deprecated / archived at
its last published version.

`app-defaults` exports `rhdhThemeModule` from the package root and
`./theme-module`. OFS helpers (`getThemes`, `useThemes`, `getAllThemes`,
`useLoaderTheme`, …) live at `./theme-legacy`. `LogoFull` / `LogoIcon` remain
available from the package root. `app.branding` config (`theme`, `customCSS`,
logos) is unchanged.

**BREAKING:** The app-defaults feature loader now registers `rhdhThemeModule` by
default. Hosts that also register `@red-hat-developer-hub/backstage-plugin-theme`
(or its dynamic-plugin / feature entry) will get overlapping theme
registrations — remove that package when adopting the feature loader. Prefer
`./theme-module` / `./theme-legacy` only when registering the theme outside the
feature loader. Update OFS imports from
`@red-hat-developer-hub/backstage-plugin-theme/legacy` to
`@red-hat-developer-hub/backstage-plugin-app-defaults/theme-legacy`.
