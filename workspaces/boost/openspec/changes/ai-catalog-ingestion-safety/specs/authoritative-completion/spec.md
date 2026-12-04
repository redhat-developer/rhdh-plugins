# Authoritative Completion

Provider-wide completion evidence, empty-source handling, and the conditions
under which sweep/removal becomes eligible. Consumes the
[lifecycle contract](../../../ai-catalog-incremental-ingestion/design.md) and
[SDK ownership scope](../../../ai-catalog-provider-sdk-contracts/specs/sdk-delta-sync-contracts/spec.md).

Completing enumeration is a necessary but not sufficient condition for deletion
eligibility. This specification defines what additional evidence a provider must
establish before the platform's sweep results are acted upon. Source Locations
are part of the marked set but do not independently establish authoritative
asset enumeration or authorize asset removals.

## ADDED Requirements

### Requirement: Provider-wide authoritative completion

A provider SHALL signal scan completion only after every configured logical
source in its registered ownership scope has been authoritatively enumerated.
Authoritative enumeration of a source means:

1. The source API was reachable and returned a response with successful status.
2. Every page of the source's response was received without transport or
   parsing error.
3. That source's configured passive Location is present in the scan's marked
   entity set.
4. The provider has applied accepted record-mapping for every returned record,
   with individual invalid records handled per the
   [record-error-isolation](../record-error-isolation/spec.md) contract.

A provider MUST NOT signal `done: true` for a shared ownership scope when any
source has not been authoritatively enumerated, or any configured source
Location is missing from the marked set. A source that returned a
transport error, timed out, or returned an HTTP error status has not been
authoritatively enumerated, regardless of how many other sources completed.

#### Scenario: All sources complete before provider signals done

- **GIVEN** a registered native provider owns configured sources A, B, and C
- **WHEN** A and B have been authoritatively enumerated but C returned an HTTP 503
- **THEN** the provider does not signal `done: true`
- **AND** entities from C's previous committed set are preserved

#### Scenario: Successful multi-source completion

- **GIVEN** a registered native provider owns configured sources A and B
- **WHEN** both sources have been authoritatively enumerated with all pages received
- **AND** both configured source Locations (A and B) are in the marked set
- **THEN** the provider may signal `done: true`
- **AND** the platform may proceed with mark/sweep reconciliation

#### Scenario: Partial page failure prevents authoritative completion

- **GIVEN** a source returns paginated results
- **WHEN** pages 1 through 3 succeed but page 4 returns a transport error
- **THEN** the source has not been authoritatively enumerated
- **AND** the provider does not include this source in its completion signal

### Requirement: Empty-source distinction from failed source

The provider SHALL distinguish an authoritative empty result (HTTP 200 with
zero records) from a source that failed to respond. An
authoritatively empty source is a valid enumeration result. A failed source is
not. The provider MUST NOT treat failure to reach a source as evidence that the
source has zero assets.

Authoritative empty-result handling is subject to the
[removal-safety](../removal-safety/spec.md) empty-result guard. The source's
passive Location remains in the marked set regardless of asset count.

#### Scenario: Empty source is authoritatively enumerated

- **GIVEN** a configured source returns HTTP 200 with an empty record list
- **WHEN** the provider processes this response
- **THEN** the source is considered authoritatively enumerated with zero assets
- **AND** its passive Location remains in the marked set

#### Scenario: Failed source is not authoritatively enumerated

- **GIVEN** a configured source returns HTTP 503 or a connection timeout
- **WHEN** the provider processes this failure
- **THEN** the source is not considered authoritatively enumerated
- **AND** its previously ingested entities are preserved

#### Scenario: Timeout is not an empty result

- **GIVEN** a source request times out before returning any response
- **WHEN** the provider evaluates the source's enumeration status
- **THEN** the provider treats this as a failure, not an empty result
- **AND** no removal of previously ingested assets from this source is authorized

### Requirement: Completion evidence before sweep eligibility

The platform's mark/sweep reconciliation SHALL only run after the provider
signals `done: true` based on authoritative completion. The sweep result
identifies removal candidates; actual removal eligibility additionally
requires the [removal-safety](../removal-safety/spec.md) guards to pass.

A provider MUST NOT submit a `type: 'full'` mutation with an empty or reduced
entity set when the reduction is caused by source failure rather than
authoritative enumeration. The
[crash-recovery-boundaries](../crash-recovery-boundaries/spec.md) contract
defines what happens when a crash interrupts the completion/sweep sequence.

#### Scenario: Sweep runs only after authoritative completion

- **GIVEN** a native provider has signaled `done: true` after authoritative completion
- **WHEN** the platform computes removal candidates from the mark/sweep set
- **THEN** the candidates are entities present in the previous committed set but absent from the current complete mark set
- **AND** the removal-safety guards are evaluated before entities are actually removed

#### Scenario: Full mutation with failed source is not authorized

- **GIVEN** a provider using `type: 'full'` mutations experienced a failure fetching source B
- **WHEN** the provider prepares its next full mutation
- **THEN** the mutation includes entities from the successful sources and the complete previously committed set from source B, or is withheld if that set cannot be recovered
- **AND** the mutation does not silently omit source B's entities
