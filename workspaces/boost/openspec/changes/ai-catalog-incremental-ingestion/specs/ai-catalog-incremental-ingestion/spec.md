# AI Catalog Incremental Ingestion

Ingestion lifecycle contract for AI Catalog entity providers covering first
ingest, incremental polling, page enumeration with burst pauses, completed
scans with reconciliation, restart recovery, multi-replica coordination,
cursor/state taxonomy, and ownership boundaries between Backstage, the SDK,
and source adapters.

This contract defines lifecycle responsibilities and applies the RHIDP-18848
minimum for complete/failed reads, normal removals, supported recovery, and
Backstage-owned scheduling/coordination. SDK method/configuration/schema
contracts come from RHIDP-18847. Implementation is delegated to SDK and the two
workspace adoption changes through the [task handoff](../../tasks.md), which
has no active local implementation tasks. Delegation is not implementation;
no broader universal replay, retention, or retry policy remains to be designed
here.

## ADDED Requirements

### Requirement: Cursor and state taxonomy

The ingestion lifecycle MUST distinguish five cursor/state concepts. No
lifecycle operation SHALL conflate pagination cursors with source change
tokens, artifact digests, observation revisions, or mark/sweep state.

Local digest comparisons MAY detect content changes after records are fetched;
they do not establish server-side changed-only fetching. A supported artifact
digest MAY also be explicitly selected as the declared source version under
RHIDP-18845, with scheme `digest`. Distinct semantic roles do not require
different digest values or permit substituting a digest for pagination state
or a source change token.

#### Scenario: Pagination cursor is not a source change token

- **GIVEN** a provider paginates through a source using a cursor-based API
- **WHEN** the provider completes enumeration of all pages
- **THEN** the pagination cursor is discarded or reset
- **AND** the pagination cursor is not stored as a source change token for the next polling cycle

#### Scenario: Source change token persists across scans

- **GIVEN** a source provides a token with documented changed-record query semantics
- **WHEN** the provider completes a scan using that token
- **THEN** the provider persists the new change token for the next polling cycle
- **AND** the next scan uses the persisted token to request only changed records

#### Scenario: Artifact digest is not a pagination cursor or source change token

- **GIVEN** a source record includes an artifact digest (e.g., `sha256:<64 hex>`)
- **WHEN** the provider processes the record
- **THEN** the digest is not stored as a pagination cursor or source change token
- **AND** the provider does not derive its pagination cursor or source change token from the artifact digest

#### Scenario: Local digest comparison detects changed artifact content

- **GIVEN** a provider has a committed artifact digest and fetches a record with a different verified digest
- **WHEN** the provider compares the artifact digests locally
- **THEN** the comparison identifies changed artifact content
- **AND** the provider does not use the artifact digest as a token for a server-side changed-record query

#### Scenario: Explicitly selected digest version preserves artifact identity

- **GIVEN** the source explicitly selects a valid supported artifact digest as its declared version
- **WHEN** the provider classifies version metadata under RHIDP-18845
- **THEN** the asset's `rhdh.io/ai-asset-version-scheme` annotation is `digest`
- **AND** the artifact digest retains its original verified value

#### Scenario: Observation revision detects stale snapshots

- **GIVEN** a source service provides an observation revision (e.g., `observedAt` timestamp)
- **WHEN** the provider receives a snapshot with an observation revision equal to or older than the last processed revision
- **THEN** the provider skips redundant processing of that snapshot

#### Scenario: Mark/sweep state is scan-scoped

- **GIVEN** a provider uses mark/sweep reconciliation
- **WHEN** the provider marks entities during a complete scan
- **THEN** the mark set is scoped to the current scan
- **AND** the mark set is not reused across scans without a new complete enumeration

### Requirement: First ingest lifecycle

Without prior state, the provider MUST perform a complete enumeration of its
configured sources (first ingest) before transitioning to incremental polling.
For native ingestion, the initial committed entity set or mark/sweep baseline
covers the registered provider's entire ownership scope, including configured
source Locations even when a source yields zero assets. Source-specific state
remains distinct; RHIDP-18847 and adoption profiles select how sources map to
registered provider instances.

#### Scenario: First ingest with no prior state

- **GIVEN** a provider instance starts for the first time for its configured sources
- **AND** no source change token, committed entity set, or mark/sweep baseline exists
- **WHEN** the provider's scheduled task executes
- **THEN** the provider performs a complete enumeration of the sources in its ownership scope
- **AND** the provider submits a full mutation or a series of delta mutations covering all enumerated entities

