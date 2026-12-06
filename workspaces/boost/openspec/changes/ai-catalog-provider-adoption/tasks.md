# Provider adoption implementation tasks

**Status: Implementation tasks defined for RHIDP-18849 OGX provider adoption
and RHIDP-18850 ai-integrations provider adoption; implementation deferred
until profile acceptance/coding-story mapping.** RHIDP-18843 supplies the
provider inventory, cohort, and pilot inputs. RHIDP-18849 defines the OGX model
and agent provider adoption profiles and their implementation tasks (sections
1–3). RHIDP-18850 defines the ai-integrations provider adoption profiles and
their implementation tasks (sections 4–7).

This file is reserved for RHDHPLAN-1507 implementation work covered by this
change: code that delivers the specified functionality, associated automated
tests, and documentation for the new or changed code. Planning reviews,
evidence gathering, grill-me decisions, specification audits, and planning
acceptance are tracked in the separate
[provider-adoption acceptance checklist](acceptance-checklist.md).

Stories under RHIDP-18839 and RHIDP-18840 establish the shared metadata/SDK and
incremental-ingestion contracts. Those stories define implementation tasks in
their relevant OpenSpec changes. Under RHIDP-18841, RHIDP-18849 and RHIDP-18850
use the accepted shared contracts to refine provider adoption specifications
and the implementation tasks in this change. Shared contracts are merged
planning inputs.

Every implementation task has a change-local `x.y` ID. After acceptance, each task will map to
exactly one coding Jira story, tied
to the OpenSpec change path and accepted revision. Coding stories are created
only after specification acceptance. Planning-checklist IDs are not part of
this mapping.

Implementation tasks remain unchecked when planning specifications merge; mark
them complete only when the specified implementation work and its required
verification are complete. Merging this planning change does not establish
runtime implementation, migration, qualification, or readiness to apply this
change.

## Canonical Touchpoints

Change type: **docs-only** planning. No canonical document updates in this
spec-only change.

- Product PRDs under `specifications/prd/`: **None** modified. RHDHPLAN-1507 and
  RHIDP-18843/RHIDP-18849/RHIDP-18850 define this stage's scope.
- ADRs under `specifications/adr/`: **None** modified. Shared SDK and ingestion
  architecture decisions remain with their owning stories.
- Long-lived specifications under `openspec/specs/`: **None** modified in this
  spec-only change. The
  [implemented OGX specification](../../specs/ogx-entity-provider/spec.md) remains
  the release behavior reference. Task 3.3 specifies a future update after
  implementation; it is not performed here.

<!-- After each completed task, commit the changes. -->

## 1. OGX model provider native adoption

- [ ] 1.1 Implement native `AIAssetIncrementalEntityProvider` adapter for `OgxModelEntityProvider`: `next()`/`around()` with single-page completion, `getProviderName()` returning `ogx-model-entity-provider`, register via `incrementalIngestionProvidersExtensionPoint.addProvider()`
- [ ] 1.2 Extend `readOgxEntityProviderConfig` to read `serverVersion` from `ai-catalog.entityProviders.ogx.serverVersion`; add `serverVersion` to `config.d.ts` declaration; pass the source string or `undefined` to `buildVersionAnnotations` without prefilling a synthetic fallback
- [ ] 1.3 Add `rhdh.io/ai-asset-version-scheme` and conditional `rhdh.io/ai-asset-version-original` annotations to model entity; migrate `rhdh.io/ai-asset-source` from bare `ogx` to Location entity reference
- [ ] 1.4 Emit passive `kind: Location` entity for the OGX model source with `spec: {}` and `rhdh.io/ai-source-ref` self-reference matching asset source annotation; validate it with `validateSourceLocation`, separately from assets
- [ ] 1.5 Implement native failed-read versus valid-empty distinction: failed `/v1/models` fetch reports failure without a completed native page; valid zero-models response produces one aggregate entity with empty `spec.models.available`; malformed individual model entries logged and skipped with valid peers emitted
- [ ] 1.6 Integrate SDK `validateAIAssetMetadata` for model entities with the builder's source options and a warning callback bound to the provider logger
- [ ] 1.7 Unit and integration tests for model native adapter: registration, single-page completion, metadata/version/source annotations, Location emission, `serverVersion` config reading, failed-read safety, valid-empty handling, per-record isolation
- [ ] 1.8 Code documentation for model provider adoption changes: native adapter, `serverVersion` resolution, metadata compliance, safety guarantees
- [ ] 1.9 After the model/agent metadata-mapping work, implement and qualify a specific separately deployable ordinary rollback build/version: failed or malformed collection reads submit no authoritative replacement, including after restart without cached data; both providers retain adopted asset/version/source annotations and passive Locations. Add successful-reconciliation and failure/restart fixtures and document the qualified artifact; exact version/packaging is an implementation choice, with no new runtime legacy/native switch

