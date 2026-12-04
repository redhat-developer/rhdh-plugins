# Removal Safety

Sweep eligibility, large-removal guards, passive Location retention, tombstone
semantics, and event-race deletion resolution. Consumes the
[lifecycle reconciliation](../../../ai-catalog-incremental-ingestion/specs/ai-catalog-incremental-ingestion/spec.md),
[authoritative completion](../authoritative-completion/spec.md), and the
[metadata provenance Location contract](../../../ai-catalog-metadata-provenance/design.md).

Removal is the highest-risk catalog mutation. This specification defines
the minimum safety guards that prevent accidental mass deletion, preserve
configured passive Locations, and handle event/race conditions that could
produce incorrect removals.

## ADDED Requirements

### Requirement: Sweep eligibility requires authoritative completion

Entity removal through mark/sweep reconciliation SHALL only be eligible after
the provider signals `done: true` based on
[authoritative completion](../authoritative-completion/spec.md). The sweep
result identifies removal candidates; each candidate MUST additionally pass
the guards defined in this specification before removal is executed.

A partial scan, a scan with any failed source, or a scan interrupted by crash
or timeout MUST NOT produce removal candidates through sweep. The
[crash-recovery-boundaries](../crash-recovery-boundaries/spec.md) contract
defines behavior when a crash interrupts the completion/sweep sequence.

#### Scenario: Sweep is blocked by incomplete scan

- **GIVEN** a provider's scan was interrupted before all sources were authoritatively enumerated
- **WHEN** the scan ends without authoritative completion
- **THEN** no mark/sweep reconciliation is triggered
- **AND** all previously committed entities are preserved

#### Scenario: Sweep runs after authoritative completion

- **GIVEN** a provider has signaled `done: true` after authoritative completion
- **WHEN** the platform computes removal candidates
- **THEN** each candidate is evaluated against the removal-safety guards before removal

### Requirement: Large-removal guard

When the number of removal candidates exceeds a configured threshold relative
to the previously committed entity count, the provider SHALL block the removal
and log a warning. This guard prevents accidental mass deletion caused by
source misconfiguration, temporary API changes, or provider bugs.

The threshold is configurable per provider. The minimum-safety default is:
removal of more than 100% of previously committed entities from a single source
within one scan cycle (i.e., the entire source set disappearing) triggers the
guard when the previous committed count exceeded a minimum entity threshold.
The native incremental module v0.9.1 provides configurable `rejectRemovalsAbove`
and `rejectEmptySourceCursor` guards; adapters MUST enable and configure these
rather than implementing a competing guard.

When the guard triggers, the provider SHALL:

1. Log a warning with the provider name, source Location reference, candidate
   removal count, and previous committed count.
2. Preserve all removal candidates (do not remove them).
3. Continue normal operation on the next scan cycle.

The guard does not permanently block removals. If the source authoritatively
returns the reduced set on subsequent scans, the guard evaluates each scan
independently. Operator override to force removal through the guard is a
stretch goal, not a minimum-safety requirement.

#### Scenario: Large removal is blocked

- **GIVEN** a source previously had 100 committed entities
- **AND** the configured removal threshold is 50%
- **WHEN** the current authoritative scan returns 40 entities (60 removal candidates)
- **THEN** the removal of 60 entities is blocked
- **AND** a warning is logged with the counts
- **AND** all 100 previously committed entities are preserved

#### Scenario: Small removal passes the guard

- **GIVEN** a source previously had 100 committed entities
- **AND** the configured removal threshold is 50%
- **WHEN** the current authoritative scan returns 95 entities (5 removal candidates)
- **THEN** the 5 removal candidates pass the large-removal guard
- **AND** they proceed to other removal eligibility checks

#### Scenario: Empty-source guard for previously populated source

- **GIVEN** a source previously had 50 committed entities
- **AND** the minimum entity threshold for the empty-source guard is 1
- **WHEN** the current authoritative scan returns zero assets
- **THEN** the removal of all 50 entities is blocked by the empty-source guard
- **AND** the source's passive Location remains in the marked set

### Requirement: Passive Location retention during removal

Configured passive source Locations MUST survive entity removal. A Location's
presence in the marked set is required for completed scans, but a retained
Location does not by itself authorize deletion of the assets associated with
that source.

A Location SHALL NOT be removed solely because its associated source currently
yields zero assets, the source is temporarily unreachable, or the source
returned an error. The Location is removed only when the source is explicitly
deconfigured by the operator (the source is no longer in the provider's
configuration).

#### Scenario: Passive Location survives empty-source removal block

- **GIVEN** a source is configured and its passive Location is in the marked set
- **AND** the source authoritatively returns zero assets
- **WHEN** the large-removal guard blocks asset removals
- **THEN** the passive Location remains in the catalog

#### Scenario: Passive Location survives source outage

- **GIVEN** a source is configured and its passive Location is in the marked set
- **WHEN** the source is unreachable
- **THEN** the passive Location remains in the catalog
- **AND** the Location is not swept or removed

#### Scenario: Location removed when source is deconfigured

- **GIVEN** a source was previously configured with a passive Location in the catalog
- **WHEN** the operator removes the source from the provider's configuration
- **AND** the provider completes an authoritative scan without the deconfigured source
- **THEN** the passive Location for the deconfigured source becomes a removal candidate

### Requirement: Tombstone and soft-deletion semantics

When a source explicitly signals record deletion (via a change-feed removal
entry, a deleted-status field, or an explicit tombstone record), the provider
SHALL submit the deletion as an explicit `removed` entry in a delta mutation.
Explicit deletion signals do not require mark/sweep reconciliation.

The provider SHALL log explicit deletions with the entity reference, source
Location reference, and the deletion signal type. Tombstone records MUST NOT
be re-ingested as active entities on subsequent scans; the provider tracks
tombstone identity to prevent resurrection.

For sources without explicit deletion signals, removal is handled through
mark/sweep reconciliation after authoritative completion, subject to the
guards in this specification.

#### Scenario: Explicit deletion via change feed

- **GIVEN** a source change feed reports record X as deleted
- **WHEN** the provider processes the change feed
- **THEN** the provider submits a delta mutation with X in the `removed` set
- **AND** the deletion is logged with X's entity reference and the deletion signal

#### Scenario: Tombstone is not resurrected

- **GIVEN** the provider previously processed a tombstone for entity X
- **WHEN** a subsequent scan encounters X's tombstone record again
- **THEN** the provider does not re-create entity X
- **AND** the tombstone identity prevents resurrection

### Requirement: Event-race deletion resolution

When the provider receives concurrent or overlapping deletion signals from
different sources (e.g., a change-feed deletion and a mark/sweep removal
candidate for the same entity), the provider SHALL apply last-writer-wins
semantics using the catalog's existing mutation idempotency. Duplicate deletion
of an already-removed entity is a no-op, not an error.

When a deletion signal arrives for an entity that was re-created by a newer
scan (the entity exists in the current marked set), the deletion signal is
stale and SHALL be discarded.

#### Scenario: Duplicate deletion is idempotent

- **GIVEN** entity X was removed by a change-feed delta
- **WHEN** the subsequent mark/sweep also identifies X as a removal candidate
- **THEN** the duplicate removal attempt is a no-op
- **AND** no error is raised

#### Scenario: Stale deletion signal for re-created entity

- **GIVEN** entity X was deleted in scan N
- **AND** the source re-created X's record before scan N+1
- **WHEN** a delayed deletion event from scan N arrives during scan N+1
- **THEN** the stale deletion is discarded
- **AND** entity X remains in the catalog with its current data
