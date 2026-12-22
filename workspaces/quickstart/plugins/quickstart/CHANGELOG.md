# @red-hat-developer-hub/backstage-plugin-quickstart

## 2.4.1

### Patch Changes

- 4e74ecc: Align the `@backstage-community/plugin-rbac-common` dependency with the current RBAC major (`^2.3.0`), dropping the stale v1 major. The `policyEntityCreatePermission` export used by this plugin is unchanged in v2.

## 2.4.0

### Minor Changes

- 566a2d2: Migrate QuickStart UI from Material UI to Backstage UI (`@backstage/ui`) and Remix icons. Snackbar prompts now use `toastApi` instead of MUI Snackbar. Drop the `@mui/material` dependency and legacy `ClassNameGenerator` side effect. Visual styling uses BUI/PF tokens; document screenshot diffs in the PR.
- c582620: Backstage version bump to v1.56.5
- 1b1a997: Backstage version bump to v1.57.3

## 2.3.0

### Minor Changes

- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

## 2.2.0

### Minor Changes

- dfda470: Defer Quickstart NFS drawer content, init snackbar, and help menu item to async chunks so the Module Federation sync graph stays thin. The help menu uses a blueprint `loader` and a local MUI `MenuItem` instead of `global-header/components` to avoid pulling `@backstage/core-components` into the quickstart MF graph.

  CTA links use MUI `Button` with `react-router-dom` `Link` (and native anchors for external URLs) instead of `@backstage/ui`. Invalid icon fallbacks use MUI `WidgetsOutlined` instead of a copied `ShapesOutlinedIcon`. Menu-item registration imports `GlobalHeaderMenuItemBlueprint` from `global-header/blueprints` so the critical header / markdown highlight stack stays out of the quickstart async graph.

  Bumps `@red-hat-developer-hub/backstage-plugin-global-header` for the `/blueprints` export and loader blueprint API.

  Adds public legacy exports `quickstartTranslationRef` and `quickstartTranslations`. Legacy `QuickstartButton` and `QuickstartDrawerProvider` exported types widen from concrete function signatures to `React.ComponentType` because they are now re-exported from lazy component extensions rather than concrete component modules.

### Patch Changes

- f5f0d02: Updated translations for RHDH 2.1 (s3297).

## 2.1.0

### Minor Changes

- 0613276: Backstage version bump to v1.54.6. Also bump `@red-hat-developer-hub/backstage-plugin-app-react` to `^1.0.0` (NFS exports moved off `/alpha`) and `@red-hat-developer-hub/backstage-plugin-global-header` to `^2.0.1` (`configSchema` blueprints) for `frontend-plugin-api` 0.18.0 compatibility.

## 2.0.1

### Patch Changes

- c345ac9: Updated `@red-hat-developer-hub/backstage-plugin-global-header` dependency to `^2.0.0` and migrated imports from the deprecated `/alpha` subpath to the graduated main entry.

## 2.0.0

### Major Changes

- 4576392: **Breaking:** Legacy (OFS) component exports have been removed from the main `./` entry point and are now exclusively available at the `./legacy` subpath. OFS consumers must update their imports:

  ```diff
  - import { QuickstartDrawerProvider } from '@red-hat-developer-hub/backstage-plugin-quickstart';
  + import { QuickstartDrawerProvider } from '@red-hat-developer-hub/backstage-plugin-quickstart/legacy';
  ```

### Patch Changes

- 03fd5c6: Bump global-header to 1.21.5 so Quick start help menu items use the fixed GlobalHeaderMenuItem (no Fragment when `to` is absent), restoring click handling

## 1.12.2

### Patch Changes

- 83d8a47: Removed unused `StylesProvider` and `createGenerateClassName` JSS wrapper from QuickstartDrawerProvider. Dropped `@mui/styles` dependency since JSS class-name isolation is no longer needed after the MUI5 migration.

## 1.12.1

### Patch Changes

- 23c83cc: Fix accessibility violations (aria-progressbar-name, list, nested-interactive) and remove suppression flag from e2e accessibility tests.

## 1.12.0

### Minor Changes

- 60460f4: Backstage version bump to v1.52.1

## 1.11.1

### Patch Changes

- cf89b92: Fix scalprum `QuickstartPlugin` exposed module path from `./src/index.ts` to `./src/index.tsx`.

## 1.11.0

### Minor Changes

- 033a0b5: Graduate the New Frontend System (NFS) plugin from the `./alpha` export to the primary `./` entry point. OFS (legacy) exports are now available at `./legacy`. Translations remain at `./alpha`.

### Patch Changes

- 6d0a82b: Bump `@red-hat-developer-hub/backstage-plugin-theme` to `^0.14.11` to fix broken `config.d.ts` in earlier versions.

## 1.10.0