## 2. OGX agent provider native adoption

- [ ] 2.1 Implement native `AIAssetIncrementalEntityProvider` adapter for `OgxAgentEntityProvider`: `next()`/`around()` with single-page config-backed completion, `getProviderName()` returning `ogx-agent-entity-provider`
- [ ] 2.2 Add `rhdh.io/ai-asset-version-scheme` and conditional `rhdh.io/ai-asset-version-original` annotations to agent entities; migrate `rhdh.io/ai-asset-source` from bare `ogx` to Location entity reference
- [ ] 2.3 Emit passive `kind: Location` entity for the OGX agent configuration source with `spec: {}` and `rhdh.io/ai-source-ref` self-reference; ensure Location persists through valid-empty agent enumeration; use `validateSourceLocation`
- [ ] 2.4 Detect/log colliding sanitized agent names and omit the colliding records while emitting valid peers; preserve names without order-dependent winners, silent renaming or a last-good store; add collision fixtures
- [ ] 2.5 Integrate SDK `validateAIAssetMetadata` for agent entities with the builder's source options and a warning callback bound to the provider logger
- [ ] 2.6 Unit and integration tests for agent native adapter: registration, single-page config completion, metadata/version/source annotations, Location emission, valid-empty config handling, per-agent isolation
- [ ] 2.7 Code documentation for agent provider adoption changes: native adapter, metadata compliance, collision limitation, config-backed safety

## 3. Cutover, integration, and canonical update

After the provider-adapter work, the integration order is **1.9 → 3.1 → 3.4 →
3.2 → 3.3**. Task IDs stay stable for later coding-story mapping; numeric order
does not override these dependencies.

- [ ] 3.1 After task 1.9 qualifies the ordinary rollback artifact, wire exclusive native registration for both providers with their existing catalog provider names and locationKeys; remove the legacy scheduler registration from that path without adding another coordinator
- [ ] 3.2 After tasks 1.9, 3.1 and 3.4, implement integration tests for cutover: identity preservation (entity names, namespace, `locationKey`), rollback with adopted metadata/Locations retained, ownership/provenance distinction, successful final legacy baseline before first native scan, failed-read-safe qualified rollback, quiescent stop/start deployment and ordinary Backstage-owned native restart recovery
- [ ] 3.3 Update the existing canonical OGX specification at `openspec/specs/ogx-entity-provider/spec.md` with adopted native registration, metadata/version/Location behavior, and safety requirements; incorporate this change-local profile and reconcile its delta before sync/archive without creating a second canonical OGX capability. Document the qualified ordinary rollback artifact and retained metadata, cutover preconditions, native-state retention and normal native restart versus unsupported automatic re-entry after ordinary operation
- [ ] 3.4 Package task 3.1's registration as a deployable native host integration for the independent OGX dynamic plugin: required dependencies/services and packaged migrations, export/configuration and existing refresh-key to native rest-interval mappings. Verify one host-startup fixture loads that packaged integration and registers both providers with the expected options, without provider retry/scheduler code

## 4. Model-catalog provider native adoption

