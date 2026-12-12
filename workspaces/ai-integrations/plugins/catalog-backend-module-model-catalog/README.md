# @red-hat-developer-hub/backstage-plugin-catalog-backend-module-model-catalog

The model-catalog backend module for the catalog plugin. It imports model
servers and models (`kind: AiModelServerAPI`) from model-catalog bridge
connectors such as `kserve-kubeflow-connector`.

## Native incremental ingestion

Each `catalog.providers.modelCatalog.<configId>` instance registers one
provider, `ModelCatalogResourceEntityProvider:<configId>`, through the
Backstage incremental-ingestion extension point. The provider registers no
scheduler task of its own. Backstage owns scheduling, burst pacing, backoff,
marks, page mutations and the completed-scan sweep.

### Host prerequisite

Install the upstream incremental-ingestion module **exactly once** in the
same backend, alongside this module:

```ts
backend.add(
  import('@backstage/plugin-catalog-backend-module-incremental-ingestion'),
);
backend.add(
  import(
    '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-model-catalog'
  ),
);
```

The upstream module runs its own database migrations before it invokes any
provider.

### Scan behavior

Each scan reads the connector's `/list` inventory (`{ uris: string[] }`)
and every listed model catalog. The scan completes as one page.

- **Genuine empty inventory.** A successful `/list` response with
  `uris: []` completes the scan with no entities. Backstage then removes
  previously ingested entities through its sweep.
- **Not ready or incomplete.** `/list` HTTP 404 (connector routes not
  registered yet) or 503 (connector inventory not yet complete) is logged as
  not ready. The scan is reported to Backstage as failed, so nothing is
  removed.
- **Failed reads.** Any other HTTP status (for example 429 or 5xx), a
  transport error, a `/list` body that is not `{ uris: string[] }`, or a
  failed model-catalog detail read fails the scan. No page is produced, so
  nothing is removed. The provider never retries by itself. Backstage applies
  `backoff` and tries again later.
- **Unmappable records.** A model catalog that is fetched but cannot be
  mapped (for example, one with no `modelServer`) is logged and skipped. The
  remaining records are still ingested.

Logs contain error names, messages and HTTP status codes only. They never
contain tokens or response payloads.

### Configuration

```yaml
catalog:
  providers:
    modelCatalog:
      # Provider/source setting: the connector plugin ID, resolved through the
      # discovery service and used as the service-to-service auth target.
      kserve-kubeflow-connector:
        # Backstage native ingestion controls (backend-only). Every field is
        # optional; the values shown are the effective defaults.
        ingestion:
          # Backstage-native: time between bursts (Backstage minimum 5 seconds).
          burstInterval: { seconds: 5 }
          # Backstage-native: positive time budget for one burst.
          burstLength: { minutes: 2 }
          # Backstage-native: rest after a completed scan. Default: a legacy
          # duration-based schedule.frequency when present, otherwise 30s.
          restLength: { seconds: 30 }
          # Backstage-native: error backoff sequence (upstream default).
          backoff:
            - { minutes: 1 }
            - { minutes: 5 }
            - { minutes: 30 }
            - { hours: 3 }
          # Backstage-native: reject a completed scan with no entities.
          rejectEmptySourceCollections: false
          # Backstage-native: reject scans removing more than this percentage
          # of enumerated entities. Unset or 0 disables the guard; values above
          # 100 are allowed.
          # rejectRemovalsAbovePercentage: 0
        # Provider/source settings: cluster entries read by the connector.
        cluster-1:
          name: my-k8s-cluster
          kubeflow-model-catalog-url: https://model-catalog.example.com
```

`ingestion` is a reserved key. It is never read as a cluster entry. Rename any
legacy cluster entry using that name before upgrading; a cluster-shaped block
at that path now fails startup with a rename instruction.

Upgrade the KServe connector and TechDoc URL reader to releases containing
reserved-key support **before** adding `ingestion` to shared configuration.
Older versions interpret that object as a cluster. Use the KServe release with
the `/list` completeness gate before activating the native model-catalog
provider; an older producer's successful empty response cannot establish a
complete inventory. Package installation alone does not load a backend module:
the host must also register the upstream incremental-ingestion module once.

Validation runs at startup, before any provider is registered. Every
duration component must be finite and nonnegative, and `burstLength` must be
positive. `backoff` must be a nonempty list of valid durations,
`rejectEmptySourceCollections` must be a boolean, and
`rejectRemovalsAbovePercentage` must be finite and nonnegative. Invalid
settings fail backend startup. Each instance has its own overrides.

### Migrating from the legacy `schedule`

The legacy `schedule` block is deprecated, and its presence logs a warning.

- An explicit `ingestion.restLength` always wins.
- Otherwise, a duration-based `schedule.frequency` becomes `restLength`.
- A cron or manual `schedule.frequency` without `ingestion.restLength` fails
  startup. Set `ingestion.restLength` and remove `schedule`.
- `schedule.timeout`, `initialDelay` and `scope` are ignored. Use
  `burstLength` and `burstInterval` instead.

The provider name and `locationKey` (`ModelCatalogResourceEntityProvider:<configId>`)
are unchanged. During cutover, stop all old replicas before the native
version starts.
