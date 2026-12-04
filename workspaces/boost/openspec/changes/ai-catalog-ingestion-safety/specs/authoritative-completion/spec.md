# Authoritative Completion

Consumes the [lifecycle contract](../../../ai-catalog-incremental-ingestion/design.md)
and [SDK ownership boundary](../../../ai-catalog-provider-sdk-contracts/specs/sdk-delta-sync-contracts/spec.md).
Completion is an enumeration result, not proof that every emitted entity has
finished catalog processing successfully.

## ADDED Requirements

### Requirement: Provider-wide authoritative completion

A provider SHALL signal completion only after enumerating every configured
logical source and all required pages in its registered ownership scope.
Enumeration follows the documented source contract, including configuration
sources that have no remote API. Native results use `done: true`; adapters do
not maintain a parallel SDK scan or mark database.

Each returned record is either emitted with a valid catalog envelope or
individually rejected with a diagnostic. Such rejection does not itself make
the collection read incomplete. Configured passive source Locations are
included in every completed native scan, not necessarily on every page.

#### Scenario: One source cannot finish a shared provider scan

- **GIVEN** a native provider owns sources A and B
- **WHEN** A completes but B has an unread page or a collection fetch failure
- **THEN** the adapter does not return `done: true` for that scan
- **AND** B's unenumerated entities are not swept on the strength of A's completion

#### Scenario: Complete scan includes rejected records and source Locations

- **GIVEN** all required sources and pages have been read successfully
- **AND** one record is individually rejected while valid peers are emitted
- **WHEN** the adapter returns its final native result
- **THEN** it may return `done: true`
- **AND** every configured passive source Location has been included in the scan

### Requirement: Empty-source distinction from failed source

The provider SHALL distinguish a valid complete empty collection from a
failed or incomplete collection read. HTTP success alone is insufficient if
the response cannot be parsed as the expected collection. A valid short final
page is complete when the source's pagination contract says so.

#### Scenario: Valid empty collection completes enumeration

- **GIVEN** a configured source returns a valid complete collection with zero assets
- **WHEN** all other sources in the ownership scope are also complete
- **THEN** the provider may finish enumeration and normal reconciliation
- **AND** its configured passive Location remains represented

#### Scenario: Failed collection is not an empty collection

- **GIVEN** a source times out, returns an HTTP error, or returns an unreadable collection payload
- **WHEN** the attempt fails
- **THEN** the provider reports failure or incompleteness to Backstage
- **AND** it does not substitute an authoritative empty result

### Requirement: Completion evidence before sweep eligibility

The adapter MUST NOT authorize absence-based sweeping from a failed or partial
scan. Successful native pages may already have been submitted by Backstage;
that does not make the remaining scope complete. Ordinary full-mutation
providers withhold a replacement when their collection read is incomplete.
They are not required to construct a cached last-good replacement set.

Normal removal after a completed scan, including the effect of individually
skipped records, follows [removal safety](../removal-safety/spec.md) and
[record error isolation](../record-error-isolation/spec.md).

#### Scenario: Partial native scan preserves unenumerated entities

- **GIVEN** pages 1 and 2 were emitted but fetching page 3 fails
- **WHEN** the adapter reports the failure
- **THEN** it does not return a successful final completion result
- **AND** the incomplete observation does not authorize absence-based sweeping

#### Scenario: Full replacement is withheld after fetch failure

- **GIVEN** an ordinary provider previously ingested entities successfully
- **WHEN** its next full collection fetch fails
- **THEN** it submits no replacement derived from that failed fetch
- **AND** it does not replace the previous collection with an empty or partial set