- [ ] 4.1 Implement native `AIAssetIncrementalEntityProvider` adapter for `ModelCatalogResourceEntityProvider`: `next()`/`around()` with single-page bridge-backed completion, `getProviderName()` returning `ModelCatalogResourceEntityProvider:<config.id>`, register via `incrementalIngestionProvidersExtensionPoint.addProvider()`. Preserve existing bridge URL resolution via `discovery.getBaseUrl(config.id)` and service-to-service auth targeting `config.id`
- [ ] 4.2 Implement per-key fetch failure isolation: replace the current `Promise.all` behavior with individual key fetching so a single key's failure is logged and skipped without aborting the entire enumeration; valid peer keys' entities are emitted normally
- [ ] 4.3 Verify the bridge response shape and field semantics against the consumed `@redhat-ai-dev/model-catalog-types` `ModelCatalog` contract; document any fields consumed for entity construction that are not part of the published type, and any bridge-contract evolution needed for version sourcing
- [ ] 4.4 Add `rhdh.io/ai-asset-category`, `rhdh.io/ai-asset-version`, `rhdh.io/ai-asset-source`, `rhdh.io/ai-asset-version-scheme`, and conditional `rhdh.io/ai-asset-version-original` annotations to model-catalog entities; version input from bridge-established source or `undefined`; preserve existing annotation projection (copy source, remove control annotations)
- [ ] 4.5 Emit passive `kind: Location` entity for the model-catalog bridge source with `spec: {}` and `rhdh.io/ai-source-ref` self-reference matching asset source annotation; validate it with `validateSourceLocation`, separately from AI assets
- [ ] 4.6 Implement native failed-read versus valid-empty distinction: failed bridge request (non-404) reports failure without a completed native page; 404 returns without a completed page (connector not ready); null/undefined key list produces only the passive Location; unmappable `ModelCatalog` entries (no `modelServer` or no `API.url`) logged and skipped
- [ ] 4.7 Integrate SDK `validateAIAssetMetadata` for model-catalog entities with the builder's source options and a warning callback bound to the provider logger
- [ ] 4.8 Unit and integration tests for model-catalog native adapter: registration, single-page completion, bridge key enumeration, per-key failure isolation, metadata/version/source annotations, Location emission, 404 not-ready handling, failed-read safety, valid-empty handling, annotation projection preservation
- [ ] 4.9 Code documentation for model-catalog provider adoption changes: native adapter, bridge verification findings, metadata compliance, per-key isolation, safety guarantees

## 5. MCP-registry provider native adoption

- [ ] 5.1 Implement native `AIAssetIncrementalEntityProvider` adapter for `McpRegistryEntityProvider`: `next()`/`around()` with multi-page cursor pagination, `getProviderName()` returning `mcp-registry-provider`, register via `incrementalIngestionProvidersExtensionPoint.addProvider()`. Each `next()` call fetches one page; return `done: false` with cursor while pages remain, `done: true` when no `nextCursor` or `maxEntries` reached
- [ ] 5.2 Replace in-memory pagination state (`resumeCursor`, `pendingEntries`, `seenCursors`, `endCursor`, `lastGoodIndex`) with native module cursor persistence and entity management; retain `seenCursors` loop detection as a provider-level safety check
- [ ] 5.3 Adapt `maxEntries` soft-stop to signal native completion rather than provider-level buffering; fresh traversal begins on next scheduled cycle
- [ ] 5.4 Add `rhdh.io/ai-asset-category` (`mcp-server`), `rhdh.io/ai-asset-version`, `rhdh.io/ai-asset-source`, `rhdh.io/ai-asset-version-scheme`, and conditional `rhdh.io/ai-asset-version-original` annotations alongside existing `modelcontextprotocol.io/*` annotations; version input from raw `serverDoc.version`
- [ ] 5.5 Emit passive `kind: Location` entity for the MCP registry source with `spec: {}` and `rhdh.io/ai-source-ref` self-reference matching asset source annotations; validate it with `validateSourceLocation`
- [ ] 5.6 Preserve per-entry mapping failure isolation, `remotesOnly` filter, `hostAllowList` SSRF protection, and `syncStatus` annotation behavior under native registration; `McpRegistryClientError` reports failure without completing a page
- [ ] 5.7 Integrate SDK `validateAIAssetMetadata` for MCP entities with the builder's source options and a warning callback
- [ ] 5.8 Unit and integration tests for MCP-registry native adapter: multi-page cursor pagination, `maxEntries` soft-stop, per-entry mapping failure isolation, metadata/version/source annotations alongside MCP annotations, Location emission, client error handling, `seenCursors` loop detection, restart with native cursor persistence
- [ ] 5.9 Code documentation for MCP-registry provider adoption changes: multi-page native adapter, cursor persistence, safeguard disposition, metadata compliance

