# @red-hat-developer-hub/backstage-plugin-extensions

## 1.3.3

### Patch Changes

- e0222d9: Add a `page.title` translation key and use it for the Extensions page title.
  - @red-hat-developer-hub/backstage-plugin-extensions-common@1.3.3

## 1.3.2

### Patch Changes

- 8a1c39c: Fix Extensions catalog filter dropdown clipping at medium viewport widths (RHDHBUGS-3566).
  - @red-hat-developer-hub/backstage-plugin-extensions-common@1.3.2

## 1.3.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-extensions-common@1.3.1

## 1.3.0

### Minor Changes

- 310c5f5: Backstage version bump to v1.57.4

### Patch Changes

- Updated dependencies [310c5f5]
  - @red-hat-developer-hub/backstage-plugin-extensions-common@1.3.0

## 1.2.0

### Minor Changes

- 0d0c43a: Backstage version bump to v1.56.5

### Patch Changes

- Updated dependencies [0d0c43a]
  - @red-hat-developer-hub/backstage-plugin-extensions-common@1.2.0

## 1.1.2

### Patch Changes

- 3dd0545: Fixed a race where the plugin/package configuration editor could render empty. The Monaco editor is populated imperatively via `setValue()`, but the lazy-loaded editor can mount after the value is first set, so the write was silently dropped. The value set before mount is now buffered and applied once the editor registers.
- e185cdb: Keep the Extensions side drawer open after enable/disable, show a Restart required status (with tooltip) on the drawer and plugin card until the platform is restarted, and clear that status when the change is reverted.

  Track pending restart actions as structured values (enable/disable/install/update) instead of localized strings, and use a consistent package identity so the restart dialog does not list the same package twice. Hydrate the Installed packages table toggle from that pending state, and when a plugin is disabled/enabled from the catalog drawer, mirror the pending action onto its packages so the table stays in sync before restart.

  Also report installation as disabled when the configured dynamic-plugins.yaml file is missing (or otherwise fails to initialize), so Edit/Disable actions are not offered for operations that cannot succeed.

- Updated dependencies [e185cdb]
  - @red-hat-developer-hub/backstage-plugin-extensions-common@1.1.2

## 1.1.1

### Patch Changes

- ee2223e: Fix double scrollbars on the Extensions install/edit page so Install/Save and Cancel stay reachable without redundant scrolling.
  Fixed the unnecessary nested scrollbar inside the YAML editor card.
- 0a1bbff: Fix Extensions catalog filter dropdown counts getting clipped or overlapping labels when the filter column is resized.
- cc99039: Replace the Installed Packages "View" text action with a CodeBlocks icon.
  - @red-hat-developer-hub/backstage-plugin-extensions-common@1.1.1

## 1.1.0

### Minor Changes

- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

### Patch Changes

- Updated dependencies [0a42ebd]
  - @red-hat-developer-hub/backstage-plugin-extensions-common@1.1.0

## 1.0.3

### Patch Changes

- 8cf3ab1: Updated dependency `monaco-editor` to `^0.57.0`.
  - @red-hat-developer-hub/backstage-plugin-extensions-common@1.0.3

## 1.0.2

### Patch Changes

- 637ef98: Fix edit configuration page to load the editor and instructions
  Show an empty state when a plugin has no packages.
  - @red-hat-developer-hub/backstage-plugin-extensions-common@1.0.2

## 1.0.1

### Patch Changes

- 454b0fe: Register the Extensions nav entry through `SidebarItemBlueprint` in the `admin` group, and adopt RHDH app-defaults for the NFS demo app sidebar instead of a custom nav module.
  - @red-hat-developer-hub/backstage-plugin-extensions-common@1.0.1

## 1.0.0

### Major Changes

- b0d48ec: **BREAKING:** Graduate NFS plugin exports from `/alpha` to the primary package entry point. OFS exports move to `/legacy`. Translation resources remain at `/alpha`; the NFS translations module is available at `/translations`.

  - NFS apps: import the plugin from `@red-hat-developer-hub/backstage-plugin-extensions` and translations from `@red-hat-developer-hub/backstage-plugin-extensions/translations`.
  - Legacy OFS apps: import routers, icons, and `extensionsPlugin` from `@red-hat-developer-hub/backstage-plugin-extensions/legacy`.
  - Dynamic plugin config: add `module: Legacy` for `dynamicRoutes` and `appIcons` that use OFS exports. Translation resources continue to use `module: Alpha`.
  - The `./extensions-translations-module` subpath is renamed to `./translations`.

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-extensions-common@1.0.0

