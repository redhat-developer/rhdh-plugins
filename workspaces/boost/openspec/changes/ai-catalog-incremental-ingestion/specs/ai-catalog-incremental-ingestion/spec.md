# AI Catalog Incremental Ingestion

Ingestion lifecycle contract for AI Catalog entity providers covering first
ingest, incremental polling, page enumeration with burst pauses, completed
scans with reconciliation, restart recovery, multi-replica coordination,
cursor/state taxonomy, and ownership boundaries between Backstage, the SDK,
and source adapters.

This contract defines lifecycle responsibilities. SDK method/configuration/schema
choices remain with RHIDP-18847; authoritative-completion, replay, retry,
empty-result and deletion-safety policy remain with RHIDP-18848. Future tasks
are provisional until those prerequisite contracts are accepted.

## ADDED Requirements

### Requirement: Cursor and state taxonomy

The ingestion lifecycle MUST distinguish five cursor/state concepts. No
lifecycle operation SHALL conflate pagination cursors with source change
tokens, artifact digests, observation revisions, or mark/sweep state.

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

#### Scenario: Artifact digest is not a cursor or version

- **GIVEN** a source record includes an artifact digest (e.g., `sha256:<64 hex>`)
- **WHEN** the provider processes the record
- **THEN** the digest is used for content verification, not for scan position or change detection
- **AND** the digest is not stored as a pagination cursor or source change token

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

Without prior state, the provider MUST perform a complete source enumeration
for its configured logical source (first ingest) before transitioning to
incremental polling. The first ingest
establishes the initial committed entity set or mark/sweep baseline.

#### Scenario: First ingest with no prior state

- **GIVEN** a provider instance starts for the first time for a logical source
- **AND** no source change token, committed entity set, or mark/sweep baseline exists
- **WHEN** the provider's scheduled task executes
- **THEN** the provider performs a complete enumeration of the source
- **AND** the provider submits a full mutation or a series of delta mutations covering all enumerated entities

#### Scenario: First ingest establishes baseline for reconciliation

- **GIVEN** a provider completes its first ingest for a logical source
- **WHEN** all enumerated entities have been submitted to the catalog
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
- **WHEN** the provider paginates through all pages
- **THEN** the resulting entity set represents a complete enumeration, not a changed-only delta
- **AND** reconciliation (mark/sweep or snapshot comparison) is required to detect removals

#### Scenario: Skills snapshot diff is local change detection

- **GIVEN** the current skills source returns a complete snapshot without a server-side changed-record query
- **WHEN** the provider compares that snapshot with its committed entity set
- **THEN** changed entities may be submitted as catalog delta mutations
- **AND** this does not classify the source request as changed-only fetching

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

When a scan involves multiple pages, the provider MUST NOT submit all pages
without pacing. Burst pauses between pages or groups of pages prevent
overloading the source API and the Backstage catalog processing pipeline.

#### Scenario: Paced page submission

- **GIVEN** a provider enumerates a source that returns multiple pages
- **WHEN** the provider fetches and submits pages
- **THEN** the provider inserts a pause between page submissions
- **AND** the pause duration is configurable

#### Scenario: Source API rate limits are independent of burst pacing

- **GIVEN** a source API enforces its own rate limits
- **WHEN** the provider paces page submissions according to burst configuration
- **THEN** the provider also respects the source API's rate limits independently
- **AND** source rate-limit errors trigger backoff, not just burst-pause adjustment

### Requirement: Completed scan and reconciliation

A scan MUST enumerate and submit all source pages before completion is signaled.
Reconciliation MUST only run after a complete scan. Partial scans
MUST NOT trigger removal of entities that were simply not enumerated.
Completion of enumeration is necessary, not sufficient, for deletion eligibility:
RHIDP-18848 defines authoritative-completion and empty-result/removal safeguards.
This requirement does not select the SDK completion method or replay algorithm.

#### Scenario: Mark/sweep runs only after complete scan

- **GIVEN** a provider uses mark/sweep reconciliation
- **WHEN** the provider completes enumeration of all source pages (no more pages to fetch)
- **THEN** the provider signals scan completion
- **AND** entities present in the previous committed set but absent from the current mark set are removal candidates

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

