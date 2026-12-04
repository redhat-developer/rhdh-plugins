# SDK Validation Contracts

## ADDED Requirements

### Requirement: Shared annotation validation

The SDK SHALL retain the current annotation/category checks in
`validateAIAssetEntity(entity)` and the existing asset-validation defaults of
`AIAssetValidator`. Existing consumers do not acquire stricter source-reference
or version-scheme requirements merely by importing an additive SDK release.
The processor's existing rhdh.io/ai-asset-\* selection and legacy asset checks
remain compatible. Dedicated passive source Location routing remains separate.
Common metadata rules do not replace the catalog's kind-specific structural
validation. Adopting providers explicitly select target metadata validation as
defined below. Any future change to existing validator behavior still requires
the established major-release/migration assessment.

#### Scenario: Complete shared annotation set passes

- **WHEN** shared validation receives a valid required annotation trio
- **THEN** it succeeds independently of the AI entity kind

#### Scenario: Missing category remains an error

- **WHEN** shared validation receives version and source annotations without category
- **THEN** it identifies the missing category annotation

#### Scenario: Legacy validation remains available in a mixed catalog

- **GIVEN** an entity with a valid current category, nonempty version, source `oci/quay-prod`, and no version-scheme annotation
- **WHEN** validateAIAssetEntity or the processor's legacy asset-validation path validates it
- **THEN** it continues to pass the existing asset checks

### Requirement: Explicit target metadata validation

The SDK SHALL export `AIAssetMetadataValidationOptions` and
`validateAIAssetMetadata(entity: Entity, options: AIAssetMetadataValidationOptions): void`,
with `Entity` from `@backstage/catalog-model`:

```ts
type AIAssetMetadataValidationOptions = {
  sourceOptions?: VersionSourceOptions;
  warn: (message: string) => void;
};
```

Adopting providers call this separate function before emitting AI assets. It
validates the required annotation trio, current compatible categories, canonical
full Location source reference, required version scheme, and accepted
version/original relationships. It reuses common internal rules without
changing legacy validation defaults or duplicating upstream kind schemas.
It returns normally for valid target metadata and throws `Error` for invalid
metadata or options. An omitted/non-function `warn` is invalid options.

The caller supplies the same `VersionSourceOptions` used by the annotation
builder. For known schemes, verify formation against those source options and
the selected target-normalization table, using the cleaned original when
present, otherwise the unchanged source version. Compare the builder's expected
version, scheme and conditional original with the supplied annotation values;
validation does not silently repair or rewrite them. Scheme `unknown` requires the
unknown fallback and no original; it is not reclassified from that fallback.
For scheme `date`, missing required `dateFormat` throws `Error` even if the
original/normalized strings could fit a guessed interpretation. No format
guessing, catalog/source-configuration lookup or additional annotation is
introduced. Source-reference validation checks canonical representation here;
provider conformance establishes emission/correlation of the source Location.

Recoverable warnings are delivered to the required `warn(message)` callback
with entity context. Providers bind it to their existing Backstage logger;
the new function does not construct a logger, write directly to the console or
silently discard warnings. Warning policy for unfamiliar schemes is specified
below; warnings do not waive other required metadata checks. The existing
normalizer's warning options/defaults remain unchanged by this new API.

#### Scenario: Target validation rejects a legacy-only source string

- **GIVEN** otherwise valid target metadata with source `oci/quay-prod`
- **WHEN** the adopter calls validateAIAssetMetadata with a warn callback
- **THEN** it throws an Error identifying the invalid source reference

#### Scenario: Target validation requires scheme metadata

- **GIVEN** an AI asset with a valid required trio and canonical source Location ref but no version-scheme annotation
- **WHEN** the adopter calls validateAIAssetMetadata with a warn callback
- **THEN** it throws an Error identifying the missing scheme

#### Scenario: Builder and validator share the declared date context

- **GIVEN** metadata built from `2026-01-02` with sourceOptions.dateFormat `YYYY-DD-MM`
- **WHEN** target validation receives those annotations with the same source options and a warn callback
- **THEN** it succeeds with normalized version `0.0.0-20260201`

#### Scenario: A different date interpretation is not silently accepted

- **GIVEN** date metadata with original `2026-01-02` and normalized version `0.0.0-20260201`
- **WHEN** target validation receives date format `YYYY-MM-DD` and a warn callback
- **THEN** it throws an Error reporting inconsistent version formation

#### Scenario: Strict date validation requires source context

- **GIVEN** otherwise valid date metadata with original `2026-01-02`
- **WHEN** target validation receives a warn callback but no date format
- **THEN** it throws an Error reporting the missing date context

#### Scenario: Target warning handler is required

- **WHEN** a runtime caller omits the required warn callback
- **THEN** target validation throws an Error identifying invalid options

### Requirement: Version annotation validation

The new target validator SHALL validate accepted scheme/original relationships.
These target rules do not silently tighten the legacy validation path. The
annotation builder emits scheme and preserves meaningful changed originals;
absent/blank source tokens produce the unknown fallback with no original.
Target assets still require a nonempty version annotation. Target validation
and target-aware runtime readers warn on unrecognized external schemes
rather than silently rewriting them or asserting compile-time union membership.
Original without a scheme is invalid. An opaque meaningful token remains opaque
even when its normalized version uses the unknown fallback.

#### Scenario: Original requires scheme

- **WHEN** an entity carries an original annotation without a scheme
- **THEN** target validation throws an Error reporting the missing scheme

#### Scenario: External unknown scheme is preserved with a warning

- **GIVEN** otherwise valid target metadata carrying scheme custom-v1
- **WHEN** target validation receives a recording warn callback
- **THEN** it calls warn with the entity reference and unfamiliar-scheme diagnostic
- **AND** it returns normally without rejecting or rewriting the unfamiliar scheme or version fields

An unfamiliar scheme is outside this SDK's known source-formation rules. Retain
it and warn without attempting to recompute its version formation; continue
enforcing the common required metadata and context-independent original rules.
This does not add the external value to the compile-time known-scheme union.

#### Scenario: A warning does not bypass required annotations

- **GIVEN** an entity with unfamiliar scheme custom-v1 and a missing category annotation
- **WHEN** target validation receives a warn callback
- **THEN** it throws an Error identifying the missing required annotation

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
Adopters use the explicit target validator and bind its warning callback to
their logger; the default catalog asset-validation path remains legacy-compatible.

#### Scenario: Processor errors stay entity-scoped

- **GIVEN** separate processor calls for one invalid entity and nine valid entities
- **WHEN** validation runs for each entity
- **THEN** the invalid call reports its identifying error and the nine valid calls succeed

#### Scenario: Kind validation remains with applicable processors

- **WHEN** shared AI metadata validation succeeds for an AI entity
- **THEN** the catalog's applicable kind-specific schema validation still runs
