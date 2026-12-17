# Record Error Isolation

Consumes the [SDK validation contract](../../../ai-catalog-provider-sdk-contracts/specs/sdk-validation-contracts/spec.md).
The minimum is contextual rejection and valid-peer progress. It does not add a
last-good entity store or override Backstage's processing/reconciliation model.

## ADDED Requirements

### Requirement: Per-record error isolation

The provider SHALL catch mapping/validation failures for individual records,
log safe diagnostic context, skip the rejected representation, and continue
valid peers and remaining pages. Emitted entries have valid Backstage entity
envelopes so that one malformed envelope does not reject the whole mutation.
A collection transport/parsing failure is handled separately as an incomplete
attempt, not as an individually skipped record.

#### Scenario: Malformed peer does not stop valid entities

- **GIVEN** a page contains valid records A and C and malformed record B
- **WHEN** the adapter maps and validates each record
- **THEN** B is individually diagnosed and skipped
- **AND** A and C are emitted
- **AND** enumeration continues to remaining pages

#### Scenario: Unusable identity requires no retention lookup

- **GIVEN** a record has insufficient identity information to emit a valid entity
- **WHEN** the adapter rejects that record
- **THEN** it logs the available safe source context and continues valid peers
- **AND** it does not query an SDK last-good store to reconstruct the record

### Requirement: Normal catalog processing and reconciliation outcomes

The SDK SHALL leave prior-entity retention to normal Backstage behavior.
Catalog processing errors after envelope admission can preserve the previously
processed entity. By contrast, an adapter-omitted entity is not marked by native
incremental ingestion; after a completed scan, normal reconciliation can remove
its previous entry. Ordinary full replacements likewise exclude skipped entries.
An ordinary delta that neither updates nor removes a reference leaves it alone.

These outcomes are accepted for individual malformed records. Rejection alone
MUST NOT force provider-wide incompleteness, freeze removals for the whole scope,
or require an SDK retention store. This is distinct from a failed/incomplete
collection read, which cannot authorize sweeping.

#### Scenario: Skipped prior entry follows completed-scan reconciliation

- **GIVEN** entity X was tracked in a previous native scan
- **AND** its current record is individually rejected and omitted
- **WHEN** the current scan otherwise completes and no configured platform guard blocks removal
- **THEN** normal native reconciliation may remove X's previous entry
- **AND** valid peer entities remain ingested

#### Scenario: Catalog processing failure uses platform retention

- **GIVEN** an emitted entity with a valid envelope has a previously processed catalog representation
- **WHEN** subsequent catalog processing of that admitted entity fails
- **THEN** Backstage records the processing failure
- **AND** its normal processing path retains the prior processed representation

#### Scenario: Ordinary delta omission is not an explicit deletion

- **GIVEN** X already exists in an ordinary delta provider's scope
- **WHEN** the provider submits a delta containing neither an upsert nor a removal for X
- **THEN** that delta leaves X unchanged

### Requirement: Diagnostic context for record errors

Record failures SHALL use the existing Backstage logger with provider identity,
source context, a safe failure description, and entity reference/kind/type when
known. Missing identity is reported without inventing one. Secrets, credentials,
raw tokens, and unfiltered source payloads MUST NOT appear in diagnostics.

#### Scenario: Known identity appears in a safe diagnostic

- **WHEN** a known-identity record fails validation
- **THEN** its diagnostic identifies the provider, source, affected entity, and failure
- **AND** credentials and tokens are absent

#### Scenario: Unknown identity still has source context

- **WHEN** a record cannot produce a stable entity reference
- **THEN** its diagnostic contains provider and available non-secret source context
- **AND** no entity reference is fabricated

## Withdrawn drafting history

The struck-through items below are canceled history, excluded from active
requirements, implementation tasks, and later canonical-spec promotion.

### ~~Requirement: Skipped records never imply absence~~ REMOVED FROM SHARED MINIMUM

~~The SDK must preserve every skipped record's prior entity in native marks or
a full replacement.~~ Removed by the confirmed scope: normal Backstage behavior
applies, including possible removal of an adapter-omitted entry.

### ~~Requirement: Known versus unknown record identity retention~~ REMOVED FROM SHARED MINIMUM

~~Unknown identity or unavailable prior payload must block completion and all
absence-based removal for the affected ownership scope.~~ Safe diagnostics and
valid-peer progress remain required; a generic last-good store does not.
