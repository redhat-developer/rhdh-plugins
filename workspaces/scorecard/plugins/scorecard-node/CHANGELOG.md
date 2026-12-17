# @red-hat-developer-hub/backstage-plugin-scorecard-node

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

- @red-hat-developer-hub/backstage-plugin-scorecard-common@4.6.1

## 4.6.0

### Minor Changes

- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

### Patch Changes

- Updated dependencies [0a42ebd]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.6.0

## 4.5.2

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@4.5.2

## 4.5.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@4.5.1

## 4.5.0

### Patch Changes

- dfcbf0d: Add missing `@public` release tags to all scorecard backend module exports and common types, and re-enable `ae-missing-release-tag` api-extractor warning.
- Updated dependencies [dfcbf0d]
- Updated dependencies [b8d8662]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.5.0

## 4.4.2

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@4.4.2

## 4.4.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@4.4.1

## 4.4.0

### Patch Changes

- 8c690d2: Remove unused package dependencies reported by knip. Add the missing `@backstage/config` dependency used by threshold config helpers.
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.4.0

## 4.3.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@4.3.1

## 4.3.0

### Minor Changes

- 485fadb: Persist DORA collector data in the database and sync incrementally from the last watermark, so metrics reuse stored deployments, incidents, and pull requests instead of refetching the full window every time.

  The Jira `jira:doraIncidents` collector contract now requires `updatedSince` (ISO datetime) in the input and `updatedAt` (ISO datetime) on each incident in the output. Custom incident collector implementations must provide these fields.

- fea86e8: Adds new endpoint `GET /metrics/:metricId/collectors` to list collector id and description for a metric. Composite metrics (like DORA) set optional `collectorIds` on `Metric` from config.

  **BREAKING**: `ScorecardCollectorsService` now includes `getCollectorMetadata`. The default implementation behind `scorecardCollectorsServiceRef` already provides it, so no change is required unless you registered your own factory for that ref — then implement the new method.

- c7b7410: Adds an explicit collectors service factory. Updates default export to include it.
- a7a1b4a: Backstage version bump to v1.54.6

### Patch Changes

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

### Patch Changes

- Updated dependencies [e486f80]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.2.0

## 4.1.0

### Patch Changes

- Updated dependencies [3af0fb2]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.1.0

## 4.0.0

### Patch Changes

- Updated dependencies [8c14679]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.0.0

## 3.0.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@3.0.1

## 3.0.0

### Minor Changes

- c7f89e7: Introduce `scorecardCollectorsExtensionPoint` for registering collectors to fetch data from different datasources, and `scorecardCollectorsServiceRef` for consuming collected data in metric providers `calculateMetrics` through `collect(...)`.
- 50447ac: Backstage version bump to v1.52.0

### Patch Changes

- Updated dependencies [50447ac]
- Updated dependencies [6ea1575]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@3.0.0

## 2.8.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.8.1

## 2.8.0

### Minor Changes

- 8c85bd4: Backstage version bump to v1.51.1

### Patch Changes

- efb4c4f: Remove unused uuid dependency
- Updated dependencies [8c85bd4]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.8.0

## 2.7.9

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.9

## 2.7.8

### Patch Changes

- 6699550: Custom thresholds for filecheck, openssf, and dependabot are now
  configurable. Custom threshold handling has been centralized in
  `scorecard-backend`, you can define custom thresholds under
  `scorecard.plugins.<providerId>.thresholds`. Provider IDs typically
  follow the format `<datasource>.<metric>`.
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.8

## 2.7.7

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.7

## 2.7.6

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.6

## 2.7.5

### Patch Changes

- 5115044: ### Threshold validation

  Implemented threshold interval validation for Scorecard: joint coverage on the real line, gap detection and error messages, and overlap handling versus rule order (including aggregation KPI `options.thresholds` for `average`).

  ### Aggregation

  For **`type: average`** aggregations, **`result.averageScore`** returned by **`GET /aggregations/:aggregationId`** (and the same shape wherever it appears) is a **portfolio percentage in \[0, 100\]** with **one decimal place** — the same scale used for **`options.thresholds`** evaluation and the homepage donut.

  Previously **`averageScore`** was a **normalized ratio in \[0, 1\]** (rounded to **three** decimal places). Any consumer that treated the old value as a fraction and multiplied by **100** for display, or compared it to thresholds on a 0–100 scale without converting, must **stop scaling**: use **`averageScore`** directly as the percentage. If you stored historical API payloads, recompute or re-fetch rather than assuming the old fractional scale.

  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.5

## 2.7.4

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.4

## 2.7.3

### Patch Changes

- 5148408: Migrated to Jest 30 as required by @backstage/cli 0.36.0.
- Updated dependencies [5148408]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.3

## 2.7.2

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.2

## 2.7.1

### Patch Changes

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

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.5.2

## 2.5.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.5.1

## 2.5.0

### Minor Changes

- d706601: Backstage version bump to v1.49.3
- 55226c2: Introduces custom threshold rule icons that can be configured in `app-config.yaml`.

### Patch Changes

- Updated dependencies [d706601]
- Updated dependencies [55226c2]
- Updated dependencies [243ad0a]
- Updated dependencies [c83b206]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.5.0

## 2.4.0

### Minor Changes

- 7062658: Introduces custom threshold rule keys and colors that can be configured in `app-config.yaml`.

### Patch Changes

- dc5e31a: Added missing @backstage/backend-test-utils devDependency to fix lint error
- Updated dependencies [7062658]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.4.0

## 2.3.5

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.3.5

## 2.3.4

### Patch Changes

- Updated dependencies [4a3369f]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.3.4

## 2.3.3

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.3.3

## 2.3.2

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.3.2

## 2.3.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.3.1

## 2.3.0

### Patch Changes

- Updated dependencies [52b60ee]
- Updated dependencies [4e360d5]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.3.0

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

## 0.1.0

### Minor Changes

- b5ec15c: First version of Scorecard plugin

### Patch Changes

- Updated dependencies [b5ec15c]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@0.1.0
