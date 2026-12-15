# @red-hat-developer-hub/backstage-plugin-scorecard-backend

## 4.8.0

### Minor Changes

- c5f857d: Backstage version bump to v1.57.1

### Patch Changes

- Updated dependencies [c5f857d]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.8.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.8.0

## 4.7.0

### Minor Changes

- 35e4256: Backstage version bump to v1.56.4

### Patch Changes

- Updated dependencies [35e4256]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.7.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.7.0

## 4.6.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@4.6.1
- @red-hat-developer-hub/backstage-plugin-scorecard-node@4.6.1

## 4.6.0

### Minor Changes

- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

### Patch Changes

- Updated dependencies [0a42ebd]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.6.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.6.0

## 4.5.2

### Patch Changes

- fc01181: Add local development harnesses and contributor guides for the Scorecard plugin, backend, and metric modules. Tests cover the drill-down namespace query, the collectors route, and New Frontend System plugin wiring. No runtime behavior change.
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.5.2
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.5.2

## 4.5.1

### Patch Changes

- 7bf7e10: Fetch successive database windows when building drill-down results so catalog authorization and disabled-metric filtering can reach the eligible-result cap instead of stopping after the first 10,000 database rows.
- 7bf7e10: Exclude metrics disabled via `scorecard.disabledMetrics` or the `scorecard.io/disabled-metrics` entity annotation from homepage aggregations, aggregation time series, drill-down tables, and entity metric time series, so stale stored values are no longer shown after a metric is disabled.
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.5.1
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.5.1

## 4.5.0

### Patch Changes

- b8d8662: Correct weighted status score aggregation responses to return the thresholds used to classify
  the aggregate score. Drill-down `/metrics/:metricId/catalog/aggregations/entities` responses
  now include the underlying metric thresholds used to classify entity statuses. The entity rows
  are now consistent with statuses shown on entity scorecard page, while the aggregate card uses
  aggregation thresholds for its own scope. Entity-specific threshold annotation overrides can
  still affect an individual entity's status, but are not represented by the drill-down response's
  shared threshold set.
- Updated dependencies [dfcbf0d]
- Updated dependencies [b8d8662]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.5.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.5.0

## 4.4.2

### Patch Changes

- 25bdad6: Exclude metrics disabled via `scorecard.disabledMetrics` or the `scorecard.io/disabled-metrics` entity annotation from `getLatestEntityMetrics`, so stale stored values are no longer shown as scorecard cards after a metric is disabled.
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.4.2
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.4.2

## 4.4.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@4.4.1
- @red-hat-developer-hub/backstage-plugin-scorecard-node@4.4.1

## 4.4.0

### Patch Changes

- Updated dependencies [8c690d2]
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.4.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.4.0

## 4.3.1

### Patch Changes

- 52e46db: Fix config schema generation during `prepack` by using string literal aggregation types in `config.d.ts` instead of `typeof aggregationTypes.*` references that Backstage cannot resolve.
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.3.1
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.3.1

## 4.3.0

### Minor Changes

- 9c1936e: Add `GET /aggregations/:aggregationId/time-series` for daily scalar portfolio aggregation (`sum`, `average`, `max`, `min`, `count`). Returns aggregated metric values per UTC days. Days with no data are omitted. Aggregation type `statusGrouped` and `weightedStatusScore` return `400`. Sparkline metrics without a KPI block default to aggregation type `average`.

  Adds `metadata.visualization` type to `GET /aggregations/:aggregationId/metadata` response.

- 2bb0ec5: Entity time-series API (`GET /metrics/catalog/:kind/:namespace/:name/time-series`) now returns entity-resolved `thresholds` and per-point `thresholdEvaluation` (classified at read time against those current thresholds) so clients can render sparkline legends and chart colors without a separate snapshot call. Threshold evaluation failures are returned in the existing per-point `error` field. When entity threshold resolution fails (e.g. malformed annotation overrides), the response sets `thresholdsError` and omits `thresholds` instead of silently falling back to config/provider defaults; points are left unclassified (`thresholdEvaluation` null).
- 485fadb: Persist DORA collector data in the database and sync incrementally from the last watermark, so metrics reuse stored deployments, incidents, and pull requests instead of refetching the full window every time.

  The Jira `jira:doraIncidents` collector contract now requires `updatedSince` (ISO datetime) in the input and `updatedAt` (ISO datetime) on each incident in the output. Custom incident collector implementations must provide these fields.

