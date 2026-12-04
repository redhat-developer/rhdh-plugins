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

The provider SHALL block removals and log a warning when candidate removals
exceed the configured threshold relative to the previously committed asset
count. This guard prevents accidental mass deletion caused by
source misconfiguration, temporary API changes, or provider bugs.

The percentage threshold is configurable per provider. Independently, the
minimum-safety default SHALL block removal of all assets (100%) from any still
configured source whose previous committed asset count is greater than zero.
There is no additional minimum count. Passive Locations are excluded from both
asset counts. Candidate removals are determined by entity identity, not just
the difference in collection sizes; new additions must not hide removals.

Configurability is part of this safety contract. Concrete percentage values
and the configuration surface are selected in RHIDP-18849/RHIDP-18850 adoption
profiles; the 50% scenarios below illustrate configured behavior, not a chosen
deployment default. Percentage configuration MUST NOT bypass the independent
default protection for an unexpectedly empty still-configured source.

The native incremental module v0.9.1 exposes
`rejectRemovalsAbovePercentage` and `rejectEmptySourceCollections`. These are
defense-in-depth, not proof of this per-source policy: the implementation uses
the current provider-wide mark count (including Locations) as its denominator
and empty-collection check. A threshold of 100 permits a computed 100% removal.
Adoption SHALL use available native guards and demonstrate that the per-source,
asset-only policy is enforced through a supported platform path or upstream
extension. Until that gap is closed, absence-based removals MUST remain blocked
for the affected ownership scope. No competing SDK reconciliation engine or
direct edits to native mark tables are authorized here.

Ordinary full-mutation providers SHALL evaluate candidate removals against the
complete previously committed set before submitting a replacement set; if
that baseline cannot be recovered, they withhold the reducing full mutation.

When the guard triggers, the provider SHALL:

1. Log a warning with the provider name, source Location reference, candidate
   removal count, and previous committed count.
2. Preserve all removal candidates (do not remove them).
3. Continue normal operation on the next scan cycle.

Blocked candidates remain part of the committed baseline on later scans until
an authorized removal succeeds. A repeated reduced result does not reset that
baseline or bypass the guard. Operator override to force removal through the guard is a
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
- **WHEN** the current authoritative scan returns zero assets
- **THEN** the removal of all 50 entities is blocked by the empty-source guard
- **AND** the source's passive Location remains in the marked set

#### Scenario: Location and another source cannot hide an empty asset set

- **GIVEN** configured source A has 50 previously committed assets and source B has 200
- **WHEN** A returns zero assets, B returns its 200 assets, and both Locations remain marked
- **THEN** the default guard blocks removal of A's 50 assets
- **AND** B's assets and the two Locations do not contribute to A's asset counts

#### Scenario: Blocked removals remain guarded on the next scan

- **GIVEN** removal of 60 out of 100 committed assets was blocked at a 50% threshold
- **WHEN** the next authoritative scan returns the same 40 assets
- **THEN** the baseline still includes the 60 retained assets
- **AND** their removal is blocked again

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

The provider SHALL submit eligible explicit deletion signals as `removed`
entries in a delta mutation. Signals include change-feed removals,
deleted-status fields, and explicit tombstones.
Explicit deletion signals do not require mark/sweep reconciliation. They MUST
identify an entity owned by this provider and logical source, pass applicable
removal guards, and satisfy event-ordering checks before submission. A deletion
from one source cannot remove an entity belonging to another source.

The provider SHALL log explicit deletions with the entity reference, source
Location reference, and the deletion signal type. Tombstone records MUST NOT
be re-ingested as active entities on subsequent scans; the provider tracks
tombstone identity to prevent resurrection.

Tombstone tracking applies only to sources whose accepted contract exposes
tombstones or equivalent deletion signals; a source without them does not
require a tombstone store. When tracking is required for replay safety, state
SHALL be durable and scoped to provider identity, source Location, and entity
identity. The adoption profile MUST define storage and bounded retention
covering the supported replay horizon before enabling that path. If an event
falls outside proven retention/ordering evidence, require authoritative
revalidation rather than treating forgotten state as proof of freshness.
Tracking prevents resurrection from stale observations; it does not prohibit
a proven newer re-creation under the event-ordering requirement below.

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

The provider SHALL establish freshness for overlapping deletion signals from
the same owning source (e.g., a change-feed deletion and a mark/sweep removal
candidate for the same entity) using
documented source ordering or authoritative revalidation. Catalog mutation
idempotency makes identical duplicate deletions no-ops; it does not order
events or establish which observation is newer.

When a deletion signal arrives for an entity that was re-created by a newer
scan, a deletion proven older than the re-creation SHALL be discarded. Mere
presence in a marked set does not establish that ordering. If freshness cannot
be established, defer deletion and reconcile against authoritative source
state; do not guess an order from opaque tokens, digests, or arrival time.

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
