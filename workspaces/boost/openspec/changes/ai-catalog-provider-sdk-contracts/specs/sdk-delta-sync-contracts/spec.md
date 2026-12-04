# SDK Native Ingestion and Legacy Delta Contracts

The [RHIDP-18846 lifecycle](../../../ai-catalog-incremental-ingestion/design.md)
owns the ingestion phases. This SDK contract consumes it rather than replacing
native ingestion with full-list replacement or a second scheduling engine.

## ADDED Requirements

### Requirement: Native provider type boundary

The SDK SHALL export a type-only `AIAssetIncrementalEntityProvider<TCursor, TContext>`
alias of Backstage's `IncrementalEntityProvider<TCursor, TContext>` and re-export
`EntityIteratorResult`. Its native contract is `getProviderName()`,
`next(context, cursor?)`, and `around(burst)`, using the compatible upstream
module identified by the target-workspace qualification. Importing the SDK
type/annotation surface MUST NOT register or start the native module.

#### Scenario: Native adapter supplies a continuation page

- **WHEN** the adapter returns a non-final page from `next(context, cursor)`
- **THEN** the result contains `done: false`, `entities` and the next `cursor`

#### Scenario: Burst context is reconstructed

- **GIVEN** a native scan resumes from a persisted module checkpoint
- **WHEN** the module begins another burst
- **THEN** `around(burst)` supplies the context needed by `next`
- **AND** the adapter does not require hidden context from the prior process

### Requirement: Platform lifecycle ownership

The native integration SHALL use `incrementalIngestionProvidersExtensionPoint.addProvider({ provider, options })`
with the upstream module installed in the host. The module owns scheduling,
pagination marks/cursors, page delta mutations, mark/sweep, burst timing/rest
and backoff. The SDK MUST NOT require `completeScan(allEntities)`, a separate
PacingPolicy, or an additional mutation/scheduler loop for the same ownership
scope. Native results use explicit `done`, not an SDK telemetry signal, as the
module input; authoritative-completion and deletion qualification is RHIDP-18848.

#### Scenario: Pages are submitted by the native module

- **GIVEN** the adapter registers through the incremental provider extension point
- **WHEN** the module consumes a page from `next`
- **THEN** the module submits that page's catalog mutation
- **AND** the adapter does not independently submit a full replacement of the same scan

#### Scenario: Platform pacing has one owner

- **WHEN** native ingestion exhausts its configured burst time budget with more pages remaining
- **THEN** the module yields enumeration to a later scheduled burst
- **AND** no SDK pacing policy or second provider scheduler runs that same ingestion loop

### Requirement: Complete ownership scope and source Locations

Native completion MUST cover the entire registered provider ownership scope.
All configured passive source Locations MUST be marked in every completed scan,
even for empty sources. A telemetry event does not itself submit mutations or
authorize removal. RHIDP-18848 distinguishes failed collection reads from
individual record rejection, permits normal complete-scan/explicit deletions
including all assets, and leaves extra platform guards optional. Source-specific
recovery protocols remain conditional on concrete adoption needs.

#### Scenario: One logical source is not the whole shared provider

- **GIVEN** a registered provider owns sources A and B
- **WHEN** A finishes but B remains unenumerated
- **THEN** the adapter does not return `done: true` for the provider

#### Scenario: Configured empty source keeps its Location

- **GIVEN** authoritative enumeration of a configured source returns zero assets
- **WHEN** the complete native scan includes that source
- **THEN** its passive Location is present in the marked set
- **AND** it is not removed solely because its source has no assets

### Requirement: Separate source change-token state

The SDK SHALL export `SourceChangeStateStore` for additional verified source
change tokens, with asynchronous `get(key)`, `set(key, state)`, `delete(key)`.
The key is `{ providerName: string, sourceRef: string }`; sourceRef is a full
configured Location entity reference. State is
`{ token: string, lastSyncTimestamp: string }`. `get` resolves to that state or
`undefined`; `set` and `delete` resolve to void. `lastSyncTimestamp` SHALL be an
ISO-8601 string recording the last successful source sync, matching the existing
`CursorState.lastSyncTimestamp` format convention. Native pagination state remains
module-owned and MUST NOT be duplicated in this store. Durable implementations
follow the accepted adoption/RHIDP-18848 contracts. Source-specific
acknowledgment/replay obligations apply only where that source needs them; no
universal SDK acknowledgment store is required. No production durability is inferred from a generic cache or the
development-only `InMemoryCursorStore`.

#### Scenario: Source tokens are isolated

- **GIVEN** sources A and B share a registered provider
- **WHEN** the additional state store sets A's token with lastSyncTimestamp `2026-12-03T18:30:00.000Z`
- **THEN** reading B's key does not return A's token
- **AND** reading A's key returns its token and ISO-8601 timestamp unchanged

#### Scenario: Native pagination bypasses the additional token store

- **WHEN** the native module persists a next-page cursor
- **THEN** it uses its own ingestion state
- **AND** no copy is written as a SourceChangeStateStore token

### Requirement: Legacy helper and store compatibility

The SDK SHALL retain current `DeltaSyncManager.applyDelta`, `getCursor()` and
`clearCursor()` behavior, `CursorStore.get/set/delete(locationKey)`, and
`InMemoryCursorStore`. `ApplyDeltaOptions` continues to support `added`,
optional `updated`, `removed` and optional string `nextCursor`. Legacy opaque
cursors MUST NOT silently acquire change-feed semantics. No required store
`clear(locationKey)` or manager-to-store method rename is introduced.

#### Scenario: Existing delta call remains valid

- **WHEN** a legacy consumer calls `applyDelta({ added, updated, removed, nextCursor: 'token-1' })`
- **THEN** added and updated entities are submitted as catalog delta additions
- **AND** the legacy string cursor is persisted after successful mutation

#### Scenario: Omitted legacy cursor stays unchanged

- **GIVEN** a legacy manager has a stored cursor
- **WHEN** `applyDelta` succeeds without nextCursor
- **THEN** the previous stored cursor is unchanged

#### Scenario: Clear remains manager-scoped state deletion

- **GIVEN** a manager was constructed with a locationKey and existing store
- **WHEN** `clearCursor()` completes
- **THEN** it calls the existing store's delete for that key and later getCursor returns undefined
- **AND** it starts no source fetch, full mutation or sweep

#### Scenario: Legacy store implementer still compiles

- **GIVEN** a CursorStore implements only the existing get, set and delete signatures
- **WHEN** it is type-checked against the compatibility surface
- **THEN** no additional clear or purpose method is required
