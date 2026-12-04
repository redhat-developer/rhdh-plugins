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

The provider SHALL recover undelivered work after a crash through durable
recovery intent, or replay from an older checkpoint with idempotent mutations.
A checkpoint used as evidence of delivered progress MUST NOT advance past an
unconfirmed catalog mutation. Intent persisted before mutation is not a
delivery acknowledgment and MUST remain replayable until delivery is confirmed.

For native ingestion, module v0.9.1's `mark()` persists the returned cursor and
marks before calling `applyMutation()`. `ingestOneBurst()` resumes by passing
the last stored cursor to `next()`. It does not store a pending page payload or
a mutation-delivery acknowledgment. A crash in this window can therefore skip
the undelivered page; automatic replay is not an established module guarantee.
This is a native capability gap, not permission to accept data loss. Adoption
MUST demonstrate a supported platform recovery path or upstream fix that
replays the page or safely restarts enumeration before enabling destructive
reconciliation. An adapter MUST NOT replace the native engine or directly edit
its internal mark tables to manufacture this guarantee.

For legacy delta integration, `DeltaSyncManager` persists the cursor after
mutation success. A crash between mutation success and cursor persistence
produces at-least-once replay: the next cycle re-reads from the old cursor and
re-submits entities that were already applied. Safe replay requires idempotent
upserts for `added`/`updated` inputs and no-op removal of already-removed
entities, subject to the replay ordering and event-race checks below.

#### Scenario: Crash between marks and mutation (native)

- **GIVEN** the native module persisted page marks for entities A and B
- **WHEN** the process crashes before the catalog mutation is submitted
- **THEN** the qualified recovery path replays the undelivered page or restarts enumeration before destructive reconciliation
- **AND** entities A and B are submitted successfully before their progress is treated as delivered
- **AND** a deployment without that recovery path fails native-adoption qualification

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
an incomplete view of the source. A resumed scan must complete the remaining
enumeration and recover any uncertain deliveries; a fresh scan must enumerate
the whole ownership scope. Either path must achieve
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

The provider SHALL recover from rejected cursors through full enumeration.
Rejections include HTTP 412 Precondition Failed, explicit expiration signals,
and unrecognized tokens. The recovery path uses first-ingest behavior. The
expired cursor SHALL be cleared from durable storage before the full scan
begins, preventing a loop of rejected-cursor retries.

Native pagination remains module-owned. Adoption MUST verify a supported
restart/reset path; module v0.9.1's generic burst retry alone does not establish
expired-source-cursor recovery. If no safe path exists, the provider preserves
committed entities and reports failed recovery rather than signaling completion
or manipulating internal tables. For additional source-change-token state in
`SourceChangeStateStore`, the adapter SHALL delete the rejected token before
initiating a full scan. The legacy manager's `clearCursor()` only deletes its
stored cursor; the consuming provider must initiate the full refresh.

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

Replayed mutations MUST produce the same catalog state as the original
submission under at-least-once delivery. This requires:

1. `added` entries in catalog delta mutations (including SDK `updated` inputs)
   are idempotent upserts.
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
safe under at-least-once semantics. Idempotency applies to replay of the same
payload before newer work in that ownership scope; it does not justify
overwriting newer state with an older payload. Replayed removals also require
the [event-race checks](../removal-safety/spec.md#requirement-event-race-deletion-resolution).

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

The provider MUST send any required source acknowledgment only after the
catalog mutation is confirmed and the committed state is durably updated.
Acknowledgments confirm that source records were successfully committed.
Acknowledging before durable commit risks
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
