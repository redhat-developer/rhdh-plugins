# Design: AI Catalog Incremental Ingestion

> **Maintainer-facing planning contract — not implemented.** This design
> specifies the incremental ingestion lifecycle model and responsibility
> boundaries. SDK APIs remain RHIDP-18847; safety policy remains RHIDP-18848;
> provider adoption profiles remain RHIDP-18849/RHIDP-18850. No runtime
> behavior is changed by this planning change.

## Canonical Touchpoints

Change type: **docs-only** planning. No canonical document updates.

- Product PRDs under `specifications/prd/`: **None** modified.
- ADRs under `specifications/adr/`: **None** modified.
- Long-lived specifications under `openspec/specs/`: **None** modified. The
  [implemented OGX specification](../../specs/ogx-entity-provider/spec.md)
  remains the release behavior reference.

## Context

[RHIDP-18846](https://redhat.atlassian.net/browse/RHIDP-18846) specifies the
incremental ingestion lifecycle contract for AI Catalog entity providers under
RHDHPLAN-1507. The
[provider inventory](../ai-catalog-provider-adoption/provider-inventory.md)
(RHIDP-18843) documents the current state: five entity providers across two
workspaces with three distinct ingestion strategies.

The [metadata provenance contract](../ai-catalog-metadata-provenance/design.md)
(RHIDP-18844) established source Location entities and annotation semantics.
The [version semantics contract](../ai-catalog-version-semantics/design.md)
(RHIDP-18845) established scheme classification and original-value
preservation. This design builds on both: source Locations anchor the
per-source lifecycle, and version metadata travels through ingestion without
interference from the lifecycle machinery.

The restored entity-provider SDK
([RHIDP-18761](https://redhat.atlassian.net/browse/RHIDP-18761) /
[RHIDP-18762](https://redhat.atlassian.net/browse/RHIDP-18762)) provides
`DeltaSyncManager`, `CursorStore`, `InMemoryCursorStore`, and the
`AIAssetEntityProvider` interface with an optional `delta()` method. These are
the baseline interfaces; this design assesses their fitness for the lifecycle
model.

**Current provider ingestion strategies (from RHIDP-18843 inventory):**

| Provider                             | Mutation type | Scheduling            | Pagination               | Durable state           |
| ------------------------------------ | ------------- | --------------------- | ------------------------ | ----------------------- |
| `OgxModelEntityProvider`             | `full`        | 60s (configurable)    | None                     | In-memory last-good     |
| `OgxAgentEntityProvider`             | `full`        | 300s (configurable)   | None (static config)     | None                    |
| `ModelCatalogResourceEntityProvider` | `full`        | Configurable schedule | None                     | None                    |
| `McpRegistryEntityProvider`          | `full`        | 30min (configurable)  | Cursor-based, multi-sync | In-memory lastGoodIndex |
| `SkillsCatalogProvider`              | `delta`       | 600s (configurable)   | None (snapshot-based)    | Database (Knex)         |

**Backstage incremental ingestion module:**

`@backstage/plugin-catalog-backend-module-incremental-ingestion` (v0.9.1)
provides `IncrementalEntityProvider` — a paginated-burst ingestion model with
mark-and-sweep reconciliation. Its contract:

1. **Burst pages:** Provider implements `next(cursor, context)` returning a
   page of entities and an optional `nextCursor`. When `nextCursor` is
   present, the module fetches the next page; when absent, the scan is
   complete.
2. **Burst pauses:** Between pages within a burst, the module inserts
   configurable pauses (`burstInterval`, `burstLength`) to avoid overloading
   the source or the catalog processing pipeline.
3. **Mark-and-sweep:** After a complete scan, entities not seen in the current
   mark set are removed (swept). This is full-reconciliation deletion, not
   source-change-token-based deletion.
4. **Restart recovery:** The module persists the last cursor, so a restart
   resumes mid-scan rather than restarting from page 1.

**Compatibility constraint:** The module's v0.9.1 release requires
`@backstage/plugin-catalog-node` ≥3.0.0. The workspace declares
`@backstage/plugin-catalog-node` ^2.2.4 in `ai-catalog-entity-provider-sdk`
and `ogx-entity-provider`, pinned by `backstage.json` Backstage 1.54.6. This
peer-dependency gap prevents direct adoption without a Backstage version
upgrade or the module's peer range expanding to include the installed version.

**Evidence:**

- Backstage version: [`backstage.json`](../../../backstage.json) declares
  `1.54.6`.
- SDK peer dependency:
  [`ai-catalog-entity-provider-sdk/package.json`](../../../plugins/ai-catalog-entity-provider-sdk/package.json)
  declares `@backstage/plugin-catalog-node` `^2.2.4`.
- Incremental module: `npm view
@backstage/plugin-catalog-backend-module-incremental-ingestion@0.9.1
dependencies` shows `@backstage/plugin-catalog-node` `^3.0.0`.
- Upstream documentation:
  [Backstage incremental entity providers](https://backstage.io/docs/features/software-catalog/external-integrations/incremental-entity-providers/).

## Goals

- Define the ingestion lifecycle phases and their sequencing.
- Assign persistence, scheduling, mutation submission, and retry ownership to
  platform (Backstage), SDK, or source adapter.
- Establish a five-concept cursor/state taxonomy that prevents conflation of
  pagination, change detection, content verification, observation bookkeeping,
  and deletion reconciliation.
- Determine the disposition of restored `DeltaSyncManager` APIs and define the
  consumer migration path.
- Document the Backstage incremental ingestion module's lifecycle model and
  the compatibility gap blocking direct adoption.

## Non-Goals

- Production code, TypeScript changes, runtime migration, or package
  publication.
- SDK API surface design — deferred to
  [RHIDP-18847](https://redhat.atlassian.net/browse/RHIDP-18847).
- Recovery and safe-removal behavior — deferred to
  [RHIDP-18848](https://redhat.atlassian.net/browse/RHIDP-18848).
- Provider adoption profiles — deferred to
  [RHIDP-18849](https://redhat.atlassian.net/browse/RHIDP-18849) /
  [RHIDP-18850](https://redhat.atlassian.net/browse/RHIDP-18850).
- Selecting or implementing a unified normalizer for version values.
- Neo4j knowledge graph, SkillBundle/skillcard.yaml, or graph/bundle scope.

## Decisions

### Decision 1: Five-concept cursor/state taxonomy

The ingestion lifecycle distinguishes five cursor/state concepts. Each has a
distinct purpose, storage scope, and consumer. Conflating them produces
incorrect lifecycle behavior: pagination alone is not changed-only
synchronization, and an artifact digest is not a source change token.

| Concept              | Purpose                                                                        | Scope        | Example                                                              |
| -------------------- | ------------------------------------------------------------------------------ | ------------ | -------------------------------------------------------------------- |
| Pagination cursor    | Resume page enumeration within a single source scan                            | Scan-scoped  | MCP `?cursor=...` token; Backstage `nextCursor` from `next()`        |
| Source change token  | Detect what changed since the last completed scan                              | Cross-scan   | Documented server-side change-feed token or diff revision            |
| Artifact digest      | Verify content integrity of a specific artifact                                | Per-artifact | `sha256:<64 hex>` of OCI manifest bytes                              |
| Observation revision | Source-service bookkeeping for snapshot freshness and replay detection         | Per-source   | `observedAt` timestamp on a skills snapshot                          |
| Mark/sweep state     | Track which entities were seen in the current scan for deletion reconciliation | Scan-scoped  | Backstage incremental module's mark set; skills reconciliation store |

**Pagination cursors** are transient: they advance within a single scan and
are discarded (or reset) when the scan completes or is abandoned. A pagination
cursor tells the provider where to read next; it does not encode what changed.
MCP's `resumeCursor` and `pendingEntries` are pagination state. Backstage
incremental ingestion's `nextCursor` is pagination state.

**Source change tokens** are durable: they persist across scans so the
provider can request only records that changed since the last completed scan.
Not all sources provide change tokens. A source that offers only full
enumeration (all current records, no diff endpoint) has no source change
token; the provider must compare the full enumeration against its last known
state to detect changes. The DeltaSyncManager's `CursorStore` currently
stores what may be either a pagination cursor or a source change token; the
interface does not distinguish them. RHIDP-18847 must resolve this ambiguity.

**Artifact digests** verify content. They are not cursors and do not advance
scan position. The skills pipeline uses `record.digest` (SHA-256 of OCI
manifest bytes) for content retention acknowledgment; the catalog version
annotation may derive a fallback from the digest prefix, but the digest
itself is not a version or a cursor. See
[RHIDP-18845 Decision 5](../ai-catalog-version-semantics/design.md#decision-5-declared-versions-artifact-digests-fallbacks-and-observations).

**Observation revisions** are source-service bookkeeping: `observedAt`
timestamps, snapshot revision counters, and similar metadata used to detect
stale or repeated observations. They are not pagination cursors (they do not
advance scan position) and not source change tokens (they do not filter what
the source returns). The skills reconciliation planner uses `observedAt` to
detect stale snapshots and skip redundant processing.

**Mark/sweep state** is scan-scoped reconciliation data. During a complete
scan, the system marks every entity it observes. After the scan completes,
entities not marked are candidates for removal (sweep). This is the
Backstage incremental module's deletion model. The skills provider's
`DatabaseReconciliationStore` serves a similar purpose: it tracks the
committed entity set per source and computes removals by comparing the new
snapshot against the committed state. Mark/sweep state is not a source change
token; it does not encode what the source changed. It encodes what the
provider observed in the current complete scan.

**Rationale:** The five concepts exist in the current codebase under different
names and storage mechanisms. Naming them explicitly prevents the common error
of treating page-enumeration position as a changed-only-since-last-sync
marker. RHIDP-18847 SDK APIs must expose appropriate interfaces for each
concept; this taxonomy is the input.

**Alternative considered:** A three-concept model (cursor, digest, state).
Too coarse: it conflates pagination and change detection (both called
"cursor") and conflates observation revisions and mark/sweep (both called
"state").

### Decision 2: Ingestion lifecycle phases

The ingestion lifecycle for a provider instance has five phases, applied per
configured logical source (consistent with the per-source Location model from
[RHIDP-18844 Decision 4](../ai-catalog-metadata-provenance/design.md#decision-4-location-entity-generation-contract)):

#### Phase 1: First ingest (initial full scan)

When no prior state exists (no source change token, no mark/sweep baseline,
no committed entity set), the provider performs a complete enumeration of the
source. This may be a single-page response (OGX `/v1/models`) or a
multi-page traversal (MCP registry).

The first ingest populates the initial mark/sweep baseline or committed set.
It submits either a full mutation (replacing the provider's entity set) or a
series of delta mutations (adding entities page-by-page). Full mutation is
appropriate when the entire source fits in memory and the provider's design
uses full replacement. Delta mutation with mark/sweep is appropriate when the
source is large or the provider streams pages.

**Responsibility:** The source adapter owns enumeration and entity
construction. Backstage owns mutation submission and processing. The SDK may
provide a framework helper that coordinates the phase transition (first
ingest detected via missing cursor/state), but the source adapter decides
what constitutes a complete first ingest.

#### Phase 2: Incremental polling (subsequent scans)

After the first ingest, subsequent scans differ based on source capabilities:

**Sources with change feeds:** The provider requests records changed since the
last source change token. The source returns only additions, updates, and
deletions (or a narrowed set that includes them). The provider submits delta
mutations for the changed records. This is true changed-only synchronization.

Examples require a verified server-side diff/changelog contract that returns
changed records relative to a prior token. Comparing a newly fetched OCI tag
list or skills snapshot against local state does not meet that definition.
HTTP validators such as ETags may avoid transferring an unchanged
representation; they do not by themselves provide per-record additions,
updates, or deletion signals.

**Sources without change feeds:** The provider performs a complete enumeration
on each cycle (same as first ingest). Detecting changes requires comparing the
enumeration against the provider's last known state. This may use mark/sweep
(the Backstage incremental module's approach) or snapshot comparison (the
skills provider's reconciliation planner).

Examples: OGX `/v1/models` (returns all models, no diff endpoint),
model-catalog bridge (returns all models from KServe), and the current
OCI/skills snapshot path (local comparison followed by catalog delta mutations).

Paging through a full enumeration is not changed-only synchronization even if
it uses a pagination cursor. The cursor advances the page position within one
scan; it does not filter to changed-only records.

**Responsibility:** The source adapter owns the choice of change-feed versus
full-enumeration, pagination, and entity construction. The SDK or Backstage
incremental module may provide mark/sweep or snapshot-comparison helpers.
Backstage owns mutation submission.

#### Phase 3: Burst pauses

When a scan involves multiple pages, the provider MUST NOT submit all pages as
fast as possible. Burst pauses between pages (or groups of pages) prevent
overloading the source API, the Backstage catalog processing pipeline, and the
database.

The Backstage incremental module enforces burst pauses via `burstInterval` and
`burstLength` configuration. For providers not using the incremental module,
the SDK or source adapter must implement equivalent pacing using
`SchedulerService` task scheduling or explicit delays between page
submissions.

**Responsibility:** Backstage owns pacing when the incremental module is used.
The SDK or source adapter owns pacing otherwise. The source adapter MUST
respect any source API rate limits independently of burst configuration.

#### Phase 4: Completed scan and reconciliation

When all pages have been enumerated and submitted, the scan is complete.
Reconciliation determines which entities should be removed:

**Mark/sweep reconciliation:** Entities present in the previous committed set
but absent from the current complete scan are removal candidates. This is the
Backstage incremental module's model and the skills provider's reconciliation
planner model. It requires a complete scan; a partial scan (interrupted or
page-limited) MUST NOT trigger sweep.

**Delta-only reconciliation:** When the source provides explicit deletion
signals (removed records in a change feed), the provider submits delta
mutations with explicit `removed` entries. No mark/sweep is needed because
the source itself reports deletions.

Partial scans (MCP `maxEntries` soft-stop, interrupted traversals) MUST
preserve existing entities. The MCP provider's last-good entity retention
(degraded annotation) is an example of this preservation behavior.

Completing enumeration is necessary but does not independently establish that
deletions are safe. RHIDP-18848 defines authoritative completion, empty-result
handling, replay, and deletion safeguards. This phase identifies removal
candidates; it does not finalize those policies.

**Responsibility:** The SDK or Backstage incremental module owns the
reconciliation computation. The source adapter signals scan completeness (via
absence of `nextCursor` or an explicit complete flag). Backstage owns the
resulting mutation.

#### Phase 5: Restart recovery and multi-replica coordination

After a process restart, the provider resumes from persisted state rather than
discarding all progress:

**Pagination cursor recovery:** If the scan was interrupted mid-page, the
provider resumes from the last persisted pagination cursor. The Backstage
incremental module handles this automatically. For other integrations,
the lifecycle requires a durable recovery checkpoint, but checkpoint contents,
write/commit ordering, replay, and invalid-cursor handling follow RHIDP-18848.
The skills provider's pending-delta persistence is an existing implementation
example, not a mandatory algorithm for every future SDK consumer.

**Source change token recovery:** The last completed scan's source change
token is retrieved from durable storage. If the token is rejected by the
source (e.g., HTTP 412 Precondition Failed, expired token), the provider
falls back to a full scan (Phase 1).

**Multi-replica coordination:** When multiple replicas run the same provider,
Backstage `SchedulerService` with `scope: 'global'` ensures only one replica
runs the scheduled task at a time (distributed locking via the catalog
database). The incremental module uses the same scheduler. Source adapters
MUST NOT implement custom distributed coordination; they rely on the
platform's scheduler.

**Responsibility:** Backstage owns distributed scheduling and lock
coordination. The SDK or incremental module owns cursor/state persistence and
recovery logic. The source adapter interprets source-specific failures within the
recovery policy supplied by RHIDP-18848; the SDK API integration remains
RHIDP-18847 work.

### Decision 3: Ownership boundaries

The ingestion lifecycle assigns responsibilities to three layers. This table
is the authoritative ownership reference for RHIDP-18847 SDK design and
RHIDP-18849/RHIDP-18850 provider adoption.

| Responsibility                    | Owner                                                                                      | Rationale                                                                                                                         |
| --------------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Scheduled task execution          | Backstage (`SchedulerService`)                                                             | Platform service; `scope: 'global'` for multi-replica locking                                                                     |
| Distributed scheduling/locking    | Backstage (`SchedulerService`)                                                             | Requires catalog database access; source adapters must not duplicate                                                              |
| Mutation submission               | Backstage (`EntityProviderConnection`)                                                     | Only platform can apply full/delta mutations to the catalog                                                                       |
| Catalog processing pipeline       | Backstage                                                                                  | Entity processing, validator processors, refresh cycles                                                                           |
| Burst pacing (incremental module) | Backstage                                                                                  | `burstInterval`/`burstLength` enforced by the module                                                                              |
| Burst pacing (custom)             | SDK or source adapter                                                                      | When not using the incremental module, the provider implements pacing                                                             |
| Cursor/state persistence          | SDK lifecycle integration; Backstage module or selected provider store supplies storage    | RHIDP-18847 selects the integration API and physical schema; no new SDK table is fixed here                                       |
| Mark/sweep computation            | SDK or Backstage                                                                           | Incremental module provides built-in; SDK may provide an equivalent helper                                                        |
| Reconciliation planning           | SDK                                                                                        | Compare current scan against committed set; compute upserts and removals                                                          |
| Recovery coordination             | SDK integrates the accepted recovery contract; Backstage or provider mechanisms execute it | Replay/checkpoint/deletion policy belongs to RHIDP-18848; current pending-delta storage is evidence, not a required SDK algorithm |
| Source enumeration                | Source adapter                                                                             | HTTP calls, pagination, authentication, rate limiting                                                                             |
| Entity construction               | Source adapter                                                                             | Map source records to Backstage entities with required annotations                                                                |
| Change-feed interpretation        | Source adapter                                                                             | Only the adapter understands source-specific change tokens and diff formats                                                       |
| Scan completeness signal          | Source adapter                                                                             | Return `nextCursor: undefined` or explicit complete flag when enumeration finishes                                                |
| Source failure interpretation     | Source adapter within the RHIDP-18848 recovery contract                                    | Adapter reports source-specific errors; this lifecycle does not select retry, skip, or removal policy                             |
| Source API rate limiting          | Source adapter                                                                             | Source-specific rate limits are independent of burst pacing                                                                       |
| Provider naming and registration  | Source adapter                                                                             | Provider ID, location key, management annotations per RHIDP-18844 contract                                                        |

**Rationale:** This boundary follows Backstage's existing provider pattern:
the platform owns scheduling and mutation; providers own source interaction.
The SDK sits between them, providing lifecycle helpers that source adapters
compose. This prevents source adapters from reimplementing scheduling,
persistence, or reconciliation.

### Decision 4: Sources with and without change feeds

Source registries fall into two categories based on their ability to report
what changed since the provider's last observation:

**Sources with verified change feeds (changed-only source fetching possible):**

| Source capability                   | Required evidence                                      | Current observed provider          |
| ----------------------------------- | ------------------------------------------------------ | ---------------------------------- |
| Server-side diff/changelog endpoint | Documented token semantics and changed-record response | None established by this inventory |

A source adapter may use such a feed only under its verified source contract.
ETags or modification timestamps are conditional validators unless the source
also documents record-delta semantics. No generic OCI change feed or tag-list
diff endpoint is assumed here.

For HTTP validator semantics, see
[RFC 9110 section 13.1.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.2).

**Sources without a verified change feed (full enumeration/local comparison):**

| Source path             | Enumeration pattern                                              | Current provider                     |
| ----------------------- | ---------------------------------------------------------------- | ------------------------------------ |
| OGX `/v1/models`        | Complete model list                                              | `OgxModelEntityProvider`             |
| OGX agent config        | Static configuration                                             | `OgxAgentEntityProvider`             |
| KServe/model bridge     | Complete bridge response                                         | `ModelCatalogResourceEntityProvider` |
| MCP registry listing    | Paginated listing, no consumed change feed                       | `McpRegistryEntityProvider`          |
| Current OCI/skills path | Connector observation/snapshot, compared against committed state | `SkillsCatalogProvider`              |

The skills provider's local snapshot comparison can reduce catalog mutations
to changed entities while the source path still enumerates/fetches snapshots.
That does not prove reduced registry enumeration or a server-side change feed.
OCI artifact digests can identify equal content; they are not change tokens.
Future source products may expose additional capabilities, but provider profiles
must verify them rather than infer them from the registry type.

Full-enumeration sources compare against committed state to identify changes.
Mark/sweep, snapshot comparison, and full mutations have different platform
mechanisms; the SDK integration is RHIDP-18847 work. Partial traversals do not
establish authoritative absence. Exact recovery and deletion eligibility remain
subject to RHIDP-18848 rather than an unconditional empty-result sweep.

**Rationale:** The lifecycle model must accommodate both categories. Sources
without change feeds are not second-class; they simply use a different
reconciliation path (mark/sweep or full mutation) instead of delta-only
submission.

### Decision 5: DeltaSyncManager disposition — retained with adaptation requirements

The restored `DeltaSyncManager` and its supporting interfaces (`CursorStore`,
`InMemoryCursorStore`, `ApplyDeltaOptions`, `CursorState`) are **retained**
as the baseline for SDK delta mutation support. They are not retired or
replaced. However, they require adaptation to satisfy the lifecycle model:

**Current restored baseline retained for adaptation:**

The identifiers and behavior below describe the restored code, not an immutable
future API surface. RHIDP-18847 may change cursor-clear and first-ingest
signaling, with an explicit compatibility/migration contract. This lifecycle
retains delta-mutation support without fixing those future method signatures.

- `DeltaSyncManager.applyDelta()` — wraps `applyMutation({ type: 'delta' })`
  with `added`/`updated`/`removed` and cursor persistence. The at-least-once
  cursor persistence model is correct for the lifecycle.
- `DeltaSyncManager.getCursor()` / `clearCursor()` — cursor retrieval and
  invalidation for first-ingest detection and rejected-token fallback.
- `CursorStore` interface — the abstraction is correct; consumers supply their
  own durable implementation.
- `InMemoryCursorStore` — appropriate for development and testing.

**Adaptation required (RHIDP-18847 scope):**

1. **Cursor semantics disambiguation:** The current `CursorState.cursor` field
   stores an opaque string without distinguishing pagination cursors from
   source change tokens. The lifecycle model (Decision 1) requires this
   distinction. RHIDP-18847 selects how the SDK represents distinct pagination and change
   state. A discriminator, separate types, or separate persistence paths are
   illustrative options, not APIs chosen by this lifecycle story.

2. **Scan lifecycle integration:** `DeltaSyncManager` does not track scan
   boundaries (start/complete/abandon). It processes one `applyDelta` call at
   a time without knowing whether the caller is mid-scan or finished. The
   lifecycle model (Decision 2) requires scan-boundary awareness for
   reconciliation. RHIDP-18847 selects the API/composition boundary for scan awareness;
   RHIDP-18848 supplies authoritative-completion and safety policy. This story
   requires the lifecycle distinction without choosing new method names.

3. **Mark/sweep support:** `DeltaSyncManager` submits deltas with explicit
   `removed` entries. It does not support mark/sweep reconciliation (tracking
   which entities were seen in a complete scan and removing unseen entities).
   For sources without change feeds, reconciliation support is needed;
   RHIDP-18847 selects integration with Backstage or an accepted helper rather
   than requiring a duplicate SDK mark/sweep engine here.

4. **Burst pacing:** `DeltaSyncManager.applyDelta()` submits immediately. For
   multi-page scans, burst pacing (Decision 2, Phase 3) must be implemented
   by the caller or added to the manager. If the Backstage incremental module
   is adopted, its built-in pacing supersedes this need.

5. **Durable `CursorStore` implementation:** Only `InMemoryCursorStore` exists.
   A database-backed implementation is required for production use. The skills
   provider's `DatabaseReconciliationStore` is not a `CursorStore`
   implementation; it uses a different schema. RHIDP-18847 must provide or
   document a durable `CursorStore` reference implementation.

**Consumer migration path:**

- **No current `DeltaSyncManager` consumers exist.** The class is exported by
  the SDK but no active provider imports or instantiates it. The
  `SkillsCatalogProvider` uses its own `DatabaseReconciliationStore` and
  direct `applyMutation({ type: 'delta' })` calls; it does not use
  `DeltaSyncManager`. Migration therefore affects future adopters (from
  RHIDP-18849/RHIDP-18850), not existing production code.

- The `AIAssetEntityProvider` interface's optional `delta?(cursor?: string)`
  method is similarly unused. Its cursor parameter conflates pagination and
  change tokens. RHIDP-18847 must resolve the semantics before provider
  adoption.

**Rationale:** Retaining `DeltaSyncManager` preserves the restored baseline
(RHIDP-18761/RHIDP-18762) and avoids discarding working code. Exact API changes and compatibility policy remain with RHIDP-18847.
The absence of active in-repository consumers does not establish that an
exported SDK change is non-breaking for all consumers.

**Alternative considered:** Retire `DeltaSyncManager` and adopt the Backstage
incremental module directly. Blocked by the peer-dependency gap (Context
section). Even if the gap is resolved, the incremental module's
mark-and-sweep model does not cover sources with change feeds that provide
explicit deletion signals. Both approaches are needed.

### Decision 6: Provider naming, registration, and dynamic-plugin wiring

Each ingestion provider MUST follow the naming and registration conventions
established by RHIDP-18844 (metadata provenance) and the workspace AGENTS.md:

**Provider naming:**

- Provider identity: use the stable configured `getProviderName()` value, not
  a newly mandated spelling pattern. Current examples include
  `ogx-model-entity-provider` and `SkillsCatalogProvider:<configId>`. Adoption
  profiles must preserve existing identity or specify migration explicitly;
  this lifecycle story does not rename deployed providers.
- `locationKey`: a separate, stable conflict-resolution key. The skills
  provider uses `skills-catalog-provider:<configId>:<sourceType>:<sourceId>`
  on entities in its source-specific delta plans. This key is not its provider
  name, an independent full-mutation ownership bucket, or shared ownership.
  Source Location entity references are another distinct concept, per 18844.
- Management annotations:
  `backstage.io/managed-by-location` and `backstage.io/managed-by-origin-location`
  use valid `<type>:<target>` location-reference format per RHIDP-18844
  Decision 4.

**Registration:**

Providers register through `createBackendModule({ pluginId: 'catalog', ... })`
using the catalog's `catalogProcessingExtensionPoint`. Each provider is a
separate backend module. The module's `init` function creates the provider
instance and registers it with the catalog. The `SchedulerService` is used for
periodic scheduling; `scope: 'global'` ensures single-instance execution
across replicas.

**Dynamic-plugin wiring:**

RHDH dynamic-plugin packaging requires each provider module to be
independently deployable as a dynamic plugin. The ingestion lifecycle does not
change dynamic-plugin wiring requirements: each provider module already
packages as a standalone backend module. The lifecycle helpers (cursor store,
reconciliation) are SDK dependencies resolved at build time, not separate
dynamic plugins.

**Serializable cursor requirements:**

All cursors and state values stored in `CursorStore` or the reconciliation
store MUST be JSON-serializable. This is required for database persistence and
for transfer between process restarts. Cursors MUST NOT contain closures,
class instances, or other non-serializable values.

**Stateless burst context:**

Within a paginated burst, each page fetch MUST be stateless relative to
in-memory provider state beyond the pagination cursor and accumulated
entities. If the process restarts between pages, the provider resumes from
the persisted pagination cursor without requiring in-memory state from
previous pages. The MCP provider's `pendingEntries` and `seenCursors` are
currently in-memory and violate this requirement; their migration to durable
storage is an RHIDP-18850 adoption-profile responsibility.

### Decision 7: Database, migrations, and startup sequencing

**Database table ownership:**

The ingestion lifecycle introduces durable state that may require database
tables:

| State                | Current storage            | Required storage                              | Table owner                                                         |
| -------------------- | -------------------------- | --------------------------------------------- | ------------------------------------------------------------------- |
| Pagination cursor    | In-memory (MCP)            | Database for crash recovery                   | Selected storage integration; schema deferred to RHIDP-18847        |
| Source change token  | Not currently stored       | Database for cross-scan use                   | Selected storage integration; schema deferred to RHIDP-18847        |
| Committed entity set | Database (skills only)     | Database for reconciliation                   | Selected reconciliation integration; schema deferred to RHIDP-18847 |
| Pending delta        | Database (skills only)     | If selected by the accepted recovery contract | Selected reconciliation integration; schema deferred to RHIDP-18847 |
| Observation revision | In-memory (skills service) | Source-service responsibility                 | Not an SDK table                                                    |
| Mark/sweep marks     | Incremental module tables  | Backstage module's tables                     | Backstage incremental module                                        |

The skills provider's `DatabaseReconciliationStore` already uses Knex
migrations for `skills_provider_committed_state`,
`skills_provider_pending_delta`, and `skills_provider_pending_ack`. The third
table durably records pending source acknowledgments. These are current
provider-specific tables, not a selected SDK schema. See the
[store constants](../../../../ai-integrations/plugins/catalog-backend-module-skills-catalog-provider/src/reconciliation-store.ts).
RHIDP-18847 must decide whether to generalize these into SDK-owned tables or
let each provider own its schema.

**Startup migration sequencing:**

When a provider requires database migrations (new tables or schema changes):

1. Migrations run during the backend module's `init` phase, before the
   provider starts polling.
2. Migrations use Backstage's database service (`coreServices.database`) with
   Knex migration patterns.
3. Migrations are idempotent and forward-only within a module version.
4. The workspace AGENTS.md migration patterns (per-step version stamping,
   per-entity error isolation) apply to ingestion-state migrations.

**Rationale:** Database ownership follows the existing pattern: each backend
module owns its tables and runs its own migrations during startup. SDK-level
tables (if introduced by RHIDP-18847) would be owned by the SDK package and
initialized through an explicit migration owner/lifecycle selected by that
SDK design. This story does not assign shared-table initialization to an
arbitrary first provider module.

### Decision 8: Backstage incremental ingestion module — evaluation and integration path

The Backstage incremental ingestion module
(`@backstage/plugin-catalog-backend-module-incremental-ingestion`) provides a
well-designed lifecycle model for paginated sources without change feeds. Its
mark-and-sweep reconciliation, burst pacing, and cursor persistence address
several gaps in the current SDK.

**Evaluation:**

| Feature                     | Incremental module       | Current SDK (`DeltaSyncManager`)          | Skills provider             |
| --------------------------- | ------------------------ | ----------------------------------------- | --------------------------- |
| Pagination with persistence | Yes (cursor in DB)       | No                                        | No (snapshot-based)         |
| Burst pacing                | Yes (configurable)       | No                                        | No                          |
| Mark/sweep reconciliation   | Yes                      | No                                        | Yes (custom implementation) |
| Change-feed support         | No                       | Yes (`applyDelta` with explicit removals) | Yes (delta mutations)       |
| Crash recovery              | Yes (resume from cursor) | No (in-memory only)                       | Yes (pending deltas in DB)  |
| Multi-replica locking       | Via `SchedulerService`   | Via `SchedulerService`                    | Via `SchedulerService`      |

**Integration path:**

The incremental module cannot be directly adopted today (peer-dependency gap).
The integration path is:

1. **Near-term (RHIDP-18847):** Select the SDK/platform integration that
   satisfies this lifecycle against the verified target Backstage version.
   Where additional integration is needed, its helper/API/configuration shape
   remains that story's decision; this lifecycle does not mandate new custom
   scan, pacing, or reconciliation APIs. RHIDP-18848 supplies recovery/safety
   policy. Avoid duplicating platform mechanisms selected by the final design.

2. **Medium-term (Backstage upgrade):** When the workspace upgrades to
   Backstage ≥1.56 (or whenever `plugin-catalog-node` ^3.0.0 becomes the
   workspace baseline), evaluate whether to adopt the incremental module
   directly for paginated-source providers and retire the equivalent SDK
   helpers.

3. **Coexistence:** Even after adoption, providers with change-feed sources
   will continue to use `DeltaSyncManager`-style delta mutations. The
   incremental module's mark/sweep is not needed when the source itself
   reports deletions. Both paths coexist.

**Rationale:** Designing SDK helpers that are interface-compatible with the
upstream module minimizes future migration cost. The peer-dependency gap is a
temporary version constraint, not a permanent architectural incompatibility.

**Unresolved gap:** The exact Backstage version at which `plugin-catalog-node`
^3.0.0 becomes the workspace baseline is not determined. This is an input for
the RHDH 2.2 release planning and Backstage upgrade cadence, not a decision
this planning change can make.

## Risks / Trade-offs

### Risk 1: Peer-dependency gap blocks incremental module adoption

**Likelihood:** High (the gap exists today)
**Impact:** Medium

The Backstage incremental ingestion module cannot be installed alongside the
current workspace dependencies. SDK helpers must fill the gap.

**Mitigation:** Decision 8 defines the integration path. SDK helpers designed
for interface compatibility reduce migration cost when the gap closes. The
helpers are valuable independently of the upstream module.

### Risk 2: Cursor/state storage proliferation

**Likelihood:** Medium
**Impact:** Low

If each provider implements its own cursor/state tables, the database schema
becomes fragmented and migration becomes provider-specific.

**Mitigation:** RHIDP-18847 must select and document the persistence API and
physical ownership, reusing platform mechanisms where applicable rather than
preselecting SDK-owned tables here. The skills
provider's existing tables are a reference design but may need generalization.

### Risk 3: Mark/sweep deletes entities during partial scans

**Likelihood:** Medium
**Impact:** High

If a provider incorrectly signals scan completion during a partial traversal
(e.g., MCP `maxEntries` soft-stop), mark/sweep would delete entities that
were simply not enumerated.

**Mitigation:** Decision 2 (Phase 4) explicitly requires that partial scans
MUST NOT trigger sweep. The scan completeness signal is the source adapter's
responsibility. Reconciliation requires positive completion evidence, not a
particular `scanComplete()` API. RHIDP-18847 chooses the integration shape and
RHIDP-18848 defines authoritative completion and deletion-safety rules.

### Risk 4: Multi-replica cursor conflicts

**Likelihood:** Low with effective global scheduling; configuration-dependent otherwise
**Impact:** Medium

If two replicas run the same provider simultaneously, they could advance the
cursor concurrently, leading to skipped or duplicated entities.

**Mitigation:** Use Backstage's effective global scheduling with stable task
identifiers for multi-replica coordination. Omitted scope defaults to `global`:
the installed scheduler resolves it with `task.scope ?? "global"`, matching
the [documented default](https://backstage.io/docs/reference/backend-plugin-api.schedulerservicetaskscheduledefinition.scope/).
OGX and model-catalog use that default; their missing explicit scope field is
not evidence of a coordination gap. MCP and skills accept configurable
schedules that can explicitly select `local`, so global coordination cannot
be claimed for every deployment. Adoption/conformance work must verify the
effective scope. This story does not introduce a new coordination primitive
or claim that current configuration readers reject local overrides. Detailed
recovery and replica-handoff safety remains with RHIDP-18848.

## Open Questions

1. **SDK-owned versus provider-owned tables:** Should RHIDP-18847 define a
   shared cursor/state table schema that all providers use through the SDK,
   or should each provider continue to own its tables? The skills provider's
   existing tables are a data point but may not generalize to all providers.

2. **Incremental module peer-dependency timeline:** When will the workspace
   upgrade to a Backstage version compatible with
   `@backstage/plugin-catalog-backend-module-incremental-ingestion`? This
   determines whether SDK helpers are a bridge or a long-term solution.
