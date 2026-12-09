---
'@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk': minor
---

Add shared AI catalog provider exports and passive source Location validation:

- `AI_SOURCE_REF_ANNOTATION` (`rhdh.io/ai-source-ref`) for providers creating
  correlated passive source Locations.
- Version helpers `classifyVersionScheme`, `buildVersionAnnotations` and
  `compareVersions`, the seven-value `AIAssetVersionScheme` type,
  `VersionSourceOptions`, `AIAssetVersionInput`, and the
  `rhdh.io/ai-asset-version-original` and `rhdh.io/ai-asset-version-scheme`
  annotation constants. The helpers use the target normalization table;
  `normalizeAIAssetVersion` output is unchanged.
- `validateAIAssetMetadata` for explicit target metadata validation with a
  required `warn` callback, and `validateSourceLocation` for passive source
  `Location` entities.
- Validation diagnostics include available entity identity and type context,
  escape control characters and withhold arbitrary rejected category values
  and source payloads. This changes legacy `AIAssetValidator` and
  `validateAIAssetEntity` error-message text: rejected values are no longer
  echoed and available context is appended. Consumers must not match complete
  error strings. Existing annotation acceptance rules are unchanged.
  This minor release includes that diagnostic-text revision for SDK task 3.4;
  successful normalization outputs and validation acceptance retain their
  separate major-release policy. Unicode bidirectional formatting characters,
  including overrides/isolates, are escaped in diagnostic values.
- The `SourceChangeStateStore` contract, a type-only
  `AIAssetIncrementalEntityProvider` alias and an `EntityIteratorResult`
  re-export from the upstream incremental-ingestion module, and an
  `AI_ASSET_SPEC_TYPES` re-export from `ai-catalog-common`.

New processor behavior: `AIAssetValidator` routes a `Location` marked with
`rhdh.io/ai-source-ref` to dedicated passive-source validation and rejects it
if that metadata is invalid. A marked source Location is not subjected to AI
asset checks, even if it also carries stray `rhdh.io/ai-asset-*` annotations.
Ordinary unmarked Locations and existing AI asset/provider/delta/store APIs
retain their behavior. Minor release treatment covers the new exports and
this opt-in path selected by the newly introduced source-record annotation;
it does not include a switch to target normalization on legacy APIs.

The upstream incremental-ingestion package is installed for the published
native type declarations; importing the SDK does not load or activate its
runtime. Shared catalog/native-module fixtures verify the SDK contracts with
test providers and SQLite; deployable production-host qualification remains
with provider adoption. The major switch of the existing normalizer is
explicitly deferred to RHIDP-20014.
