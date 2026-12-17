# @red-hat-developer-hub/backstage-plugin-boost-common

## 1.3.0

### Minor Changes

- fc39655: Add shared `sourcedFrom` / `sourceOf` catalog relation constants and an SDK
  `AIAssetSourceRelationsProcessor`. It emits both provenance directions from an
  AI asset's canonical source annotation while preserving legacy connector labels
  and ordinary entities. Register the processor once per catalog host. Relation
  replacement/deletion is owned by normal Backstage processing.

  Add the AI Catalog `source-relations` entity card with routed source links on
  assets and imported-asset links on source Locations. Custom graph views can
  include the provenance relation pair explicitly.

## 1.2.2

### Patch Changes

- b997608: Update the Boost workspace to Backstage 1.57.4.

## 1.2.1

## 1.2.0

## 1.1.0

### Minor Changes

- aa44c81: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

## 1.0.1

## 1.0.0

### Major Changes

- 0186935: Prune ai-catalog-common to the RHDH 2.1 public surface.

  Removed exports:
  - `ingestion-health.ts` types (`HealthStatus`, `ErrorType`, `ErrorSummary`, `SyncMetrics`, `ConnectorHealthStatus`, `SyncAttemptRecord`)
  - `types.ts` interfaces (`ProviderDescriptor`, `ProviderCapabilities`, `InputItem`, `ConversationSummary`, `ConversationDetails`, `ConversationMessage`, `NormalizedStreamEvent` and variants, `FeedbackRecord`, `LifecycleStage`, `AgentRecord`, `ToolRecord`, `McpTransport`, `McpAuthType`, `McpServerRecord`, `ChatOptions`, `AgenticProvider`, `ApprovalStatus`, `ApprovalRequest`)
  - `BOOST_PLUGIN_ID` constant
  - All `boost.*` permissions and aggregates (`boostAgentPermissions`, `boostToolPermissions`, `boostEntityPermissions`, `boostFunctionalPermissions`, `boostPermissions`, etc.)
  - All `boost-agent` and `boost-tool` resource types and their permission constants
  - All conditional rule name constants (`BOOST_RULE_IS_OWNER`, etc.)
  - `aiCatalogAdminPermission`, `aiCatalogAssetAccessPermission`, `aiCatalogPermissions`, `aiCatalogResourcePermissions`

  Retained exports:
  - `AI_CATALOG_ASSET_RESOURCE_TYPE`
  - `aiCatalogAssetAccessUsageDocsPermission`
  - `AI_ASSET_SPEC_TYPES` (narrowed: removed `resource` entry with `ai-tool` and `vector-store`)
  - `isAiAsset`
  - `buildAiAssetCatalogFilter`

## 0.8.0

### Minor Changes

- 110e2d1: Rename the first-release AI Catalog package family and update consumers to the new public package identities.

  Move standalone OGX configuration to `ai-catalog.entityProviders.ogx`; the old
  Boost configuration paths are no longer read by this module. Update frontend
  extension IDs to the `ai-catalog` namespace and translation overrides to
  `plugin.ai-catalog`. See the workspace README's consumer migration instructions.

## 0.4.3

### Patch Changes

- fa11c87: Align OGX AI asset entities with the canonical provider metadata contract and
  harden shared AI asset type validation.

## 0.4.2

### Patch Changes

- a65f815: bump workspace to Backstage 1.54.6

## 0.4.1

### Patch Changes

- 0e772a4: bump workspace to Backstage 1.54.4

## 0.4.0

### Minor Changes