After a process restart, the provider MUST resume from persisted state rather
than discarding all prior ingestion progress. Cursors and committed entity
state MUST be persisted durably (not only in memory) for production use.
RHIDP-18847 selects the integration API/storage shape; RHIDP-18848 defines
resumable checkpoints, invalid-token recovery and replay/commit ordering.
The scenarios below describe those lifecycle boundaries subject to the accepted
recovery contract, not a mandatory pending-delta implementation for all providers.

#### Scenario: Resume from persisted pagination cursor after restart

- **GIVEN** a provider was mid-scan when the process restarted
- **AND** the persisted cursor/checkpoint is valid and resumable under the accepted RHIDP-18848 recovery contract
- **WHEN** the provider's scheduled task executes after restart
- **THEN** the provider resumes enumeration from the persisted pagination cursor
- **AND** entities submitted before the restart are not re-submitted unless idempotent upsert is used

#### Scenario: Resume from persisted source change token after restart

- **GIVEN** a provider completed a scan before the process restarted
- **AND** the source change token was persisted from the last completed scan
- **WHEN** the provider's scheduled task executes after restart
- **THEN** the provider uses the persisted source change token for the next scan

#### Scenario: Fallback to full scan on rejected or missing token

- **GIVEN** a provider retrieves a persisted source change token after restart
- **AND** the source rejects the token (e.g., HTTP 412, expired, or unrecognized)
- **WHEN** the provider detects the rejection
- **THEN** the provider clears the rejected token
- **AND** the provider falls back to a complete enumeration (first ingest behavior)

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
new coordination gap from an omitted setting.

#### Scenario: Single-instance execution across replicas

- **GIVEN** multiple replicas run the same provider configuration
- **AND** the provider's scheduled task uses `SchedulerService` with `scope: 'global'`
- **WHEN** the scheduled task fires
- **THEN** only one replica executes the task at a time
- **AND** other replicas skip the execution or wait for the lock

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

Within a paginated burst, each page fetch MUST be stateless relative to
in-memory provider state beyond the pagination cursor and accumulated entities.
If the process restarts between pages, the provider resumes from the persisted
pagination cursor without requiring in-memory state from previous pages.

#### Scenario: Page fetch depends only on persisted cursor

- **GIVEN** a provider is mid-scan on page N
- **AND** the pagination cursor for page N is persisted
- **WHEN** the process restarts
- **THEN** the provider resumes from the persisted cursor for page N
- **AND** the provider does not require in-memory state from pages 1 through N-1 to continue

### Requirement: Provider registration and scheduling

Providers MUST register through Backstage's `createBackendModule` and use
`SchedulerService` for periodic scheduling. The provider's scheduled task
identifier and scheduling scope MUST be stable across restarts and
configuration-compatible across replicas.

#### Scenario: Provider registers as a Backstage backend module

- **GIVEN** a provider is packaged as a backend module
- **WHEN** the catalog backend loads the module
- **THEN** the provider registers through the catalog processing extension point
- **AND** the provider's scheduled task is created via `SchedulerService`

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
does not freeze those existing method names or signatures.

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
database integration. The physical schema/owner (Backstage module, SDK
integration, or provider module) is selected by RHIDP-18847, not by illustrative
table layouts in this lifecycle change. Migrations MUST run
during the backend module's `init` phase before the provider starts polling.
Migrations MUST be idempotent and follow the workspace's per-step version
stamping and per-entity error isolation patterns.

#### Scenario: Migrations run before polling starts

- **GIVEN** a provider module requires database tables for cursor/state persistence
- **WHEN** the backend module initializes
- **THEN** database migrations complete before the provider's first scheduled task executes

#### Scenario: Migration failure does not prevent other modules

- **GIVEN** multiple provider modules initialize during startup
- **AND** one module's migration fails
- **WHEN** the backend processes module initialization
- **THEN** other modules' migrations and startup continue independently
- **AND** the failed module's error is logged with the module identity