- c380e6b: Skip scalar aggregation threshold coloring when no successful samples contributed (`total` is 0). Return a null display color and keep the card grey fallback. Scalar aggregation responses now include `aggregationChartDisplayColor` (threshold-derived chart color, or `null` when `total` is 0).

  **BREAKING**: Changed types in `scorecard-common` module:

  - `WeightedStatusScoreAggregationResult.aggregationChartDisplayColor` widened from `string` to `string | null`.
  - `ScalarAggregationResult` gained a required `aggregationChartDisplayColor: string | null` property.

  These changes are intentional: the API can return `null` when no samples contribute, and scalar KPI results now expose the same display-color field as weighted status score aggregations.

- fea86e8: Adds new endpoint `GET /metrics/:metricId/collectors` to list collector id and description for a metric. Composite metrics (like DORA) set optional `collectorIds` on `Metric` from config.

  **BREAKING**: `ScorecardCollectorsService` now includes `getCollectorMetadata`. The default implementation behind `scorecardCollectorsServiceRef` already provides it, so no change is required unless you registered your own factory for that ref — then implement the new method.

- a1c3eb3: Updated DORA Mean Time to Restore to Median Time to Restore.
- ff6683f: Add DORA metrics and a collectors framework for composing datasource data into metrics.

  - New `@red-hat-developer-hub/backstage-plugin-scorecard-backend-module-dora` with Deployment Frequency, Median Lead Time for Changes, Mean Time to Restore, and Change Failure Rate
  - New data collectors used by DORA: GitHub deployments, deployment workflow runs, and deployment pull requests; Jira incidents
  - Metric time-series API `/metrics/catalog/:kind/:namespace/:name/time-series`
  - Adds `defaultVisualization` to Metric metadata for sparkline

- ecb789b: Select one time-series point per UTC day in the database and include error-only days in the response.

  - Prefer the latest sample of the day, including calculation errors (`value: null` with `error`)
  - Widen `MetricTimeSeriesPoint` so `value` may be null and `error` is optional

- c7b7410: Adds an explicit collectors service factory. Updates default export to include it.
- f3f71a5: Add unit to metric and display it in threshold legend
- 50e1563: Add `scorecard.entityAnnotations.thresholds` (and global `entityAnnotations.enabled`) so administrators can disable or restrict per-entity threshold override annotations, using the same pattern as disabled-metrics annotation controls.
- a7a1b4a: Backstage version bump to v1.54.6

### Patch Changes

- f2662b4: Rename DORA-specific collector IDs to make their scope explicit and avoid conflicts with potential future generic collectors:

  - `github:deployments` -> `github:doraDeployments`
  - `github:deploymentWorkflowRuns` -> `github:doraDeploymentWorkflowRuns`
  - `github:deploymentPullRequests` -> `github:doraDeploymentPullRequests`
  - `jira:incidents` -> `jira:doraIncidents`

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
- Updated dependencies [c7b7410]
- Updated dependencies [f3f71a5]
- Updated dependencies [a7a1b4a]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.3.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.3.0

## 4.2.0

### Minor Changes

- e486f80: Implemented filter by `status` for scalar aggregation types (`sum`, `average`, `count`, `min`, `max`).

### Patch Changes

- Updated dependencies [e486f80]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.2.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.2.0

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
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.1.0

## 4.0.0

### Major Changes

- 8c14679: **BREAKING**: Scorecard provider configuration now lives under top-level `scorecard.metricProviders` instead of `scorecard.plugins`. Provider IDs must be `<datasource>.<providerName>` (no longer equal to the datasource alone). Entity annotations for thresholds use now the full metric ID instead of provider ID.

  Thresholds from configuration are determined by the most specific setting (**metric > provider**):

  1. `metricProviders.<datasource>.<providerName>.metrics.<metricName>.thresholds`
  2. `metricProviders.<datasource>.<providerName>.thresholds`

  Config keys are local names (no datasource prefix). Entity annotations use the full metric ID:
  `scorecard.io/<metricId>.thresholds.rules.<key>`.

  Filecheck provider ID is now `filecheck.fileExistence`; files move under `options`:

  ```diff
   scorecard:
  -  plugins:
  -    filecheck:
  -      files:
  -        license: LICENSE
  -        codeowners: CODEOWNERS
  -      thresholds: ...
  -      schedule: ...
  +  metricProviders:
  +    filecheck:
  +      fileExistence:
  +        options:
  +          files:
  +            license: LICENSE
  +            codeowners: CODEOWNERS
  +        thresholds: ...
  +        schedule: ...
  ```

  Migration from the previous `scorecard.plugins` layout:

  ```diff
   scorecard:
  -  plugins:
  +  metricProviders:
       github:
         openPRs:
           schedule: ...
           thresholds: ...
  ```