## 0.20.0

### Minor Changes

- 7b6bd77: Add catalog source filter and display to Extensions UI
- 7533ffd: Backstage version bump to v1.54.6

### Patch Changes

- e3fb07a: Export translations module as default for NFS auto-discovery
- 2252d48: Add contributor guides for local development and smoke tests, including a static backend auth token for curl, plus automated tests that fail Backstage version bumps when plugin init, permission rules, or backend client contracts break.
- 6caf154: bump monaco-editor to v0.56.0 to pick up dompurify update
- 10d6e35: Navigate to the catalog tab after enable/disable so the NFS restart alert still appears.
- 09d1b43: Updated dependency `react-router-dom` to `^6.30.6`.
- 2bb57d1: Add documentation link to Installed Packages missing catalog-entity tooltip and keep the enable toggle ON for loaded packages without an entity.
- Updated dependencies [2252d48]
- Updated dependencies [394d88c]
- Updated dependencies [7533ffd]
  - @red-hat-developer-hub/backstage-plugin-extensions-common@0.20.0

## 0.19.1

### Patch Changes

- 83d8a47: Removed unused `StylesProvider` and `createGenerateClassName` JSS wrapper from plugin router. Dropped `@mui/styles` dependency since JSS class-name isolation is no longer needed after the MUI5 migration.
  - @red-hat-developer-hub/backstage-plugin-extensions-common@0.19.1

## 0.19.0

### Minor Changes

- 2636ed4: Replaced `disabled` field with `enabled` in plugin configuration
- 90a1446: Backstage version bump to v1.52.1

### Patch Changes

- 493df1f: Fix accessibility violations (role-img-alt, aria-prohibited-attr, label) and remove suppression flag from e2e accessibility tests.
- Updated dependencies [2636ed4]
- Updated dependencies [90a1446]
  - @red-hat-developer-hub/backstage-plugin-extensions-common@0.19.0

## 0.18.1

### Patch Changes

- 6d0a82b: Bump `@red-hat-developer-hub/backstage-plugin-theme` to `^0.14.11` to fix broken `config.d.ts` in earlier versions.
- e24f46f: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.14.0`.
  - @red-hat-developer-hub/backstage-plugin-extensions-common@0.18.1

## 0.18.0

### Minor Changes

- 763507e: Removed the Plugin Certification Program. The `CERTIFIED_BY` annotation, certification badges, certified filter, and all related UI, translations, and metadata have been removed from the Extensions Catalog.
- 53a5d1d: bump to 1.51.1

### Patch Changes

- 3ad2ec3: migrated MUIv4 references to MUIv5
- Updated dependencies [763507e]
- Updated dependencies [53a5d1d]
  - @red-hat-developer-hub/backstage-plugin-extensions-common@0.18.0

## 0.17.1

### Patch Changes

- f3da767: Fix pagination state reset when searching in the Installed Packages table, add localization support for pagination labels, fix table state being lost when opening package drawer, and fix author filter appearing cleared when clicking author link in plugin drawer.
  - @red-hat-developer-hub/backstage-plugin-extensions-common@0.17.1

## 0.17.0

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-extensions-common@0.17.0

## 0.16.1

### Patch Changes

- 5148408: Migrated to Jest 30 as required by @backstage/cli 0.36.0.
- Updated dependencies [5148408]
  - @red-hat-developer-hub/backstage-plugin-extensions-common@0.16.1

## 0.16.0

### Minor Changes

- 2820dc2: Backstage version bump to v1.49.2

### Patch Changes

- Updated dependencies [2820dc2]
  - @red-hat-developer-hub/backstage-plugin-extensions-common@0.16.0

## 0.15.0

### Minor Changes

- 03cb9bb: Migrated plugin to NFS

### Patch Changes

- afd7a1e: Update translations for Extensions.
- a3fe4bb: Improve button position and make the design independ from the fact if the global-header is installed/used or not.
  - @red-hat-developer-hub/backstage-plugin-extensions-common@0.15.0

## 0.14.5

### Patch Changes

- f6d5102: Translation updated for German and Spanish
  - @red-hat-developer-hub/backstage-plugin-extensions-common@0.14.5

## 0.14.4

### Patch Changes

- 7249d31: Fix extension plugin Apply button to apply minimal YAML when the YAML section is empty
- 82c1d30: show error in the UI when toggle action fails
  - @red-hat-developer-hub/backstage-plugin-extensions-common@0.14.4

## 0.14.3

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-extensions-common@0.14.3

## 0.14.2

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-extensions-common@0.14.2

## 0.14.1

### Patch Changes

- c4f69ee: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.12.0`.
- f74564d: Added 'ja' i18n support and updated 'it' and 'fr' translation strings.
  - @red-hat-developer-hub/backstage-plugin-extensions-common@0.14.1

