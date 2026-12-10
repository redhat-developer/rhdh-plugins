---
'@red-hat-developer-hub/backstage-plugin-ogx-entity-provider': major
---

Adopt Backstage native incremental ingestion for the OGX model and agent
providers (RHIDP-19957).

**Breaking:** the default export now registers both providers through
`incrementalIngestionProvidersExtensionPoint`, so the host must install
`@backstage/plugin-catalog-backend-module-incremental-ingestion` exactly once.
Without it, the backend fails at startup. The module owns scheduling, migrations,
backoff, marks, mutations and sweep. Provider names, entity names, the
`default` namespace and `locationKey`s are unchanged. Existing
`modelRefreshIntervalSeconds`/`agentRefreshIntervalSeconds` keys become the
native rest lengths.

Entity metadata changes:

- `rhdh.io/ai-asset-source` moves from `ogx` to the passive source Location
  references `location:default/ai-source-ogx-models` and
  `location:default/ai-source-ogx-agents`. Both Locations (`spec: {}`) are now
  emitted.
- `rhdh.io/ai-asset-version-scheme` and the conditional
  `rhdh.io/ai-asset-version-original` are added. The new
  `ai-catalog.entityProviders.ogx.serverVersion` key supplies the raw
  model-server version; no synthetic fallback is used.

Safety changes: a failed or malformed `/v1/models` read no longer completes a
scan or replaces stored entities. Malformed model entries are skipped
individually. Agents whose IDs sanitize to the same entity name are logged and
omitted.

The new `./ordinary` entry point is the qualified ordinary rollback artifact.
It uses the same identities and adopted metadata, and submits no replacement on
failed reads. Install it instead of, never alongside, the default export. See
the package README for the stop/start cutover and rollback procedure.
