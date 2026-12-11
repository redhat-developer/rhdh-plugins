---
'@red-hat-developer-hub/backstage-plugin-ogx-entity-provider': major
---

Adopt Backstage native incremental ingestion for OGX models and agents. The host
must load `@backstage/plugin-catalog-backend-module-incremental-ingestion` exactly
once alongside OGX; an npm dependency alone does not activate that backend module.
Only native providers are supplied, with no classic fallback or mode toggle.

**Breaking migration:**

- Refresh keys now set native rest lengths; total cadence includes ingestion
  time and backoff. Negative/nonfinite refresh seconds fail startup; zero remains
  supported. Scheduler task IDs change from `<providerName>:refresh` to
  `<providerName>`; stop old-release writers before activation.
- `rhdh.io/ai-asset-source` changes from `ogx` to
  `location:default/ai-source-ogx-models` or
  `location:default/ai-source-ogx-agents`. Update annotation-based policies and
  saved provider filters. Both passive Locations are emitted; asset names,
  namespaces, provider names and conflict keys remain unchanged.
- Version metadata adds `rhdh.io/ai-asset-version-scheme` and conditional
  `rhdh.io/ai-asset-version-original`, using optional raw `serverVersion` /
  `agent.version`. Missing input emits `0.0.0-unknown`, scheme `unknown` and
  no original-version annotation.

Add optional `modelIngestion` / `agentIngestion` burst, backoff and removal-guard
settings. Failed model reads no longer complete a scan; malformed models and
colliding sanitized agent IDs are isolated. The module supplies the shared
source-relations processor once per host.

See the package README for configuration defaults, host/export prerequisites,
annotation/filter migration and the stop/start upgrade procedure. Downgrading
to pre-adoption binaries is not a qualified recovery path.
