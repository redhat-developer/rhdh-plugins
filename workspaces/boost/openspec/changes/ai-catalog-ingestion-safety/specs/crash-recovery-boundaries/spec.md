# Crash Recovery Boundaries

Mutation/checkpoint/source-acknowledgment ordering, restart safety,
expired-cursor recovery, and replay/idempotency guarantees. Consumes the
[lifecycle restart contract](../../../ai-catalog-incremental-ingestion/specs/ai-catalog-incremental-ingestion/spec.md),
[SDK delta contracts](../../../ai-catalog-provider-sdk-contracts/specs/sdk-delta-sync-contracts/spec.md),
and the skills provider's existing crash-safe persistence pattern.

The native incremental module v0.9.1 persists marks before submitting catalog
mutations. `DeltaSyncManager` persists the cursor after successful mutation.
Neither ordering alone proves atomic checkpoint or crash-safe delivery. This
specification defines the minimum safety boundaries for each crash window.

## ADDED Requirements

### Requirement: Mutation-checkpoint ordering

The provider SHALL persist a durable recovery checkpoint before or atomically
with catalog mutation submission. If the provider crashes between checkpoint
persistence and catalog mutation, the recovery contract requires replay of the
checkpointed mutation on restart.

For native ingestion, the incremental module persists marks before submitting
page deltas. This means a crash after mark-write but before mutation submission
results in marks referencing entities not yet submitted. The recovery behavior
is module-defined: the module resumes from the persisted cursor/marks and
re-submits the pending page. The adapter MUST NOT assume that persisted marks
imply successful catalog submission.

For legacy delta integration, `DeltaSyncManager` persists the cursor after
mutation success. A crash between mutation success and cursor persistence
produces at-least-once replay: the next cycle re-reads from the old cursor and
re-submits entities that were already applied. This is safe only because
catalog delta mutations are idempotent upserts for `added`/`updated` entries.

#### Scenario: Crash between marks and mutation (native)

- **GIVEN** the native module persisted page marks for entities A and B
- **WHEN** the process crashes before the catalog mutation is submitted
- **THEN** on restart, the module resumes from the persisted cursor
- **AND** entities A and B are re-submitted in the resumed burst
- **AND** no entity is lost due to the crash

#### Scenario: Crash between mutation and cursor (legacy delta)

- **GIVEN** `DeltaSyncManager.applyDelta()` submitted a successful catalog mutation with entities C and D
- **WHEN** the process crashes before the cursor is persisted
- **THEN** on restart, `getCursor()` returns the pre-crash cursor
- **AND** the provider re-processes entities C and D from the source
- **AND** the catalog receives idempotent upserts (no duplicate entities)

#### Scenario: Crash before any persistence

- **GIVEN** the provider fetched a page but neither marks nor mutations were persisted
- **WHEN** the process crashes
- **THEN** on restart, the provider resumes from its last durable checkpoint
- **AND** the unprocessed page is fetched again

### Requirement: Checkpoint must not authorize stale sweep

A persisted checkpoint from an incomplete scan MUST NOT authorize mark/sweep
reconciliation. If the provider crashes mid-scan, the partial marks represent
an incomplete view of the source. Resuming from a mid-scan checkpoint produces
a new scan that must achieve its own
[authoritative completion](../authoritative-completion/spec.md) before sweep
eligibility.

The native module's resume behavior re-enters the burst loop from the
persisted cursor. Marks from the interrupted scan are carried forward only if
the module treats them as part of the continuing scan. If the module starts a
fresh scan on restart (discarding partial marks), the adapter must re-enumerate
all sources from the beginning.

#### Scenario: Mid-scan crash does not authorize sweep

- **GIVEN** a provider scanned sources A and B but crashed before scanning source C
- **WHEN** the provider restarts and resumes
- **THEN** no mark/sweep reconciliation runs for the interrupted scan
- **AND** the provider must achieve authoritative completion across A, B, and C before sweep

#### Scenario: Fresh scan after discard of partial marks

