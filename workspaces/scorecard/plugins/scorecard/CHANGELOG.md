# @red-hat-developer-hub/backstage-plugin-scorecard

## 4.8.0

### Minor Changes

- c5f857d: Backstage version bump to v1.57.1

### Patch Changes

- Updated dependencies [c5f857d]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.8.0

## 4.7.0

### Minor Changes

- 35e4256: Backstage version bump to v1.56.4

### Patch Changes

- Updated dependencies [35e4256]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.7.0

## 4.6.1

### Patch Changes

- c161b0e: Keep the View data sources dialog Close action end-aligned under the RHDH theme DialogFooter row-reverse override.
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.6.1

## 4.6.0

### Minor Changes

- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

### Patch Changes

- Updated dependencies [0a42ebd]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.6.0

## 4.5.2

### Patch Changes

- fc01181: Add local development harnesses and contributor guides for the Scorecard plugin, backend, and metric modules. Tests cover the drill-down namespace query, the collectors route, and New Frontend System plugin wiring. No runtime behavior change.
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.5.2

## 4.5.1

### Patch Changes

- 97ef9ec: Drive the entity Scorecard tab Masonry column count from the tab content width (ResizeObserver) instead of viewport breakpoints, so cards densify without gaps and reflow when a docked app drawer (e.g. Quickstart) is open.
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.5.1

## 4.5.0

### Minor Changes

- 9bf0bea: Removed the transitional `/alpha` re-export of translations. Translations are available from the main entry point; the `./alpha` package export path is no longer provided.
- ba7839e: **BREAKING** Remove the fixed NFS homepage scorecard widgets. Use `home-page-widget:scorecard/scorecard-aggregated-card` (`ScorecardAggregatedCard`, title Scorecard) and set `aggregationId` in the card settings.

  Allow a custom aggregation id on an editable NFS Scorecard homepage card so it can target a KPI key or a metric id such as `github.openPRs`.

### Patch Changes

- 2d9734e: Moved scorecard status icon registration from the app's `/legacy` import into the plugin's own `IconBundleBlueprint` extension, so consuming apps no longer need to register scorecard-specific icons manually.
- b8d8662: Correct weighted status score aggregation responses to return the thresholds used to classify
  the aggregate score. Drill-down `/metrics/:metricId/catalog/aggregations/entities` responses
  now include the underlying metric thresholds used to classify entity statuses. The entity rows
  are now consistent with statuses shown on entity scorecard page, while the aggregate card uses
  aggregation thresholds for its own scope. Entity-specific threshold annotation overrides can
  still affect an individual entity's status, but are not represented by the drill-down response's
  shared threshold set.
- 223f9db: Import `ThemeConfig` from `@red-hat-developer-hub/backstage-plugin-theme/legacy` for theme `1.4.0`.
- 0e61d20: Show View data sources on all homepage and entity scorecard cards, not only sparklines. Non-composite metrics (including sparkline charts with no collectors) now list the metric check instead of an empty dialog. Aggregated cards show the check description; scalar/weighted/sparkline dialogs use the aggregated value and threshold status, while status-grouped cards show N/A for value and status. Translation keys `metricGroupCard.menuAriaLabel` and `metricGroupCard.viewDataSources` are now `card.menuAriaLabel` and `card.viewDataSources`.
- Updated dependencies [dfcbf0d]
- Updated dependencies [b8d8662]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.5.0

## 4.4.2

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@4.4.2

## 4.4.1

### Patch Changes

- f5f0d02: Updated translations for RHDH 2.1 (s3297).
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.4.1

## 4.4.0

### Minor Changes

- aabab35: Add sparkline charts on the entity Scorecard tab for metrics whose `defaultVisualization` is `sparkline` (for example DORA). Each card shows a 30-day trend, a threshold legend, and a View data sources dialog for collectors. Legend and line color come from the time-series threshold rules.
- 6037d87: Add sparkline charts on the Scorecard homepage for aggregations whose visualization is `sparkline` (for example DORA). Each card shows a 30-day trend and a threshold legend. Legend and line color come from the time-series threshold rules.

