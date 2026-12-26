# @red-hat-developer-hub/backstage-plugin-homepage

## 3.3.1

### Patch Changes

- 7be446f: Updated dependency `@testing-library/user-event` to `14.6.15`.

## 3.3.0

### Minor Changes

- 2692c50: Backstage version bump to v1.57.4

### Patch Changes

- 5528224: Updated dependency `@testing-library/user-event` to `14.6.13`.
- bbe163b: Rename the top-visited-card default display title to "My Most Visited".
- Updated dependencies [2692c50]
  - @red-hat-developer-hub/backstage-plugin-homepage-common@0.8.0

## 3.2.1

### Patch Changes

- 8620b76: Updated dependency `@testing-library/user-event` to `14.6.8`.

## 3.2.0

### Minor Changes

- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

### Patch Changes

- Updated dependencies [0a42ebd]
  - @red-hat-developer-hub/backstage-plugin-homepage-common@0.7.0

## 3.1.0

### Minor Changes

- d471129: Allow a read-only NFS homepage to forward widget props from `widgetLayout`, including several copies of the same widget with different props.

### Patch Changes

- a669321: Updated dependency `@testing-library/user-event` to `14.6.7`.

## 3.0.0

### Major Changes

- 860ea4f: Remove the `/legacy` subpath export and the legacy frontend system plugin implementation.

### Minor Changes

- ad959e1: Give the homepage NFS plugin its own configurable page (`page:homepage`) so it works without community `@backstage/plugin-home`, and apply persona-based `homepage.defaultWidgets` filtering only on that page via homepage-backend. When `homepageHomeModule` is installed, the same widgets are also registered on community `page:home` (without the RH layout / homepage-backend filtering). Community `page:home` and `page:homepage` can be enabled or disabled independently via app-config.

### Patch Changes

- d378db5: Remove the deprecated `/alpha` subpath export now that NFS modules have graduated to the primary package entry point.
- f5f0d02: Updated translations for RHDH 2.1 (s3297).

## 2.0.0

### Major Changes

- b6a2508: **BREAKING:** Graduate NFS homepage exports from `/alpha` to the primary entry point, and move OFS exports to `./legacy`.
  `/alpha` now only re-exports translations.

  Note: Dynamic plugin config must use `module: Legacy` now.

### Minor Changes

- 5f73bdc: Backstage version bump to v1.54.6

### Patch Changes

- 95238a4: Updated peerDependency `react-router-dom` from `6.30.4` to `6.30.6` so it matches the workspace lockfile.
- Updated dependencies [5f73bdc]
  - @red-hat-developer-hub/backstage-plugin-homepage-common@0.6.0

## 1.18.0

### Minor Changes

- a98b8cd: Backstage version bump to v1.54.0

### Patch Changes

- fb31c7c: Updated dependency `react-grid-layout` to `1.5.4`.
- Updated dependencies [a98b8cd]
  - @red-hat-developer-hub/backstage-plugin-homepage-common@0.5.0

## 1.17.1

### Patch Changes

- e3fb07a: Export translations module as default for NFS auto-discovery

## 1.17.0

### Minor Changes

- a6fced5: Backstage version bump to v1.52.1

### Patch Changes

- Updated dependencies [a6fced5]
  - @red-hat-developer-hub/backstage-plugin-homepage-common@0.4.0

## 1.16.1

### Patch Changes

- cc5ab93: optimized how homepage layout is loaded
- 83d8a47: Removed unused `HomePageStylesProvider` component and `@mui/styles` dependency. JSS class-name isolation is no longer needed after the MUI5 migration.

## 1.16.0

### Minor Changes

- ef8da5a: Change plugin id to homepage

### Patch Changes