### Minor Changes

- 8479da8: Rebrand Lightspeed quickstart steps to Intelligent Assistant: replace custom SVG icon with PatternFly RhUiAiChatbotIcon, update all English and localized i18n strings, and add test coverage for the Lightspeed icon.

## 1.9.7

### Patch Changes

- 88f7bb7: Replace Material UI v4 with MUI v5 and scope JSS class names to prevent style collisions.

## 1.9.6

### Patch Changes

- 4c130c1: Fixed dynamic plugin export failure for the Lightspeed quickstart icon by inlining SVG assets as data URIs instead of file imports that are not emitted into the ESM `dist` output.

## 1.9.5

### Patch Changes

- 4b07772: Translations updated for de/es/fr/it/ja

## 1.9.4

### Patch Changes

- 498beb5: add react-router-dom in devDependencies
- 6b8046b: Updated dependency `@red-hat-developer-hub/backstage-plugin-app-react` to `^0.0.5`.

## 1.9.3

### Patch Changes

- 5148408: Migrated to Jest 30 as required by @backstage/cli 0.36.0.

## 1.9.2

### Patch Changes

- 200133a: add Lightspeed intro to the quickstarts

## 1.9.1

### Patch Changes

- 351d260: Added quick start menu item to help dropdown in global header

## 1.9.0

### Minor Changes

- 0502c77: Added support for NFS

## 1.8.5

### Patch Changes

- 14d6bcb: Localize the Quickstart help snackbar message.

## 1.8.4

### Patch Changes

- afd7a1e: Update translations for Quickstart.

## 1.8.3

### Patch Changes

- f6d5102: Translation updated for German and Spanish
- b6f1568: updated plugin readme
- 6bea432: Moved the `CustomDrawer` component from `packages/app` to `plugins/quickstart/dev` to resolve workspace accessibility issues during development.

## 1.8.2

### Patch Changes

- bb8ef80: Added drawer state management utilities for integration with application drawers.

## 1.8.1

### Patch Changes

- f74564d: Added 'it' and 'ja' i18n support and updated 'fr' translation strings.
- 98abe8b: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.11.0`.
- 04630bf: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.12.0`.

## 1.8.0

### Minor Changes

- 8e269d3: Backstage version bump to v1.45.2

### Patch Changes

- c6c029b: allow base64 image in quickstart icons

## 1.7.0

### Minor Changes

- e9adef8: Backstage version bump to v1.44.2

## 1.6.2

### Patch Changes

- f1b0f1a: Add package.json exports configuration for alpha module support.

  - Add exports field to support importing from alpha module
  - Add typesVersions configuration for TypeScript support

## 1.6.1

### Patch Changes

- def4673: Fixes the issue where the quickstart drawer was reserving space for users with no eligible items

  - Centralize role determination at provider level to avoid re-fetching on drawer open/close
  - Add multi-layer protection to prevent empty drawer space when user has no eligible quickstart items
  - Remove complex caching logic from useQuickstartRole hook for cleaner implementation
  - Update components to use role from context instead of calling hook directly
  - Fix test mocks to work with new context-based architecture

  This resolves the issue where the quickstart drawer would open an empty space when the current user has no quickstart items configured for their role.

## 1.6.0

### Minor Changes

- dcda8f3: Adding localization support for quickstart steps.

### Patch Changes

- b887a58: French translation updated

## 1.5.1

### Patch Changes

- 9057587: Fix Quickstart drawer re-opening on close by scoping drawer flags per user, caching resolved role per session, and filtering items only when the drawer is open; preserves first-time auto-open and respects manual close.

## 1.5.0

### Minor Changes

- d49b252: Backstage version bump to v1.42.5

### Patch Changes

- e8cc528: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.10.0` and move it from plugin dependencies to devDependencies.

## 1.4.0

### Minor Changes

- 47fd25f: Enabled Quickstart items for developer role.

## 1.3.0

### Minor Changes

- bc88e5f: Add internationalization (i18n) support with German, French and Spanish translations in quickstart.

## 1.2.0

### Minor Changes

- 0e0f2f5: Backstage version bump to v1.41.2

### Patch Changes

- f89f72f: Updated dependency `@mui/icons-material` to `5.18.0`.
  Updated dependency `@mui/material` to `5.18.0`.

## 1.1.1

### Patch Changes

- 0c449b8: Fix to set quickstart-open local-storage key to true on first user visit.

## 1.1.0

### Minor Changes

- 7eb9524: - Add QuickstartButton to use context and remove localstorage logic for opening/closing of drawer.
  - Add a custom class `.quickstart-drawer-open` on document.body that can be used to adjust styles across the app.
  - Update QuickstartDrawer styles to handle header height.

## 1.0.0

### Major Changes

- 4f8249b: First version of quickstart plugin
