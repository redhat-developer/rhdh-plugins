# Design: AI Catalog Incremental Ingestion

> **Maintainer-facing planning contract — not implemented.** This design
> specifies the incremental ingestion lifecycle model and responsibility
> boundaries. SDK contracts come from RHIDP-18847; the RHIDP-18848 minimum
> safety contract is applied here. Concrete adoption profiles and any
> source-specific protocols remain RHIDP-18849/RHIDP-18850. No runtime behavior
> is changed by this planning change.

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

**Historical provider ingestion strategies (RHIDP-18843 inventory baseline):**

These rows describe the pre-adoption baseline, not current OGX behavior.
RHIDP-19957 / PR #5897 replaces both OGX full-mutation providers with native
incremental providers. Backstage owns their marks, scheduling and sweep;
the model provider has no last-good cache. See the
[OGX package README](../../../plugins/ogx-entity-provider/README.md) for the
implemented behavior and outstanding RHDH host qualification.

| Provider                             | Mutation type | Scheduling            | Pagination               | Durable state           |
| ------------------------------------ | ------------- | --------------------- | ------------------------ | ----------------------- |
| `OgxModelEntityProvider`             | `full`        | 60s (configurable)    | None                     | In-memory last-good     |
| `OgxAgentEntityProvider`             | `full`        | 300s (configurable)   | None (static config)     | None                    |
| `ModelCatalogResourceEntityProvider` | `full`        | Configurable schedule | None                     | None                    |
| `McpRegistryEntityProvider`          | `full`        | 30min (configurable)  | Cursor-based, multi-sync | In-memory lastGoodIndex |
| `SkillsCatalogProvider`              | `delta`       | 600s (configurable)   | None (snapshot-based)    | Database (Knex)         |

**Backstage incremental ingestion module — verified candidate v0.9.1:**

`@backstage/plugin-catalog-backend-module-incremental-ingestion@0.9.1`
provides the native paginated-burst lifecycle. Its published types and runtime
establish the following integration contract:

1. **Pages and completion:** `next(context, cursor?)` returns an
   `EntityIteratorResult`: `{ done: false, entities, cursor }` continues the
   scan; `done: true` completes it, optionally with final-page entities.
   Absence of a cursor alone is not the completion signal.
2. **Burst context and pacing:** `around(burst)` acquires a per-burst context
   and releases resources afterward. `burstLength` is a time budget, not a
   page count. `burstInterval` controls scheduling between bursts;
   `restLength` controls rest after a completed ingestion. There is no
   mandatory pause between every pair of pages within one burst.
3. **Platform-owned state and mutations:** The module persists ingestion
   records, pagination marks/cursors and entity marks; it submits catalog delta
   mutations and calculates removals when `done: true` is returned. It also
   supplies burst backoff and optional empty-source/removal-threshold guards.
4. **Registration and scheduling:** Provider modules register through
   `incrementalIngestionProvidersExtensionPoint.addProvider({ provider, options })`.
   The installed incremental module wraps these as catalog entity providers,
   runs its migrations before scheduling, and uses `SchedulerService` tasks
   named by `getProviderName()`.
5. **Event deltas:** The optional `eventHandler` maps Backstage events to
   ignored results or added/removed deltas. This does not automatically poll
   a source change feed; adapters must verify source semantics and event
   delivery. Apply the RHIDP-18848 minimum to event/reconciliation outcomes;
   concrete source-protocol guarantees belong in adoption profiles.

**Workspace compatibility matrix (after the rebase):**

Last verified **2026-12-01**, against repository revision
`5193facd008220f2b96f45910ba48d4cfc6440b8` and the published module v0.9.1
evidence below. Reverify the matrix when either workspace baseline or the
candidate module changes, and before implementation qualification. The
ai-integrations row was reverified on **2026-12-08** after that workspace's
1.57.4 upgrade, from its `backstage.json`, manifests and resolved lockfile.