- 6d0a82b: Bump `@red-hat-developer-hub/backstage-plugin-theme` to `^0.14.11` to fix broken `config.d.ts` in earlier versions.
- 0186e63: Add `unless` exclusion block and `tags` for RBAC conditional policy filtering to homepage default widgets.

  `unless` is the denylist counterpart to `if` — it uses the same shape (`users`, `groups`, `permissions`) and hides a widget when any condition matches. Deny wins over `if`, and on group nodes it prunes the entire subtree.

  `tags` is an optional string array on leaf nodes (e.g. `['admin', 'developer']`) used with the new `HAS_TAG` permission rule for RBAC conditional filtering. Widgets without tags bypass tag-based filtering.

- Updated dependencies [0186e63]
  - @red-hat-developer-hub/backstage-plugin-homepage-common@0.3.0

## 1.15.0

### Minor Changes

- a25f33d: Renamed the frontend homepage plugin from `@red-hat-developer-hub/backstage-plugin-dynamic-home-page` to `@red-hat-developer-hub/backstage-plugin-homepage` for consistency with the sibling `homepage-backend` and `homepage-common` packages.

### Patch Changes

- 695f632: Updated dependency `react-use` to `17.6.1`.
- e234b36: Updated dependency `@scalprum/react-core` to `0.11.3`.
  Updated dependency `react-router-dom` to `6.30.4`.
- Updated dependencies [a25f33d]
  - @red-hat-developer-hub/backstage-plugin-homepage-common@0.2.1

## 1.14.0

### Minor Changes

- 1aa10e7: Backsatge version bump to v1.51.0

### Patch Changes

- f55172d: Replace Material UI v4 with MUI v5 and scope JSS class names to prevent style collisions.
  Fix double border issue in the widgets
- Updated dependencies [1aa10e7]
  - @red-hat-developer-hub/backstage-plugin-homepage-common@0.2.0

## 1.13.4

### Patch Changes

- ab8323b: Fix issue that defaul widget props are ignored when customization is enabled.

## 1.13.3

### Patch Changes

- cab7be4: When default widgets are configured, but no widgets (an empty array) is returned show an empty state. Rename the translations from cards to widgets and remove the mount point hint from the error messages. (Some translations will be improved with the next translations update.)

## 1.13.2

### Patch Changes

- Updated dependencies [faf1cbd]
  - @red-hat-developer-hub/backstage-plugin-homepage-common@0.1.2

## 1.13.1

### Patch Changes

- 5148408: Migrated to Jest 30 as required by @backstage/cli 0.36.0.
- Updated dependencies [5148408]
  - @red-hat-developer-hub/backstage-plugin-homepage-common@0.1.1

## 1.13.0

### Minor Changes

- a5a1846: Homepage default content is now resolved through a new backend with RBAC, widget-oriented configuration, and translated titles. Bumps `@red-hat-developer-hub/backstage-plugin-theme` to `^0.14.1`.

  **`@red-hat-developer-hub/backstage-plugin-dynamic-home-page`**

  - Load default widgets from the homepage backend API (permission-aware), with a frontend API client and hooks.

  **`@red-hat-developer-hub/backstage-plugin-homepage-backend` and `@red-hat-developer-hub/backstage-plugin-homepage-common`**

  - Initial release: backend resolves default widgets using user context, `if` conditions; shared types and permission definitions live in homepage-common.

### Patch Changes

- Updated dependencies [a5a1846]
  - @red-hat-developer-hub/backstage-plugin-homepage-common@0.1.0

## 1.12.0

### Minor Changes

- e8780ce: Backstage version bump to v1.49.3

### Patch Changes

- 7ea283a: fixes the responsiveness issue of the customizable home-page
- 4e40bf1: Fix misleading entity count in EntitySection card link

## 1.11.0

### Minor Changes

- abc7289: Migrate dynamic homepage to NFS

### Patch Changes

- cf8ee79: Enhance home page layout adaptability when QuickStart is displayed.

  Updated the homepage layout logic to utilize container width monitoring rather than relying on viewport-based Grid breakpoints. This change ensures the illustration card seamlessly switches to a vertical stack when the QuickStart drawer is open, independent of the user's screen resolution.

  Additionally, introduced scrollbars to the onboarding, software catalog, and template sections for improved navigation and usability.