### Patch Changes

- 8c690d2: Remove unused package dependencies reported by knip. Add the missing `@backstage/config` dependency used by threshold config helpers.
- 73e2c67: Add a View data sources menu on homepage sparkline cards, next to the last-updated info button.
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.4.0

## 4.3.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@4.3.1

## 4.3.0

### Minor Changes

- c380e6b: Skip scalar aggregation threshold coloring when no successful samples contributed (`total` is 0). Return a null display color and keep the card grey fallback. Scalar aggregation responses now include `aggregationChartDisplayColor` (threshold-derived chart color, or `null` when `total` is 0).

  **BREAKING**: Changed types in `scorecard-common` module:

  - `WeightedStatusScoreAggregationResult.aggregationChartDisplayColor` widened from `string` to `string | null`.
  - `ScalarAggregationResult` gained a required `aggregationChartDisplayColor: string | null` property.

  These changes are intentional: the API can return `null` when no samples contribute, and scalar KPI results now expose the same display-color field as weighted status score aggregations.

- 628533c: Add optional `titleKey` and `descriptionKey` on Scorecard layout groups so group titles and descriptions from app-config can be translated, with fallback to the configured English strings.
- a1c3eb3: Updated DORA Mean Time to Restore to Median Time to Restore.
- ff6683f: Add DORA metrics and a collectors framework for composing datasource data into metrics.

  - New `@red-hat-developer-hub/backstage-plugin-scorecard-backend-module-dora` with Deployment Frequency, Median Lead Time for Changes, Mean Time to Restore, and Change Failure Rate
  - New data collectors used by DORA: GitHub deployments, deployment workflow runs, and deployment pull requests; Jira incidents
  - Metric time-series API `/metrics/catalog/:kind/:namespace/:name/time-series`
  - Adds `defaultVisualization` to Metric metadata for sparkline

- 08e6312: Render scalar aggregation KPI cards from result shape (`ScalarStatCard`) for sum, average, min, max, and count, including threshold status and an unsupported-shape fallback.
- f3f71a5: Add unit to metric and display it in threshold legend
- a7a1b4a: Backstage version bump to v1.54.6

### Patch Changes

- 1e93f4e: Add `HomePageWidgetBlueprint` for the README filecheck aggregated card so it appears in the NFS homepage add-widget dialog alongside the existing LICENSE and CODEOWNERS widgets.
- 0754805: Scalar aggregation KPI cards now use `result.aggregationChartDisplayColor` from the backend instead of re-evaluating threshold expressions on the frontend. Min/max scalar drill-down pages now default-sort the entities table by metric value (ascending for min, descending for max).
- 47ac76d: Export public `ScalarAggregationType` for scalar aggregation KPI types (`sum`, `average`, `count`, `min`, `max`).

  Add legacy app E2E coverage for scalar and statusGrouped homepage aggregation KPI cards, including reusable Playwright registration helpers and legacy homepage widget entries for scalar KPIs.

- Updated dependencies [9c1936e]
- Updated dependencies [2bb0ec5]
- Updated dependencies [485fadb]
- Updated dependencies [befccc2]
- Updated dependencies [c380e6b]
- Updated dependencies [fea86e8]
- Updated dependencies [ff6683f]
- Updated dependencies [ecb789b]
- Updated dependencies [47ac76d]
- Updated dependencies [f3f71a5]
- Updated dependencies [a7a1b4a]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.3.0

## 4.2.0

### Minor Changes

- e486f80: Implemented filter by `status` for scalar aggregation types (`sum`, `average`, `count`, `min`, `max`).

### Patch Changes

- Updated dependencies [e486f80]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.2.0

## 4.1.0

### Minor Changes

