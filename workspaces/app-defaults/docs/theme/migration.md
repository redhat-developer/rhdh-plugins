# Migrating from the standalone theme package

`@red-hat-developer-hub/backstage-plugin-theme` is soft-deprecated. Theme code
now lives in `@red-hat-developer-hub/backstage-plugin-app-defaults`
(`src/theme`, exported as `./theme-module` / `./theme-legacy`, and via the
feature loader).

## Why this matters

**BREAKING:** The app-defaults **feature loader** registers `rhdhThemeModule` by
default. If your host still registers the old theme package (or its dynamic
plugin / feature entry) at the same time, you get **overlapping theme
registrations**.

## Migration steps

1. Remove `@red-hat-developer-hub/backstage-plugin-theme` from package
   dependencies.
2. Remove any explicit `features` array entry or dynamic-plugin registration for
   that package.
3. Prefer the app-defaults feature loader so `rhdhThemeModule` is included
   automatically. If you do not use the feature loader, import
   `rhdhThemeModule` from
   `@red-hat-developer-hub/backstage-plugin-app-defaults/theme-module`.
4. Update OFS imports from
   `@red-hat-developer-hub/backstage-plugin-theme/legacy` to
   `@red-hat-developer-hub/backstage-plugin-app-defaults/theme-legacy`.
5. Keep using `app.branding.theme`, `app.branding.customCSS`, and logo keys as
   before — no `app-config.yaml` rename is required.

## Import map

| Before                                                              | After                                                                                       |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `@red-hat-developer-hub/backstage-plugin-theme` (`rhdhThemeModule`) | `@red-hat-developer-hub/backstage-plugin-app-defaults/theme-module` (or the feature loader) |
| `@red-hat-developer-hub/backstage-plugin-theme/legacy`              | `@red-hat-developer-hub/backstage-plugin-app-defaults/theme-legacy`                         |

## Related

- [Theme overview](index.md)
- [New Frontend System](new-frontend-system.md)
- [Configuration](configuration.md)
