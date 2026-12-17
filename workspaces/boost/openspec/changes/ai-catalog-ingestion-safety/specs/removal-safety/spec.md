# Removal Safety

Consumes [authoritative completion](../authoritative-completion/spec.md) and
[metadata provenance](../../../ai-catalog-metadata-provenance/design.md).
The minimum supports correct deletions. It does not require an unconditional
empty-source veto or a new SDK reconciliation/history subsystem.

## ADDED Requirements

### Requirement: Sweep eligibility requires authoritative completion

The adapter SHALL allow normal ownership-scoped reconciliation after complete
enumeration, and MUST NOT authorize absence-based sweeping from a failed or
partial collection read. A valid complete empty collection can remove all
previous assets. Individual record rejections follow the normal catalog
outcomes in [record isolation](../record-error-isolation/spec.md); they do not
impose a separate SDK preservation guarantee or freeze the whole scan.

Existing Backstage empty-collection/percentage guards may be chosen as optional
adoption/deployment policy. Their actual scope and counting semantics must be
described truthfully, but the shared minimum does not add a per-source asset-only
guard, retained-baseline ledger, override mechanism, or generic guard config.

#### Scenario: Failed scan does not authorize sweeping

- **GIVEN** a source collection was not fully enumerated
- **WHEN** the attempt ends unsuccessfully
- **THEN** the adapter does not signal a complete authoritative scan
- **AND** the failed observation does not authorize absence-based removals

#### Scenario: All previous assets can be legitimately removed

- **GIVEN** a still-configured source previously had assets
- **WHEN** valid complete enumeration now returns none and the whole ownership scope is complete
- **AND** no selected optional platform policy blocks removal
- **THEN** Backstage may remove all previous assets from that completed scope
- **AND** no mandatory SDK 100%-removal veto prevents that reconciliation

### Requirement: Passive Location retention during removal

Configured source Locations SHALL remain represented in completed native scans,
even when all associated assets disappear. Their presence records configured
provenance; it does not make a failed collection read complete. Deconfiguration
and ownership migration follow the adoption profile and normal platform path,
not an assumed automatic Location-to-asset cascade.

#### Scenario: Configured Location survives empty asset reconciliation

- **GIVEN** a complete native scan contains a configured source's passive Location and no assets from that source
- **WHEN** normal reconciliation removes its prior assets
- **THEN** the Location remains in the catalog

#### Scenario: Deconfigured Location follows normal reconciliation

- **GIVEN** a source is explicitly removed from configuration
- **WHEN** the provider completes its remaining ownership scope without that source's Location
- **THEN** that previously owned Location is eligible for normal platform removal

### Requirement: Explicit deletion signals and ownership

Supported explicit deletions/tombstones SHALL map to catalog delta removals
through the accepted native or legacy integration. Only the provider's owned
entities are affected, using the existing catalog ownership boundary. Explicit
source deletions do not require an extra mark/sweep implementation.

A tombstone is not emitted as a new active entity. The shared minimum does not
require a durable tombstone history, acknowledgment queue, event-order ledger,
or custom replica protocol. A concrete source that needs additional protocol
handling must have it specified in its adoption profile; existing skills/OCI
safeguards remain unchanged. Opaque tokens, digests, arrival time, and catalog
idempotency are not generic proofs of source event order.

#### Scenario: Source deletion becomes an owned delta removal

- **GIVEN** a supported source reports deletion of owned entity X
- **WHEN** its adapter translates the deletion through the accepted integration
- **THEN** X is included in the owned catalog removal set
- **AND** no active entity is emitted from the tombstone itself

#### Scenario: Removal does not delete another provider's ownership

- **GIVEN** the catalog contains entries owned by providers A and B
- **WHEN** A submits removals through its scoped connection
- **THEN** those removals do not remove B's provider-owned entries

## Withdrawn drafting history

The struck-through items below are canceled history, excluded from active
requirements, implementation tasks, and later canonical-spec promotion.

### ~~Requirement: Mandatory large-removal guard~~ REMOVED FROM SHARED MINIMUM

~~The SDK must require configurable per-source percentage guards, always block
100% asset removal, and retain a baseline of blocked candidates across scans.~~
These extra protections are optional existing-platform adoption policy, not
requirements that every SDK consumer must implement.

### ~~Requirement: Shared event-race deletion resolution~~ REMOVED FROM SHARED MINIMUM

~~The SDK must persist tombstone history and implement generic stale-event or
last-writer-wins deletion resolution.~~ Concrete source protocol requirements
remain conditional; no generic shared history/reconciliation engine is added.
