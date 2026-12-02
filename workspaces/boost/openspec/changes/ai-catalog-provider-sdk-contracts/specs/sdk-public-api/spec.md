## ADDED Requirements

### Requirement: Single SDK package boundary

The `ai-catalog-entity-provider-sdk` package SHALL remain the single SDK entry point for entity-provider authors. It SHALL NOT depend on `boost-backend` or `boost-node`. It MAY depend on `boost-common` for taxonomy types (`AIAssetCategory`, `AI_ASSET_SPEC_TYPES`) but MUST re-export any type that provider authors need so they do not import `boost-common` directly.

#### Scenario: SDK does not depend on backend packages

- **GIVEN** the `ai-catalog-entity-provider-sdk` `package.json`
- **WHEN** its dependency tree is inspected
- **THEN** it has no dependency on `boost-backend` or `boost-node`
- **AND** it depends only on `@backstage/catalog-model`, `@backstage/plugin-catalog-node`, `boost-common`, and `zod`

#### Scenario: Provider authors import from SDK only

- **GIVEN** a connector module implementing an entity provider
- **WHEN** it needs SDK types, constants, or validation utilities
- **THEN** it imports from `@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk`
- **AND** it does not import from `boost-common` for SDK-covered types

### Requirement: Dependency direction

The SDK package SHALL be a leaf dependency. Provider modules and `boost-backend` MAY depend on the SDK. The SDK MUST NOT depend on any provider module or on `boost-backend`.

#### Scenario: Dependency direction enforcement

- **GIVEN** the monorepo package dependency graph
- **WHEN** dependency edges from `ai-catalog-entity-provider-sdk` are inspected
- **THEN** no edge points to any `*-entity-provider`, `boost-backend`, or `boost-backend-module-*` package

### Requirement: Public export inventory

The SDK SHALL export the following categories from its package entry point: annotation constants, taxonomy re-exports, provider interface types, delta-sync types and classes, validation functions and processor, and version-normalization functions and types. Internal helpers (Zod schemas, regex constants, diagnostic utilities) MUST NOT be exported.

#### Scenario: Annotation constants are exported

- **GIVEN** the SDK package entry point
- **WHEN** its exports are inspected
- **THEN** it exports `AI_ASSET_CATEGORY_ANNOTATION`, `AI_ASSET_VERSION_ANNOTATION`, `AI_ASSET_SOURCE_ANNOTATION`

#### Scenario: Provider interface types are exported

- **GIVEN** the SDK package entry point
- **WHEN** its exports are inspected
- **THEN** it exports `AIAssetEntityProvider`, `DeltaResult`, `ApplyDeltaOptions`

#### Scenario: Version types are exported

- **GIVEN** the SDK package entry point
- **WHEN** its exports are inspected
- **THEN** it exports `AIAssetVersionScheme`, `normalizeAIAssetVersion`, `classifyVersionScheme`

#### Scenario: Internal helpers are not exported

- **GIVEN** the SDK package entry point
- **WHEN** its exports are inspected
- **THEN** it does not export `AIAssetCategorySchema`, `SEMVER_RE`, `DATE_COMPACT_RE`, `DATE_DASH_RE`, `COMMIT_HASH_RE`, `escapeDiagnosticValue`, or `AI_ASSET_ANNOTATION_PREFIX`

### Requirement: Semver policy for SDK package

The SDK package SHALL follow semantic versioning. A new export or optional interface member is a minor bump. Removing or renaming an export, narrowing a type, or changing validation semantics is a major bump. Bug fixes and documentation are patch bumps.

The SDK version-scheme type (`AIAssetVersionScheme`) SHALL use a string union rather than an enum to allow forward-compatible additions as minor bumps. Adding a new scheme value to the union is a minor change; removing one is major.

#### Scenario: Adding an optional method to the provider interface

- **GIVEN** `AIAssetEntityProvider` has N methods
- **WHEN** a new optional method is added
- **THEN** the SDK package version receives a minor bump

#### Scenario: Removing an exported constant

- **GIVEN** `AI_ASSET_CATEGORIES` is exported
- **WHEN** it is removed from the public entry point
- **THEN** the SDK package version receives a major bump

#### Scenario: Adding a new version scheme value

- **GIVEN** `AIAssetVersionScheme` is a string union with 7 values
- **WHEN** an eighth value is added
- **THEN** the SDK package version receives a minor bump
- **AND** existing consumers that do not reference the new value continue to compile
