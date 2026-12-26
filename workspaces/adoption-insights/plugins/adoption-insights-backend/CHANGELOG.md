# @red-hat-developer-hub/backstage-plugin-adoption-insights-backend

## 1.3.1

### Patch Changes

- e8e4b6a: Add a test-only `POST /reset` endpoint that deletes all stored events. It is only available when `app.analytics.adoptionInsights.enableResetEndpoint` is `true`, which the Playwright e2e tests set so every locale project starts with an empty database.
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.3.1

## 1.3.0

### Minor Changes

- d720bcb: Add a Top TechDocs homepage card for the new frontend system. The card lists org-wide most-viewed TechDocs from Adoption Insights over the last 28 days, with rank, site name (from Adoption Insights enrichment when available), entity name, trend, and view count.

  `GET /api/adoption-insights/events?type=top_techdocs` now includes `trend` and `trend_percentage` on each row. `trend` is the TechDocs page-view counts per date bucket. `trend_percentage` compares the first bucket with the last. One bucket, or equal first and last buckets, is `0`. The card shows that percent when the field is present. A value that rounds to zero reads "No change". `grouping` chooses the bucket size; when it is omitted, the range length chooses it. `format=csv` includes the new fields.

  Admins set `auto`, `hybrid`, or `curated` mode, row count, title, and pinned catalog entity refs through app-config `widgetLayout` props. Rows link to the TechDocs reader; the docs index uses `techdocs:root` and links to `/docs`. Entities the current user cannot read are omitted. Users without `adoption-insights.events.read` do not see the card on the homepage or in the Add Widget catalog.

- 10ad1e9: Add a Top catalog entities homepage card for the new frontend system. The card lists org-wide most-viewed catalog entities from Adoption Insights over the last 28 days, with rank, catalog title, kind and namespace, trend, and view count.

  `GET /api/adoption-insights/events?type=top_catalog_entities` now includes `trend` and `trend_percentage` on each row. `trend` is the catalog-page visit counts per date bucket. `trend_percentage` compares the first bucket with the last. One bucket, or equal first and last buckets, is `0`. The card shows that percent when the field is present. A value that rounds to zero reads "No change". `grouping` chooses the bucket size; when it is omitted, the range length chooses it. `format=csv` includes the new fields.

  Admins set `auto`, `hybrid`, or `curated` mode, row count, title, and pinned entity refs through app-config `widgetLayout` props. Rows link to the catalog entity page. Entities the current user cannot read are omitted. An inaccessible pin does not take a display slot. The card still requests only `displayCount` ranked rows, so filtering can leave the list shorter than that count. Users without `adoption-insights.events.read` do not see the card on the homepage or in the Add Widget catalog.

- 9dd31e0: Backstage version bump to v1.57.4

### Patch Changes

- Updated dependencies [9dd31e0]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.3.0

## 1.2.0

### Minor Changes

- 38e5ee0: Resolve Scaffolder time-saved estimates from catalog annotations, expose an aggregate Adoption Insights query, and include task runs and historical minutes saved in top template results with optional ranking by runs. Newly accepted events of every type use the authenticated user's identity for `user_ref`, regardless of a client-supplied `userName`. Historical Scaffolder create events already stored minutes when an estimate was present, but those values were supplied by clients; new values are resolved from the catalog. Event batches are validated before any catalog lookup or enqueue, oversized batches are rejected up front (configurable via `app.analytics.adoptionInsights.maxEventsPerRequest` with a positive integer; default 100), and repeated Template refs are resolved once per batch with bounded concurrency. Validation is now all-or-nothing per batch: if any event in a `POST /events` request is invalid the whole request is rejected and no events from it are stored, whereas previously valid events preceding the first invalid one could be persisted.

  Clarify in the analytics module README that `identityApi` is required and how user context and authenticated credentials are used when events are sent to the backend. The analytics module now logs and drops rejected event batches on HTTP 4xx responses, while retrying batches after network errors or HTTP 5xx responses.

- e30e3ae: Include `trend` and `trend_percentage` on `top_templates` results. `trend` is the Create-click date buckets, the same `{ date, count }` series as `top_plugins`.
- 206ff3f: Backstage version bump to v1.56.4

