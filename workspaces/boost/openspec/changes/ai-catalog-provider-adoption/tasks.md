# Provider adoption implementation tasks

**Status: 20 future OGX implementation tasks; planning only.** RHIDP-18843
supplies the shared inventory/cohort and RHIDP-18849 owns OGX profiles/tasks 1–3.
RHIDP-18850's 33 ai-integrations tasks 4.1–7.5 now live in the
[ai-integrations workspace change](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md). The future **B** coding story
identifies this owning full change path and accepted revision; its checklist
items cite these x.y task IDs.

Implementation-ownership consolidation (December 9, issue #5875): with the
[SDK task list](../ai-catalog-provider-sdk-contracts/tasks.md) (SDK) and the
ai-integrations list (A), this is one of the three executable RHDHPLAN-1507
task lists. Superseded metadata, version (V), lifecycle (L) and safety (F)
entries name destination tasks here; a clause below that cites one (for example
"carries F 4.2") is a back-reference to that primary ownership-map row. No B
task was added, renumbered or checked; all 20 remain unchecked. B also supplies
the OGX model smoke evidence (1.1/1.7 with host wiring 3.1/3.4) that gates A's
NPX qualification; that milestone never blocks SDK delivery.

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
and implementation tasks in their owning workspace changes. Shared contracts are merged
planning inputs.

Every implementation task has a change-local `x.y` ID. After acceptance, this
workspace-qualified change maps to one coding Jira story, tied to the OpenSpec
change path and accepted revision, with each x.y task as a traceable checklist
item in that story. The SDK story blocks it; see the
[coding-story model and dependency gates](../ai-catalog-provider-sdk-contracts/tasks.md#coding-story-model-and-dependency-gates).
Coding stories are created only after specification acceptance.
Planning-checklist IDs are not part of this mapping.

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
- [ ] 1.4 Emit passive `kind: Location` entity for the OGX model source with `spec: {}` and `rhdh.io/ai-source-ref` self-reference matching asset source annotation; validate it with `validateSourceLocation`, separately from assets; it is removed normally after source deconfiguration and never makes a failed read complete (carries F 4.2)
- [ ] 1.5 Implement native failed-read versus valid-empty distinction: failed `/v1/models` fetch reports failure without a completed native page; valid zero-models response produces one aggregate entity with empty `spec.models.available`; malformed individual model entries logged and skipped with valid peers emitted
- [ ] 1.6 Integrate SDK `validateAIAssetMetadata` for model entities with the builder's source options and a warning callback bound to the provider logger
- [ ] 1.7 Unit and integration tests for model native adapter: registration, single-page completion, metadata/version/source annotations, Location emission, `serverVersion` config reading, failed-read safety, valid-empty handling, per-record isolation; also declared versus absent `serverVersion` without a synthetic fallback (carries V 5.3), HTTP 429/5xx failed reads returning control to Backstage without provider retry or false empty completion (carries F 3.3), Location removal after deconfiguration (carries F 4.2) and diagnostics without secrets or unfiltered payloads (carries F 2.4)
- [ ] 1.8 Code documentation for model provider adoption changes: native adapter, `serverVersion` resolution, metadata compliance, safety guarantees; include an `app-config` example for `ai-catalog.entityProviders.ogx.serverVersion` (carries V 6.3)
- [ ] 1.9 After the model/agent metadata-mapping work, implement and qualify a specific separately deployable ordinary rollback build/version: failed or malformed collection reads submit no authoritative replacement, including after restart without cached data; both providers retain adopted asset/version/source annotations and passive Locations. Add successful-reconciliation and failure/restart fixtures and document the qualified artifact; exact version/packaging is an implementation choice, with no new runtime legacy/native switch

## 2. OGX agent provider native adoption

- [ ] 2.1 Implement native `AIAssetIncrementalEntityProvider` adapter for `OgxAgentEntityProvider`: `next()`/`around()` with single-page config-backed completion, `getProviderName()` returning `ogx-agent-entity-provider`
- [ ] 2.2 Add `rhdh.io/ai-asset-version-scheme` and conditional `rhdh.io/ai-asset-version-original` annotations to agent entities; migrate `rhdh.io/ai-asset-source` from bare `ogx` to Location entity reference
- [ ] 2.3 Emit passive `kind: Location` entity for the OGX agent configuration source with `spec: {}` and `rhdh.io/ai-source-ref` self-reference; ensure Location persists through valid-empty agent enumeration and is removed normally after source deconfiguration (carries F 4.2); use `validateSourceLocation`
- [ ] 2.4 Detect/log colliding sanitized agent names and omit the colliding records while emitting valid peers; preserve names without order-dependent winners, silent renaming or a last-good store; add collision fixtures
- [ ] 2.5 Integrate SDK `validateAIAssetMetadata` for agent entities with the builder's source options and a warning callback bound to the provider logger
- [ ] 2.6 Unit and integration tests for agent native adapter: registration, single-page config completion, metadata/version/source annotations, Location emission, valid-empty config handling, per-agent isolation, Location removal after deconfiguration (carries F 4.2)
- [ ] 2.7 Code documentation for agent provider adoption changes: native adapter, metadata compliance, collision limitation, config-backed safety

## 3. Cutover, integration, and canonical update

After the provider-adapter work, the integration order is **1.9 → 3.1 → 3.4 →
3.2 → 3.3**. Task IDs stay stable for later coding-story mapping; numeric order
does not override these dependencies.

- [ ] 3.1 After task 1.9 qualifies the ordinary rollback artifact, wire exclusive native registration for both providers with their existing catalog provider names and locationKeys; remove the legacy scheduler registration from that path without adding another coordinator
- [ ] 3.2 After tasks 1.9, 3.1 and 3.4, implement integration tests for cutover: identity preservation (entity names, namespace, `locationKey`), rollback with adopted metadata/Locations retained, ownership/provenance distinction, successful final legacy baseline before first native scan, failed-read-safe qualified rollback, quiescent stop/start deployment and ordinary Backstage-owned native restart recovery; also idempotent replay of owned upserts/removals without exactly-once or source-ordering claims (carries F 5.5) and a provider rename that does not transfer catalog ownership (carries F 6.3)
- [ ] 3.3 Update the existing canonical OGX specification at `openspec/specs/ogx-entity-provider/spec.md` with adopted native registration, metadata/version/Location behavior, and safety requirements; incorporate this change-local profile and reconcile its delta before sync/archive without creating a second canonical OGX capability. Document the qualified ordinary rollback artifact and retained metadata, cutover preconditions, native-state retention and normal native restart versus unsupported automatic re-entry after ordinary operation
- [ ] 3.4 Package task 3.1's registration as a deployable native host integration for the independent OGX dynamic plugin: required dependencies/services and packaged migrations, export/configuration and existing refresh-key to native rest-interval mappings. Verify one host-startup fixture loads that packaged integration and registers both providers with the expected options, without provider retry/scheduler code. The fixture verifies packaged module migrations complete before the first scheduled invocation and effective global scheduling under stable provider identity with no duplicate loop (carries L 7.2/7.3/8.3 and F 6.1)

## ai-integrations handoff

The [workspace-local adoption tasks](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md) own model-catalog, MCP and
SkillsCatalogProvider (NPX shipping path, OCI demo imports). They are not additional Boost tasks. The shared contracts and
inventory stay in Boost; no task is completed or cancelled by this move.