#### Scenario: First ingest establishes baseline for reconciliation

- **GIVEN** a native provider completes its first ingest for its ownership scope
- **WHEN** all enumerated assets and configured source Locations have been submitted to the catalog
- **THEN** the provider persists the committed entity set or mark/sweep baseline
- **AND** subsequent scans can detect additions, updates, and removals relative to this baseline

### Requirement: Incremental polling for sources with change feeds

The provider MUST use a verified server-side changed-record query mechanism
when the source provides one, requesting changes since a prior observation
on subsequent scans rather than fully enumerating the source on every cycle.

Page enumeration alone is not changed-only synchronization. A source that
returns all current records through a paginated API, without filtering to
records changed since a token, is a full-enumeration source regardless of
whether pagination cursors are used. The current OCI/skills snapshot path
performs local comparison and emits catalog deltas; it is not evidence of an
upstream change feed. An HTTP validator alone does not imply record deltas.

#### Scenario: Provider uses source change token for incremental polling

- **GIVEN** a provider has a persisted source change token from a previous completed scan
- **AND** the source supports changed-only queries using that token
- **WHEN** the provider's scheduled task executes
- **THEN** the provider requests only records changed since the persisted token
- **AND** the provider submits delta mutations for the changed records

#### Scenario: Paginated full enumeration is not changed-only sync

- **GIVEN** a source returns all current records through a paginated API
- **AND** the pagination cursor advances page position but does not filter to changed records
- **AND** the source contains both changed and unchanged records relative to the previous committed state
- **WHEN** the provider paginates through all pages
- **THEN** the collected source records include both changed and unchanged current records
- **AND** comparison of mapped entities with prior committed or marked state identifies entities absent from the complete enumeration as removal candidates

#### Scenario: Skills snapshot diff is local change detection

- **GIVEN** the current skills source returns a complete snapshot without a server-side changed-record query
- **AND** that snapshot contains changed and unchanged assets relative to the committed entity set
- **WHEN** the provider fetches the snapshot and compares it with the committed entity set
- **THEN** the fetched snapshot includes both changed and unchanged assets
- **AND** the catalog delta's asset upserts include changed assets and omit unchanged assets

### Requirement: Incremental polling for sources without change feeds

The provider MUST completely enumerate sources without change feeds on each
polling cycle and use mark/sweep
reconciliation or snapshot comparison to detect additions, updates, and
removals relative to the previous committed entity set.

#### Scenario: Full enumeration with mark/sweep reconciliation

- **GIVEN** a source does not provide a change feed or diff endpoint
- **WHEN** the provider performs a complete enumeration on a polling cycle
- **THEN** the provider marks every enumerated entity
- **AND** after the enumeration completes, entities in the previous committed set that are not marked are removal candidates

#### Scenario: Full enumeration with full mutation

- **GIVEN** a source does not provide a change feed
- **AND** the provider uses full-mutation semantics
- **WHEN** the provider submits a full mutation with all enumerated entities
- **THEN** Backstage replaces the provider's entire entity set with the submitted entities
- **AND** entities absent from the submitted set are implicitly removed

### Requirement: Burst pacing for multi-page scans

Multi-page ingestion MUST use bounded bursts through the accepted platform
integration. For the native module, `burstLength` bounds time spent fetching
pages within one burst, `burstInterval` controls burst scheduling and
`restLength` applies after successful ingestion. A scan may finish within one
burst; a pause between every page is not required.

#### Scenario: Paced page submission

- **GIVEN** a native incremental provider has more pages after its burst time budget is exhausted
- **WHEN** the module finishes that burst
- **THEN** it yields enumeration until a later scheduled burst
- **AND** burst duration and scheduling interval are configurable

#### Scenario: Source API rate limits are independent of burst pacing

- **GIVEN** a source API enforces its own rate limits
- **WHEN** a scheduled source request returns a rate-limit error
- **THEN** the adapter reports the unsuccessful attempt to Backstage
- **AND** it makes no provider-managed retry, delay, or successful empty completion
- **AND** Backstage determines the next invocation through its scheduling/backoff path

### Requirement: Completed scan and reconciliation

A scan MUST enumerate and submit all source pages before completion is signaled.
For native ingestion, completion covers the registered provider's entire
ownership scope, including configured source Locations. A completed logical
source alone MUST NOT signal `done: true` while another source in the same
ownership scope remains unenumerated. Configured source Locations MUST be
marked in every completed scan, including when their sources yield zero
assets; they need not be repeated on every page. A source `locationKey` is
not an independent sweep ownership partition.

