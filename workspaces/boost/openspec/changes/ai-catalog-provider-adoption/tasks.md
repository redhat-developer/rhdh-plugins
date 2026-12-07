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

- [ ] 4.1 Implement the native adapter/registration for each `ModelCatalogResourceEntityProvider:<config.id>` using `around(burst)` and a single successful `next` page; preserve discovery/auth targeting the receiving `config.id` plugin
- [ ] 4.2 Implement bridge collection/detail failure handling: HTTP/transport/parse failures, including a failed key fetch, yield no final page; individually fetched unmappable records log/skip without a last-good cache
- [ ] 4.3 Validate `{ uris: string[] }` and consumed `ModelCatalog` shape; reject malformed envelopes as incomplete, accept explicit `uris: []`, preserve existing generator projection and use `undefined` for the unexposed model-server version
- [ ] 4.4 Apply SDK category/source/version annotations to model-catalog entities with the builder output taking precedence over copied source annotations; preserve kinds, names, spec overrides, links and model mappings
- [ ] 4.5 Emit the deterministic passive bridge source Location, including on valid empty enumeration, and validate it separately with `validateSourceLocation`
- [ ] 4.6 Implement `/list` 404 not-ready handling as a logged non-completion reported to Backstage; add no retry scheduler or successful empty substitution
- [ ] 4.7 Integrate `validateAIAssetMetadata` with the builder's source options and a provider-bound warning callback
- [ ] 4.8 Add native adapter tests for registration, bridge shape, detail failures versus record rejection, explicit empty, 404, metadata/Location correlation, version absence and annotation projection
- [ ] 4.9 Document model-catalog adoption, bridge evidence/limitations and failed-read/valid-empty behavior in the package documentation

## 5. MCP-registry provider native adoption

- [ ] 5.1 Implement native `McpRegistryEntityProvider` pages with existing provider/locationKey `mcp-registry-provider`; complete only at natural registry exhaustion, never a truncated source window
- [ ] 5.2 Replace in-memory buffering/checkpoints with an opaque native cursor containing source continuation, scan entry count and loop-detection history; qualify burst/restart reconstruction without a second checkpoint store
- [ ] 5.3 Adapt `maxEntries` to an incomplete-scan safety bound: fail before completing a page that exceeds the bound or reaches it with continuation remaining; retain the previous native checkpoint, no sweep, and permit later scheduled resume after raising the bound
- [ ] 5.4 Build AI asset version annotations from raw `serverDoc.version`, preserving raw MCP annotations, raw-version-derived entity names, kind/type and mapping behavior
- [ ] 5.5 Emit/validate the passive registry Location and matching source annotations, retaining the Location through valid empty completion
- [ ] 5.6 Preserve filters/allowlist, mapping isolation and truthful sync-status annotation; remove cached fallback without claiming platform last-good retention, and report failed client/envelope/cursor reads incomplete
- [ ] 5.7 Integrate metadata validation with matching source options and provider-bound warnings
- [ ] 5.8 Add tests for multi-page/native cursor recovery, cap/no-sweep versus natural completion, repeated/expired cursors, mapping rejection/removal, metadata/Locations and preservation of raw version identity
- [ ] 5.9 Document native MCP configuration/migration: `pageSize` retained, `pageLimit` retired with a warning and native time budgets replacing page-count pacing, changed cap/cache semantics, supported recovery and no provider retries

## 6. SkillsCatalogProvider adoption — nonshipping OCI pilot (GATED)

**Gate:** Tasks 6.1–6.10 are pilot-only proposals, not shipping or coding-story
commitments. Maintainer acceptance of D16/D17 and this pilot task group is
required before creating their implementation stories or activating the pilot.
Planning merge alone completes none of them and does not ship skills/OCI/NPX.

