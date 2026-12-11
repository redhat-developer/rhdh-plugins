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
native rest lengths. Scheduler task IDs change from `<providerName>:refresh`
to `<providerName>`; stop old-release writers before activating the new tasks.

Entity metadata changes:

- `rhdh.io/ai-asset-source` moves from `ogx` to the passive source Location
  references `location:default/ai-source-ogx-models` and
  `location:default/ai-source-ogx-agents`. Both Locations (`spec: {}`) are now
  emitted.
- `rhdh.io/ai-asset-version-scheme` and the conditional
  `rhdh.io/ai-asset-version-original` are added. The new
  `ai-catalog.entityProviders.ogx.serverVersion` key supplies the raw
  model-server version. When absent, the provider passes `undefined` to the
  shared annotation builder, which emits version `0.0.0-unknown`, scheme
  `unknown`, and no original-version annotation.

Safety changes: a failed or malformed `/v1/models` read no longer completes a
scan or replaces stored entities. Malformed model entries are skipped
individually. Agents whose IDs sanitize to the same entity name are logged and
omitted.

Only native incremental providers are shipped; no classic-provider fallback or
runtime mode switch is provided. Stop all old-release writers before activation.
A downgrade to pre-adoption binaries is not a qualified recovery path.

Before upgrading, resolve agent IDs that sanitize to the same catalog name.
Update annotation-based policies and saved `provider=ogx` filters to the model
and/or agent Location references above. Native refresh keys are rest lengths;
the total cadence also includes ingestion and platform backoff. See the package
README for host prerequisites and the stop/start cutover procedure. Use the
existing publication/export and dev-cluster maintenance process to validate the
installed update; track defects separately from this coding story.

The [maintainer-requested native-only scope correction](https://github.com/redhat-developer/rhdh-plugins/pull/5897#issuecomment-7594747763)
and the delivered source/development-host integration are tracked in
[RHIDP-19957](https://redhat.atlassian.net/browse/RHIDP-19957). The matching
ai-integrations fallback retirement is recorded in
[RHIDP-19958](https://redhat.atlassian.net/browse/RHIDP-19958).

The optional per-provider `modelIngestion` and `agentIngestion` settings expose
native burst timing, backoff and removal guards at startup. Omitted values keep
existing defaults; the refresh interval keys still map to native restLength.

The OGX module registers the shared SDK source-relations processor once in the
catalog host, exposing `sourcedFrom` / `sourceOf` between OGX assets and passive
Locations. The AI Catalog frontend source-relations card renders those links.

Startup now rejects negative or nonfinite `modelRefreshIntervalSeconds` and
`agentRefreshIntervalSeconds`. Before upgrading, replace such values with
finite nonnegative seconds; zero remains supported and means no rest after
a completed scan.