Reconciliation MUST only run after a complete scan. Partial scans
MUST NOT trigger removal of entities that were simply not enumerated.
RHIDP-18848 permits normal reconciliation after complete collection enumeration,
including valid empty results and normal outcomes for individually rejected
records. It does not require an SDK empty-source veto or last-good retention
store. A Location alone cannot make a failed collection read complete. Existing
platform removal guards are optional adoption/deployment policy; this requirement
does not select a replay algorithm.

#### Scenario: Mark/sweep runs only after complete scan

- **GIVEN** a native provider uses the incremental module's mark/sweep reconciliation
- **WHEN** the provider completes enumeration of all sources in its ownership scope and marks their configured Locations
- **THEN** the provider signals scan completion (`done: true` for native ingestion)
- **AND** entities present in the previous committed set but absent from the current mark set are removal candidates

#### Scenario: One completed source does not complete a shared provider scan

- **GIVEN** one registered native provider owns logical sources A and B
- **AND** source B has not yet been enumerated in the current scan
- **WHEN** enumeration of source A completes
- **THEN** the adapter does not return `done: true` for the shared provider scan
- **AND** source B's previously ingested entities are not swept because source A completed

#### Scenario: Empty configured source retains its passive Location

- **GIVEN** a logical source remains configured within a native provider's ownership scope
- **AND** authoritative enumeration of that source yields zero assets
- **WHEN** the provider completes the scan of its entire ownership scope
- **THEN** the scan's marked entity set includes the configured source's passive Location
- **AND** that Location remains in the catalog after reconciliation

#### Scenario: Partial scan preserves existing entities

- **GIVEN** a provider's scan is interrupted or reaches a configured entry limit before enumerating all source records
- **WHEN** the scan ends without completing
- **THEN** the provider does not trigger mark/sweep or reconciliation-based removal
- **AND** entities from the previous committed set that were not enumerated in this partial scan are preserved

#### Scenario: Source provides explicit deletion signals

- **GIVEN** a source provides explicit deletion signals (e.g., removed records in a change feed)
- **WHEN** the provider processes the change feed
- **THEN** the provider submits delta mutations with explicit `removed` entries for the deleted records
- **AND** no mark/sweep reconciliation is needed for these deletions

### Requirement: Restart recovery

The provider MUST use a documented safe supported recovery path after restart:
trustworthy platform resume or fresh enumeration where supported. Backstage owns
native checkpoints/marks and coordination; no SDK entity snapshot, generic replay
queue, or replica-transfer subsystem is required. RHIDP-18847 selects the additive
source-token API; RHIDP-18848 defines minimum outcomes. Existing source-specific
protocols remain conditional, not mandatory for every consumer. Ordinary failure
normally returns control until a later Backstage-scheduled invocation.

#### Scenario: Resume from persisted pagination cursor after restart

- **GIVEN** a provider was mid-scan when the process restarted
- **AND** the persisted cursor/checkpoint is valid and resumable under the accepted RHIDP-18848 recovery contract
- **AND** the adopted supported path selects trustworthy resume
- **WHEN** the provider's scheduled task executes after restart
- **THEN** the provider resumes enumeration from the persisted pagination cursor
- **AND** entities submitted before the restart are not re-submitted unless idempotent upsert is used

#### Scenario: Fresh enumeration is the supported restart path

- **GIVEN** the adopted supported recovery path selects fresh enumeration after restart
- **WHEN** the next Backstage-scheduled invocation starts
- **THEN** enumeration starts from the beginning of the configured ownership scope
- **AND** previously submitted entities can be idempotently upserted
- **AND** absence-based removals wait for completion of the new scan

#### Scenario: Resume from persisted source change token after restart

- **GIVEN** a provider completed a scan before the process restarted
- **AND** the source change token was persisted from the last completed scan
- **WHEN** the provider's scheduled task executes after restart
- **THEN** the provider uses the persisted source change token for the next scan

#### Scenario: Rejected token defers enumeration to a later scheduled invocation

- **GIVEN** a provider retrieves a persisted source change token after restart
- **AND** the source supports complete enumeration as its recovery path
- **AND** the source rejects the token (e.g., HTTP 412, expired, or unrecognized)
- **WHEN** the provider detects the rejection
- **THEN** it clears the adapter-owned rejected token through the accepted state API
- **AND** it returns control without an immediate retry or full-fetch loop
- **AND** a later Backstage-scheduled invocation follows the supported complete-enumeration path

