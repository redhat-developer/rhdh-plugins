# @red-hat-developer-hub/backstage-plugin-adoption-insights

## 1.3.1

### Patch Changes

- 9e8cbb6: Refreshes `workspaces/adoption-insights/yarn.lock` so dependencies resolve to the newest versions their declared ranges allow, clearing 35 GitHub-advisory findings (13 high, 14 medium, 8 low). No `package.json` ranges change and Backstage-ecosystem packages stay put.

  https://redhat.atlassian.net/browse/RHIDP-20604

  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.3.1

## 1.3.0

### Minor Changes

- 2e53d8e: Add a Top Templates homepage card for the new frontend system. The card lists org-wide most-used software templates from Adoption Insights over the last 28 days, with rank, catalog name, template name, trend, and use count. The percent comes from `trend_percentage` when that field is present; a flat trend reads "No change" instead of "0%". The Top Plugins card shares that flat-trend label. Admins set `auto`, `hybrid`, or `curated` mode, row count, title, and pinned template entity refs through app-config `widgetLayout` props. Rows link to the scaffolder wizard. Templates the current user cannot read are omitted. Users without `adoption-insights.events.read` do not see the card on the homepage or in the Add Widget catalog.
- d720bcb: Add a Top TechDocs homepage card for the new frontend system. The card lists org-wide most-viewed TechDocs from Adoption Insights over the last 28 days, with rank, site name (from Adoption Insights enrichment when available), entity name, trend, and view count.

  `GET /api/adoption-insights/events?type=top_techdocs` now includes `trend` and `trend_percentage` on each row. `trend` is the TechDocs page-view counts per date bucket. `trend_percentage` compares the first bucket with the last. One bucket, or equal first and last buckets, is `0`. The card shows that percent when the field is present. A value that rounds to zero reads "No change". `grouping` chooses the bucket size; when it is omitted, the range length chooses it. `format=csv` includes the new fields.

  Admins set `auto`, `hybrid`, or `curated` mode, row count, title, and pinned catalog entity refs through app-config `widgetLayout` props. Rows link to the TechDocs reader; the docs index uses `techdocs:root` and links to `/docs`. Entities the current user cannot read are omitted. Users without `adoption-insights.events.read` do not see the card on the homepage or in the Add Widget catalog.

- 10ad1e9: Add a Top catalog entities homepage card for the new frontend system. The card lists org-wide most-viewed catalog entities from Adoption Insights over the last 28 days, with rank, catalog title, kind and namespace, trend, and view count.

  `GET /api/adoption-insights/events?type=top_catalog_entities` now includes `trend` and `trend_percentage` on each row. `trend` is the catalog-page visit counts per date bucket. `trend_percentage` compares the first bucket with the last. One bucket, or equal first and last buckets, is `0`. The card shows that percent when the field is present. A value that rounds to zero reads "No change". `grouping` chooses the bucket size; when it is omitted, the range length chooses it. `format=csv` includes the new fields.

  Admins set `auto`, `hybrid`, or `curated` mode, row count, title, and pinned entity refs through app-config `widgetLayout` props. Rows link to the catalog entity page. Entities the current user cannot read are omitted. An inaccessible pin does not take a display slot. The card still requests only `displayCount` ranked rows, so filtering can leave the list shorter than that count. Users without `adoption-insights.events.read` do not see the card on the homepage or in the Add Widget catalog.

- 9dd31e0: Backstage version bump to v1.57.4

### Patch Changes

- 2e0c274: Depend on app-react 2.1.1 so scaffolder template cards show estimated time saved from the backstage.io/time-saved annotation.
- Updated dependencies [9dd31e0]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.3.0

## 1.2.0

### Minor Changes

- d503c0c: Add a Top Plugins homepage card for the new frontend system. The card lists org-wide most-used plugins from Adoption Insights over the last 28 days, with rank, display name, plugin id, signed trend, and visit count. Admins set `auto`, `hybrid`, or `curated` mode, row count, title, pinned items, and extra plugin routes through app-config `widgetLayout` props. Users without `adoption-insights.events.read` do not see the card on the homepage or in the Add Widget catalog. Rows link to known in-app destinations and stay plain text when no route is known.
- 25b52dd: Show total estimated time saved for each template on the Top templates card.

  Custom translation resources need these keys:

  - `table.headers.totalEstimatedTimeSaved`
  - `table.timeSaved.minute_one`
  - `table.timeSaved.minute_other`
  - `table.timeSaved.hour_one`
  - `table.timeSaved.hour_other`
  - `table.timeSaved.day_one`
  - `table.timeSaved.day_other`