| Workspace / candidate    | Backstage baseline            | Relevant declared dependencies                                                                                                                       | Disposition                                                                                                                           |
| ------------------------ | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Boost                    | 1.57.4                        | SDK/OGX `catalog-node ^3.0.0`; backend `backend-plugin-api ^1.12.0`, `backend-defaults ^0.19.1`, `catalog-backend ^4.0.6`                            | Prefer native incremental integration; the former catalog-node 2.x blocker is removed.                                                |
| ai-integrations          | 1.57.4                        | Skills provider `catalog-node ^3.0.0`, `backend-plugin-api ^1.12.0`; backend `backend-defaults ^0.19.1`, `catalog-backend ^4.0.6`                    | Ranges now align with the candidate; the module is not yet a dependency. Host/module/runtime qualification remains its adoption gate. |
| Incremental module 0.9.1 | Published dependency contract | `catalog-node ^3.0.0`, `backend-plugin-api ^1.12.0`, `backend-defaults ^0.19.0`, `catalog-backend ^4.0.3`, `catalog-model ^1.10.3`, `config ^1.3.11` | Relevant declaration ranges align with rebased Boost; these are ordinary dependencies, not peer dependencies.                         |

Boost was upgraded to Backstage 1.57.4 for the internal RHDH release pipeline.
Range alignment removes the old stated objection; it is not an installation,
runtime, database, or dynamic-plugin qualification result. The incremental
module is not installed by this planning change. Verify the complete resolved
dependency closure, supported database, module services, export/host wiring,
and the supported recovery path during adoption. Backstage owns replica
coordination; this is not certification of every platform failure window.
Do not infer ai-integrations compatibility from Boost's upgrade.

**Evidence:**

- Boost [`backstage.json`](../../../backstage.json),
  [SDK manifest](../../../plugins/ai-catalog-entity-provider-sdk/package.json),
  [OGX manifest](../../../plugins/ogx-entity-provider/package.json), and
  [backend manifest](../../../packages/backend/package.json).
- ai-integrations [Backstage baseline](../../../../ai-integrations/backstage.json),
  [skills provider manifest](../../../../ai-integrations/plugins/catalog-backend-module-skills-catalog-provider/package.json),
  and [backend manifest](../../../../ai-integrations/packages/backend/package.json).
