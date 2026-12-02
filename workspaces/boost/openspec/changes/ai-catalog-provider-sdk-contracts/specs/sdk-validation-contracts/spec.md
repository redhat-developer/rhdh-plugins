## ADDED Requirements

### Requirement: Shared annotation validation

The SDK SHALL validate that every entity bearing any `rhdh.io/ai-asset-*` annotation has all three required annotations present and well-formed: `rhdh.io/ai-asset-category`, `rhdh.io/ai-asset-version`, and `rhdh.io/ai-asset-source`. Validation MUST be shared across all entity kinds and spec types.

#### Scenario: All three annotations present and valid

- **WHEN** `validateAIAssetEntity` is called with an entity carrying valid `rhdh.io/ai-asset-category`, `rhdh.io/ai-asset-version`, and `rhdh.io/ai-asset-source` annotations
- **THEN** validation succeeds without error

#### Scenario: Missing category annotation

- **WHEN** `validateAIAssetEntity` is called with an entity that has `rhdh.io/ai-asset-version` and `rhdh.io/ai-asset-source` but no `rhdh.io/ai-asset-category`
- **THEN** validation throws an error identifying the missing annotation

#### Scenario: Invalid category value

- **WHEN** `validateAIAssetEntity` is called with an entity whose `rhdh.io/ai-asset-category` is not in the accepted taxonomy
- **THEN** validation throws an error listing the accepted values

### Requirement: Version-scheme annotation validation

The SDK SHALL validate that when `rhdh.io/ai-asset-version-scheme` is present, its value is a recognized scheme from the `AIAssetVersionScheme` union. When `rhdh.io/ai-asset-version-original` is present, `rhdh.io/ai-asset-version-scheme` MUST also be present. The SDK MUST NOT reject unrecognized scheme values at runtime to preserve forward compatibility; it SHALL log a warning instead.

#### Scenario: Valid scheme and original annotations

- **WHEN** an entity has `rhdh.io/ai-asset-version-scheme` set to `semver` and `rhdh.io/ai-asset-version-original` set to `1.2.3`
- **THEN** validation succeeds

#### Scenario: Original without scheme

- **WHEN** an entity has `rhdh.io/ai-asset-version-original` but no `rhdh.io/ai-asset-version-scheme`
- **THEN** validation reports an error that scheme is required when original is present

#### Scenario: Unrecognized scheme value

- **WHEN** an entity has `rhdh.io/ai-asset-version-scheme` set to `custom-v1`
- **THEN** validation logs a warning but does not reject the entity

### Requirement: Location entity validation separation

The SDK SHALL route Location entity validation separately from AI asset entity validation. Location entities emitted as passive source markers (carrying `rhdh.io/ai-source-ref`) MUST NOT be passed through `validateAIAssetEntity`. The SDK SHALL provide a dedicated `validateSourceLocation` function for Location entities.

#### Scenario: Location entity skips AI asset validation

- **WHEN** `AIAssetValidator` processes a Location entity with `rhdh.io/ai-source-ref`
- **THEN** `validateAIAssetEntity` is not called on that entity
- **AND** `validateSourceLocation` is called instead

#### Scenario: Location entity without source ref

- **WHEN** `AIAssetValidator` processes a Location entity without `rhdh.io/ai-source-ref`
- **THEN** neither `validateAIAssetEntity` nor `validateSourceLocation` is called
- **AND** the entity is passed through to standard Backstage Location processing

#### Scenario: Validate source location format

- **WHEN** `validateSourceLocation` is called with a Location entity
- **THEN** it verifies the entity has `rhdh.io/ai-source-ref` as a non-empty string
- **AND** it verifies the Location `spec` is a valid object (may be empty)

### Requirement: Per-entity error isolation

The SDK validation functions SHALL isolate errors to individual entities. A validation failure on one entity in a batch MUST NOT prevent validation of remaining entities. The `AIAssetValidator` processor SHALL accumulate validation results per entity and report all failures after processing the full batch.

#### Scenario: One invalid entity in a batch

- **GIVEN** a provider emits 10 entities, one with an invalid category annotation
- **WHEN** `AIAssetValidator` processes the batch
- **THEN** 9 entities pass validation
- **AND** the invalid entity is reported with its `entityRef` and the specific validation error
- **AND** processing of the other 9 entities is not interrupted

#### Scenario: Provider-side pre-emission validation

- **GIVEN** a provider calls `validateAIAssetEntity` on each entity before emission
- **WHEN** one entity fails validation
- **THEN** the provider receives the error for that entity
- **AND** the provider can decide to skip or fix the entity without aborting the batch

### Requirement: Kind-agnostic validation with kind-aware diagnostics

Validation logic SHALL be shared across all entity kinds. Diagnostic messages SHALL include the entity's `kind` and `spec.type` to aid debugging, but validation rules MUST NOT branch on kind or type. Kind-specific validation requirements (if any arise from upstream schema evolution via RHIDP-16557) SHALL be added as separate optional validators, not embedded in the shared path.

#### Scenario: Diagnostic message includes kind

- **WHEN** `validateAIAssetEntity` reports an error for an `AiResource` entity with `spec.type: agent`
- **THEN** the error message includes `kind=AiResource` and `type=agent`

#### Scenario: Same rules apply to all kinds

- **GIVEN** an `AiResource` entity and an `AiModelServerAPI` entity with identical annotation sets
- **WHEN** both are validated by `validateAIAssetEntity`
- **THEN** both receive the same validation result