## 1.10.6

### Patch Changes

- b0d352a: Fixed entity cards in "Explore Your Software Catalog" section to display `metadata.title` when available, falling back to `metadata.name` only if title is not set

## 1.10.5

### Patch Changes

- 802696c: UI polish and tag interaction improvements on Home page

## 1.10.4

### Patch Changes

- 2f39369: Fix inconsistent usage of resource kind chip on template homepage

## 1.10.3

### Patch Changes

- f74564d: Added 'it' and 'ja' i18n support and updated 'fr' translation strings.
- 21d555b: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.12.0`.
- b4c913a: Updated dependency `react-router-dom` to `6.30.3`.

## 1.10.2

### Patch Changes

- 777de64: Updated dependency `@scalprum/react-core` to `0.11.1`.
  Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.11.0`.

## 1.10.1

### Patch Changes

- 1d11800: Updated dependency `react-grid-layout` to `1.5.3`.
  Updated dependency `tss-react` to `4.9.20`.

## 1.10.0

### Minor Changes

- 2998c31: Backstage version bump to v1.45.3

### Patch Changes

- c6c029b: allow base64 image in quick access icons
- 09c378a: Updated dependency `react-router-dom` to `6.30.2`.
  Updated dependency `@types/react-grid-layout` to `1.3.6`.

## 1.9.4

### Patch Changes

- 4758d94: allow base64 image in quick access icons

## 1.9.3

### Patch Changes

- b62354f: Fixes an issue with the customizable home page that cards of the same mount point could not be displayed multiple times.

  To enable this feature it is still required to change the home page mount point to `DynamicCustomizableHomePage`.

  For these customizations the mount points requires also a `config.id` (unique identifier) and `config.title` to be displayed in the "Add widget" dialog. An additional `config.description` can be configured as well.

  When customization is disabled mount points with an `config.layout` and these without a `config.id` for backward compatibility will be shown.

- 40b80fe: Change "lifecycle" to active in catalog.yaml

## 1.9.2

### Patch Changes

- 52f82ec: update quickaccess card's icon rendering logic
- b8fb354: Updated dependency `@testing-library/jest-dom` to `6.9.1`.

## 1.9.1

### Patch Changes

- dd5350f: French translation updated

## 1.9.0

### Minor Changes

- 1e6b861: Add customizable homepage functionality with drag, drop, resize, and widget management capabilities

## 1.8.0

### Minor Changes

- 8b64e16: Add internationalization (i18n) support with German, French, Italian, and Spanish translations.

### Patch Changes

- a994094: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.10.0`.

## 1.7.0

### Minor Changes

- 7ebc8d3: Backstage version bump to v1.42.5

### Patch Changes

- 670728c: Updated dependency `@testing-library/jest-dom` to `6.8.0`.

## 1.6.0

### Minor Changes

- 02ab635: Backstage version bump to v1.41.2

## 1.5.5

### Patch Changes

- 518a20a: Added external link icon to Read documentaion and updated homepage greetings
- 4fc279c: Updated dependency `@testing-library/jest-dom` to `6.7.0`.

## 1.5.4

### Patch Changes

- 1e01b31: Updated dependency `@testing-library/jest-dom` to `6.6.4`.

## 1.5.3

### Patch Changes

- 36c64da: Fixed homepage title which was not respecting the title received through configuration.

## 1.5.2

### Patch Changes

- 041b242: Updated dependency `@mui/icons-material` to `5.18.0`.
  Updated dependency `@mui/material` to `5.18.0`.
  Updated dependency `@mui/styles` to `5.18.0`.
- 9dc8c46: Updated dependency `tss-react` to `4.9.19`.

## 1.5.1

### Patch Changes

- 3282796: Default homepage cards update to new design
- 33ab96f: Updated dependency `react-grid-layout` to `1.5.2`.

## 1.5.0

### Minor Changes

- 6681eb9: Bump to backstage version 1.39.1

### Patch Changes

- 4face49: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.9.0`.