### Patch Changes

- 8520b98: Buffered events are now sent in batches of at most `maxBufferSize`, so a backlog built up while the backend is unavailable stays within the backend's per-request limit (`maxEventsPerRequest`). A batch rejected with HTTP 4xx is dropped without affecting later batches. After a network error or HTTP 5xx, the failed batch and everything after it are requeued for the next flush. Only one flush runs at a time. The queue of unsent events is capped at 1000 events, and the oldest events are dropped first. An invalid `maxBufferSize` (not a positive integer) now logs a warning and falls back to the default of 20.

  The backend README now explains that `maxBufferSize` should be kept at or below `maxEventsPerRequest`, and how the analytics module retries failed batches.

- Updated dependencies [206ff3f]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.2.0

## 1.1.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.1.1

## 1.1.0

### Minor Changes

- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

### Patch Changes

- Updated dependencies [0a42ebd]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.1.0

## 1.0.4

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.0.4

## 1.0.3

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.0.3

## 1.0.2

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.0.2

## 1.0.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.0.1

## 1.0.0

### Minor Changes

- 8a42ace: Backstage version bump to v1.54.6

### Patch Changes

- b7d3535: Stop forwarding the caller's raw Authorization header when resolving TechDocs titles; mint a plugin-to-plugin token on behalf of the calling user, and reject unsafe entity path segments.
- Updated dependencies [8a42ace]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@1.0.0

## 0.9.1

### Patch Changes

- d623d36: Refreshed `yarn.lock` to align resolved dependency versions.
- Updated dependencies [d623d36]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.9.1

## 0.9.0

### Minor Changes

- 8af2af2: Backstage version bump to v1.52.0

### Patch Changes

- 0acb261: Updated dependency `json-2-csv` to `^5.5.11`.
- Updated dependencies [8af2af2]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.9.0

## 0.8.4

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.8.4

## 0.8.3

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.8.3

## 0.8.2

### Patch Changes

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

- @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.7.1

## 0.7.0

### Minor Changes

- 0f66c7c: Backstage version bump to v1.47.3

### Patch Changes

- 5c82367: normalize event timestamps to UTC and fix frontend date parsing
- e2ae776: Add missing direct dependencies to package
- Updated dependencies [0f66c7c]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.7.0

## 0.6.2

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.6.2

## 0.6.1

### Patch Changes

- 3cf4c58: Mark the app-config `app.analytics.adoptionInsights` option as optional. It was already read with getOptional<Number/Boolean> so there is no code change or configuration change needed, this just reflect the status quo better.
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.6.1

## 0.6.0

### Minor Changes

- 77529c3: Backstage version bump to v1.45.2

### Patch Changes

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

- @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.4.1

## 0.3.0

### Minor Changes

- 6673ba3: Backstage version bump to v1.42.5

### Patch Changes

- Updated dependencies [6673ba3]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.4.0

## 0.2.2

### Patch Changes

- 2b1a830: Fixed Timezone offset inconsistency in time-based SQLite grouping queries

## 0.2.1

### Patch Changes

- 9c0b135: Audit logging support
- 8ea6f37: Ensure Dates created for partitioning always are created with the UTC timezone
- 586901c: Timezone Fixes for Consistent Data Grouping and Display

  - Backend now accepts an explicit timezone parameter from the frontend instead of relying on Intl.DateTimeFormat().resolvedOptions().timeZone.
  - This eliminates discrepancies between frontend simulation and backend processing.
  - Accurate Date Range Construction
  - Updated PostgreSQL query to respect user timezone.
  - Tooltips now show formatted times based on user's selected timeszone.

- 742d79e: fixed an issue for the last month of the year introduced in the previous MR

## 0.2.0

### Minor Changes

- 3a80c30: Backstage version bump to v1.39.1

### Patch Changes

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

- 1e6eff6: Fix partition overlap error

## 0.0.3

### Patch Changes

- 808a0a4: fix subquery alias in total_users endpoint

## 0.0.2

### Patch Changes

- 480aa8e: Release Adoption insights plugin
- Updated dependencies [480aa8e]
  - @red-hat-developer-hub/backstage-plugin-adoption-insights-common@0.1.1
