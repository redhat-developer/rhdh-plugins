# @red-hat-developer-hub/backstage-plugin-scorecard-common

## 4.8.0

### Minor Changes

- c5f857d: Backstage version bump to v1.57.1

## 4.7.0

### Minor Changes

- 35e4256: Backstage version bump to v1.56.4

## 4.6.1

## 4.6.0

### Minor Changes

- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

## 4.5.2

## 4.5.1

## 4.5.0

### Patch Changes

- dfcbf0d: Add missing `@public` release tags to all scorecard backend module exports and common types, and re-enable `ae-missing-release-tag` api-extractor warning.
- b8d8662: Correct weighted status score aggregation responses to return the thresholds used to classify
  the aggregate score. Drill-down `/metrics/:metricId/catalog/aggregations/entities` responses
  now include the underlying metric thresholds used to classify entity statuses. The entity rows
  are now consistent with statuses shown on entity scorecard page, while the aggregate card uses
  aggregation thresholds for its own scope. Entity-specific threshold annotation overrides can
  still affect an individual entity's status, but are not represented by the drill-down response's
  shared threshold set.

## 4.4.2

## 4.4.1

## 4.4.0

## 4.3.1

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

- ff6683f: Add DORA metrics and a collectors framework for composing datasource data into metrics.

  - New `@red-hat-developer-hub/backstage-plugin-scorecard-backend-module-dora` with Deployment Frequency, Median Lead Time for Changes, Mean Time to Restore, and Change Failure Rate
  - New data collectors used by DORA: GitHub deployments, deployment workflow runs, and deployment pull requests; Jira incidents
  - Metric time-series API `/metrics/catalog/:kind/:namespace/:name/time-series`
  - Adds `defaultVisualization` to Metric metadata for sparkline

- ecb789b: Select one time-series point per UTC day in the database and include error-only days in the response.

  - Prefer the latest sample of the day, including calculation errors (`value: null` with `error`)
  - Widen `MetricTimeSeriesPoint` so `value` may be null and `error` is optional

- f3f71a5: Add unit to metric and display it in threshold legend
- a7a1b4a: Backstage version bump to v1.54.6

### Patch Changes

- befccc2: Fix too general type name for aggregation point errors and update incorrect timestamp description
- 47ac76d: Export public `ScalarAggregationType` for scalar aggregation KPI types (`sum`, `average`, `count`, `min`, `max`).

  Add legacy app E2E coverage for scalar and statusGrouped homepage aggregation KPI cards, including reusable Playwright registration helpers and legacy homepage widget entries for scalar KPIs.

## 4.2.0

### Minor Changes

- e486f80: Implemented filter by `status` for scalar aggregation types (`sum`, `average`, `count`, `min`, `max`).

## 4.1.0

### Minor Changes

- 3af0fb2: This update introduces new scalar aggregation KPIs in the scorecard configuration, including:

  - **`sum`**: Single numeric total of latest metric values across owned entities
  - **`average`**: Mean of latest metric values across owned entities
  - **`max`**: Maximum latest metric value across owned entities
  - **`min`**: Minimum latest metric value across owned entities
  - **`count`**: Number of entities with a non-null latest stored value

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

## 3.0.1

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

### Minor Changes

- 50447ac: Backstage version bump to v1.52.0

## 2.8.1

## 2.8.0

### Minor Changes

- 8c85bd4: Backstage version bump to v1.51.1

## 2.7.9

## 2.7.8

## 2.7.7

## 2.7.6

## 2.7.5

## 2.7.4

## 2.7.3

### Patch Changes

- 5148408: Migrated to Jest 30 as required by @backstage/cli 0.36.0.

## 2.7.2

## 2.7.1

### Patch Changes

- 91e724f: Expose scorecard entity calculation health on drill-down and aggregation APIs, and align the drill-down warning plus homepage subheader with those counts.

## 2.7.0

### Minor Changes

- bf72ffc: Adds `**average**` as an aggregation KPI type alongside `**statusGrouped**`, with configurable `**options.statusScores**` and optional `**options.thresholds**` (same shape as metric thresholds) for homepage donut coloring against `**averageScore × 100**`, with built-in defaults when omitted.

## 2.6.0

## 2.5.2

## 2.5.1

## 2.5.0

### Minor Changes

- d706601: Backstage version bump to v1.49.3
- 55226c2: Introduces custom threshold rule icons that can be configured in `app-config.yaml`.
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

## 2.4.0

### Minor Changes

- 7062658: Introduces custom threshold rule keys and colors that can be configured in `app-config.yaml`.

## 2.3.5

## 2.3.4

### Patch Changes

- 4a3369f: Fix aggregated scorecard widgets view when entities are missing value or metric fetching fails.

  Refactor the /metrics/:metricId/catalog/aggregations endpoint to return an object of aggregated metrics instead of an array containing a single object.

## 2.3.3

## 2.3.2

## 2.3.1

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

## 2.2.0

### Minor Changes

- 4c2261f: Backstage version bump to v1.45.2

## 2.1.0

### Minor Changes

- 54465f3: Backstage version bump to v1.44.2

## 2.0.1

## 2.0.0

## 1.0.0

### Major Changes

- 6709132: Release the major version of Scorecard plugin

## 0.1.0

### Minor Changes

- b5ec15c: First version of Scorecard plugin
