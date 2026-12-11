# Crash Recovery Boundaries

Consumes the [lifecycle](../../../ai-catalog-incremental-ingestion/design.md)
and [SDK delta contract](../../../ai-catalog-provider-sdk-contracts/specs/sdk-delta-sync-contracts/spec.md).
The minimum is a safe supported recovery outcome, not one mandatory recovery
implementation or a promise about every hypothetical failure window.

## ADDED Requirements

### Requirement: Platform-supported recovery

Each adopting provider SHALL have a documented, tested recovery path using
existing platform facilities and its accepted source contract. It may resume
trustworthy persisted progress or restart enumeration where the source supports
that recovery. A provider MUST NOT claim support for a path known to silently
lose source changes permanently or destructively reconcile incomplete data.
Any such demonstrated risk needs mitigation in the supported path.

Backstage owns native pagination, mark persistence, scheduling, and mechanical
resume. A saved mark/cursor alone does not prove catalog mutation delivery.
Module v0.9.1 stores returned cursor/marks before `applyMutation()`, so automatic
replay of an undelivered page is not an established guarantee. Adoption records
the tested recovery/limitations relevant to its selected path; this does not
create an SDK replay queue, direct edits to native tables, or universal
checkpoint/replica certification. Existing source-specific protocols, including
the skills provider's recovery, remain profile-specific evidence.

#### Scenario: Trustworthy platform state is resumed

- **GIVEN** the selected provider profile has a valid tested platform checkpoint
- **WHEN** Backstage next invokes the provider after restart
- **THEN** enumeration resumes through that supported platform path
- **AND** no provider-owned scheduler or generic replay subsystem starts

#### Scenario: Supported fresh enumeration recovers uncertain progress

- **GIVEN** saved progress is unusable and the accepted source/platform path supports fresh enumeration
- **WHEN** Backstage invokes that recovery path
- **THEN** the source is re-enumerated rather than treating uncertain progress as completed delivery
- **AND** completion is based on the resulting valid enumeration

### Requirement: Incomplete checkpoints do not authorize sweeping

The adapter MUST NOT treat a partial checkpoint as evidence that the ownership
scope was fully enumerated. Platform resume may complete an interrupted scan;
a fresh scan enumerates its whole scope. Either path must meet the
[completion contract](../authoritative-completion/spec.md) before absence-based
reconciliation. No custom SDK scan ledger is required.

#### Scenario: Restart does not complete unread sources

- **GIVEN** an interrupted scan has unread sources or pages
- **WHEN** the next scheduled platform invocation resumes or restarts it
- **THEN** the adapter does not signal complete enumeration until those required reads finish

### Requirement: Invalid cursor recovery on a later scheduled invocation

The provider SHALL report a rejected/expired source token and use its supported
reset/re-enumeration path on a later Backstage-scheduled invocation. It does not
immediately retry or start another full-fetch loop. Adapter-owned extra tokens
may be cleared via the accepted `SourceChangeStateStore` or legacy `clearCursor()`
contract. Clearing state does not itself fetch data or submit a full mutation.
Native pagination state remains exclusively module-owned; no reset API or
internal table mutation is invented here.

If no supported recovery exists, report the limitation/failure instead of
inventing completion. The concrete adoption profile resolves support for that
source; the shared SDK does not implement a new recovery engine.

#### Scenario: Legacy rejected token is cleared without another fetch

- **GIVEN** a source rejects a token managed through the legacy delta helper
- **WHEN** the provider handles the failed invocation and clears that token
- **THEN** the stored token is absent
- **AND** the provider starts no immediate retry or full-refresh request

#### Scenario: Later poll uses supported initial enumeration

- **GIVEN** a rejected source token has been cleared and the source supports fresh enumeration
- **WHEN** Backstage next invokes the provider
- **THEN** that invocation follows the supported initial-enumeration path

### Requirement: Replay uses normal catalog idempotency

Repeated mutations SHALL use normal catalog upsert/removal semantics through
the owning provider connection. Identical replay can be harmless without an
exactly-once SDK transaction. Idempotency does not establish source event order
or justify replaying old data over newer work. Source-specific acknowledgment
or change-feed obligations belong to the concrete profile when needed.

The legacy helper already submits mutation before persisting its supplied
next cursor; a failed cursor save can therefore cause replay on a later poll.
Native ordering differs as described above. Neither observation requires
adding a generic pending-mutation queue to every SDK consumer.

#### Scenario: Identical legacy delta is processed again

- **GIVEN** a mutation succeeded but its next legacy cursor was not saved
- **WHEN** a later scheduled poll re-submits the same owned delta before newer source work
- **THEN** repeated upserts do not create duplicate catalog entities
- **AND** repeated removal of an already-absent owned entry is a no-op

## Withdrawn drafting history

The struck-through items below are canceled history, excluded from active
requirements, implementation tasks, and later canonical-spec promotion.

### ~~Requirement: Universal source acknowledgment replay~~ REMOVED FROM SHARED MINIMUM

~~The shared SDK must persist and replay source acknowledgments before newer
observations.~~ A concrete source may require such a protocol, but its existing
or accepted adoption implementation supplies it; no universal SDK queue/store
or extra retry mechanism is introduced.