- 206ff3f: Backstage version bump to v1.56.4

### Patch Changes

- Updated dependencies [206ff3f]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.2.0

## 1.1.1

### Patch Changes

- d93f948: Prefix Adoption Insights MUI class names with `v5-` so host MUI v4 button styles no longer match dropdown menu items inside RHDH.
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.1.1

## 1.1.0

### Minor Changes

- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

### Patch Changes

- Updated dependencies [0a42ebd]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.1.0

## 1.0.4

### Patch Changes

- 7a0b7d2: Register the Adoption Insights nav entry through `SidebarItemBlueprint` in the `admin` group, and adopt RHDH app-defaults for the NFS demo app sidebar instead of a custom nav module.
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.0.4

## 1.0.3

### Patch Changes

- ea52ee5: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.15.0`.
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.0.3

## 1.0.2

### Patch Changes

- f5f0d02: Updated translations for RHDH 2.1 (s3297).
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.0.2

## 1.0.1

### Patch Changes

- 0d097ce: The Adoption Insights page is only shown when the user is authorized for `adoption-insights.events.read`.
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.0.1

## 1.0.0

### Major Changes

- b4476cf: **BREAKING:** Graduate NFS plugin exports from `/alpha` to the primary package entry point. OFS exports move to `/legacy`. Translations remain available at `/alpha`.

  NFS apps should import plugins from the package root instead of `/alpha`. Legacy OFS apps should import from `/legacy`.

### Minor Changes

- 8a42ace: Backstage version bump to v1.54.6

### Patch Changes

- e0d0d5f: Cover the new frontend system wiring with createExtensionTester: the page's path, title and route ref, and that both the page and the API extension are registered on the plugin. The existing alpha tests all pass against a plugin whose extensions array is empty, which is one of the two ways an NFS plugin fails silently.
- Updated dependencies [8a42ace]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.0.0

## 0.9.1

### Patch Changes

- e3fb07a: Export translations module as default for NFS auto-discovery
- d623d36: Refreshed `yarn.lock` to align resolved dependency versions.
- Updated dependencies [d623d36]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.9.1

## 0.9.0

### Minor Changes

- 8af2af2: Backstage version bump to v1.52.0

### Patch Changes

- f8f09d1: Fix four accessibility violations (aria-input-field-name, button-name, color-contrast, svg-img-alt) and remove suppression filter from e2e accessibility tests.
- Updated dependencies [8af2af2]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.9.0

## 0.8.4

### Patch Changes

- 6d0a82b: Bump `@red-hat-developer-hub/backstage-plugin-theme` to `^0.14.11` to fix broken `config.d.ts` in earlier versions.
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.8.4

## 0.8.3

### Patch Changes

- fc1b00d: Expose the Alpha Scalprum module and `adoptionInsightsTranslations` for dynamic plugins, and register `translationResources` in `app-config.dynamic.yaml` for loading translations from the Alpha bundle.
- f5e1232: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.14.0`.
- 2465411: Replace Material UI v4 imports with MUI v5
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.8.3

## 0.8.2

### Patch Changes

- 4b07772: Translations updated for de/es/fr/it/ja
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.8.2

## 0.8.1

### Patch Changes

- 5148408: Migrated to Jest 30 as required by @backstage/cli 0.36.0.
- Updated dependencies [5148408]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.8.1

## 0.8.0

### Minor Changes

- 4526035: Backstage version bump to v1.49.3

### Patch Changes

- Updated dependencies [4526035]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.8.0

## 0.7.1

### Patch Changes

- fcc50b6: The Adoption Insights "Missing Permission" page was linking to GitHub repository documentation. This has been updated to point to the official Red Hat Developer Hub product documentation instead.
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.7.1

## 0.7.0

### Minor Changes

- b58b43d: Migrated Adoption Insights and Adoption Insights Analytics Module to New Frontend System
- e3e959d: Use readable entity titles in Adoption Insights widgets
- 0f66c7c: Backstage version bump to v1.47.3

### Patch Changes

- 5c82367: normalize event timestamps to UTC and fix frontend date parsing
- f6d5102: Translation updated for German and Spanish
- afd7a1e: Update translations for Adoption Insights.
- Updated dependencies [0f66c7c]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.7.0

## 0.6.2

### Patch Changes

- f74564d: Added 'ja' i18n support and updated 'it' and 'fr' translation strings.
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.6.2

## 0.6.1

### Patch Changes

- 2e866af: Updated to 4-digit year format for all dates
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.6.1

