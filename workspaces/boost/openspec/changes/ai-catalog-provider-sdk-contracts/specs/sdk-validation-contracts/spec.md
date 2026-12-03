# SDK Validation Contracts

## ADDED Requirements

### Requirement: Shared annotation validation

The SDK SHALL apply the existing required annotation trio to every entity with
any rhdh.io/ai-asset-\* annotation. Common metadata rules do not replace the
catalog's kind-specific structural validation. Valid current category values
remain compatible; source-ref and version-detail adoption is tested against
the accepted RHIDP-18844/RHIDP-18845 target contracts with a major/migration
assessment when existing validator semantics change.

#### Scenario: Complete shared annotation set passes

- **WHEN** shared validation receives a valid required annotation trio
- **THEN** it succeeds independently of the AI entity kind

#### Scenario: Missing category remains an error

- **WHEN** shared validation receives version and source annotations without category
- **THEN** it identifies the missing category annotation

### Requirement: Version annotation validation

The SDK SHALL validate accepted scheme/original relationships. The annotation
builder emits scheme and preserves meaningful changed originals; blank/missing
versions omit original. Runtime readers warn on unrecognized external schemes
rather than silently rewriting them or asserting compile-time union membership.
Original without a scheme is invalid. An opaque meaningful token remains opaque
even when its normalized version uses the unknown fallback.

#### Scenario: Original requires scheme

- **WHEN** an entity carries an original annotation without a scheme
- **THEN** validation reports the missing scheme

#### Scenario: External unknown scheme is preserved with a warning

- **WHEN** a runtime reader receives scheme custom-v1
- **THEN** it warns without rejecting or rewriting that value solely for being unfamiliar

### Requirement: Passive Location validation separation

The SDK SHALL export `validateSourceLocation(entity: Entity): void`, with `Entity`
from `@backstage/catalog-model`. It returns normally for valid passive source
metadata and throws `Error` for invalid source metadata, following the existing
`validateAIAssetEntity` void/throw convention.

The SDK SHALL route passive source Locations with rhdh.io/ai-source-ref to
`validateSourceLocation`, separately from `validateAIAssetEntity`. The source ref
must equal the Location's canonical full entity reference; spec is an object
without active type/target/targets reader fields, as required by RHIDP-18844.
AI asset/version annotations MUST NOT be added merely to satisfy asset validation.
Ordinary Locations without the source marker retain standard catalog processing.
Target-host integration tests must establish passive Location acceptance and
normal Location behavior before conformance is claimed.

#### Scenario: Passive Location uses dedicated validation

- **WHEN** the SDK processor receives a passive Location with matching full source ref and spec {}
- **THEN** it invokes dedicated source validation instead of AI asset validation
- **AND** no category or asset-version annotation is required on that Location

#### Scenario: Mismatched Location source ref is rejected

- **WHEN** dedicated source validation receives a source ref unequal to that Location's full entity reference
- **THEN** it throws an Error reporting the mismatch

#### Scenario: Active reader fields are not passive source metadata

- **WHEN** a source-marker Location includes spec.target, spec.targets or spec.type
- **THEN** dedicated passive-source validation throws an Error reporting the invalid field

#### Scenario: Ordinary Location is not intercepted as an AI source

- **WHEN** the processor receives a Location without ai-source-ref
- **THEN** it leaves source-marker validation unused and standard Location processing applies

### Requirement: Entity-scoped validation and diagnostics

The SDK SHALL report validation errors for the entity being processed, including
entityRef/kind/type where available. AIAssetValidator's CatalogProcessor
contract handles one entity at a time. A provider's validation loop must allow
independent valid entities to be processed after one failure; no batch processor
signature or automatic safe-deletion conclusion is implied.

#### Scenario: Processor errors stay entity-scoped

- **GIVEN** separate processor calls for one invalid entity and nine valid entities
- **WHEN** validation runs for each entity
- **THEN** the invalid call reports its identifying error and the nine valid calls succeed

#### Scenario: Kind validation remains with applicable processors

- **WHEN** shared AI metadata validation succeeds for an AI entity
- **THEN** the catalog's applicable kind-specific schema validation still runs
