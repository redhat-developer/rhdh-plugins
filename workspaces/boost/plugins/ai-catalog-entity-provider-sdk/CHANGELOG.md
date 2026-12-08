# @red-hat-developer-hub/backstage-plugin-boost-entity-provider-sdk

## 2.0.1

### Patch Changes

- b997608: Update the Boost workspace to Backstage 1.57.4.

## 2.0.0

### Major Changes

- 719a89f: Reconcile SDK exports and category vocabulary to the agreed 2.2 minimum baseline. Remove `skill-bundle` from the Zod schema, `AIAssetCategory` type union, `AI_ASSET_CATEGORIES`, validation diagnostics, tests, README, and API report. The active category vocabulary is now `agent`, `skill`, `rule`, `mcp-server`, `ai-model`, and `model-server`. Replace obsolete Kagenti provider examples with current OGX references. Update entity fixtures to use `kind: AiResource` with `spec.type: agent`. Clarify delta sync JSDoc: consuming providers own durable persistence and cursor clearing does not initiate a full refresh.

  Breaking change from SDK 1.x: `skill-bundle` is no longer an accepted category.
  Remove it from consumer `AIAssetCategory` values and provider annotation inputs
  before upgrading. Entities with that category now fail SDK validation.

## 1.2.1

## 1.2.0

### Minor Changes

- 8b22d1b: Restore AI Catalog SDK source files, tests, and specification documents from the RHDH 2.1 archive into their active package paths for RHDH 2.2 reconciliation. Add public provider interfaces, the `AIAssetValidator` processor, `DeltaSyncManager` and cursor-store contracts, `validateAIAssetEntity`, `AIAssetCategory`, and `AI_ASSET_CATEGORIES`. Keep the Zod category schema internal and preserve the validator's processor methods in generated declarations. Restored helpers remain unregistered pending reconciliation.

  Escape control characters in rejected category diagnostics without changing the
  input used for validation.

## 1.1.0

### Minor Changes

- aa44c81: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

## 1.0.1

## 1.0.0

### Major Changes

- b091517: Prune ai-catalog-entity-provider-sdk to the RHDH 2.1 public surface.

  Remove unused exports (AIAssetEntityProvider, AIAssetValidator, DeltaSyncManager,
  Neo4jSyncAdapter, SkillBundleMetadata, validateAIAssetEntity) and their
  dependencies (@backstage/catalog-model, @backstage/plugin-catalog-node, zod).
  The package now exports only annotation constants and normalizeAIAssetVersion.

## 0.8.0

### Minor Changes

- 110e2d1: Rename the first-release AI Catalog package family and update consumers to the new public package identities.

  Move standalone OGX configuration to `ai-catalog.entityProviders.ogx`; the old
  Boost configuration paths are no longer read by this module. Update frontend
  extension IDs to the `ai-catalog` namespace and translation overrides to
  `plugin.ai-catalog`. See the workspace README's consumer migration instructions.

## 0.3.2

### Patch Changes

- a65f815: bump workspace to Backstage 1.54.6

## 0.3.1

### Patch Changes

- 0e772a4: bump workspace to Backstage 1.54.4

## 0.3.0

### Minor Changes

- 2b94dc0: Add DeltaSyncManager class to the entity-provider SDK for cursor-based incremental sync via Backstage's `applyMutation({ type: 'delta' })` API. Update OGX agent and model entity providers to emit the three required AI asset annotations (`rhdh.io/ai-asset-category`, `rhdh.io/ai-asset-version`, `rhdh.io/ai-asset-source`).

## 0.2.0

### Minor Changes

- 238427a: Add entity-provider SDK package with shared types, annotation constants, validation utilities, and adapter interfaces for AI asset entity providers.
- 238427a: Entity-Provider SDK — Types, Interfaces, Annotation Validation
