---
'@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk': minor
---

Add shared AI catalog provider exports and passive source Location validation:

- `AI_SOURCE_REF_ANNOTATION` (`rhdh.io/ai-source-ref`) for providers creating
  correlated passive source Locations.

- Version helpers `classifyVersionScheme`, `buildVersionAnnotations` and `compareVersions`, the seven-value `AIAssetVersionScheme` type, `VersionSourceOptions`, `AIAssetVersionInput`, and the `rhdh.io/ai-asset-version-original` and `rhdh.io/ai-asset-version-scheme` annotation constants. The helpers use the target normalization table. `normalizeAIAssetVersion` output is unchanged.
- `validateAIAssetMetadata` for explicit, opt-in target metadata validation with a required `warn` callback, and `validateSourceLocation` for passive source `Location` entities. `AIAssetValidator` now routes Locations that carry `rhdh.io/ai-source-ref` to source validation. Its legacy AI asset checks are unchanged.
- The `SourceChangeStateStore` contract, a type-only `AIAssetIncrementalEntityProvider` alias and an `EntityIteratorResult` re-export from `@backstage/plugin-catalog-backend-module-incremental-ingestion`, and an `AI_ASSET_SPEC_TYPES` re-export from `ai-catalog-common`. Importing the SDK does not load or start the incremental module.

Existing exports, signatures and legacy provider, delta and store behavior are preserved.

New processor behavior: a `Location` marked with `rhdh.io/ai-source-ref` is now
rejected if its passive-source metadata is invalid; previous versions ignored
these Locations. The marker opts into this validation. Ordinary unmarked
Locations and legacy AI asset checks keep their existing behavior. The upstream
incremental-ingestion package is installed for the published native type
declarations; importing the SDK does not load or activate its runtime.
