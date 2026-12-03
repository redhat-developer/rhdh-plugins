# SDK Public API

## ADDED Requirements

### Requirement: SDK package and dependency direction

The SDK SHALL remain a node-library entry point for provider authors without
depending on `boost-backend`, `boost-node` or provider implementation packages.
The active shared taxonomy package is `ai-catalog-common`, not `boost-common`.
Native type re-exports may reference the compatible upstream incremental module;
SemVer parsing may use a declared library dependency. Such dependencies must be
qualified per target workspace and must not install/start a backend feature as
an SDK import side effect.

#### Scenario: Dependency graph has no provider/backend cycle

- **WHEN** the SDK dependency graph is inspected
- **THEN** it has no edge to a provider implementation, boost-backend or boost-node

#### Scenario: Importing SDK values does not start ingestion

- **WHEN** a consumer imports annotation constants and SDK types
- **THEN** no backend module is registered and no scheduler/database work begins

### Requirement: Public export inventory

The SDK SHALL preserve the v2.0.1 public entry-point exports, including
`AI_ASSET_CATEGORIES`, `AIAssetCategory`, `AIAssetEntityProvider`, `DeltaResult`,
`DeltaSyncManager`, `InMemoryCursorStore`, `CursorState`, `CursorStore`,
`ApplyDeltaOptions`, `DeltaSyncManagerOptions`, `validateAIAssetEntity`,
`AIAssetValidator`, `normalizeAIAssetVersion`, `AI_ASSET_CATEGORY_ANNOTATION`,
`AI_ASSET_VERSION_ANNOTATION` and `AI_ASSET_SOURCE_ANNOTATION`.

Add `AIAssetVersionScheme`, `VersionSourceOptions`, `AIAssetVersionInput`,
`AIAssetMetadataValidationOptions`, `classifyVersionScheme`,
`buildVersionAnnotations`, `compareVersions`, `validateAIAssetMetadata`, `validateSourceLocation`,
`AIAssetIncrementalEntityProvider`, `EntityIteratorResult`, and
`SourceChangeStateStore`. Re-export the existing `AI_ASSET_SPEC_TYPES` from
ai-catalog-common; do not invent a second taxonomy or a nonexistent common
AIAssetCategory export. Internal schemas, regex constants and diagnostic
utilities remain unexported. No completeScan, refresh, PacingPolicy or ScanSignal
export is required by this contract.

`validateAIAssetMetadata` is a separate opt-in target metadata API. Existing
`validateAIAssetEntity` and `AIAssetValidator` asset validation defaults remain
compatible. `AIAssetVersionInput` carries each comparison operand's raw value,
scheme and source options; comparison has no shared source-context parameter.

#### Scenario: Legacy consumer imports remain valid

- **GIVEN** a compile fixture importing the v2.0.1 entry-point symbols
- **WHEN** compiled against the additive compatibility surface
- **THEN** all existing imports and signatures still compile

#### Scenario: Target validation has an explicit public entry point

- **GIVEN** a consumer importing validateAIAssetMetadata and AIAssetMetadataValidationOptions
- **WHEN** it supplies an Entity and options containing a warn callback
- **THEN** the call compiles with return type void
- **AND** a compile fixture omitting the required warn callback is rejected

#### Scenario: Comparison operands retain independent context

- **GIVEN** two AIAssetVersionInput values with different supported date formats
- **WHEN** a consumer calls compareVersions with those two operands
- **THEN** the call compiles without a shared date-format argument

#### Scenario: Native adapter type uses the platform contract

- **GIVEN** a class implementing getProviderName, next(context, cursor?) and around(burst)
- **WHEN** it is type-checked as AIAssetIncrementalEntityProvider
- **THEN** it satisfies the native type without a required refresh or legacy entities method

#### Scenario: Internal helpers stay private

- **WHEN** a consumer tries to import AIAssetCategorySchema or internal regex/diagnostic helpers from the public entry point
- **THEN** the import fails type checking

### Requirement: Semver policy for SDK package

The SDK SHALL distinguish additive exports from behavioral/type changes.
Removing/renaming public exports, adding required implementer methods,
narrowing accepted types, or changing existing normalization/validation behavior
requires a major release with migration evidence. New independent helpers may
be minor only if consumer fixtures prove existing behavior/signatures remain
compatible. Representation as a string union does not guarantee that expanding
returned values preserves exhaustive consumer compilation.

The target normalizer changes in sdk-version-integration require a future
major release; no package version is changed by this planning PR. Legacy provider
and store methods remain unchanged rather than acquiring required refresh/clear
methods. Documentation and verified behavior-preserving fixes may be patch.

#### Scenario: Required method is classified as breaking

- **WHEN** a proposed API change requires existing provider or store implementers to add a method
- **THEN** the compatibility assessment records a major change and an explicit migration

#### Scenario: Independent helper preserves legacy callers

- **WHEN** a new helper export is added without altering existing signatures or behavior
- **THEN** legacy compile and behavior fixtures continue to pass before a minor release is selected

#### Scenario: Normalizer output changes are not called additive

- **WHEN** the existing normalizer adopts changed short-hash or opaque-version output rules
- **THEN** the change is recorded in the major-release migration with before/after fixtures

#### Scenario: Exhaustive union consumers are assessed

- **GIVEN** an exhaustive consumer using the known version-scheme union
- **WHEN** a proposed release adds a returned scheme value
- **THEN** its compile fixture is checked and any incompatibility is recorded rather than automatically declared minor