- b6fc0d9: Add AI Catalog permissions (`ai-catalog.asset.access`, `ai-catalog.asset.access.usage-docs`, `ai-catalog.admin`), graduated visibility field/entity-level filtering, and conditional permission rules (`isAiAssetCategory`, `isFromConnector`, `isInTenant`). Adds a `CatalogService`-backed `AiCatalogAssetLoader` and wires `createAiCatalogRoutes` and a `getResources` callback into the boost backend plugin so conditional AI catalog authorization is backed by the real Backstage catalog instead of a stub. Updates a frontend TODO comment reference to the renamed `ai-catalog.asset.access.usage-docs` permission.

  **Type-only note for `boost-backend`:** the `zod` dependency range widened from `^3.23.8` to `^3.25.76 || ^4.0.0` (required for the `zod/v3` subpath import used by the new conditional permission rules to stay type-compatible with `@backstage/plugin-permission-node`). This changes the exported TypeScript shape of `boostConfigFields`'s `schema` properties — `ZodEnum` generics move from array form (`['a', 'b']`) to record form (`{a: 'a', b: 'b'}`), and a few `ZodEffects<ZodString, ...>` wrappers simplify to plain `ZodString`. Runtime validation behavior is unchanged; only TypeScript consumers referencing these exact nested generic types at the type level are affected.

  Two fixes from review: `CatalogAssetLoader`'s `isAiAsset()` guard now lowercases `spec.type` before matching against `AI_ASSET_SPEC_TYPES`, matching the frontend's equivalent check (previously a mixed-case `spec.type` would be accepted by the frontend but rejected by `findById()`). The list endpoint's Tier 1 (`ai-catalog.asset.access`) `CONDITIONAL` result now fails closed (returns no assets) instead of being treated as `ALLOW`, until entity-level condition filtering via `createConditionTransformer()` is implemented — this matches the conservative default already used for Tier 2 `CONDITIONAL`.

  Four more fixes from a second review pass:
  - **Fixed a router-shadowing bug in `boost-backend`'s plugin init:** the `ai-catalog-asset` resource type, its conditional rules, and `getResources` were registered on a manually-created `createPermissionIntegrationRouter(...)` mounted on the plugin's own router — but `coreServices.permissionsRegistry` already auto-mounts its own such router onto the same `httpRouter` before `init()` runs, so the manual one was unreachable dead code (the RBAC UI never saw the rules, and `/apply-conditions` for `ai-catalog-asset` would have failed). Registration now goes through `permissionsRegistry.addResourceType(...)`, the mechanism the framework actually serves requests from. Also corrected the `permissions` list passed at that call site from the full `aiCatalogPermissions` aggregate (which includes the non-resource-scoped `ai-catalog.admin`) to the resource-scoped `aiCatalogResourcePermissions`.
  - **Consolidated the AI asset kind/`spec.type` taxonomy** (`AI_ASSET_SPEC_TYPES`, `isAiAsset`, `buildAiAssetCatalogFilter`) into `boost-common` as new `@public` exports, removing the duplicated copy that previously lived in the `boost` frontend plugin (`utils/isAiAsset.ts`, now deleted) and the one in `boost-backend`'s `CatalogAssetLoader.ts`. `boost-common` now depends on `@backstage/catalog-model`.
  - **Changed the asset detail route** from `GET /ai-catalog/assets/:id` to `GET /ai-catalog/assets/:kind/:namespace/:name`. Asset ids are Backstage entity refs (`kind:namespace/name`), which contain both `:` and `/`; a single `:id` path segment required callers to percent-encode the whole ref, which was easy to miss. Splitting on the ref's own natural boundaries avoids that entirely.
  - Added `@red-hat-developer-hub/backstage-plugin-boost-common` as a new runtime dependency of the `boost` frontend plugin, needed to consume the consolidated taxonomy above.

  Three more fixes from a GA readiness audit:
  - **Implemented entity-level `CONDITIONAL` filtering on the list endpoint** (previously a documented "fail closed" TODO). When `ai-catalog.asset.access` returns `CONDITIONAL`, the list endpoint now evaluates the decision's condition tree against each catalog entity in memory via `createConditionAuthorizer(permissionsRegistry.getPermissionRuleset(...))` from `@backstage/plugin-permission-node`, reusing each rule's own `apply()` rather than translating conditions into catalog query syntax. `AiCatalogAssetLoader.list()` now accepts an optional `isAuthorized` predicate, and `AiCatalogRoutesOptions` gained `isResourceAuthorized`. `AiCatalogAssetResource` (from `rules.ts`) is now `@public` since it crosses this new interface boundary.
  - **Removed a second instance of the router-shadowing bug** fixed above for `ai-catalog-asset`, found this time in the general `boostPermissions` registration: `plugin.ts` built a second `createPermissionIntegrationRouter({ permissions: [...boostPermissions] })` mounted on the plugin's own router, which was unreachable dead code for the same reason (already shadowed by `coreServices.permissionsRegistry`'s auto-mounted router). This one predates this PR (confirmed present on `main` before this branch's changes) — removed as a correctness cleanup since we were already in this exact file for the same bug class.
  - Added test coverage asserting the _exact_ permission and `resourceRef` arguments passed to `authorize()`/`authorizeConditional()` (previously only mock return values were asserted, so a swapped permission constant wouldn't have been caught).

  Known follow-up (not addressed in this PR, tracked separately): the AI Catalog browse page (`useAiAssets`/`AiCatalogPage`) still calls `catalogApiRef.getEntities()` directly and does not yet enforce `ai-catalog.asset.access`/`.usage-docs` — this predates this PR (introduced in #3706) and is tracked as [RHIDP-15273](https://issues.redhat.com/browse/RHIDP-15273).

## 0.3.0

### Minor Changes

- 238427a: Entity-Provider SDK — Types, Interfaces, Annotation Validation

## 0.2.0

### Minor Changes

- 13a24d0: Add ingestion health backend API, data model, and error classification. Introduces `GET /api/boost/ingestion-health` endpoint with per-connector health status derived from recent sync attempts, `SyncAttemptsStore` for tracking sync outcomes, `ErrorClassifier` for categorizing sync failures, and `ConnectorConfigReader` for config-based connector discovery.

## 0.1.4

### Patch Changes

- 46f6034: Upgrade `boost.agent.list` from `BasicPermission` to `ResourcePermission` for conditional RBAC filtering via `authorizeConditional()`. Add `BoostAuthorizedRequest` type for attaching permission conditions to list-endpoint requests.
- 54345de: Rename all Llama Stack references to OGX across the boost workspace. The upstream project has been renamed from llamastack to ogx. This changes npm package names, module IDs, cache key prefixes, config paths, provider identifiers, and entity name prefixes. Consumers must update imports from `@red-hat-developer-hub/backstage-plugin-boost-backend-module-llamastack` to `@red-hat-developer-hub/backstage-plugin-boost-backend-module-ogx` and from `@red-hat-developer-hub/backstage-plugin-llamastack-entity-provider` to `@red-hat-developer-hub/backstage-plugin-ogx-entity-provider`.

## 0.1.3

### Patch Changes

- 5551345: Scaffold AI Catalog frontend plugin, dev app, and dev backend. Adds NFS-only frontend plugin with PageBlueprint, EntityCardBlueprint/EntityContentBlueprint stubs, isAiAsset filter, useAiAssets hook, i18n scaffold, and sample catalog fixtures. Adds boost frontend package to pluginPackages in all boost-family packages.

## 0.1.2

### Patch Changes

- 2bf1ba5: bump workspace to Backstage 1.52.0

## 0.1.1

### Patch Changes

- ea15b34: Add initial boost-common plugin package with test infrastructure for the boost workspace.
