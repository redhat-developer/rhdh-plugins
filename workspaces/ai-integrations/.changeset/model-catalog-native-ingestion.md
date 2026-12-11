---
'@red-hat-developer-hub/backstage-plugin-catalog-backend-module-model-catalog': major
'@red-hat-developer-hub/backstage-plugin-kserve-kubeflow-connector-backend': patch
'@red-hat-developer-hub/backstage-plugin-catalog-techdoc-url-reader-backend': patch
---

Adopt Backstage native incremental ingestion for the model-catalog provider.

**BREAKING:** `ModelCatalogResourceEntityProvider` is now an
`IncrementalEntityProvider` registered through
`incrementalIngestionProvidersExtensionPoint`, not a scheduled
`EntityProvider`. `fromConfig()` no longer takes scheduler options. Install
`@backstage/plugin-catalog-backend-module-incremental-ingestion` exactly once
in the backend. Provider names and location keys are unchanged.

Each `catalog.providers.modelCatalog.<configId>` instance accepts a
backend-only `ingestion` block with all six native options:
`burstInterval`, `burstLength`, `restLength`, `backoff`,
`rejectEmptySourceCollections` and `rejectRemovalsAbovePercentage`. Defaults
are a 5-second burst interval, 2-minute bursts and a 30-second rest. A
duration-based legacy `schedule.frequency` maps to `restLength` with a
deprecation warning. A cron or manual frequency without `ingestion.restLength`
fails startup.

Failed or incomplete enumerations no longer complete the scan. This covers
`/list` 404/503, other HTTP or transport failures, invalid `/list` bodies
(including `uris: null`) and failed detail reads. Unmappable records are
logged and skipped.

The KServe connector and TechDoc URL reader now skip the reserved `ingestion`
key when they read model-catalog cluster entries.