## 0.14.0

### Minor Changes

- 4fafdf3: Renamed plugins from marketplace to extensions

  - Renamed all packages from `backstage-plugin-marketplace-*` to `backstage-plugin-extensions-*`
  - Updated all internal references, exports, and API endpoints
  - lazy load codeEditor to reduce the frontend plugin bundle size
  - Made catalog entities directory path configurable via `extensions.directory` in app-config.yaml with fallback to `extensions` and `marketplace` directories

### Patch Changes

- Updated dependencies [4fafdf3]
  - @red-hat-developer-hub/backstage-plugin-extensions-common@0.14.0

## 0.13.2

### Patch Changes

- f57833e: add checks to plugin authorization and configuration API calls
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.13.2

## 0.13.1

### Patch Changes

- 95d2eda: Updated dependency `@scalprum/react-core` to `0.11.1`.
  Updated dependency `monaco-editor` to `^0.55.0`.
  Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.11.0`.
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.13.1

## 0.13.0

### Minor Changes

- bee615a: Backstage version bump to v1.45.2

### Patch Changes

- Updated dependencies [bee615a]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.13.0

## 0.12.2

### Patch Changes

- 17e7e5b: - improve plugin installation alert message with link to documentation
  - show err message on the drawer when plugin/package content is not available
  - show an alert when the dynamicArtifact for a package is missing
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.12.2

## 0.12.1

### Patch Changes

- 2cd673e: Integrate search query with filter dropdown counts for dynamic filtering

  - Ensure filter dropdowns show only relevant options after search is applied
  - Maintain AND logic across search + category + author + support filters

- a416e91: Fixed filter function of clicking catalog tag on a plugin card.
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.12.1

## 0.12.0

### Minor Changes

- f8e6f04: Backstage version bump to v1.44.1

### Patch Changes

- 06bc4ea: Fixed `installStatus` value on the `Installed packages` tab.
- 2a445d2: Fix Support Type filter count inconsistency when other filters are applied.
- 7ef79ef: Fixed filter function of clicking on "Author" on a plugin card.
- Updated dependencies [f8e6f04]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.12.0

## 0.11.4

### Patch Changes

- b6c9d5c: Disabled row actions in the "Installed packages" tab for the production environment

## 0.11.3

### Patch Changes

- ee0989f: Fixing alignment of Support type filter on plugin list page

## 0.11.2

### Patch Changes

- 4d79286: added row actions to the installed packages
  updated disablePackage Client API to make PATCH call instead of POST
- Updated dependencies [4d79286]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.10.1

## 0.11.1

### Patch Changes

- dd5350f: French translation updated

## 0.11.0

### Minor Changes

- b33db25: Backstage version bump to v1.42.5

### Patch Changes

- b33db25: Update monaco editor from v0.52.2 to v0.53.0
- Updated dependencies [b33db25]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.10.0

## 0.10.0

### Minor Changes

- fdda9a1: Add internationalization (i18n) support with German, French and Spanish translations in marketplace.
- cbe1174: ### Plugin List Improvements

  - Introduced **"Generally Available"** badge with tooltip
  - Added tooltips for other badges
  - Removed **Verified** badge

  ### Plugin Details Enhancements

  - Added status badges for all support levels: GA, Dev Preview, Tech Preview, Community, Custom
  - Added **Publisher**, **Author**, and **Supported By** metadata
  - Renamed **Supported version** → **Backstage compatibility version**
  - Removed **Verified** status

  ### Enhanced Filtering System

  - Introduced new filters: **Generally Available**, **Dev Preview**, **Tech Preview**, **Community Plugins**
  - Added visual badges with color coding and helper text for filters

- dad9806: Integrate plugins-info plugin and add `Installed packages` tab with enhanced UI.

  BREAKING: The deprecated `InstallationContextProvider` export behavior changed.

  - We now export a null component `InstallationContextProvider` from `plugin.ts` solely for backward compatibility. It no longer provides context and will be removed in a future release.
  - Migration: There is no replacement API; this was internal-only. Please upgrade to the latest RHDH where features no longer rely on this provider.

  Also:

  - New `Installed packages` tab with dual-source mapping and client-side filtering/pagination.

### Patch Changes

- 72c0abd: keep plugin installation alert closed by default
- Updated dependencies [fdda9a1]
- Updated dependencies [cbe1174]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.9.0

## 0.9.3

### Patch Changes

- f4f76c9: Plugin card UX improvements:
  - Added visual install status indicators (Installed, Disabled) on plugin cards
  - Enhanced hover interaction on category tags with visual feedback
  - Implemented long tag name truncation with ellipsis and full-name tooltips for better layout
  - Fixed alignment for plugin cards without tags to maintain consistent layout
  - Ensured plugin description text always starts at the same horizontal point for better readability

## 0.9.2

### Patch Changes

- 6a561e2: Plugin side drawer UX improvements:
  - Made verified and certified icons smaller for better visual hierarchy
  - Added proper padding, bullet points, and spacing to the Highlights section
  - Applied medium-weight text and proper padding to the About section title
  - Styled Links section title consistently with About section
  - Reduced size of external link icons and improved alignment

## 0.9.1

### Patch Changes

- 76e39f6: display a message when search returns no results

## 0.9.0

### Minor Changes

- 8887468: Backstage version bump to v1.41.1

### Patch Changes

- Updated dependencies [8887468]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.8.0

## 0.8.6

### Patch Changes

- 171b7fd: load all the package configurations
- Updated dependencies [171b7fd]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.7.2

## 0.8.5

### Patch Changes

- 78b2f53: hide extensions alerts while the plugins are still loading

## 0.8.4

### Patch Changes

- fb23720: Introduce `spec.integrity` field for Marketplace package
- Updated dependencies [fb23720]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.7.1

## 0.8.3

### Patch Changes

- 7aa3823: Restrict access to configuration endpoints in production

## 0.8.2

### Patch Changes

- 465bac5: fix install page title in prod env

## 0.8.1

### Patch Changes

- 545c7e7: Updated dependency `@mui/styles` to `5.18.0`.
- c399ade: hide actions menu in view only mode

## 0.8.0

### Minor Changes

- 7aac60c: Introduces `PluginInstallStatusProcessor` to add `spec.installStatus` for Marketplace plugins. Introduces new `installStatus` values: `ExtensionsPackageInstallStatus.Disabled` and `ExtensionsPluginInstallStatus.Disabled`.

### Patch Changes

- 5ee083d: Fix plugin action button logic to correctly show the "Actions" dropdown when install status is `Installed` or `UpdateAvailable`.
- dc6d0fb: notify users when plugin installation is successful
- Updated dependencies [f70ccb1]
- Updated dependencies [7aac60c]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.7.0

## 0.7.0

### Minor Changes

- 58ae1fe: Added an alert for production environment
  Integrated the fetch configuration and install API calls
  Fixed an import error

### Patch Changes

- ca2e330: Bump to backstage version 1.39.1
- 662c560: add actions button to enable/disable plugin
- 835c5a5: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.9.0`.
- Updated dependencies [ca2e330]
- Updated dependencies [3973839]
- Updated dependencies [58ae1fe]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.6.0