## 1.4.2

### Patch Changes

- 002f7c9: Updated dependency `@testing-library/user-event` to `14.6.1`.
- 593ed08: Updated dependency `@mui/icons-material` to `5.17.1`.
  Updated dependency `@mui/material` to `5.17.1`.
  Updated dependency `@mui/styles` to `5.17.1`.
  Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.8.0`.

## 1.4.1

### Patch Changes

- 70fe697: Updated dependency `@scalprum/react-core` to `0.9.5`.
  Updated dependency `tss-react` to `4.9.18`.
  Updated dependency `react-router-dom` to `6.30.1`.

## 1.4.0

### Minor Changes

- 8915566: added new homepage cards - explore, catalog and templates

## 1.3.3

### Patch Changes

- 93e16a8: Correcting the home page title for `Recent Visits` and `Top Visits` on initial load and page reload.
- f691b55: Updated dependency `tss-react` to `4.9.17`.

## 1.3.2

### Patch Changes

- a9e5f32: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.6.0`.

## 1.3.1

### Patch Changes

- a5b2c24: Updated dependency `tss-react` to `4.9.16`.
- 00db670: Updated dependency `react-grid-layout` to `1.5.1`.

## 1.3.0

### Minor Changes

- d602553: Backstage version bump to v1.36.1

## 1.2.0

### Minor Changes

- a75760c: add the ability to let users customize their homepage grid layout using the [Backstage Customizable homepage component](https://github.com/backstage/backstage/blob/master/plugins/home/README.md#customizable-home-page).

  This change does not affect the original `HomePage` as it introduces this new capability through new components. So, the user has a choice of choosing its HomePage implementation via the plugin configuration (dynamic routes).

### Patch Changes

- 1a25bba: Updated dependency `react-router-dom` to `6.30.0`.
- 3dce00f: Updated dependency `react-router-dom` to `6.29.0`.
- 680ede5: Updated dependency `@mui/icons-material` to `5.16.14`.
  Updated dependency `@mui/styles` to `5.16.14`.
  Updated dependency `@mui/material` to `5.16.14`.
  Updated dependency `@mui/styled-engine` to `5.16.14`.

## 1.1.0

### Minor Changes

- 4d622ad: - Added support to show also the the username (`displayName` from the user catalog entity) in the header title.
  - Added additional options to show the local time and a worldclock to the header.
  - Added a new `WorldClock` card based on the Home plugin `HeaderWorldClock` component to show additional clocks/timezones also in the home page content area.
- c376011: Upgrade Backstage from 0.32.0 to 1.35.0

### Patch Changes

- 34c138c: Updated dependency `react-router-dom` to `6.28.2`.
- bc85b86: Updated dependency `tss-react` to `4.9.15`.

## 1.0.3

### Patch Changes

- f627fd2: Updated dependency `@mui/icons-material` to `5.16.13`.
  Updated dependency `@mui/material` to `5.16.13`.
  Updated dependency `@mui/styles` to `5.16.13`.
- 7374542: Updated dependency `react-router-dom` to `6.28.1`.

## 1.0.2

### Patch Changes

- 552dd0e: Updated dependency `react-grid-layout` to `1.5.0`.
- e9e670c: Updated dependency `@mui/material` to `5.16.11`.
  Updated dependency `@mui/styles` to `5.16.11`.
- 18547a0: Updated dependency `msw` to `1.3.5`.
- 531bd4b: Updated dependency `react-router-dom` to `6.28.0`.
- d6c3908: Updated dependency `tss-react` to `4.9.14`.
- f534007: Updated dependency `react-use` to `17.6.0`.

## 1.0.1

### Patch Changes

- 849e0c7: Update dependencies (@scalprum/react-core from 0.8 to 0.9 and tss-react)

## 1.0.0

### Major Changes

- a5e2e8e: prepare support for top and recently visited cards

## 0.0.1

### Patch Changes

- 0de827a: Migrate dynamic-home-page plugin from showcase