- Published [v0.9.1 package metadata](https://registry.npmjs.org/@backstage%2fplugin-catalog-backend-module-incremental-ingestion/0.9.1)
  and [package tarball](https://registry.npmjs.org/@backstage/plugin-catalog-backend-module-incremental-ingestion/-/plugin-catalog-backend-module-incremental-ingestion-0.9.1.tgz):
  `dist/index.d.ts`, `dist/module/catalogModuleIncrementalIngestionEntityProvider.cjs.js`,
  `dist/module/WrapperProviders.cjs.js`, and
  `dist/engine/IncrementalIngestionEngine.cjs.js` were inspected directly.
  The metadata identifies upstream revision
  `6b4aecbbe1159f48a3937dfd839e3018b85b608d`.
- [Backstage incremental entity providers](https://backstage.io/docs/features/software-catalog/external-integrations/incremental-entity-providers/)
  supplies the architectural overview; the pinned package above establishes
  the evaluated candidate's API/runtime facts.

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
  per-workspace compatibility evidence and remaining adoption gates.

## Non-Goals

- Production code, TypeScript changes, runtime migration, or package
  publication.
- SDK API surface design — deferred to
  [RHIDP-18847](https://redhat.atlassian.net/browse/RHIDP-18847).
- Designing a separate recovery/removal policy: apply the
  [RHIDP-18848](https://redhat.atlassian.net/browse/RHIDP-18848) minimum here.
  Concrete source protocols and optional existing platform guards remain
  adoption-profile choices.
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
| Pagination cursor    | Resume page enumeration within a single source scan                            | Scan-scoped  | MCP `?cursor=...` token; Backstage result `cursor` from `next()`     |
| Source change token  | Detect what changed since the last completed scan                              | Cross-scan   | Documented server-side change-feed token or diff revision            |
| Artifact digest      | Verify content integrity of a specific artifact                                | Per-artifact | `sha256:<64 hex>` of OCI manifest bytes                              |
| Observation revision | Source-service bookkeeping for snapshot freshness and replay detection         | Per-source   | `observedAt` timestamp on a skills snapshot                          |
| Mark/sweep state     | Track which entities were seen in the current scan for deletion reconciliation | Scan-scoped  | Backstage incremental module's mark set; skills reconciliation store |

**Pagination cursors** are transient: they advance within a single scan and
are discarded (or reset) when the scan completes or is abandoned. A pagination
cursor tells the provider where to read next; it does not encode what changed.
MCP's `resumeCursor` and `pendingEntries` are pagination state. Backstage
incremental ingestion's result `cursor` is pagination state.

**Source change tokens** are durable: they persist across scans so the
provider can request only records that changed since the last completed scan.
Not all sources provide change tokens. A source that offers only full
enumeration (all current records, no diff endpoint) has no source change
token; the provider must compare the full enumeration against its last known
state to detect changes. The DeltaSyncManager's `CursorStore` currently
stores what may be either a pagination cursor or a source change token; the
interface does not distinguish them. RHIDP-18847 must resolve this ambiguity.

**Artifact digests** verify content and may be compared locally to detect
content changes after records are fetched. The skills reconciliation planner
compares the current artifact digest with the committed digest when deciding
which entities need upserts. This does not establish a server-side change feed
or turn the digest into pagination state or a source change token.

The skills pipeline uses `record.digest` (SHA-256 of OCI manifest bytes) for
content retention acknowledgment. Under RHIDP-18845, the same full supported
digest may also be explicitly selected as the declared source version with
scheme `digest`; these are distinct roles for the same value, not separate
digests. A digest-derived fallback when a declared version is absent does not
invent an original declared version. See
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

The ingestion lifecycle has five phases. Source enumeration and source-specific
state are tracked for configured logical sources, consistent with
[RHIDP-18844 Decision 4](../ai-catalog-metadata-provenance/design.md#decision-4-location-entity-generation-contract).
For native ingestion, scan completion and reconciliation cover the entire
ownership scope of the registered `getProviderName()`, including its configured
source Locations. Completing one source does not complete a provider-wide scan
when other sources in that ownership scope remain unenumerated. RHIDP-18847
and the adoption profiles choose aggregation or explicit provider partitioning;
this lifecycle contract does not select that partition.

#### Phase 1: First ingest (initial full scan)

When no prior state exists (no source change token, no mark/sweep baseline,
no committed entity set), the provider performs a complete enumeration of the
sources in its ownership scope. This may be a single-page response
(OGX `/v1/models`) or a multi-page traversal (MCP registry).

The first ingest populates the initial mark/sweep baseline or committed set,
including the configured source Locations required by RHIDP-18844 even when
those sources currently yield no assets.
It submits either a full mutation (replacing the provider's entity set) or a
series of delta mutations (adding entities page-by-page). Full mutation is
appropriate when the entire source fits in memory and the provider's design
uses full replacement. Delta mutation with mark/sweep is appropriate when the
source is large or the provider streams pages.

**Responsibility:** The source adapter owns enumeration and entity
construction. Backstage owns mutation submission and processing. The native
module coordinates its scan state; SDK adaptation adds only
what the accepted integration requires. The source adapter determines
source completeness under RHIDP-18848.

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
full-enumeration, pagination, and entity construction. The native module
supplies mark/sweep for its enumeration path; other
reconciliation support requires an accepted RHIDP-18847 integration.
Backstage owns mutation submission.

#### Phase 3: Burst pauses

Multi-page ingestion MUST use bounded bursts. The native module fetches pages
within the configured `burstLength` time budget, then yields to a later
scheduled burst using `burstInterval`; `restLength` applies after completion.
A small scan may finish within one burst without any inter-page pause.

**Responsibility:** Backstage owns native burst scheduling and backoff. The
source adapter reports rate-limit/transport failures and reconstructs its
`around()` context on each burst. Waiting for the next Backstage-scheduled
invocation is the normal failed-attempt path. Providers and the SDK add no local
retry loops, sleeps, retry budgets, jitter, or second scheduler; source timing
constraints use existing platform/client configuration in the adoption profile.
Any non-native integration must use Backstage scheduling rather than introduce
a second scheduling mechanism; its justification and integration contract
remain RHIDP-18847 work.

#### Phase 4: Completed scan and reconciliation

For native ingestion, completion covers all pages for every configured logical
source in the registered provider's ownership scope, with its source Locations
included in the scan's marked entity set. A successful enumeration with zero
assets still includes the configured source's passive Location. It MUST NOT
be swept merely because that source yields no assets. Locations need not be
repeated on every page, but MUST be represented in every completed scan.

Completing one source while others remain unenumerated MUST NOT produce
`done: true` for their shared provider. `locationKey` does not create a separate
sweep partition. Reconciliation determines removal candidates only within the
accepted ownership scope:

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

Complete enumeration permits normal reconciliation under the confirmed
RHIDP-18848 minimum, including legitimate removal of all assets. A configured
passive Location remains represented, but cannot make an incomplete collection
read authoritative. Individual rejected records follow normal catalog outcomes;
no shared last-good store or mandatory empty-source/percentage veto is added.
Existing native guards are optional adoption policy with their actual counting
semantics, not proof of an additional per-source protection guarantee.

**Responsibility:** The native module owns native reconciliation; any
additional SDK integration requires an explicit RHIDP-18847 boundary. The
source adapter signals scan completeness (via
`done: true` for the native module, or the accepted equivalent for another
integration). Backstage owns the resulting mutation.

#### Phase 5: Restart recovery and multi-replica coordination

A provider uses a documented, tested supported recovery path: resume trustworthy
platform state or restart enumeration where the source supports it. Backstage
owns native marks/cursors, scheduling, backoff, and all replica coordination.
Providers add no leader election, replica transfer, custom locks/fencing, retry
loops, or secondary scheduler, including to work around a platform limitation.

**Pagination recovery:** v0.9.1 reads the last persisted mark/cursor, but writes
those records before catalog mutation submission. Persistence alone therefore
does not prove delivery or replay of an undelivered page. Record and test the
actual adopted recovery path; demonstrated permanent loss or destructive
reconciliation needs mitigation in that supported path. This does not mandate
a universal SDK pending-mutation store or every-crash-window certification.

**Source change-token recovery:** Retrieve additional accepted source state
through the RHIDP-18847 contract when that source needs it. Rejected adapter-owned
tokens can be cleared without starting a fetch. Fresh enumeration occurs on a
later scheduled invocation through the supported path, not a local retry loop.
Native state is never edited by an invented SDK reset API.

**Source-specific reference:** The skills provider's existing pending-delta and
acknowledgment protocol remains reference evidence for its concrete profile.
It is preserved where needed, not required for all SDK consumers. Backstage
handles its own persistent state and coordination; adapters do not implement a
replica-state-transfer mechanism.

### Decision 3: Ownership boundaries

The ingestion lifecycle assigns responsibilities to three layers. This table
is the authoritative ownership reference for RHIDP-18847 SDK design and
RHIDP-18849/RHIDP-18850 provider adoption.

| Responsibility                                        | Owner                                                                                | Rationale                                                                                                                                                               |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scheduled task execution and distributed locking      | Backstage `SchedulerService`, invoked by the incremental module for native providers | Effective global scope and stable provider names coordinate replicas; no second adapter scheduler.                                                                      |
| Native page submission and catalog mutation execution | Incremental module through `EntityProviderConnection`; catalog processes mutations   | Native providers return `DeferredEntity` pages instead of independently submitting the same scan.                                                                       |
| Catalog processing pipeline                           | Backstage                                                                            | Validation, entity processing and refresh remain platform responsibilities.                                                                                             |
| Native burst/rest pacing and retry backoff            | Incremental module                                                                   | Reuse `burstLength`, `burstInterval`, `restLength` and backoff capabilities.                                                                                            |
| Native pagination and mark persistence                | Incremental module                                                                   | Reuse module-owned ingestion records and marks; do not duplicate these in SDK tables.                                                                                   |
| Native mark/sweep computation                         | Incremental module                                                                   | Adapters provide complete enumeration; RHIDP-18848 defines complete/failed reads and optional extra guard policy.                                                       |
| Additional change-token/acknowledgment state          | SDK/source integration, only where required                                          | RHIDP-18847 selects additional APIs and ownership; current skills tables are evidence, not a universal schema.                                                          |
| Recovery policy and integration                       | RHIDP-18848 policy, implemented through platform and necessary SDK adaptation        | Platform persistence/backoff does not prove atomic delivery, replay safety or source-token validity.                                                                    |
| Source enumeration and entity construction            | Source adapter                                                                       | Fetch specific APIs, interpret pagination and map records using the accepted metadata/version contracts.                                                                |
| Change-feed/event interpretation                      | Source adapter; platform event ingestion where applicable                            | Native event handlers support deltas but do not create a source change feed.                                                                                            |
| Scan completeness signal                              | Source adapter                                                                       | Native `done: true` covers the provider's entire ownership scope, including configured source Locations; source-local completion is insufficient for a shared provider. |
| Source failure interpretation and API rate limits     | Source adapter within accepted RHIDP-18848 policy                                    | Source semantics remain distinct from platform burst scheduling/backoff.                                                                                                |
| Provider identity and registration                    | Provider module plus installed incremental module                                    | Stable provider ownership and the correct extension point are prerequisites.                                                                                            |

**Rationale:** Prefer the existing Backstage lifecycle for Boost. The SDK
adapts source/provider contracts and any genuinely missing state or policy;
it does not become a parallel scheduling, pagination-persistence or mark/sweep
engine. Non-native paths require an evidenced need and an explicit boundary
in RHIDP-18847, rather than an assumption that all providers must use the
restored helper.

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

### Decision 5: DeltaSyncManager disposition — retained as baseline input pending RHIDP-18847

The existing [delta-sync-framework specification](../ai-catalog-entity-model/specs/delta-sync-framework/spec.md)
is owned by the `ai-catalog-entity-model` change and documents the restored
helper baseline, including consumer-owned fetching, scheduling and refresh.
This lifecycle design consumes that baseline as an input and assesses its
fitness for native ingestion integration; it does not redefine the helper's
implemented behavior. RHIDP-18847 must reconcile the baseline and this
lifecycle contract when selecting API adaptation and compatibility guidance.

The restored `DeltaSyncManager` and its supporting interfaces (`CursorStore`,
`InMemoryCursorStore`, `ApplyDeltaOptions`, `CursorState`) are **retained**
as the baseline input for SDK delta mutation support. This does not require
all providers to use them or preserve a parallel lifecycle engine. RHIDP-18847
will decide the retained/adapted/deprecated surface and compatibility contract
against the native integration below:

**Current restored baseline retained for adaptation:**

The identifiers and behavior below describe the restored code, not an immutable
future API surface. RHIDP-18847 may change cursor-clear and first-ingest
signaling, with an explicit compatibility/migration contract. This lifecycle
retains delta-mutation support without fixing those future method signatures.

- `DeltaSyncManager.applyDelta()` — wraps `applyMutation({ type: 'delta' })`
  with `added`/`updated`/`removed` and cursor persistence. The cursor is saved
  after mutation success; crash/replay correctness still
  requires the RHIDP-18848 recovery contract.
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
   For native enumeration, the Backstage module supplies this support;
   RHIDP-18847 selects integration with Backstage or an accepted helper rather
   than requiring a duplicate SDK mark/sweep engine here.

4. **Burst pacing:** `DeltaSyncManager.applyDelta()` submits immediately. For
   multi-page scans, burst pacing (Decision 2, Phase 3) is provided
   through the accepted integration. Native module pacing already owns
   this responsibility; do not add a second SDK burst loop.

5. **Durable `CursorStore` implementation:** Only `InMemoryCursorStore` exists.
   A database-backed implementation is required only if an accepted production
   path still uses `CursorStore` for additional state. Native pagination uses
   the module's own database marks instead. The skills
   provider's `DatabaseReconciliationStore` is not a `CursorStore`
   implementation; it uses a different schema. RHIDP-18847 must document any
   required additional durable store, its owner,
   and why platform-owned state is insufficient.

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

**Alternative reconsidered after the rebase:** Requiring the restored helper
as a bridge until Boost upgrades is rejected: Boost is already on 1.57.4 and
the cited catalog-node range mismatch is gone. Prefer direct native lifecycle
integration. Keep delta-mutation support available while RHIDP-18847 evaluates
composition, deprecation and migration; native `eventHandler` support means
explicit deletion events are not evidence that a separate SDK engine is
inherently required. A polled source change feed still needs verified
adapter/token handling and the supported recovery outcome required by the
RHIDP-18848 minimum; it does not require a shared replay subsystem.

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

Provider adapters remain catalog `createBackendModule` modules. For a native
incremental provider, the module depends on
`incrementalIngestionProvidersExtensionPoint` and calls
`addProvider({ provider, options })`. The host must install the upstream
incremental-ingestion backend module alongside the provider adapter. The
upstream module registers its wrapper via `catalogProcessingExtensionPoint`
and schedules ingestion; the adapter must not separately register or schedule
that same scan as an ordinary `EntityProvider`.

Ordinary providers continue to use `catalogProcessingExtensionPoint` until
their accepted migration. Preserve the existing `getProviderName()` ownership
or document a migration; do not leave old and new writers active for the same
provider. Native reconciliation is provider-scoped, so multiple logical
sources require a complete provider-wide view or an explicit ownership
partition selected in RHIDP-18847/adoption profiles. `locationKey` alone does
not partition sweep ownership. Each completed native scan must mark the
configured passive source Locations within that ownership scope, including
sources that currently yield zero assets, following RHIDP-18844's lifecycle.

**Dynamic-plugin wiring and qualification prerequisites:**

Each adapter remains independently deployable. Native adoption adds a host
requirement: install/export/load the upstream incremental module once and
make its extension point available to adapters with compatible runtime
dependencies. Merely bundling SDK helpers is insufficient. The v0.9.1 module
declares database, scheduler, events, metrics, permissions, HTTP-auth/router,
configuration and logger services; its migrations must remain packaged and
accessible. Verify these service and package requirements against the target
RHDH host and dynamic-plugin loader in later implementation qualification.
Event-driven adoption additionally requires an operational events delivery
path. No host installation or dynamic export has been tested by this
documentation change. ai-integrations has its separate version gate in
Decision 8.

**Serializable cursor requirements:**

All cursors and state values stored in `CursorStore` or the reconciliation
store MUST be JSON-serializable. This is required for database persistence and
for transfer between process restarts. Cursors MUST NOT contain closures,
class instances, or other non-serializable values.

**Stateless burst context:**

The native `around(burst)` callback may acquire clients, credentials and
temporary resources for one burst. Context need not itself be serializable;
it is rebuilt and cleaned up at burst boundaries. Persisted pagination and
the accepted recovery path must support trustworthy resume or fresh enumeration
without hidden state from a previous burst or process. RHIDP-18848 defines
minimum recovery outcomes through existing facilities, not a universal replay
algorithm or every-crash-window certification.

The MCP provider's current in-memory `pendingEntries` and `seenCursors`
therefore require an explicit resumability assessment in RHIDP-18850, not an
assumption that serializing its current cursor alone makes it durable.

### Decision 7: Database, migrations, and startup sequencing

**Database table ownership:**

The ingestion lifecycle introduces durable state that may require database
tables:

| State                | Current storage            | Required storage                                  | Table owner                                                                                |
| -------------------- | -------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Pagination cursor    | In-memory (MCP)            | Native module database marks for native ingestion | Backstage incremental module; additional state requires RHIDP-18847 justification          |
| Source change token  | Not currently stored       | Database for cross-scan use                       | Selected storage integration; schema deferred to RHIDP-18847                               |
| Committed entity set | Database (skills only)     | Native marks for native reconciliation            | Backstage incremental module; additional snapshot state requires RHIDP-18847 justification |
| Pending delta        | Database (skills only)     | If selected by the accepted recovery contract     | Selected reconciliation integration; schema deferred to RHIDP-18847                        |
| Observation revision | In-memory (skills service) | Source-service responsibility                     | Not an SDK table                                                                           |
| Mark/sweep marks     | Incremental module tables  | Backstage module's tables                         | Backstage incremental module                                                               |

The skills provider's `DatabaseReconciliationStore` already uses Knex
migrations for `skills_provider_committed_state`,
`skills_provider_pending_delta`, and `skills_provider_pending_ack`. The third
table durably records pending source acknowledgments. These are current
provider-specific tables, not a selected SDK schema. See the
[store constants](../../../../ai-integrations/plugins/catalog-backend-module-skills-catalog-provider/src/reconciliation-store.ts).
RHIDP-18847 must identify which acknowledgment/token semantics still need
additional state after native lifecycle adoption. Existing provider tables
are not automatically generalized into a competing SDK ingestion store.

**Startup migration sequencing:**

The native module owns its Knex migrations. In v0.9.1 its wrapper awaits a
shared migration promise during provider connection before registering
scheduled ingestion. Preserve that platform lifecycle rather than require
each adapter to migrate platform tables in its own `init` callback.

For additional state selected by RHIDP-18847, assign an explicit module/store
owner using `coreServices.database`; complete migrations before that state is
used by polling. Do not assign shared SDK-table initialization to an arbitrary
first adapter. Workspace per-step stamping and per-record isolation guidance
applies where relevant to custom data migrations; it is not a requirement to
rewrite upstream Knex migrations. Startup failure behavior is qualified per
owning module, without promising that a fatal initialization error cannot
affect other modules in the backend.

### Decision 8: Native-first integration, with per-workspace compatibility gates

Boost's 1.57.4 rebase removes the old catalog-node range blocker. Evaluate
the pinned v0.9.1 candidate as the native lifecycle integration now; do not
defer it behind a hypothetical future Boost upgrade or select a parallel SDK
engine to work around the former baseline.

Version 0.9.1 is the evaluated evidence reference, not a committed production
package pin. Final package selection and SDK integration remain subject to
RHIDP-18847 and the dependency, host and safety qualification gates below.

| Capability                                      | Native candidate v0.9.1                                 | Restored helper / current skills evidence                                                      |
| ----------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Page enumeration, cursor marks and burst pacing | Provided by the module                                  | Restored helper has no enumeration or burst engine; skills consumes snapshots.                 |
| Complete-scan reconciliation                    | Platform mark/sweep with configurable removal guards    | Skills has custom durable snapshot comparison; helper requires explicit removals.              |
| Event deltas                                    | Optional `eventHandler`, with Backstage events delivery | Helper and skills submit catalog deltas; this does not prove a remote change feed.             |
| Source change-token polling                     | Source-specific adapter/token semantics still required  | Restored opaque cursor is ambiguous; RHIDP-18847 selects the representation.                   |
| Recovery                                        | Persisted marks/cursors and mechanical resume/backoff   | Neither native persistence nor helper ordering alone proves the adopted safe recovery outcome. |
| Multi-replica scheduling                        | Module-created `SchedulerService` task                  | Ordinary providers use their existing scheduler until migration.                               |

**Integration path:**

1. **Boost:** Use the native module as the preferred lifecycle owner for
   compatible enumeration providers. RHIDP-18847 defines SDK adapter contracts
   and any additional source-token state; RHIDP-18848 defines minimum
   failed-read, removal, and supported recovery outcomes against actual module
   behavior. Record gaps and use existing platform/adoption facilities; do not
   add provider retries, custom coordination, or a universal replay subsystem.
2. **ai-integrations:** It now declares Backstage 1.57.4 and its resolved
   core dependencies match the candidate's declared ranges, so the former
   prerequisite upgrade is complete. Its adoption plan still qualifies the
   module dependency, host wiring and runtime itself; do not claim that
   Boost's qualification or matching version strings qualify this workspace.
3. **Rollout:** Keep OGX model as the simple smoke path, followed by NPX
   skills qualification through SkillsCatalogProvider (2.2 shipping), MCP
   later, and eventually all inventoried entity providers. OCI-backed skills
   remain a nonshipping demo importing through the same provider lifecycle
   (2026-12-08 correction, issue #5868). Concrete profiles remain
   RHIDP-18849/RHIDP-18850; no provider migration occurs here.
4. **Qualification:** Later code/test tasks must demonstrate resolved package
   compatibility, database migrations, host/module wiring and runtime safety.
   These are explicit acceptance gates, not completed checks inferred from
   matching version ranges. Preserve ordinary provider ownership until each
   migration is ready; do not run competing lifecycle writers.

**Rationale:** Reuse verified Backstage capabilities and keep SDK additions
focused on AI/source contracts. Native event support also rules out the
earlier blanket assertion that explicit deletion signals always require a
separate `DeltaSyncManager` path. Precise SDK exports and safety behavior
remain decisions for the designated follow-on stories.

## Risks / Trade-offs

### Risk 1: Package alignment is mistaken for deployment qualification

**Likelihood:** Medium
**Impact:** Medium

Boost's declaration ranges now align with the v0.9.1 candidate, but native
module installation, RHDH dynamic-plugin services and recovery behavior have
not been runtime-qualified here. ai-integrations now also declares Backstage
1.57.4, but retains its own native-module host/runtime qualification gate
despite matching dependency ranges.

**Mitigation:** Use the per-workspace matrix and native-first direction in
Decision 8. Require explicit dependency, host/database and safety evidence
before adoption. No custom SDK engine is justified by the obsolete Boost
version gap, and no ai-integrations upgrade is implied by this PR.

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
or claim that current configuration readers reject local overrides. RHIDP-18848
keeps replica coordination entirely platform-owned; providers do not implement
replica handoff or retest Backstage's lock algorithm.

## Open Questions

1. **Additional SDK/provider state:** Which source-token, acknowledgment or
   recovery state is not covered by the native ingestion tables, and who owns
   it? RHIDP-18847 must justify additional storage and define its contract.
   RHIDP-18848 requires a supported safe recovery outcome through existing
   facilities; acknowledgment/replay state is conditional on concrete source
   needs, not mandatory shared SDK machinery.
2. **ai-integrations compatibility:** Which evidenced module version or
   prerequisite Backstage upgrade will its adoption profile select? Boost's
   1.57.4 upgrade resolves only Boost's former declaration-range objection.
3. **Host qualification:** Which RHDH dynamic host/export combination supplies
   the pinned module's required services and migrations? Resolve and test
   this before implementation rollout; no runtime qualification is claimed.
