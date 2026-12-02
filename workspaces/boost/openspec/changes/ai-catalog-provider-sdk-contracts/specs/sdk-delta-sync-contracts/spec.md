## ADDED Requirements

### Requirement: Cursor-purpose disambiguation

The SDK SHALL disambiguate the current single `CursorStore` into two distinct state concepts: a **pagination cursor** for iterating through a source's item collection within a single sync cycle, and a **change token** for detecting source-side changes between sync cycles. The `CursorStore` interface SHALL accept a `purpose` discriminator when storing and retrieving cursor state.

#### Scenario: Store a pagination cursor

- **WHEN** `cursorStore.set(locationKey, { purpose: 'pagination', cursor: 'page-token-abc', lastSyncTimestamp: '...' })` is called
- **THEN** the pagination cursor is stored independently of any change token for the same `locationKey`

#### Scenario: Store a change token

- **WHEN** `cursorStore.set(locationKey, { purpose: 'change-token', cursor: 'etag-xyz', lastSyncTimestamp: '...' })` is called
- **THEN** the change token is stored independently of any pagination cursor for the same `locationKey`

#### Scenario: Retrieve cursors by purpose

- **GIVEN** both a pagination cursor and a change token are stored for `locationKey`
- **WHEN** `cursorStore.get(locationKey, 'pagination')` is called
- **THEN** it returns only the pagination cursor state

### Requirement: Scan-lifecycle signals

The SDK SHALL define four lifecycle signal types: `scan-started`, `page-complete`, `scan-complete`, and `scan-failed`.

The `scan-complete` signal triggers mark/sweep reconciliation. It indicates the
provider has reported every entity it currently owns, including configured
source Locations for empty sources.

#### Scenario: Provider emits scan-started

- **WHEN** a provider begins a new sync cycle
- **THEN** it emits a `scan-started` signal with the scan type (`full` or `incremental`)

#### Scenario: Provider emits scan-complete

- **GIVEN** a provider has emitted all entities it owns, including Locations for empty sources
- **WHEN** it has finished enumerating its entire ownership scope
- **THEN** it emits a `scan-complete` signal
- **AND** the signal carries the total entity count reported in this scan

#### Scenario: Provider emits scan-failed

- **GIVEN** a provider encounters an unrecoverable error during enumeration
- **WHEN** it cannot continue the scan
- **THEN** it emits a `scan-failed` signal with the error
- **AND** no mark/sweep reconciliation occurs for this cycle

### Requirement: Mark/sweep integration via native reconciliation

The SDK SHALL NOT implement its own mark/sweep logic. The `DeltaSyncManager` SHALL expose a `completeScan(entities)` method that performs a full mutation, delegating removal of orphaned entities to Backstage.

Incremental deltas between full scans continue to use `applyDelta`.

#### Scenario: Complete scan triggers full mutation

- **GIVEN** a provider has emitted `scan-complete`
- **WHEN** `deltaSyncManager.completeScan(allEntities)` is called
- **THEN** it calls `connection.applyMutation({ type: 'full', entities: allEntities })`
- **AND** Backstage removes any previously-known entities not in `allEntities`

#### Scenario: Incremental delta between scans

- **GIVEN** a provider detects 2 added and 1 removed entity between full scans
- **WHEN** `deltaSyncManager.applyDelta({ added, removed })` is called
- **THEN** it calls `connection.applyMutation({ type: 'delta', ... })` as before

### Requirement: Burst-pacing hooks

The SDK SHALL define an optional `PacingPolicy` interface. The `DeltaSyncManager` SHALL accept a `pacingPolicy` in its options and call `policy.beforeBatch(batchSize)` before each mutation.

Burst pacing is advisory — it coordinates with `SchedulerService` cadence but
does not replace it. The scheduler owns top-level timing; burst pacing manages
intra-cycle throughput.

#### Scenario: Default policy imposes no delay

- **GIVEN** a `DeltaSyncManager` is created without a `pacingPolicy`
- **WHEN** `applyDelta` is called
- **THEN** the mutation is applied immediately without delay

#### Scenario: Custom policy introduces delay

- **GIVEN** a `DeltaSyncManager` is created with a `pacingPolicy` that returns a 100ms delay for batches over 50 entities
- **WHEN** `applyDelta` is called with 100 entities
- **THEN** `policy.beforeBatch(100)` is awaited before the mutation

### Requirement: Durable CursorStore interface

The SDK SHALL define the `CursorStore` interface without prescribing a storage backend. The interface SHALL require `get`, `set`, `delete` keyed by `locationKey` and `purpose`, plus a `clear(locationKey)` that removes all purposes.

Durable implementations are an adoption-profile responsibility
(RHIDP-18849/18850). The SDK ships `InMemoryCursorStore` for testing.

#### Scenario: InMemoryCursorStore for testing

- **GIVEN** `InMemoryCursorStore` is instantiated
- **WHEN** `set`, `get`, and `delete` are called
- **THEN** they operate on an in-memory Map
- **AND** state does not survive process restart

#### Scenario: Clear all cursor state for a location

- **GIVEN** pagination and change-token cursors exist for `locationKey`
- **WHEN** `cursorStore.clear(locationKey)` is called
- **THEN** both cursors are removed
- **AND** subsequent `get` calls for either purpose return `undefined`

### Requirement: DeltaSyncManager retained API compatibility

The existing `DeltaSyncManager.applyDelta` method signature SHALL remain backward-compatible. The `ApplyDeltaOptions` type SHALL continue to accept `added`, `removed`, and `nextCursor` fields. The new cursor-purpose disambiguation SHALL be additive: when no `purpose` is specified in `nextCursor`, it defaults to `'change-token'` for backward compatibility.

New methods (`completeScan`, lifecycle signal handling) are additive and do not break existing consumers.

#### Scenario: Existing applyDelta call without purpose

- **GIVEN** a consumer calls `applyDelta({ added, removed, nextCursor: 'token-1' })` without specifying purpose
- **WHEN** the cursor is persisted
- **THEN** it is stored with `purpose: 'change-token'` (default)

#### Scenario: New applyDelta call with explicit purpose

- **GIVEN** a consumer calls `applyDelta({ added, removed, nextCursor: { value: 'page-2', purpose: 'pagination' } })`
- **WHEN** the cursor is persisted
- **THEN** it is stored with `purpose: 'pagination'`
