# SDK Adapter Conformance

## ADDED Requirements

### Requirement: Shared and per-kind conformance

Adopting providers MUST satisfy the shared annotation, source/version and
native synchronization contracts. Kind/type mappings and structural schemas
remain explicit: AiResource agent/skill/rule, AiModelServerAPI ai-model-server,
and API mcp-server. AI category annotation values are not interchangeable with
these spec.type values. SDK annotation validation supplements applicable
upstream catalog schemas; it does not replace them or invent RHIDP-16557 fields.
Adopters explicitly call `validateAIAssetMetadata` for assets, passing the same
`sourceOptions` used by the builder and a required `warn` callback bound to
their existing Backstage logger. They call `validateSourceLocation` for passive
source records. Legacy `validateAIAssetEntity` and default processor asset
checks remain available; passing them alone does not prove target conformance.

#### Scenario: Shared metadata is independent of kind

- **GIVEN** valid AiResource, AiModelServerAPI and API fixtures carrying the accepted target metadata
- **WHEN** validateAIAssetMetadata is applied with each source's context and a warn callback
- **THEN** each passes the common metadata rules

#### Scenario: Upstream structural validation remains active

- **GIVEN** an entity with valid AI annotations but an invalid required field under its installed kind schema
- **WHEN** the catalog processes it
- **THEN** structural validation reports that field error

### Requirement: Metadata and passive source conformance

Adopting providers MUST emit the three required annotations and accepted
version-detail annotations on AI assets. Each ai-asset-source is a canonical
full Location reference. Each configured logical source has a passive Location
whose ai-source-ref equals its own full entity reference and the correlated
asset source value. Passive Locations remain outside AI asset version rules
and are retained while configured, including empty-source observations.
Builder inputs are the actual source token or absence, not a pre-filled
normalized fallback. Providers retain the declared source context for their
explicit target validation without adding date-format annotations or using
synchronous catalog lookups to reconstruct that context.

#### Scenario: Asset resolves its configured source record

- **WHEN** an adopting provider emits an asset and its configured passive source Location
- **THEN** the asset's ai-asset-source equals the Location's full entity reference and ai-source-ref

#### Scenario: Original version is conditional

- **WHEN** the version builder processes a meaningful token changed by normalization
- **THEN** the original annotation contains the cleaned source token and scheme describes that original

### Requirement: Native synchronization conformance

Native adopters MUST implement the upstream incremental provider contract and
register through its extension point with the module installed. They MUST NOT
run a second scheduler/mutation writer, require DeltaSyncManager usage, or
collect all source pages for a full-mutation completeScan wrapper. The platform
owns native cursors, marks, pacing, mutations and sweep. Legacy paths remain
distinct and require the accepted justification before being used as native
adoption exceptions.

#### Scenario: Native adapter delegates page submission

- **WHEN** the registered native adapter returns its next page
- **THEN** the platform module submits the page mutation
- **AND** the adapter performs no duplicate direct mutation for that scan

#### Scenario: Shared provider completion includes every owned source

- **GIVEN** a provider aggregates multiple logical sources
- **WHEN** it reports native completion
- **THEN** the completed marked set covers its entire registered ownership scope, including all configured source Locations

### Requirement: Provider interface compatibility

The SDK SHALL retain the existing AIAssetEntityProvider connect(),
AsyncGenerator entities(), getProviderName(), getProviderId() and optional delta()
signatures. Native AIAssetIncrementalEntityProvider is a separate type-only
platform alias, not a required refresh() extension of that legacy interface.
The new target metadata validator does not replace the legacy asset validator
or tighten its defaults for existing providers in the same catalog.

#### Scenario: Legacy implementation still compiles

- **GIVEN** a legacy provider implements the existing required methods and omits delta
- **WHEN** it is compiled against the additive SDK surface
- **THEN** it compiles without adding refresh or changing entities' return type

### Requirement: Per-entity isolation and authoritative completion

Provider emission/validation MUST isolate an invalid entity from valid peers.
The catalog processor validates one entity per call, not an invented batch API.
Individually rejected records follow normal Backstage outcomes: omission from
a completed native/full scan can remove a prior entry, while admitted-entity
processing errors may retain prior processed output. No SDK last-good store or
provider-wide completion veto is required. Failed/incomplete collection reads
remain distinct and cannot authorize sweeping under RHIDP-18848.

#### Scenario: Validation failure does not prevent valid peers

- **GIVEN** a provider validation loop with nine valid fixtures and one invalid fixture
- **WHEN** it processes all fixtures
- **THEN** all nine valid results are available and the invalid entity is individually diagnosed

### Requirement: Migration-readiness evidence

The change-local design MUST distinguish current baseline conformance from
target adoption gaps and pending approvals. These assessments are not canonical
provider requirements or runtime qualification. Concrete implementation,
ownership migration and rollback profiles remain RHIDP-18849/RHIDP-18850;
upstream coordination remains RHIDP-16557. No schema/grace-period behavior or
architect approval is invented to close a pending decision.

#### Scenario: Readiness does not alter emitted entities

- **GIVEN** the current OGX provider binary and configuration
- **WHEN** its readiness documentation changes
- **THEN** its emitted catalog entities and provider identity are unchanged

### Requirement: Source relation conformance

The SDK SHALL export `AIAssetSourceRelationsProcessor` and the shared
`sourcedFrom` / `sourceOf` constants. Adopting hosts SHALL register it once. It
SHALL emit both source relations from an AI asset with a canonical source
Location reference, without tightening legacy validation or changing the entity.

#### Scenario: Stored source relations follow the asset

- **WHEN** catalog processing accepts an annotated AI asset and its source Location
- **THEN** the asset has `sourcedFrom` to the Location and the Location has `sourceOf` to the asset
- **AND** a later source change replaces both directions
- **AND** asset deletion removes its reverse relation while retaining the configured source

#### Scenario: Legacy and source records are not reinterpreted

- **WHEN** the processor receives a legacy source label, an ordinary entity or a Location
- **THEN** it emits no source relations and returns the entity unchanged