## 0.6.1

### Patch Changes

- Updated dependencies [7ae0ca0]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.5.0

## 0.6.0

### Minor Changes

- 7d138e5: Added extension permissions

### Patch Changes

- 017dc19: Highlight Category Chip when focus is given through keyboard navigation
- aa27f64: Updated dependency `@scalprum/react-core` to `0.9.5`.
- 8d10acc: Updated dependency `@mui/styles` to `5.17.1`.
  Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.8.0`.
- a87ef79: show error state when backend is missing
- 4413eef: updated `extension` to `extensions`
  update marketplace pluginId to extensions
- Updated dependencies [4413eef]
- Updated dependencies [7d138e5]
- Updated dependencies [f56908a]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.4.0

## 0.5.8

### Patch Changes

- a9e5f32: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.6.0`.
- 4291395: Hiding `yaml editor` for plugins not having packages.

## 0.5.7

### Patch Changes

- f92389c: add a no-icon-icon when the icon is missing in the plugin metadata

## 0.5.6

### Patch Changes

- e1c4440: fix issue with deselecting the selected filter

## 0.5.5

### Patch Changes

- 81aa8ea: Close chip in filter should remove the selected filter

## 0.5.4

### Patch Changes

- 49b40bd: removing `View plugins` button from no plugins found page

