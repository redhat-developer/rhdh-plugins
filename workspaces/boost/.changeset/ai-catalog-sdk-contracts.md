---
'@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk': minor
---

Add the shared AI catalog provider contracts as additive exports:

- Version helpers `classifyVersionScheme`, `buildVersionAnnotations` and `compareVersions`, the seven-value `AIAssetVersionScheme` type, `VersionSourceOptions`, `AIAssetVersionInput`, and the `rhdh.io/ai-asset-version-original` and `rhdh.io/ai-asset-version-scheme` annotation constants. The helpers use the target normalization table. `normalizeAIAssetVersion` output is unchanged.
- `validateAIAssetMetadata` for explicit, opt-in target metadata validation with a required `warn` callback, and `validateSourceLocation` for passive source `Location` entities. `AIAssetValidator` now routes Locations that carry `rhdh.io/ai-source-ref` to source validation. Its legacy AI asset checks are unchanged.
- The `SourceChangeStateStore` contract, a type-only `AIAssetIncrementalEntityProvider` alias and an `EntityIteratorResult` re-export from `@backstage/plugin-catalog-backend-module-incremental-ingestion`, and an `AI_ASSET_SPEC_TYPES` re-export from `ai-catalog-common`. Importing the SDK does not load or start the incremental module.

Existing exports, signatures and legacy provider, delta and store behavior are preserved.
