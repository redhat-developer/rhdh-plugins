# Record Error Isolation

Per-record fault isolation, known/unknown identity handling, diagnostic
context, and skipped/unmappable record policy. Consumes the
[SDK validation contracts](../../../ai-catalog-provider-sdk-contracts/specs/sdk-validation-contracts/spec.md)
and the [metadata provenance contract](../../../ai-catalog-metadata-provenance/design.md).

A provider processes many records per scan. A single malformed or unmappable
record MUST NOT prevent valid peer records from being ingested, nor imply that
the malformed record's entity has been authoritatively removed from the source.

## ADDED Requirements

### Requirement: Per-record error isolation

The provider SHALL isolate record-processing errors so that a failure to map,
validate, or construct one entity does not prevent other valid entities in the
same scan from being processed and submitted. Each record is processed
independently. A thrown error or validation failure for record N does not skip,
abort, or invalidate records N+1 through M.

The provider MUST catch and log per-record errors with diagnostic context
before continuing to the next record. An uncaught record error that terminates
the scan loop violates this isolation requirement.

#### Scenario: Valid peers survive a malformed record

- **GIVEN** a source page contains records A (valid), B (malformed), and C (valid)
- **WHEN** the provider processes each record independently
- **THEN** record B's error is caught and logged with diagnostic context
- **AND** records A and C are successfully mapped and submitted to the catalog

#### Scenario: Record error does not abort the scan

- **GIVEN** a multi-page scan is in progress
- **WHEN** a record on page 2 fails validation
- **THEN** the provider continues processing remaining records on page 2
- **AND** the provider continues to page 3 and subsequent pages

#### Scenario: Multiple errors on a single page are independently isolated

- **GIVEN** a source page contains five records, two of which are malformed
- **WHEN** the provider processes each record
- **THEN** both malformed records produce independent error diagnostics
- **AND** the three valid records are submitted successfully

### Requirement: Skipped records never imply absence

Skipped records MUST NOT be treated as evidence that the
corresponding entity has been removed from the source. Skipping due to a
mapping error, validation failure, or unmappable source structure is a
processing failure, not a deletion signal.

For mark/sweep reconciliation, a skipped record's previously committed entity
MUST remain in the marked set if it was present in the previous committed
state. The provider MUST NOT allow a processing failure to create a false
removal candidate.

For `type: 'full'` mutations, the provider MUST include previously committed
entities for records that failed processing in the current scan, unless the
source authoritatively excluded them.

#### Scenario: Skipped record does not create a removal candidate

- **GIVEN** entity X was committed in the previous scan from a successfully processed record
- **AND** in the current scan, X's source record fails validation
- **WHEN** the provider evaluates the mark/sweep set
- **THEN** entity X remains marked (not a removal candidate)
- **AND** the error is logged with X's entity reference and the validation failure

#### Scenario: Unmappable record preserves prior entity in full mutation

- **GIVEN** a provider uses `type: 'full'` mutations
- **AND** the source returns record Y that the provider cannot map to an entity
- **WHEN** the provider prepares the full mutation entity set
- **THEN** the previously committed entity for record Y is included in the mutation
- **AND** the mapping failure is logged

### Requirement: Known versus unknown record identity

The provider SHALL distinguish records with known identity (the source record
maps to a deterministic entity reference via the accepted metadata contract)
from records with unknown identity (the mapping cannot produce a stable entity
reference).

A record with **known identity** that fails validation retains its previously
committed entity per the skipped-record policy above.

A record with **unknown identity** (the provider cannot determine which entity
it would create or update) MUST NOT be used to infer absence of any existing
entity. It is logged as a diagnostic event and skipped.

If the prior entity cannot be identified or recovered, valid peers SHALL still
be ingested, but the provider MUST withhold authoritative completion and any
absence-based removal for the affected ownership scope. A reducing full
mutation is withheld unless a complete safe replacement set is available.
Likewise, a known identity alone does not provide the prior entity payload:
retention must be demonstrated through the platform path, not an invented
mark-only API.

#### Scenario: Known-identity record failure retains prior entity

- **GIVEN** a source record maps to entity reference `airesource:default/agent-alpha`
- **AND** the record's metadata fails the target validation contract
- **WHEN** the provider processes this record
- **THEN** the previously committed `airesource:default/agent-alpha` is preserved
- **AND** the validation error includes the entity reference

#### Scenario: Unknown-identity record is logged and skipped

- **GIVEN** a source record lacks sufficient fields to produce a deterministic entity reference
- **WHEN** the provider attempts to map it
- **THEN** no entity is created or updated from this record
- **AND** no existing entity is removed based on this record's presence or absence
- **AND** absence-based removals remain blocked for the affected ownership scope
- **AND** the provider logs only allowlisted, non-secret identifying fields

### Requirement: Diagnostic context for record errors

Validation and mapping errors SHALL include sufficient diagnostic context for
operators to identify and investigate the source record. The required context
includes:

1. The provider name (`getProviderName()`).
2. The source Location entity reference, when available.
3. The entity reference of the affected entity, when identity is known.
4. The entity kind and `spec.type`, when available.
5. A human-readable description of the validation or mapping failure.

Diagnostic output uses the provider's existing Backstage logger. The provider
MUST NOT construct a separate logger, write directly to the console, or
silently discard diagnostic context. Secret values (credentials, tokens, API
keys) MUST NOT appear in diagnostic output.

#### Scenario: Error diagnostic includes entity context

- **WHEN** a record fails validation for entity `airesource:default/agent-beta`
- **THEN** the logged error includes the provider name, source Location ref, entity reference, and failure description
- **AND** no secret values appear in the diagnostic output

#### Scenario: Unknown-identity diagnostic includes available fields

- **WHEN** a record with unknown identity is skipped
- **THEN** the logged warning includes the provider name, source Location ref, and available allowlisted non-secret identifying fields