- [ ] 6.1 Implement native page emission over stable source target views plus Locations, invoking `burst` from `around` and removing direct provider mutations/legacy scheduling; preserve provider name, asset identity and per-source conflict keys
- [ ] 6.2 Adapt the existing Backstage-database reconciliation store to durable replayable pending target views/revisions; preserve committed/pending/ACK data across cutover, reconstruct native page context after restart, and gate newer source observations until recovery completes without using private native tables
- [ ] 6.3 Migrate skill source annotations to canonical Location refs while preserving OCI/NPX URI/digest annotations, TechDocs URLs and identity tuples
- [ ] 6.4 Emit one deterministic passive Location per complete skills config/type/source tuple in the configured namespace; validate separately, preserve through ready-empty completion, and prevent cross-config/invalid-name collisions
- [ ] 6.5 Adapt all source-specific safeguards to native delivery: durable pending recovery, catalog visibility/removal confirmation, OCI retained-digest ACK/revision/409 behavior, cross-source collisions, duplicate retention-owner config rejection and ordered source finalization; no commit/release from a native mark alone
- [ ] 6.6 Preserve partial upserts and failed/loading committed source data; allow healthy-source upserts while any incomplete source prevents whole-instance completion/removal, and re-emit unchanged ready entities for native marking
- [ ] 6.7 Replace legacy `resolveVersion` display fallback with `buildVersionAnnotations(record.version or undefined)` and matching metadata validation; retain full artifact digest/URI identity separately and add before/after compatibility fixtures
- [ ] 6.8 Test multi-page OCI observation emission across bursts/restart, pending delivery failure before/after native marks, partial/ready/loading/failed and ready-empty behavior, healthy-peer progress, visibility/ACK/409 ordering, collisions, duplicate retention-owner config rejection and Location correlation
- [ ] 6.9 Document the nonshipping pilot's bounded observation/native paging distinction, source-store recovery, whole-instance removal barrier, metadata migration, and retained OCI/NPX protocols
- [ ] 6.10 Package isolated nonshipping OCI pilot host fixtures with required native services/options and a compatible ordinary recovery artifact for source committed/pending/view/ACK state; exercise stop/start and rollback in the pilot tests (6.8) before replacing a lab provider, without product rollout/publication or canonical promotion

## 7. Shipping-cohort cutover, integration, and canonical update

This section applies to **model-catalog and MCP only**. Skills/OCI remains
the isolated nonshipping pilot in section 6; task 6.10 owns its lab wiring and
recovery prerequisites. No production skills rollout or canonical promotion is
part of this task set. Proposed skills display/removal behavior awaits maintainer
acceptance of D16/D17.

Implementation order per shipping provider is metadata/adapter work → **7.5 → 7.1 →
7.3 → 7.2 → 7.4**. Complete the OGX smoke, then the nonshipping OCI multi-page
pilot, before MCP qualification. IDs remain stable for later 1:1 coding stories.

- [ ] 7.1 After 7.5, wire exclusive native registration per provider with existing provider names/locationKeys and remove legacy scheduler registration; preserve config and quiesce all old replicas/in-flight mutations before activation
- [ ] 7.2 After 7.1/7.3, test per-provider cutover/rollback and final ordinary reconciliation baseline, metadata/Location retention and MCP fresh traversal and native mark-before-delivery failure recovery; distinguish normal native restart from separately qualified re-adoption
- [ ] 7.3 Package native host integrations for independent dynamic plugins with dependencies/services/migrations, native options and schedule mappings, target ai-integrations Backstage qualification or prerequisite upgrade, and host-startup fixtures including passive Locations
- [ ] 7.4 Update package migration/code documentation and consolidate runtime-delivered model-catalog/MCP behavior into ai-integrations canonical destinations `workspaces/ai-integrations/openspec/specs/ai-model-server-entity-provider/spec.md` and `workspaces/ai-integrations/openspec/specs/mcp-registry-provider/spec.md` after code delivery (planned destinations subject to ai-integrations maintainer confirmation, not files created here); reconcile originating ai-integrations changes (`ai-model-server-api-kind`, `mcp-registry-provider`) and this profile before sync/archive, without creating a parallel permanent adoption capability or assuming these changes are already canonical specs
- [ ] 7.5 Before native adoption, implement and qualify separately deployable ordinary rollback artifacts retaining adopted metadata/Locations and failed-read safety; document exact artifacts and recovery limits without a runtime legacy/native toggle