#### Scenario: Missing source token starts complete enumeration

- **GIVEN** the source supports complete enumeration and no source change token is stored
- **WHEN** the Backstage-scheduled invocation starts
- **THEN** the provider enumerates the complete configured source scope
- **AND** it does not submit a changed-only request with a fabricated token

#### Scenario: Replay pending delta when selected by the recovery contract

- **GIVEN** the accepted RHIDP-18848 recovery contract requires pending-delta replay and the provider persisted such a mutation
- **AND** the process crashed before the mutation was confirmed
- **WHEN** the provider starts after the crash
- **THEN** the provider replays the pending delta mutation before consuming new source data

### Requirement: Multi-replica coordination

Replicas running the same provider configuration MUST coordinate using
Backstage `SchedulerService` with
`scope: 'global'` for distributed locking. Source adapters MUST NOT implement
custom distributed coordination.

Global means the effective scheduler scope, whether explicitly configured or
provided by Backstage's `global` default. Current configurable schedules can
override it to `local`; adoption must verify conformance rather than infer a
new coordination gap from an omitted setting. For native ingestion the
incremental module owns the scheduled task; the adapter must not schedule a
second concurrent loop for the same provider.

#### Scenario: Replicas register the same global platform task

- **GIVEN** multiple replicas run the same provider configuration
- **WHEN** each instance registers its supported ingestion task
- **THEN** the instances use the same stable task identity and effective global `SchedulerService` scope
- **AND** a native adapter delegates task registration to the incremental module without registering a second loop
- **AND** the provider registers no custom lock, leader election, or replica-transfer mechanism

#### Scenario: Provider does not implement custom distributed locking

- **GIVEN** a provider needs to coordinate across replicas
- **WHEN** the provider's scheduled task is configured
- **THEN** the provider uses `SchedulerService` with `scope: 'global'`
- **AND** the provider does not implement custom database locks, leader election, or inter-process coordination

### Requirement: Serializable cursor state

All persisted cursor/state values MUST be JSON-serializable.
Non-serializable values (closures,
class instances, Buffers) MUST NOT be stored.

#### Scenario: Cursor state is JSON-serializable

- **GIVEN** a provider stores cursor state through the SDK persistence interface
- **WHEN** the state is serialized for database storage
- **THEN** `JSON.stringify(state)` produces a valid JSON string
- **AND** `JSON.parse(serialized)` reconstructs the original state values

#### Scenario: Non-serializable cursor state is rejected

- **GIVEN** a provider attempts to store a cursor state containing a closure or class instance
- **WHEN** the SDK persistence interface receives the value
- **THEN** the interface rejects the value with an error
- **AND** the previous valid cursor state is not overwritten

### Requirement: Stateless burst context

The provider MUST reconstruct per-burst context without hidden state from a
previous burst or process. Native `around(burst)` may acquire temporary clients
and resources; these need not be persisted. The supported recovery path resumes
usable persisted state or reconstructs context for fresh enumeration under
RHIDP-18848; no adapter replica-transfer protocol or new SDK recovery ledger is
required.

#### Scenario: Page fetch depends only on persisted cursor

- **GIVEN** a provider is mid-scan and its persisted checkpoint is valid under the accepted recovery contract
- **AND** the adopted supported recovery path selects resume
- **WHEN** a new burst begins after process restart
- **THEN** the provider reconstructs temporary context and resumes from that checkpoint
- **AND** it does not require hidden in-memory state from earlier bursts to continue

#### Scenario: Fresh enumeration reconstructs temporary context

- **GIVEN** the adopted supported recovery path selects fresh enumeration
- **WHEN** a new invocation begins after process restart
- **THEN** the provider reconstructs its temporary clients and initial enumeration input from configuration and durable source state where needed
- **AND** it does not require previous process memory to enumerate the configured ownership scope

### Requirement: Provider registration and scheduling

Providers MUST register through the extension point appropriate to their
accepted lifecycle integration. Native incremental adapters use
`createBackendModule` and `incrementalIngestionProvidersExtensionPoint` with
the upstream module installed in the host. That module wraps the provider for
the catalog and owns `SchedulerService` execution. Ordinary providers retain
their existing registration until migration. Provider identity and scheduling
must remain stable across restarts and configuration-compatible across replicas.

