# New Frontend System

## Feature loader (default)

The app-defaults package default export is a `FrontendFeatureLoader` that
registers `rhdhThemeModule` together with layout, global header, and plugin
overrides. Hosts that load that feature loader get light and dark RHDH
`ThemeBlueprint` extensions automatically.

Do **not** also register `@red-hat-developer-hub/backstage-plugin-theme` when
using the feature loader. See
[Migrating from the standalone theme package](migration.md).

## Register the theme module alone

Standalone apps that do not use the feature loader should import the module
from the `./theme-module` subpath (not the package root). The root barrel
keeps logos only so other root imports do not inject Red Hat fonts / BUI CSS:

```tsx
import { createApp } from '@backstage/frontend-defaults';
import rhdhThemeModule from '@red-hat-developer-hub/backstage-plugin-app-defaults/theme-module';

export default createApp({
  features: [rhdhThemeModule /* ... */],
});
```

`rhdhThemeModule` is a `FrontendModule` on `pluginId: 'app'`. It maps the
current RHDH light and dark `AppTheme` definitions from `getThemes()` into
`ThemeBlueprint` extensions and injects Red Hat font faces plus BUI token CSS.

## Old Frontend System helpers

OFS helpers remain on the `/theme-legacy` subpath (not the package root):

```tsx
import {
  getThemes,
  useThemes,
  getAllThemes,
  useAllThemes,
  useLoaderTheme,
} from '@red-hat-developer-hub/backstage-plugin-app-defaults/theme-legacy';
```

| Helper                          | Purpose                                                             |
| ------------------------------- | ------------------------------------------------------------------- |
| `getThemes` / `useThemes`       | Current RHDH light and dark themes                                  |
| `getAllThemes` / `useAllThemes` | All testable themes (including Backstage defaults / older variants) |
| `useLoaderTheme`                | MUI v5 theme for loaders / early bootstrap                          |

Example plugin `dev/index.tsx`:

```tsx
import { createDevApp } from '@backstage/dev-utils';
import { getAllThemes } from '@red-hat-developer-hub/backstage-plugin-app-defaults/theme-legacy';

createDevApp()
  .registerPlugin(/* ... */)
  .addThemes(getAllThemes())
  .addPage({
    /* ... */
  })
  .render();
```

## Related

- [Configuration](configuration.md)
- [Migrating from the standalone theme package](migration.md)