### Patch Changes

- Updated dependencies [8c14679]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.0.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.0.0

## 3.0.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@3.0.1
- @red-hat-developer-hub/backstage-plugin-scorecard-node@3.0.1

## 3.0.0

### Major Changes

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

- c7f89e7: Introduce `scorecardCollectorsExtensionPoint` for registering collectors to fetch data from different datasources, and `scorecardCollectorsServiceRef` for consuming collected data in metric providers `calculateMetrics` through `collect(...)`.
- 50447ac: Backstage version bump to v1.52.0

### Patch Changes

- Updated dependencies [c7f89e7]
- Updated dependencies [50447ac]
- Updated dependencies [6ea1575]
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@3.0.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@3.0.0

## 2.8.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.8.1
- @red-hat-developer-hub/backstage-plugin-scorecard-node@2.8.1

## 2.8.0

### Minor Changes

- 0d1ea32: create actions to list metrics and to get entity metrics
- 8c85bd4: Backstage version bump to v1.51.1

### Patch Changes

- efb4c4f: Replace deprecated uuid dependency with the Node.js built-in `crypto.randomUUID`.
- Updated dependencies [efb4c4f]
- Updated dependencies [8c85bd4]
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.8.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.8.0

## 2.7.9

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.9
- @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.9

## 2.7.8

### Patch Changes

- 6699550: Custom thresholds for filecheck, openssf, and dependabot are now
  configurable. Custom threshold handling has been centralized in
  `scorecard-backend`, you can define custom thresholds under
  `scorecard.plugins.<providerId>.thresholds`. Provider IDs typically
  follow the format `<datasource>.<metric>`.
- Updated dependencies [6699550]
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.8
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.8

## 2.7.7

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.7
- @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.7

## 2.7.6

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.6
- @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.6

## 2.7.5

### Patch Changes

- 5115044: ### Threshold validation

  Implemented threshold interval validation for Scorecard: joint coverage on the real line, gap detection and error messages, and overlap handling versus rule order (including aggregation KPI `options.thresholds` for `average`).

  ### Aggregation

  For **`type: average`** aggregations, **`result.averageScore`** returned by **`GET /aggregations/:aggregationId`** (and the same shape wherever it appears) is a **portfolio percentage in \[0, 100\]** with **one decimal place** — the same scale used for **`options.thresholds`** evaluation and the homepage donut.

  Previously **`averageScore`** was a **normalized ratio in \[0, 1\]** (rounded to **three** decimal places). Any consumer that treated the old value as a fraction and multiplied by **100** for display, or compared it to thresholds on a 0–100 scale without converting, must **stop scaling**: use **`averageScore`** directly as the percentage. If you stored historical API payloads, recompute or re-fetch rather than assuming the old fractional scale.

- Updated dependencies [5115044]
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.5
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.5

## 2.7.4

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.4
- @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.4

## 2.7.3

### Patch Changes

- 5148408: Migrated to Jest 30 as required by @backstage/cli 0.36.0.
- Updated dependencies [5148408]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.3
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.3

## 2.7.2

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.2
- @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.2

## 2.7.1

### Patch Changes

- 91e724f: Expose scorecard entity calculation health on drill-down and aggregation APIs, and align the drill-down warning plus homepage subheader with those counts.
- Updated dependencies [91e724f]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.1
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.1

## 2.7.0

### Minor Changes

- bf72ffc: Adds `**average**` as an aggregation KPI type alongside `**statusGrouped**`, with configurable `**options.statusScores**` and optional `**options.thresholds**` (same shape as metric thresholds) for homepage donut coloring against `**averageScore × 100**`, with built-in defaults when omitted.

### Patch Changes

- Updated dependencies [bf72ffc]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.0

## 2.6.0

### Minor Changes

- 4ecaacd: Add support for batch metric providers, allowing a single provider to handle multiple metrics efficiently. Introduce a new backend module for configurable file existence checks (filecheck.\*) that verify whether required files (like README, LICENSE, or CODEOWNERS) are present in a repository.

### Patch Changes

- Updated dependencies [4ecaacd]
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.6.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.6.0

## 2.5.2

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.5.2
- @red-hat-developer-hub/backstage-plugin-scorecard-node@2.5.2

## 2.5.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.5.1
- @red-hat-developer-hub/backstage-plugin-scorecard-node@2.5.1

## 2.5.0

