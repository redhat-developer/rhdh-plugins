---
'@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk': minor
---

Add shared AI catalog provider contracts:

- Version classification, annotation construction and comparison helpers with
  source-specific date/digest context, public input types and version
  scheme/original annotation constants.
- Explicit target metadata validation with a required warning callback, and
  passive source Location validation using `AI_SOURCE_REF_ANNOTATION`
  (`rhdh.io/ai-source-ref`).
- Native incremental-provider/page-result type exports, a source-token state-store
  contract and the shared `AI_ASSET_SPEC_TYPES` taxonomy re-export.

Legacy `AIAssetValidator` and `validateAIAssetEntity` error-message text changes:
rejected category values are withheld, available identity/type context is
appended, and controls/bidirectional formatting are escaped. Validation
acceptance and signatures are unchanged; avoid matching complete error strings.

`AIAssetValidator` now validates Locations marked with `rhdh.io/ai-source-ref`
as passive sources, independently of asset checks. Invalid marked Locations
are rejected; ordinary unmarked Locations retain their previous behavior.
Existing `normalizeAIAssetVersion` outputs and provider/delta/store APIs are
unchanged; target normalization is available through the new annotation builder.

The incremental-ingestion declaration dependency increases installation footprint.
Importing the SDK does not activate its runtime; native hosts must still register
and qualify a compatible module separately.