- **GIVEN** the native module discards partial marks from an interrupted scan on restart
- **WHEN** the provider begins a new scan
- **THEN** it re-enumerates all sources from the beginning
- **AND** authoritative completion is evaluated against the new scan's marks

### Requirement: Expired cursor recovery

When a source rejects a persisted cursor or change token (HTTP 412
Precondition Failed, explicit expiration signal, or unrecognized token), the
provider SHALL fall back to full enumeration (first-ingest behavior). The
expired cursor SHALL be cleared from durable storage before the full scan
begins, preventing a loop of rejected-cursor retries.

For the native module's internal cursors, the module handles cursor
invalidation through its own restart/resume logic. For additional
source-change-token state in `SourceChangeStateStore`, the adapter SHALL delete
the rejected token before initiating a full scan.

#### Scenario: Expired source token triggers full scan

- **GIVEN** a provider retrieves a persisted source change token from `SourceChangeStateStore`
- **WHEN** the source returns HTTP 412 rejecting the token
- **THEN** the provider deletes the rejected token from the store
- **AND** the provider falls back to a complete enumeration of that source

#### Scenario: Unrecognized cursor triggers full scan

- **GIVEN** the source returns an error indicating the cursor is unknown or expired
- **WHEN** the provider processes the rejection
- **THEN** the provider clears the cursor and begins a full enumeration
- **AND** the rejected cursor is not retried

### Requirement: Replay idempotency

When a mutation is replayed after a crash (at-least-once delivery), the replay
MUST produce the same catalog state as the original submission. This requires:

1. `added` and `updated` entries in delta mutations are idempotent upserts.
   Re-submitting the same entity with the same metadata does not create
   duplicates or change committed state.
2. `removed` entries are idempotent: removing an already-removed entity is a
   no-op.
3. `type: 'full'` mutations are inherently idempotent: they replace the
   provider's entire entity set regardless of prior state.
4. Source-acknowledgment state (e.g., the skills provider's pending
   acknowledgment) MUST be replayed before consuming newer source data, to
   prevent the provider from skipping the acknowledgment and double-processing
   the same source records.

The adapter MUST NOT assume exactly-once delivery. All mutation paths must be
safe under at-least-once semantics.

#### Scenario: Replayed delta upsert is idempotent

- **GIVEN** entity E was submitted via `applyDelta({ added: [E] })` and the catalog applied it
- **WHEN** a crash replay re-submits `applyDelta({ added: [E] })`
- **THEN** the catalog's state for entity E is unchanged
- **AND** no duplicate entity is created

#### Scenario: Replayed removal is idempotent

- **GIVEN** entity F was removed via a delta mutation
- **WHEN** a crash replay re-submits the removal of entity F
- **THEN** the removal is a no-op (entity F is already absent)
- **AND** no error is raised

#### Scenario: Pending acknowledgment replayed before new data

- **GIVEN** the provider persisted a pending acknowledgment before crashing
- **WHEN** the provider restarts
- **THEN** it replays the pending acknowledgment before consuming newer source snapshots
- **AND** the source that requires acknowledgment is blocked from new observations until replay completes

### Requirement: Source acknowledgment ordering

When the provider's reconciliation contract includes source acknowledgment
(confirming to the source that records were successfully committed), the
acknowledgment MUST occur after the catalog mutation is confirmed and the
committed state is durably updated. Acknowledging before durable commit risks
the source advancing its cursor past records that were never committed.

The acknowledgment step is source-specific and applies only when the
source/connector contract requires it. Sources without acknowledgment
semantics (e.g., OGX `/v1/models` returns all records unconditionally) do not
require this ordering.

#### Scenario: Acknowledgment after durable commit

- **GIVEN** the provider submitted a delta mutation and the catalog confirmed it
- **WHEN** the provider updates its committed state durably
- **THEN** the provider sends the source acknowledgment
- **AND** the acknowledgment confirms only the committed records

#### Scenario: Crash between commit and acknowledgment

- **GIVEN** the provider committed entities durably but crashed before acknowledging the source
- **WHEN** the provider restarts
- **THEN** the pending acknowledgment is replayed
- **AND** the source receives the acknowledgment for the already-committed records