## 6. SkillsCatalogProvider adoption

- [ ] 6.1 Implement native `AIAssetIncrementalEntityProvider` adapter wrapping the existing `SkillsCatalogProvider` reconciliation: `around()` replays pending deltas and retries pending acknowledgments; source-by-source reconciliation within the lifecycle; `next()` returns `done: true` after all sources are processed
- [ ] 6.2 Integrate the durable `ReconciliationStore` with the native module's persistence; preserve committed state, pending deltas, and pending acknowledgments across the transition
- [ ] 6.3 Migrate `rhdh.io/ai-asset-source` from `<sourceType>/<sourceId>` to canonical Location entity reference format; preserve existing `rhdh.io/oci-skill-ref`, `rhdh.io/npx-skill-ref`, and related source-type-specific annotations
- [ ] 6.4 Emit passive `kind: Location` entity per configured source (`location:default/ai-source-skills-<sourceType>-<sourceId>`) with `spec: {}` and `rhdh.io/ai-source-ref` self-reference; ensure Locations persist through valid empty ready snapshots; validate with `validateSourceLocation`
- [ ] 6.5 Verify every existing safeguard disposition against the actual implementation: source-scoped delta mutations retained, conditional pending-delta replay retained, partial/ready safety retained, OCI retention acknowledgments retained, cross-source collision detection retained, processed catalog visibility checks retained, multi-source independence retained, source-blocked recovery ordering retained
- [ ] 6.6 Implement native failed-read versus valid-empty distinction per snapshot status: `loading`/`failed` preserve existing; `partial` upserts only; `ready` permits removal; failed connector requests preserve committed entities for affected source without blocking other sources
- [ ] 6.7 Integrate SDK `validateAIAssetMetadata` for skills entities alongside existing version behavior (`resolveVersion`); document the `resolveVersion`/`normalizeAIAssetVersion` fallback divergence as an accepted limitation pending RHIDP-18847 compatibility resolution
- [ ] 6.8 Unit and integration tests for skills native adapter: pending-delta replay, acknowledgment retry and delivery, partial/ready/loading/failed snapshot handling, cross-source collision detection, Location emission per source, source annotation migration, multi-source independence, OCI visibility verification, superseded-revision handling
- [ ] 6.9 Code documentation for SkillsCatalogProvider adoption changes: native adapter wrapper, safeguard disposition rationale, source annotation migration, snapshot-level paging boundary, durable store integration

## 7. ai-integrations cutover, integration, and canonical update

- [ ] 7.1 Wire exclusive native registration for each ai-integrations provider with existing catalog provider names and locationKeys; remove legacy scheduler registration from that path
- [ ] 7.2 Implement integration tests for ai-integrations cutover: identity preservation for all three providers, rollback with adopted metadata/Locations retained, skills durable-state continuity across cutover, MCP fresh traversal on native start, model-catalog bridge resolution continuity
- [ ] 7.3 Package native registration as deployable host integrations for each ai-integrations provider's independent dynamic plugin: required dependencies/services and packaged migrations, verify host-startup fixtures
- [ ] 7.4 Code documentation for ai-integrations provider adoption: cutover procedures, rollback with retained metadata, ai-integrations Backstage version prerequisites