## 0.6.0

### Minor Changes

- 77529c3: Backstage version bump to v1.45.2

### Patch Changes

- 5918787: Add page title to the adoption insights page
- d13d824: Add translation support for DateRangePicker component. Fixed hardcoded "Date range", "Start date", and "End date" text by implementing proper i18n support with translation keys and updated all language files (German, Spanish, French, Italian).
- 4e14f2f: Fix FilterDropdown to show translated "All" option. When "All" is selected in the catalog entities filter dropdown, it now displays the translated text (e.g., "Tous" in French) instead of always showing "All" in English.
- c88e68e: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.11.0`.
- Updated dependencies [77529c3]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.6.0

## 0.5.0

### Minor Changes

- 44dd4f2: Backstage version bump to v1.44.2

### Patch Changes

- Updated dependencies [44dd4f2]
- Updated dependencies [40b80fe]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.5.0

## 0.4.1

### Patch Changes

- d3ab6a9: fixed scaling issues
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.4.1

## 0.3.2

### Patch Changes

- f86957a: Improve card styling consistency with Backstage design system

  - Remove explicit borders from CardWrapper component to match standard Backstage card styling
  - Replace custom border styling with Material-UI Paper elevation system for consistent visual appearance
  - Update Divider component to use default styling without custom borders

## 0.3.1

### Patch Changes

- fb54d82: safely parse the date so it works in different Node.js/browser environments

## 0.3.0

### Minor Changes

- 2470f72: Add internationalization (i18n) support with German and French translations.
- 6673ba3: Backstage version bump to v1.42.5

### Patch Changes

- 192c262: Update label from techdocs to TechDocs in UI
- 67e9f96: Fixed CSV export filename to include timestamp for better file identification and to avoid naming conflicts. Active Users CSV exports now use format "active_users_YYYY-MM-DD_HH-mm-ss-SSS.csv" instead of generic "active_users"
- 25fcc52: Pagination and title consistency improvements:

  - Fixed dynamic "Top X" pagination options to adapt to actual item count, resolving misleading filter options when dataset is smaller than defaults
  - Added "All" option for datasets smaller than maxDefaultOption (20 items)
  - Improved component title consistency across the UI

- e7f6aba: Fixed Adoption Insights header background color by removing custom background style override that was causing wrong theming
- 617de8b: - Fixed confusing text in ActiveUsers and Searches components by replacing "were conducted" with professional analytics terminology
  - Updated text to use "Average peak active user count" and "Average search count" for better clarity
  - Enhanced time period text to properly handle all grouping types (hourly, daily, weekly, monthly) instead of only supporting hour and day
- 0dd7b78: Align legends in Active users card, display trends on initial load, and remove empty space in no results card
- b887a58: French translation updated
- 5eeb69a: Updated dependency `@mui/lab` to `5.0.0-alpha.177`.
  Updated dependency `date-fns-tz` to `1.3.8`.
- 86cf463: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.10.0`.
- c2501eb: Updated dependency `@mui/icons-material` to `5.18.0`.
  Updated dependency `@mui/material` to `5.18.0`.
- Updated dependencies [6673ba3]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.4.0

## 0.2.1

### Patch Changes

- 38372b3: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.9.0`.
- 586901c: Timezone Fixes for Consistent Data Grouping and Display

  - Backend now accepts an explicit timezone parameter from the frontend instead of relying on Intl.DateTimeFormat().resolvedOptions().timeZone.
  - This eliminates discrepancies between frontend simulation and backend processing.
  - Accurate Date Range Construction
  - Updated PostgreSQL query to respect user timezone.
  - Tooltips now show formatted times based on user's selected timeszone.

## 0.2.0

### Minor Changes

- 3a80c30: Backstage version bump to v1.39.1

### Patch Changes

- 3f93232: Updated dependency `@mui/icons-material` to `5.17.1`.
  Updated dependency `@mui/material` to `5.17.1`.
  Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.8.0`.
- Updated dependencies [3a80c30]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.3.0

## 0.1.0

### Minor Changes

- a66e0b0: Backstage version bump to v1.36.1

### Patch Changes

- Updated dependencies [a66e0b0]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.2.0

## 0.0.4

### Patch Changes

- 16ecc8f: Updated dependency `@mui/lab` to `5.0.0-alpha.176`.

## 0.0.3

### Patch Changes

- 6922e2b: Improved error management for API failures

## 0.0.2

### Patch Changes

- 480aa8e: Release Adoption insights plugin
- Updated dependencies [480aa8e]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.1.1