- 3af0fb2: This update introduces new scalar aggregation KPIs in the scorecard configuration, including:

  - **`sum`**: Single numeric total of latest metric values across owned entities
  - **`average`**: Mean of latest metric values across owned entities
  - **`max`**: Maximum latest metric value across owned entities
  - **`min`**: Minimum latest metric value across owned entities
  - **`count`**: Number of entities with a non-null latest stored value

### Patch Changes

- Updated dependencies [3af0fb2]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.1.0

## 4.0.0

### Patch Changes

- e9b1af3: Add scalprum config and default app configuration example
- Updated dependencies [8c14679]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.0.0

## 3.0.1

### Patch Changes

- e3fb07a: Export translations module as default for NFS auto-discovery
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@3.0.1

## 3.0.0

### Major Changes

- f4b8bd4: **BREAKING**: Graduated the New Frontend System (NFS) scorecard plugin to the stable entry point and simplified NFS feature registration.

  - NFS APIs move from `./alpha` to `.`; OFS APIs move to `./legacy` only (not re-exported from the main entry); translations remain at `./alpha`.
  - `scorecardCatalogModule` and `scorecardHomeModule` are removed. Entity tab, layout, and homepage widgets are now provided by the default `scorecardPlugin`. Keep only `scorecardTranslationsModule` as a separate app module.
  - Extension IDs move from the `catalog` / `home` namespaces to `scorecard` (for example `entity-content:catalog/entity-content-scorecard` → `entity-content:scorecard/entity-content-scorecard`). Update any `app.extensions` config accordingly. See the plugin README migration notes.

- 6ea1575: **BREAKING**: Rename aggregation KPI type `average` to `weightedStatusScore`.

  ### App config

  - `scorecard.aggregationKPIs.*.type`: `average` → `weightedStatusScore`

  ### `GET /aggregations/:aggregationId` API

  - `metadata.aggregationType`: `average` → `weightedStatusScore`
  - `result.averageScore` → `result.weightedStatusScore`
  - `result.averageWeightedSum` → `result.weightedStatusSum`
  - `result.averageMaxPossible` → `result.weightedStatusMaxPossible`

  ### Frontend translations (`metric.*`)

  Update any scorecard translation overrides that used the old `average*` keys:

  - `metric.averageCenterTooltipTotalLabel` → `metric.weightedStatusScoreCenterTooltipTotalLabel`
  - `metric.averageCenterTooltipMaxLabel` → `metric.weightedStatusScoreCenterTooltipMaxLabel`
  - `metric.averageCenterTooltipBreakdownRow_one` / `_other` → `metric.weightedStatusScoreCenterTooltipBreakdownRow_one` / `_other`
  - `metric.averageLegendTooltipEntitiesEach_one` / `_other` → `metric.weightedStatusScoreLegendTooltipEntitiesEach_one` / `_other`
  - `metric.averageLegendTooltipRowTotal` → `metric.weightedStatusScoreLegendTooltipRowTotal`

  The `averageLegendTooltip*` keys served the removed side-legend tooltip; the center donut tooltip uses the `weightedStatusScoreCenterTooltip*` keys (including per-status breakdown rows).

  ### UI `data-testid` values

  Update downstream e2e selectors that targeted the weighted-status-score card center label:

  - `average-card-center-percent` → `weighted-status-score-card-center-percent`
  - `average-card-center-percent-hit-area` → `weighted-status-score-card-center-percent-hit-area`

- dfb90b7: **BREAKING**: Standardize all metric and provider IDs from `snake_case` to `lowerCamelCase`.

  This aligns metric IDs with the naming convention used in `app-config.yaml` and the planned Scorecard design. For example, `github.open_prs` is now `github.openPRs`, `sonarqube.quality_gate` is now `sonarqube.qualityGate`, and `dependabot.alerts_critical` is now `dependabot.alertsCritical`.

  If you reference metric IDs in your `app-config.yaml` (e.g., in `metricId` fields or plugin schedule config keys), update them to use `lowerCamelCase`.