#### Scenario: Provider registers as a Backstage backend module

- **GIVEN** a native incremental provider adapter is packaged as a catalog backend module
- **AND** the compatible upstream incremental-ingestion module is installed in the host
- **WHEN** the adapter initializes
- **THEN** it registers through `incrementalIngestionProvidersExtensionPoint.addProvider({ provider, options })`
- **AND** the upstream wrapper registers with the catalog and schedules ingestion without a duplicate adapter loop

#### Scenario: Scheduled task uses global scope for multi-replica

- **GIVEN** a provider uses `SchedulerService` to create a scheduled task
- **WHEN** the task is configured for a multi-replica deployment
- **THEN** the task uses `scope: 'global'` to ensure single-instance execution

### Requirement: DeltaSyncManager API retention

The lifecycle integration MUST retain delta-mutation support, using the restored
`DeltaSyncManager`, `CursorStore`, `InMemoryCursorStore`, and
`AIAssetEntityProvider` surface as its baseline input (RHIDP-18761/RHIDP-18762).
RHIDP-18847 owns API adaptation, including cursor-clear and first-ingest
signaling, with explicit compatibility/migration guidance. This requirement
does not freeze those existing method names or signatures, require all
providers to use the helper, or mandate a parallel SDK engine. Native event
deltas must be evaluated before requiring a separate delta path.

The scenarios below record **current restored-baseline behavior** as evidence,
not permanent requirements on the future SDK API. Current providers do not
consume this helper; the first-ingest/recovery integration remains later work.

#### Scenario: Current DeltaSyncManager submits catalog deltas

- **GIVEN** a caller invokes the current restored `DeltaSyncManager.applyDelta()` with added, updated, and removed entities
- **WHEN** the manager processes the call
- **THEN** it submits `applyMutation({ type: 'delta' })` to the `EntityProviderConnection`
- **AND** it persists the next cursor through the `CursorStore` after successful mutation

#### Scenario: Current getCursor returns absent state

- **GIVEN** the current restored manager has no stored cursor
- **WHEN** its `getCursor()` method is called
- **THEN** it returns `undefined`
- **AND** the helper does not initiate source enumeration

#### Scenario: Current clearCursor deletes state without initiating refresh

- **GIVEN** the current restored manager has a stored cursor
- **WHEN** its `clearCursor()` method completes successfully
- **THEN** the next `getCursor()` call returns `undefined`
- **AND** the helper initiates no source refresh or catalog mutation

### Requirement: Database and migration ownership

Ingestion lifecycle state requiring durable persistence MUST use the accepted
database integration. Native ingestion reuses the module-owned cursor/mark
tables and migrations. RHIDP-18847 selects and justifies any additional SDK
or provider-owned state; it does not duplicate native lifecycle storage.
Migrations MUST complete through the owning module's lifecycle before that
state is used for polling. Native migrations run during provider connection,
not necessarily inside an adapter's `init` callback. Custom migrations follow
applicable workspace conventions without rewriting upstream migration behavior.

#### Scenario: Migrations run before polling starts

- **GIVEN** a provider module requires database tables for cursor/state persistence
- **WHEN** the backend module initializes
- **THEN** database migrations complete before the provider's first scheduled task executes

#### Scenario: Failed migration prevents ingestion using unavailable state

- **GIVEN** an ingestion integration requires database migrations
- **WHEN** its owning module cannot complete those migrations
- **THEN** ingestion that depends on the unavailable state does not begin polling
- **AND** the failure identifies the affected ingestion/module

### Requirement: Per-workspace native integration qualification

The integration MUST evaluate the native incremental module against each
workspace's actual baseline. Boost and ai-integrations both declare Backstage
1.57.4 with catalog-node 3.x, so the former catalog-node 2.x objection no longer
applies to either. Matching declarations MUST NOT be reported as completed
host, database or runtime qualification.

Before ai-integrations adopts native ingestion, its adoption plan MUST qualify
the module dependency, host wiring and runtime against its own resolved
dependencies. Boost's version alignment MUST NOT be used as ai-integrations runtime
qualification. These are adoption prerequisites, not runtime version-gating
logic introduced by this change.

#### Scenario: Boost uses the native module contract

- **GIVEN** a Boost adapter adopts the qualified native incremental integration
- **WHEN** it returns a non-final page through `next(context, cursor)`
- **THEN** the result contains `done: false`, entities and the next `cursor`
- **AND** only authoritative enumeration completion is reported as `done: true`
