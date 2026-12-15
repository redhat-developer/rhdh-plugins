# @red-hat-developer-hub/backstage-plugin-llamastack-entity-provider

## 2.0.0

### Major Changes

- fc39655: Adopt Backstage native incremental ingestion for OGX models and agents. The host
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

### Patch Changes

- Updated dependencies [fc39655]
  - @red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk@3.1.0
  - @red-hat-developer-hub/backstage-plugin-ai-catalog-connector-utils@1.3.0

## 1.3.0

### Minor Changes

- 6cbdb4f: Adopt the major entity-provider SDK release. The `rhdh.io/ai-asset-version`
  annotation now follows the SDK target normalization table: for example agent
  version or `serverVersion` `v0.2.1` becomes `0.2.1`, `2.1` becomes `2.1.0`,
  and 7–12 character hex or undeclared dates become `0.0.0-unknown`. Entity names
  and missing-version output (`0.0.0-unknown`) are unchanged.

  This minor release records the annotation changes caused by the SDK major
  dependency update; it does not implement the separate provider-adoption work.

  Stored annotation values can change after upgrading. Re-ingest affected entities
  through the provider's normal scheduled refresh to update those values; no
  catalog deletion, identity migration or manual state reset is required.

### Patch Changes

- Updated dependencies [6cbdb4f]
  - @red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk@3.0.0

## 1.2.3

### Patch Changes

- b997608: Update the Boost workspace to Backstage 1.57.4.
- Updated dependencies [b997608]
  - @red-hat-developer-hub/backstage-plugin-ai-catalog-connector-utils@1.2.2
  - @red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk@2.0.1

## 1.2.2

### Patch Changes

- Updated dependencies [719a89f]
  - @red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk@2.0.0

## 1.2.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-ai-catalog-connector-utils@1.2.1
- @red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk@1.2.1

## 1.2.0

### Patch Changes

- Updated dependencies [8b22d1b]
  - @red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk@1.2.0
  - @red-hat-developer-hub/backstage-plugin-ai-catalog-connector-utils@1.2.0

## 1.1.0

### Minor Changes

- aa44c81: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

### Patch Changes

- Updated dependencies [aa44c81]
  - @red-hat-developer-hub/backstage-plugin-ai-catalog-connector-utils@1.1.0
  - @red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk@1.1.0

## 1.0.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-ai-catalog-connector-utils@1.0.1
- @red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk@1.0.1

## 1.0.0

### Patch Changes

- Updated dependencies [b091517]
  - @red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk@1.0.0
  - @red-hat-developer-hub/backstage-plugin-ai-catalog-connector-utils@1.0.0

## 0.8.0

### Minor Changes

- 110e2d1: Rename the first-release AI Catalog package family and update consumers to the new public package identities.

  Move standalone OGX configuration to `ai-catalog.entityProviders.ogx`; the old
  Boost configuration paths are no longer read by this module. Update frontend
  extension IDs to the `ai-catalog` namespace and translation overrides to
  `plugin.ai-catalog`. See the workspace README's consumer migration instructions.

### Patch Changes

- Updated dependencies [110e2d1]
  - @red-hat-developer-hub/backstage-plugin-ai-catalog-connector-utils@0.8.0
  - @red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk@0.8.0

## 0.6.0

### Minor Changes

- fa11c87: Align OGX AI asset entities with the canonical provider metadata contract and
  harden shared AI asset type validation.

## 0.5.0

### Minor Changes

- b4f9c3d: Add per-provider TLS connection settings (`caData` and `skipTLSVerify`) to `OgxEntityProviderConfig` so `OgxModelEntityProvider` can fetch `/v1/models` from OGX endpoints that use a private CA or self-signed certificates.

## 0.4.2

### Patch Changes

- a65f815: bump workspace to Backstage 1.54.6
- Updated dependencies [a65f815]
  - @red-hat-developer-hub/backstage-plugin-boost-entity-provider-sdk@0.3.2

## 0.4.1

### Patch Changes

- 0e772a4: bump workspace to Backstage 1.54.4
- 0ec0b3f: Updated dependency `esbuild` to `^0.28.0`.
  Updated dependency `@remixicon/react` to `<4.10.0`.
  Updated dependency `@backstage/backend-defaults` to `^0.17.7`.
  Updated dependency `@backstage/backend-plugin-api` to `^1.10.0`.
  Updated dependency `@backstage/backend-test-utils` to `^1.11.6`.
- Updated dependencies [0e772a4]
  - @red-hat-developer-hub/backstage-plugin-boost-entity-provider-sdk@0.3.1

## 0.4.0

### Minor Changes

- 2b94dc0: Add DeltaSyncManager class to the entity-provider SDK for cursor-based incremental sync via Backstage's `applyMutation({ type: 'delta' })` API. Update OGX agent and model entity providers to emit the three required AI asset annotations (`rhdh.io/ai-asset-category`, `rhdh.io/ai-asset-version`, `rhdh.io/ai-asset-source`).

### Patch Changes

- Updated dependencies [2b94dc0]
  - @red-hat-developer-hub/backstage-plugin-boost-entity-provider-sdk@0.3.0

## 0.3.0

### Minor Changes

- 118559b: add test for entityHelpers.ts; rename entity annotations from boost.redhat.com to ai-catalog.rhdh.com

  pivot ogx entity provider to employ our entity kind extensions AiModelServerAPI and AiResource ; this change was in a previously merged commit https://github.com/redhat-developer/rhdh-plugins/commit/887e675df7939b79648353ce9001dc9cc7ed09d3

## 0.2.0

### Minor Changes

- 54345de: Rename all Llama Stack references to OGX across the boost workspace. The upstream project has been renamed from llamastack to ogx. This changes npm package names, module IDs, cache key prefixes, config paths, provider identifiers, and entity name prefixes. Consumers must update imports from `@red-hat-developer-hub/backstage-plugin-boost-backend-module-llamastack` to `@red-hat-developer-hub/backstage-plugin-boost-backend-module-ogx` and from `@red-hat-developer-hub/backstage-plugin-llamastack-entity-provider` to `@red-hat-developer-hub/backstage-plugin-ogx-entity-provider`.

## 0.1.1

### Patch Changes

- 2bf1ba5: bump workspace to Backstage 1.52.0