### Minor Changes

- 50447ac: Backstage version bump to v1.52.0
- f024236: Introduce a MetricGroupCard component that aggregates related metrics into threshold-based bucket tiles with a filterable data sources dialog. ScorecardEntityContentGridView to render grouped metrics as MetricGroupCards and ungrouped metrics as individual Scorecard cards using a Masonry layout. Add i18n keys across all supported locales and comprehensive unit tests for all new components.

### Patch Changes

- 83d8a47: Removed unused `ScorecardStylesProvider` component and `@mui/styles` dependency. JSS class-name isolation is no longer needed after the MUI5 migration.
- 963c98c: optimized how scorecard homepage is loaded
- Updated dependencies [50447ac]
- Updated dependencies [6ea1575]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@3.0.0

## 2.8.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.8.1

## 2.8.0

### Minor Changes

- 71cfae4: Add blueprint architecture for grouped scorecard layouts

  Implement blueprint pattern enabling platform engineers to configure grouped scorecard metrics via app-config.yaml. Layout extensions are auto-discovered through Backstage's New Frontend System (NFS).

- 8c85bd4: Backstage version bump to v1.51.1

### Patch Changes

- Updated dependencies [8c85bd4]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.8.0

## 2.7.9

### Patch Changes

- d86f9c6: Replace Material UI v4 imports with MUI v5 and scope JSS class names to prevent style collisions.
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.9

## 2.7.8

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.8

## 2.7.7

### Patch Changes

- 8414dbe: Fixes severity threshold category translation for custom thresholds
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.7

## 2.7.6

### Patch Changes

- 4b07772: Translations updated for de/es/fr/it/ja
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.6

## 2.7.5

### Patch Changes

- 5115044: ### Threshold validation

  Implemented threshold interval validation for Scorecard: joint coverage on the real line, gap detection and error messages, and overlap handling versus rule order (including aggregation KPI `options.thresholds` for `average`).

  ### Aggregation

  For **`type: average`** aggregations, **`result.averageScore`** returned by **`GET /aggregations/:aggregationId`** (and the same shape wherever it appears) is a **portfolio percentage in \[0, 100\]** with **one decimal place** — the same scale used for **`options.thresholds`** evaluation and the homepage donut.

  Previously **`averageScore`** was a **normalized ratio in \[0, 1\]** (rounded to **three** decimal places). Any consumer that treated the old value as a fraction and multiplied by **100** for display, or compared it to thresholds on a 0–100 scale without converting, must **stop scaling**: use **`averageScore`** directly as the percentage. If you stored historical API payloads, recompute or re-fetch rather than assuming the old fractional scale.

- 942a9ae: Fix average score card donut tooltip behavior and align pie chart tooltips
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.5

## 2.7.4

### Patch Changes

- 8c129da: Fix default layout for `AggregatedCardWithGithubFilecheckLicense`, `AggregatedCardWithGithubFilecheckCodeowners` and `AggregatedCardWithGithubOpenPrsWeighted` homepage scorecard cards at the new frontend system (NFS)
- 367195b: Fix drilldown page header showing raw provider title instead of the translated scorecard title
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.4

## 2.7.3

### Patch Changes

- 5148408: Migrated to Jest 30 as required by @backstage/cli 0.36.0.
- Updated dependencies [5148408]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.3

## 2.7.2

### Patch Changes

- 04e95fe: Add translations for new sonarqube module.
- 04e95fe: Add tooltip to Scorecard header to show titles that are longer then one line
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.2

## 2.7.1

### Patch Changes

- 91e724f: Expose scorecard entity calculation health on drill-down and aggregation APIs, and align the drill-down warning plus homepage subheader with those counts.
- Updated dependencies [91e724f]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.1

## 2.7.0

### Minor Changes

- bf72ffc: Adds `**average**` as an aggregation KPI type alongside `**statusGrouped**`, with configurable `**options.statusScores**` and optional `**options.thresholds**` (same shape as metric thresholds) for homepage donut coloring against `**averageScore × 100**`, with built-in defaults when omitted.

