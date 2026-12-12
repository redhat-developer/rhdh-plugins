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

Add `AIAssetVersionScheme`, `AIAssetVersionDateFormat`,
`AIAssetVersionDigestAlgorithm`, `VersionSourceOptions`, `AIAssetVersionInput`,
`AIAssetMetadataValidationOptions`, `classifyVersionScheme`,
`buildVersionAnnotations`, `compareVersions`, `validateAIAssetMetadata`, `validateSourceLocation`,
`AIAssetIncrementalEntityProvider`, `EntityIteratorResult`, and
`SourceChangeStateStore`, `SourceChangeStateKey` and `SourceChangeState`.
Export `AI_ASSET_VERSION_SCHEME_ANNOTATION`,
`AI_ASSET_VERSION_ORIGINAL_ANNOTATION` and `AI_SOURCE_REF_ANNOTATION` for the
target metadata/source contracts. Re-export the existing `AI_ASSET_SPEC_TYPES` from
ai-catalog-common; do not invent a second taxonomy or a nonexistent common
AIAssetCategory export. Internal schemas, regex constants and diagnostic
utilities remain unexported. No completeScan, refresh, PacingPolicy or ScanSignal
export is required by this contract.

The December 11 additive source-navigation surface also exports
`AIAssetSourceRelationsProcessor` and re-exports `RELATION_SOURCED_FROM` and
`RELATION_SOURCE_OF` from `ai-catalog-common`. Importing these values does not
register the processor; the adopting host registers it once explicitly.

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

Compatibility assessment records required implementer methods as major changes
with an explicit migration. Changed normalizer outputs require before/after
fixtures in that major-release migration. Proposed returned-union expansions
require exhaustive-consumer compile fixtures and an assessment of any resulting
incompatibility; the string-union representation is not evidence of a minor change.
These are release/review rules, separate from the executable fixture below.

RHIDP-19956 implements task 3.4's contextual/redacted diagnostics on legacy
and target validators. This diagnostic-text revision supersedes the older
entity-model message examples; it preserves accepted/rejected inputs, thrown
`Error` type and public signatures. The current minor release includes that
documented diagnostic revision; the major-release rule still applies to
normalization outputs, validation acceptance and implementer contracts. Exact
message text is not a structured error API. In-repository callers do not match
the previous strings; uninspected downstream consumers are not certified.

#### Scenario: Independent helper preserves legacy callers

- **WHEN** a new helper export is added without altering existing signatures or behavior
- **THEN** legacy compile and behavior fixtures continue to pass
