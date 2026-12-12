# Tasks: ai-integrations Provider Adoption

**December 10 scope correction:** 32 active tasks; ID 7.5 is retired, not completed. No classic-provider fallback is required. Historical 33-task planning counts below describe earlier snapshots.

<!-- After each completed implementation task, commit its verified changes. -->

**Status: implementation in progress under RHIDP-19958.** There are 32 active
implementation tasks. Checkmarks below require matching code and independent
verification; retired 7.5 is never counted as complete. Tasks 4.1–7.4
retain their pre-relocation IDs. This workspace-local change now owns them;
Boost owns OGX tasks 1–3 in its separate change. There are no missing local
implementation groups. Task IDs name work, not execution order.

After specification acceptance, this workspace-qualified **A** change maps to
one coding story under RHIDP-18842, qualified by the full
`workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/`
path and accepted revision, with each in-scope x.y task as a traceable
checklist item in that story. The SDK story blocks it; the dependency gates are
recorded once in the
[Boost SDK task list](../../../../boost/openspec/changes/ai-catalog-provider-sdk-contracts/tasks.md#coding-story-model-and-dependency-gates).
No stories are created by RHIDP-18850.
Every task stayed unchecked through the planning merge; implementation progress
is recorded here only after verification. Section 6 follows the
ordinary specification acceptance used by sections 4, 5 and 7; the former
separate OCI-pilot gate is superseded by the 2026-12-08 NPX/OCI scope
correction (issue #5868). Reviews, grill-me and audits belong in the separate
[acceptance checklist](acceptance-checklist.md).

Implementation-ownership consolidation (December 9, issue #5875): with the
Boost [SDK](../../../../boost/openspec/changes/ai-catalog-provider-sdk-contracts/tasks.md)
and [OGX adoption (B)](../../../../boost/openspec/changes/ai-catalog-provider-adoption/tasks.md)
task lists, this is one of the three executable RHDHPLAN-1507 task lists.
Superseded Boost metadata, version (V), lifecycle (L) and safety (F) entries
name destination tasks here; a clause below that cites one (for example
"carries V 6.4") is a back-reference to that primary ownership-map row. No A
task was added or renumbered. All 32 active tasks were unchecked at planning handoff; retired 7.5 is not a completion.

## Canonical Touchpoints

RHIDP-19958 implements this accepted plan. Task 7.4 covers canonical
consolidation after implementation and ai-integrations maintainer confirmation. Shared contracts remain in Boost and are linked from
[design](design.md#context).

## 4. Model-catalog provider native adoption

- [x] 4.1 Implement the native adapter/registration for each `ModelCatalogResourceEntityProvider:<config.id>` using `around(burst)` and a single successful `next` page; preserve discovery/auth targeting the receiving `config.id` plugin Wire backend-only instance `ingestion` schema/startup parsing and forward all six native options under D18; preserve supported legacy frequency migration and omit absent optional overrides.
- [x] 4.2 Adapt the KServe source service's inventory-completeness gate: `/list` returns 503 before initial complete enumeration and after collection failure/incompleteness, 200 only for trustworthy complete observations; preserve its successful wire shape, distinguish established optional-kind absence from transient failure, and keep workload Ready separate
- [x] 4.3 Validate `{ uris: string[] }` and consumed `ModelCatalog` shape; HTTP/transport/parse and failed detail reads yield no final page, individually fetched unmappable records log/skip; accept explicit empty only from a completeness-qualified producer, preserve generator projection and use `undefined` for the unexposed version
- [x] 4.4 Apply SDK category/source/version annotations to model-catalog entities with the builder output taking precedence over copied source annotations; preserve kinds, names, spec overrides, links and model mappings
- [x] 4.5 Emit the deterministic passive bridge source Location, including on valid empty enumeration, and validate it separately with `validateSourceLocation` Include shared `sourcedFrom` / `sourceOf` catalog processing under D18; annotations alone are insufficient.
- [x] 4.6 Honor `/list` 404/503 as logged not-ready/incomplete reported to Backstage; qualify producer/consumer compatibility before native activation, without retry scheduling or successful empty substitution
- [x] 4.7 Integrate `validateAIAssetMetadata` with the builder's source options and a provider-bound warning callback
- [x] 4.8 Add producer/consumer and native adapter tests for startup/failed enumeration versus genuine empty, optional-kind absence versus transient failure, workload readiness independence, bridge shape, detail failures versus record rejection, 404/503, registration, metadata/Locations and version absence; also HTTP 429/5xx without false empty results or provider retry (carries F 3.3), Location removal after deconfiguration (carries F 4.2) and diagnostics without secrets or unfiltered payloads (carries F 2.4) Cover native defaults/overrides, invalid startup and legacy schedule migration, plus persisted source relations and their replacement/removal through the shared host integration (D18).
- [x] 4.9 Document model-catalog adoption, bridge evidence/limitations and failed-read/valid-empty behavior in the package documentation Include every ingestion config default with ownership comments and source-navigation/host prerequisites (D18).

## 5. MCP-registry provider native adoption

- [x] 5.1 Implement native `McpRegistryEntityProvider` pages, invoking `burst(context)` from `around(burst)`, with existing provider/locationKey `mcp-registry-provider`; complete only at natural registry exhaustion, never a truncated source window Wire the reserved MCP instance ingestion schema, startup reader and effective native options under D18 without adding extra registry instances.
- [x] 5.2 Replace in-memory buffering/checkpoints with an opaque native cursor containing source continuation, visited cursor values and nonsecret source/traversal configuration identity; reject incompatible resume pending qualified supported fresh enumeration, excluding native pacing/equivalent secret rotation, with no second checkpoint store
- [x] 5.3 Retire native `maxEntries` and the exact legacy `pageLimit` key with migration warnings and remove legacy end-window soft stops; enumerate to natural source end across Backstage bursts without an all-page buffer, whole-scan cap failure or required entry-count cursor
- [x] 5.4 Build AI asset version annotations from raw `serverDoc.version`, preserving raw MCP annotations, raw-version-derived entity names, kind/type and mapping behavior
- [x] 5.5 Emit the passive registry Location and matching source annotations, validate it separately with `validateSourceLocation`, and retain the Location through valid empty completion Require shared source relations in addition to annotation equality (D18).
- [x] 5.6 Preserve filters/allowlist, mapping isolation and truthful sync-status annotation; remove cached fallback without claiming platform last-good retention, and report failed client/envelope/cursor reads incomplete
- [x] 5.7 Integrate metadata validation with matching source options and provider-bound warnings
- [x] 5.8 Add tests for multi-page/restart recovery beyond the old 5,000-entry cap, compatible native pacing changes versus incompatible source/filter/mapping changes, repeated/expired cursors, mapping rejection/removal, metadata/Locations and raw version identity; also partial pages and rejected pagination requests as incomplete attempts distinct from malformed records (carries F 3.2), HTTP 429/5xx without false empty results or provider retry (carries F 3.3), Location removal after deconfiguration (carries F 4.2) and safe diagnostics (carries F 2.4) Cover all native config fields/defaults/overrides, invalid startup and legacy migration, plus stored source relations and cleanup (D18).
- [x] 5.9 Document native MCP configuration/migration: source `pageSize` retained, `maxEntries` and exact `pageLimit` retired with warnings, native burst/rest options replacing provider limits/pacing, cursor compatibility, removed cache fallback, supported fresh-scan recovery and no provider retries Include all six startup-consumed native config fields, their defaults/ownership comments and source-navigation/host prerequisites (D18).

## 6. SkillsCatalogProvider adoption — NPX shipping path, OCI demo imports

**Scope (2026-12-08 correction, issue #5868):** NPX-backed skills belong to
the RHDH 2.2 shipping cohort and are the representative skills qualification
path after OGX smoke and before MCP qualification. OCI-backed skills remain a
**nonshipping demo** whose basic catalog import must keep working. This
supersedes the former "nonshipping OCI pilot (GATED)" designation; no
separate experimental-pilot or shipping approval gate applies, but ordinary
specification acceptance (AC-12/AC-25 in the acceptance checklist) and
implementation qualification still do. Planning merge completes no coding task.

SkillsCatalogProvider is one catalog entity provider consuming two source
types. Its required native lifecycle — functional `getProviderName()`,
`around(burst)` and `next(context, cursor)` registered with the upstream
incremental-ingestion module — is shared by NPX and OCI. Backstage owns
scheduling/backoff, cursor/mark persistence, page mutations and mark-and-sweep;
no second ingestion engine is introduced. NPX and OCI connector backends remain
source services. Deferred OCI-only obligations are listed in
[D16](design.md#d16-skillscatalogprovider-native-pages-and-source-specific-safeguards)
with their replacement ownership; they are not silently dropped.

The originating `oci-npx-skills-registry-demo` change owns the existing skills
capability. Canonical reconciliation of shipped NPX behavior is handled under
task 7.4 with explicit acceptance from that owner; section 6 tasks do not claim
or promote its canonical specification.

- [x] 6.1 Implement the shared SkillsCatalogProvider native lifecycle for both source types: functional `getProviderName()`, `around(burst)` that invokes `burst(context)`, and `next(context, cursor)` returning real source-view entities plus passive Locations, registered through the incremental-ingestion extension point; remove direct provider mutations and legacy scheduling, and preserve provider name, asset identity and per-source conflict keys. NPX is the representative shipping validation path; OCI imports through the same lifecycle using a working base implementation (complete-snapshot enumeration is acceptable), never an unconditional "not supported" throw or a successful empty completion substituted for a failed read Wire the per-config shared NPX/OCI ingestion schema/startup options under D18; no separate OCI scheduler/config loop.
- [x] 6.2 Scope stable source views, durable source state and restart reconstruction to evidenced NPX/shared native-ingestion needs: reconstruct native context after restart from the existing source store without private native tables, and fail incomplete when view state is missing or incompatible; OCI retention/release adaptation is not a prerequisite for NPX shipment or a universal SDK requirement
- [x] 6.3 Apply SDK source/version/category metadata to NPX skills and migrate their source annotations to canonical Location refs while preserving skill identity, NPX `sourceUri#digest` references, TechDocs URLs and identity tuples; for OCI, specify only the compatibility work needed for working demo imports (same identity and OCI URI/digest/TechDocs references), deferring further OCI metadata conformance per D16
- [x] 6.4 Emit one deterministic passive Location per complete NPX skills config/type/source tuple in the configured namespace with correct source-reference correlation; validate it separately with `validateSourceLocation`, preserve it through ready-empty completion and prevent cross-config/invalid-name collisions. OCI sources use the same recipe where compatible; any OCI Location exception is explicit and must not produce invalid catalog entities Require shared source relations for NPX and OCI canonical source metadata where adopted, retaining the explicit OCI demo exceptions (D18).
- [x] 6.5 Keep NPX-applicable ownership, failure and integrity safeguards (duplicate retention-owner rejection, cross-source collision checks, digest/integrity validation, failed/loading/partial preservation). Remove the mandatory OCI retained-content/ACK/release/409 redesign from the shipping acceptance path; existing OCI acknowledgment and content-retention mechanisms may remain where compatible with the native lifecycle, but full preservation or enhancement of their QoS is not a shipping gate (deferred per D16). Existing OCI URI/record digest agreement remains part of working demo imports (carries V 5.3 integrity)
- [x] 6.6 Preserve healthy NPX source progress when a peer source fails, emitting newer ready/partial upserts without waiting for the peer; retain failed/loading committed data and unchanged-ready marking. In mixed NPX/OCI instances, deferred OCI hooks must not block normal NPX upserts or OCI import. Keep native whole-provider ownership/completion: a source locationKey is not an independent sweep partition, and no provider-wide completion or absence sweep occurs while any registered source is incomplete
- [x] 6.7 Replace legacy `resolveVersion` display fallback for NPX with `buildVersionAnnotations(record.version or undefined, sourceOptions)` and matching metadata validation; permit explicit OCI compatibility defaults or the same base builder path rather than every advanced source capability; preserve entity identity and full artifact digest/URI references and add before/after compatibility fixtures. Fixtures keep the declared version, verified artifact digest, digest-derived fallback and observation revision distinct, with no invented original or normalized-record fingerprint (carries V 5.3)
- [x] 6.8 Make NPX the substantive native qualification path: multi-page continuation across a burst boundary, supported restart, metadata/Locations, peer failure, partial/ready-empty safety and deletion via native sweep, keeping source discovery pagination distinct from provider-native pagination. Add a basic OCI catalog-import regression proving OCI skills import through the shared lifecycle with no unsupported stub or false completion. Defer the extensive OCI content-release/ACK qualification matrix unless a part is necessary for basic imports. NPX fixtures also cover database-backed restart of committed/pending/source-view state (carries L 1.3/1.4/2.4), local artifact-digest comparison with unchanged-ready marking (carries L 3.3), HTTP 429/5xx without false empty results (carries F 3.3), Location removal after deconfiguration (carries F 4.2) and safe diagnostics (carries F 2.4) Cover per-instance native config defaults/overrides/startup validation/migration and persisted NPX source relations with source-change/delete cleanup; OCI basic imports remain the demo regression (D18).
- [x] 6.9 Document shipping NPX guarantees, shared native ingestion (complete-snapshot enumeration over native pages, whole-provider completion), OCI demo behavior and the explicit deferred OCI guarantees listed in D16, plus metadata migration and the existing NPX/OCI source protocols Include native options/defaults/ownership comments and the shared source-navigation prerequisites (D18).
- [x] 6.10 Supply NPX development-host integration/recovery fixtures and deployment guidance with section 7 (native services/options, committed/pending skills state recovery and simulated stop/start cutover), retaining OCI basic demo-import fixtures. Reuse the existing release/export pipeline; actual publication and dev-cluster rollout validation are operational maintenance outside RHIDP-19958, with defects tracked as bugs or new Jiras. No OCI product rollout or canonical promotion

## 7. Shipping-cohort cutover, integration, and canonical update

This section applies to **model-catalog, MCP and NPX-backed skills**. OCI-backed
skills remain the nonshipping demo exception: OCI sources import through the
shared SkillsCatalogProvider registration but are not part of shipping
cutover/native recovery qualification, and their fixtures stay under task 6.10. No
separate shipping approval is required for NPX; ordinary implementation
acceptance and qualification apply, including AC-12/AC-25 specification acceptance.

Implementation order per shipping provider is metadata/adapter work → **7.1 → 7.3 → 7.2 → 7.4**. Complete the OGX smoke, then NPX skills qualification,
before MCP qualification. The OGX smoke is Boost B evidence (B 1.1/1.7 with
host wiring 3.1/3.4); OGX smoke → NPX → MCP are qualification milestones, not a
requirement that the whole B story finish before A work starts. IDs remain
stable as traceable checklist items in the single A coding story.

Tasks 6.10/7.2/7.3 require code, automated development-host fixtures and deployment
guidance, not execution of a separate release or deployed-RHDH qualification
project. The maintainer uses the existing publication/export pipeline and dev
cluster maintenance for installed-plugin validation outside RHIDP-19958; defects
become bugs or new Jiras. These operational steps do not keep this coding story
open. The same boundary applies to the upstream OGX smoke handoff from Boost.

- [x] 7.1 Wire exclusive native registration per provider (model-catalog, MCP and SkillsCatalogProvider) with existing provider names/locationKeys and remove legacy scheduler registration; preserve config and quiesce all old replicas/in-flight mutations before activation
- [x] 7.2 After 7.1/7.3, test per-provider cutover/native recovery and final old-release baseline, producer/consumer completeness compatibility, metadata/Locations, MCP fresh traversal/config mismatch beyond the legacy cap, NPX skills pending-state recovery, and mark-before-delivery recovery; do not claim a classic fallback or automatic downgrade. Include database-backed restart/reconciliation of the adopted Skills store (carries L 1.4/2.4/3.4/5.4), idempotent replay of owned upserts/removals without exactly-once or source-ordering claims (carries F 5.5) and a provider rename that does not transfer catalog ownership (carries F 6.3)
- [x] 7.3 Wire native integrations into the existing plugin packages and development backend: compatible resolved dependencies, upstream services/migration assets, native options and schedule mappings on the workspace's Backstage 1.57.4 baseline. Add automated host-startup fixtures including passive Locations; verify upstream migrations precede scheduled invocation and stable provider identities produce no duplicate loop (carries L 7.2/7.3/8.3 and F 6.1). Test D18 schema-to-registration defaults, overrides and migration, and exactly-once shared SDK source-processor registration for supported single/multiple-provider compositions with or without OGX. Reuse the shared processor/card; test visible development-host navigation through that card or configured existing graph relation filters/pairs. Reuse the established export/publication pipeline: installed-plugin/dev-cluster validation is outside RHIDP-19958 and is not a separate coding PR or completion gate.
- [ ] 7.4 **Code documentation and reconciliation drafts prepared; capability-owner acceptance remains pending in PR #5918.** Update package migration/code documentation and consolidate runtime-delivered model-catalog/MCP behavior into ai-integrations canonical destinations `workspaces/ai-integrations/openspec/specs/ai-model-server-entity-provider/spec.md` (already canonical) and `workspaces/ai-integrations/openspec/specs/mcp-registry-provider/spec.md` (proposed destination for the active change) after code delivery and ai-integrations maintainer confirmation; include shipped NPX skills behavior in this existing reconciliation task, coordinating with the `skills-catalog-provider` capability owner in active `oci-npx-skills-registry-demo` (destination not yet canonical); treat archived `ai-model-server-api-kind` as historical lineage, reconciling against its current canonical specs rather than reopening it. Obtain explicit acceptance from capability owners before future canonical writes/sync/archive; no canonical promotion occurs in this planning correction and no parallel permanent adoption capability is introduced. After the applicable SDK implementation and both workspaces' adoption implementations are available, also perform the cross-workspace companion closeout of `workspaces/boost/specifications/annotation-specification.md`: reconcile it with the final accepted metadata/version contract and migration guidance, distinguishing proposed from implemented/released behavior, under the existing capability/Boost-owner review boundary (carries V 6.4; referenced from SDK 8.5, which does not wait for it). This closeout transfers no semantic ownership
- ~~7.5 Implement/qualify ordinary rollback artifacts.~~ **RETIRED — December 10 maintainer scope correction.** Ship only native incremental providers. Preserve source completeness, NPX committed/pending/view persistence and native restart/recovery under 4.8/5.8/6.2/6.8/6.10/7.2/7.3; no parallel classic implementation or runtime toggle.
