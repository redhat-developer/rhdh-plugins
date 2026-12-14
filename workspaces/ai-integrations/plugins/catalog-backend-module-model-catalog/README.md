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
  `uris: []` completes with the configured passive source Location only.
  Backstage then removes previously ingested assets through its sweep.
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

Provider diagnostics use local failure reasons, record positions and HTTP
status without remote error messages, response bodies, bearer tokens, rejected
remote values or detail keys.

### Asset metadata and source navigation

Each `AiModelServerAPI` keeps its existing kind, name, model mappings, links
and annotation-driven spec overrides. SDK metadata is applied after source
annotations so a remote value cannot replace the adopted category, source or
version contract:

- `rhdh.io/ai-asset-category: model-server`.
- `rhdh.io/ai-asset-source`: the canonical full reference of the bridge's
  passive source Location.
- `rhdh.io/ai-asset-version: 0.0.0-unknown` and
  `rhdh.io/ai-asset-version-scheme: unknown`. The consumed bridge type has no
  declared version, so the SDK receives `undefined`. A route's version segment
  or a copied annotation is not substituted for a declared version, and no
  `rhdh.io/ai-asset-version-original` is retained.

One Location is emitted for each configured bridge, including complete empty
inventories. Its name is `ai-source-` followed by the first 40 lowercase SHA-256
hex characters of UTF-8 `JSON.stringify(["model-catalog", configId])`; it uses
the `default` namespace. Its `rhdh.io/ai-source-ref` equals its own canonical
reference and every associated asset's source annotation. The Location has
`spec: {}` without discovery targets, credentials, category or version metadata.
Locations and assets use the same provider ownership key but remain separate
catalog roots. Removing an instance removes its provider-owned roots according
to the catalog host's orphan-provider policy.

Register the shared SDK `AIAssetSourceRelationsProcessor` exactly once in the
catalog host to persist asset `sourcedFrom` and inverse Location `sourceOf`
relations. This provider does not register its own duplicate processor. If OGX
already supplies the shared processor, reuse that registration. An
ai-integrations-only host must supply it explicitly. Matching annotations alone
do not create the connections.

For visible links, use the shared AI Catalog source-relations card where that
frontend is installed, or enable both `sourcedFrom` and `sourceOf` and their
relation pair in the host's existing catalog graph. The ai-integrations
development host uses that graph; its default filters must not hide the source
relations. The same processor handles source changes and removes inverse edges
when an asset is removed, while a configured Location remains.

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

The native empty/removal guards count the provider-wide entity set, including
its passive Location. A Location-only scan is not an empty entity collection;
these guards do not replace the producer completeness check.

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
version starts. Native recovery stays with Backstage; no classic-provider
fallback or automatic downgrade is supplied. Publication and dev-cluster
rollout use the established maintenance pipeline outside RHIDP-19958.