### Patch Changes

- Updated dependencies [bf72ffc]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.0

## 2.6.0

### Minor Changes

- 4ecaacd: Add support for batch metric providers, allowing a single provider to handle multiple metrics efficiently. Introduce a new backend module for configurable file existence checks (filecheck.\*) that verify whether required files (like README, LICENSE, or CODEOWNERS) are present in a repository.

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.6.0

## 2.5.2

### Patch Changes

- 501e099: Removed Backstage registration requirement for default Scorecard icons
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.5.2

## 2.5.1

### Patch Changes

- f6f7bcf: add threshold-based status colors to entities table
- 0fda0c7: fixed the scorecard-homepage-cards default layout for nfs
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.5.1

## 2.5.0

### Minor Changes

- d706601: Backstage version bump to v1.49.3
- 55226c2: Introduces custom threshold rule icons that can be configured in `app-config.yaml`.
- f13f583: Adding scorecardHomepage and metric page extension, also added e2e support in nfs
- 0d64361: Adds a Scorecard Entities page that allows users to drill down from aggregated scorecard KPIs to view the individual entities contributing to the overall score. The page displays entity-level metric values and status, enabling users to identify services impacting the metric and investigate issues more effectively.
- 243ad0a: Aggregated scorecards now use **aggregation IDs** and dedicated HTTP routes. The old catalog-aggregations URL still works but is **deprecated** (not removed).

  **Backend (`@red-hat-developer-hub/backstage-plugin-scorecard-backend`)**

  - **Deprecated:** `GET /metrics/:metricId/catalog/aggregations` — responses are unchanged, but the handler emits [RFC 8594](https://datatracker.ietf.org/doc/html/rfc8594) `Deprecation` and `Link` headers (alternate successor: `GET .../aggregations/:aggregationId`) and logs a warning. Prefer **`GET /aggregations/:aggregationId`** for new integrations.
  - **Added:** `GET /aggregations/:aggregationId` for aggregated results using configured aggregation.
  - **Added:** `GET /aggregations/:aggregationId/metadata` for KPI titles, descriptions, and aggregation metadata consumed by the UI.

  **Common (`@red-hat-developer-hub/backstage-plugin-scorecard-common`)**

  - Types and constants aligned with the aggregation config and new API shapes.

  **Frontend (`@red-hat-developer-hub/backstage-plugin-scorecard`)**

  - Homepage and aggregated flows resolve cards via **`aggregationId`**, fetch metadata from the new endpoint, and keep localized threshold and error strings where translation keys exist.

  **Action for adopters:** Configure aggregated scorecards with `aggregationId` values that match backend aggregation config, replace direct calls to `GET /metrics/:metricId/catalog/aggregations` with `GET /aggregations/:aggregationId` (and metadata if you need the same labels as the plugin UI).

- 99aa8ff: Added support for the New Frontend System (NFS), including an alpha export for NFS apps and a new `app-next` package.

### Patch Changes

- 6bd7c38: Enable sorting for all other columns in entities table
- ff005a3: add translation for the scorecard entities table status column
- afd7a1e: Update translations for Scorecard.
- 2667f70: Fix scorecard entity table column header Metric to Status
- Updated dependencies [d706601]
- Updated dependencies [55226c2]
- Updated dependencies [243ad0a]
- Updated dependencies [c83b206]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.5.0

## 2.4.0

### Minor Changes

- 7062658: Introduces custom threshold rule keys and colors that can be configured in `app-config.yaml`.

### Patch Changes

- 10aabb3: Fix tooltip display and error title clipping for some languages
- f6d5102: Translation updated for German and Spanish
- 34fc6c4: Fix Scorecard translations not working in cluster
- Updated dependencies [7062658]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.4.0

## 2.3.5

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.3.5

## 2.3.4

### Patch Changes

- 4a3369f: Fix aggregated scorecard widgets view when entities are missing value or metric fetching fails.

  Refactor the /metrics/:metricId/catalog/aggregations endpoint to return an object of aggregated metrics instead of an array containing a single object.

- Updated dependencies [4a3369f]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.3.4

## 2.3.3

### Patch Changes

- abd40c6: add missing translations for it and ja locales
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.3.3

## 2.3.2

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.3.2

## 2.3.1

### Patch Changes

- a2c7cce: Fix MUI styling issue
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.3.1

## 2.3.0

### Minor Changes

- 52b60ee: Added aggregated metric cards frontend
- 4e360d5: Implemented endpoint to aggregate metrics for scorecard metrics

  **BREAKING** Update attribute `value` in the `MetricResult` type and update validation to support `null` instead `undefined` for the updated attribute

  ```diff
  export type MetricResult = {
    id: string;
    status: 'success' | 'error';
    metadata: {
      title: string;
      description: string;
      type: MetricType;
      history?: boolean;
    };
    result: {
  -    value?: MetricValue;
  +    value: MetricValue | null;
      timestamp: string;
      thresholdResult: ThresholdResult;
    };
    error?: string;
  };
  ```

  **BREAKING** Update attribute `evaluation` in the `ThresholdResult` type and update validation to support `null` instead `undefined` for the updated attribute

  ```diff
  export type ThresholdResult = {
     status: 'success' | 'error';
  -  definition: ThresholdConfig | undefined;
  +  definition: ThresholdConfig | null;
     evaluation: string | undefined; // threshold key the expression evaluated to
     error?: string;
  };
  ```

### Patch Changes

- 9dee966: Integrated UI with backend aggregated api
- f74564d: Added 'it' and 'ja' i18n translation support and updated 'fr' translations.
- 6318931: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.12.0`.
- 61d0c34: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.11.0`.
- Updated dependencies [52b60ee]
- Updated dependencies [4e360d5]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.3.0

## 2.2.0

### Minor Changes

- 4c2261f: Backstage version bump to v1.45.2

### Patch Changes

- Updated dependencies [4c2261f]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.2.0

## 2.1.0

### Minor Changes

- 54465f3: Backstage version bump to v1.44.2

### Patch Changes

- Updated dependencies [54465f3]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.1.0

## 2.0.1

### Patch Changes

- 94050aa: Fixes scorecard conditional permissions and conditional access check for Catalog entity.
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.0.1

## 2.0.0

### Major Changes

- 5d447f1: **BREAKING**: The `supportsEntity` function has been replaced with `getCatalogFilter` for `MetricProvider`. The new function returns a catalog filter instead of taking an entity parameter and returning a boolean. This allows the plugin to query the catalog for entities that support the metric provider.

  These changes are **required** to your `MyMetricProvider`:

  ```diff
  export class MyMetricProvider implements MetricProvider {

  -  supportsEntity(entity: Entity): boolean {
  -    return entity.metadata.annotations?.['my/annotation'] !== undefined;
  -  }
  +  getCatalogFilter(): Record<string, string | symbol | (string | symbol)[]> {
  +    return {
  +      'metadata.annotations.my/annotation': CATALOG_FILTER_EXISTS,
  +    };
  +  }
  ```

  Implemented database support. Implemented scheduler to fetch metrics by provider and to cleanup outdated metrics from database.

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.0.0

## 1.0.0

### Major Changes

- 6709132: Release the major version of Scorecard plugin

### Patch Changes

- Updated dependencies [6709132]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@1.0.0

## 0.2.0

### Minor Changes

- 0478b79: Unify provider IDs

## 0.1.0

### Minor Changes

- fe2fa2d: Add internationalization (i18n) support with German, French and Spanish translations for the Scorecard plugin
- b5ec15c: First version of Scorecard plugin

### Patch Changes

- Updated dependencies [b5ec15c]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@0.1.0