## 0.5.3

### Patch Changes

- 46b3262: add missing grid spacing when loaded as dynamic plugin

## 0.5.2

### Patch Changes

- ff849f7: Minor UI issues fixed

## 0.5.1

### Patch Changes

- ecf3b3e: show error message when the YAML example could not be applied
- ecf3b3e: reduce code editor bundled size (js and js.map)

## 0.5.0

### Minor Changes

- 0f6f539: Add UI to preview and edit plugin configuration

  This update adds a UI that lets users view and edit dynamic plugin configuration. Users can switch between the default config and example configs from the Marketplace Plugin or Package YAML. Changes are not saved yet — this is for preview and exploration only.

## 0.4.0

### Minor Changes

- 6501387: Backstage version bump to v1.36.1

### Patch Changes

- Updated dependencies [6501387]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.3.0

## 0.3.0

### Minor Changes

- 9217bc0: add manaco editor for the upcoming installation page

## 0.2.2

### Patch Changes

- 4f2bf81: render a grey placeholder icon when there is no icon defined
- 4f2bf81: render no description available when there is no description

## 0.2.1

### Patch Changes

- 08a15e5: Remove Filters text and divider

## 0.2.0

### Minor Changes

- d3bcc76: rename apiVersion and annotations to extensions.backstage.io

### Patch Changes

- Updated dependencies [d3bcc76]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.2.0

## 0.1.6

### Patch Changes

- a199551: fix typo
- 0c578a7: fix drawer background color

## 0.1.5

### Patch Changes

- 6f9686f: rename plugin/marketplace to extensions/catalog
- 9073ab8: apply default sorting to filtered plugins api call

## 0.1.4

### Patch Changes

- c977dbc: fix mount points in app-config.dynamic.yaml

## 0.1.3

### Patch Changes

- a7e38a9: remove core-plugin-api dependency from common
- Updated dependencies [a7e38a9]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.1.2

## 0.1.2

### Patch Changes

- fa70a22: remove unused knex and zod dependency from common package
- Updated dependencies [fa70a22]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.1.1

## 0.1.1

### Patch Changes

- 0e2f1ac: restore dynamic plugin export

## 0.1.0

### Minor Changes

- d39d4e3: Initial tech-preview of the marketplace

### Patch Changes

- f16dd69: Refactore and update API, UI, and catalog types
- Updated dependencies [d39d4e3]
- Updated dependencies [f16dd69]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.1.0

## 0.0.9

### Patch Changes

- Updated dependencies [f310add]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.0.9

## 0.0.8

### Patch Changes

- 4e0ec06: add optional sorting, filtering, pagination to marketplace api
- Updated dependencies [4e0ec06]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.0.8

## 0.0.7

### Patch Changes

- 9a3c185: replace custom aggregation api endpoint with catalog entity-facets api
- Updated dependencies [9a3c185]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.0.7

## 0.0.6

### Patch Changes

- Updated dependencies [0bcb97f]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.0.6

## 0.0.5

### Patch Changes

- 381a250: Upgrade Backstage from 1.32.0 to 1.35.0
- Updated dependencies [381a250]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.0.5

## 0.0.4

### Patch Changes

- 113ff0d: Add new aggregation api in marketplace
- Updated dependencies [113ff0d]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.0.4

## 0.0.3

### Patch Changes

- 58c2d47: Add new endpoints in marketplace.
- Updated dependencies [58c2d47]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.0.3

## 0.0.2

### Patch Changes

- Updated dependencies [8c442b6]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.0.2

## 0.0.1

### Patch Changes

- 56f9484: release marketplace plugin
- Updated dependencies [56f9484]
  - @red-hat-developer-hub/backstage-plugin-marketplace-common@0.0.1
