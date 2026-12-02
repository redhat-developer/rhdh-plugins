## ADDED Requirements

### Requirement: Conformance checklist for providers

The SDK SHALL define a conformance checklist that every entity provider MUST satisfy. The checklist SHALL cover: annotation completeness, version annotation correctness, source-identity emission, synchronization-boundary compliance, and per-entity error isolation. Each item SHALL be independently testable.

#### Scenario: Annotation completeness

- **GIVEN** a provider emits entities
- **WHEN** each entity is inspected
- **THEN** every entity with any `rhdh.io/ai-asset-*` annotation has all three required annotations: `rhdh.io/ai-asset-category`, `rhdh.io/ai-asset-version`, `rhdh.io/ai-asset-source`

#### Scenario: Version annotation correctness

- **GIVEN** a provider emits entities with version information
- **WHEN** each entity's version annotations are inspected
- **THEN** `rhdh.io/ai-asset-version` contains a normalized semver-compatible string
- **AND** `rhdh.io/ai-asset-version-scheme` is present and contains a valid scheme value
- **AND** `rhdh.io/ai-asset-version-original` is present when normalization transformed the original value

#### Scenario: Source-identity emission

- **GIVEN** a provider manages entities from one or more configured sources
- **WHEN** the provider completes a sync cycle
- **THEN** it has emitted one Location entity per configured logical source
- **AND** each Location carries `rhdh.io/ai-source-ref` as a non-empty string
- **AND** Location entities are emitted even for sources that currently contain zero AI asset entities

#### Scenario: Synchronization-boundary compliance

- **GIVEN** a provider implements the `AIAssetEntityProvider` interface
- **WHEN** it performs synchronization
- **THEN** it uses `DeltaSyncManager` for delta mutations and `completeScan` for full reconciliation
- **AND** it does not call `connection.applyMutation` directly
- **AND** it does not implement its own scheduling (uses `SchedulerService`)

#### Scenario: Per-entity error isolation

- **GIVEN** a provider processes N entities from an external source
- **WHEN** entity M (where M < N) fails to construct or validate
- **THEN** entities 1 through M-1 and M+1 through N are still emitted
- **AND** the error for entity M is logged with identifying information

### Requirement: Provider interface contract

The `AIAssetEntityProvider` interface SHALL remain kind-agnostic. Providers emit generic `Entity` objects; kind, type, and annotations carry classification.

The interface SHALL require `getProviderName`, `getProviderId`, `connect`, and
`refresh`. The optional `delta` method is retained for backward compatibility.
`entities()` is deprecated in favor of `refresh()`, which delegates mutations
to `DeltaSyncManager`.

#### Scenario: Provider implements required methods

- **GIVEN** a class implements `AIAssetEntityProvider`
- **WHEN** it is type-checked
- **THEN** it must implement `getProviderName`, `getProviderId`, `connect`, and `refresh`

#### Scenario: Provider omits optional delta method

- **GIVEN** a class implements `AIAssetEntityProvider` without `delta`
- **WHEN** it is type-checked
- **THEN** it compiles without error

### Requirement: Migration readiness assessment

The SDK documentation SHALL include a migration-readiness table per provider using three statuses: **Conformant**, **Adaptable**, and **Pending**.

Architect and maintainer approvals remain pending unless specific evidence
closes them. This assessment does not constitute sign-off.

#### Scenario: OGX provider readiness

- **GIVEN** the existing `ogx-entity-provider` package
- **WHEN** its migration readiness is assessed against the conformance checklist
- **THEN** annotation completeness is marked Conformant (already emits all three)
- **AND** version annotation correctness is marked Adaptable (needs scheme and original annotations added)
- **AND** source-identity emission is marked Adaptable (needs Location entity emission added)
- **AND** synchronization-boundary compliance is marked Adaptable (uses full mutation directly, needs DeltaSyncManager adoption)

### Requirement: Upstream schema coordination

The SDK contracts SHALL accommodate upstream schema evolution (RHIDP-16557) without breaking existing providers.

Upstream coordination is tracked but not gated. Fields with defaults are
absorbed as minor bumps; required fields without defaults are major with
migration guidance.

#### Scenario: Upstream adds optional field to AiResource

- **GIVEN** upstream adds an optional `spec.capabilities` field to the `AiResource` schema
- **WHEN** existing providers emit `AiResource` entities without the field
- **THEN** SDK validation continues to pass
- **AND** the SDK package version receives a minor bump

#### Scenario: Upstream adds required field to AiResource

- **GIVEN** upstream adds a required `spec.runtime` field to the `AiResource` schema
- **WHEN** existing providers emit `AiResource` entities without the field
- **THEN** SDK validation reports a warning (not an error) for a grace period
- **AND** migration guidance is published documenting the required field and default value strategy