### Minor Changes

- d706601: Backstage version bump to v1.49.3
- 55226c2: Introduces custom threshold rule icons that can be configured in `app-config.yaml`.
- bd5f3e8: added disable metric feature to the pull metric task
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

- c83b206: Adds the ability to drill down from aggregated scorecard KPIs to view the individual entities that contribute to the overall score. This enables managers and platform engineers to identify specific services impacting metrics and troubleshoot issues at the entity level.

### Patch Changes

- 4f483a6: Normalize entity owners to their full canonical reference when syncing. Catalog entities are able to define a short name or the full entity reference for group ownership. This can lead to inconsistent filtering as we utilize the full entity reference for users and groups
- 89b273f: Adds the ability to sort by status that was originally missed during the initial implementation of the drill down feature
- Updated dependencies [d706601]
- Updated dependencies [55226c2]
- Updated dependencies [243ad0a]
- Updated dependencies [c83b206]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.5.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.5.0

## 2.4.0

### Minor Changes

- 7062658: Introduces custom threshold rule keys and colors that can be configured in `app-config.yaml`.

### Patch Changes

- Updated dependencies [7062658]
- Updated dependencies [dc5e31a]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.4.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.4.0

## 2.3.5

### Patch Changes

- ab5f85a: Updated default schedule for pulling metrics to have `initialDelay` of 1 minute
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.3.5
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.3.5

## 2.3.4

### Patch Changes

- c964f4f: Fixed an issue when PullMetricsByProviderTask would fail when no entities in Catalog supported metric provider that was processed
- 4a3369f: Fix aggregated scorecard widgets view when entities are missing value or metric fetching fails.

  Refactor the /metrics/:metricId/catalog/aggregations endpoint to return an object of aggregated metrics instead of an array containing a single object.

- Updated dependencies [4a3369f]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.3.4
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.3.4

## 2.3.3

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.3.3
- @red-hat-developer-hub/backstage-plugin-scorecard-node@2.3.3

## 2.3.2

### Patch Changes

- 1f0b3b7: Include the missing config.d.ts files under the files section defined within the package.json
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.3.2
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.3.2

## 2.3.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.3.1
- @red-hat-developer-hub/backstage-plugin-scorecard-node@2.3.1

## 2.3.0

### Minor Changes

- 23e21ad: Added `metricIds` query parameter to the `/metrics` endpoint to filter metrics by metric IDs.

  Scorecard read permission are no longer needed to get available metrics for the `/metrics` endpoint.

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

- Updated dependencies [52b60ee]
- Updated dependencies [4e360d5]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.3.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.3.0

## 2.2.0

### Minor Changes

- f8fb8e4: Implemented saving metric `status` to the database. Added logic for saving `status` in the metric puller scheduler.

  **BREAKING**: Added method `getMetricType` to the `MetricProvider` interface and updated the `getMetric` method to use `getMetricType()` instead of hardcoded `type` values.

  ```diff
  export class MyMetricProvider implements MetricProvider {
  +  getMetricType(): 'number' {
  +    return 'number';
  +  }

    getMetric(): Metric<'number'> {
      return {
        id: this.getProviderId(),
        title: 'GitHub open PRs',
        description:
          'Current count of open Pull Requests for a given GitHub repository.',
  -      type: 'number',
  +      type: this.getMetricType(),
        history: true,
      };
    }
  }
  ```

- 4c2261f: Backstage version bump to v1.45.2

### Patch Changes

- Updated dependencies [f8fb8e4]
- Updated dependencies [4c2261f]
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.2.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.2.0

## 2.1.0

### Minor Changes

- 54465f3: Backstage version bump to v1.44.2

### Patch Changes

- Updated dependencies [54465f3]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.1.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.1.0

## 2.0.1

### Patch Changes

- 94050aa: Fixes scorecard conditional permissions and conditional access check for Catalog entity.
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.0.1
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.0.1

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

- Updated dependencies [5d447f1]
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.0.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.0.0

## 1.0.0

### Major Changes

- 6709132: Release the major version of Scorecard plugin

### Patch Changes

- 26ffba9: Fixed a bug which caused users without entity read access to still be able to view the scorecard metrics for this entity.
- Updated dependencies [6709132]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@1.0.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@1.0.0

## 0.2.0

### Minor Changes

- 0478b79: Unify provider IDs

## 0.1.0

### Minor Changes

- b5ec15c: First version of Scorecard plugin

### Patch Changes

- Updated dependencies [b5ec15c]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@0.1.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@0.1.0
