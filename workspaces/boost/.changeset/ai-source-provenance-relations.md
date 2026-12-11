---
'@red-hat-developer-hub/backstage-plugin-ai-catalog-common': minor
'@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk': minor
'@red-hat-developer-hub/backstage-plugin-ai-catalog': minor
---

Add shared `sourcedFrom` / `sourceOf` catalog relation constants and an SDK
`AIAssetSourceRelationsProcessor`. It emits both provenance directions from an
AI asset's canonical source annotation while preserving legacy connector labels
and ordinary entities. Register the processor once per catalog host. Relation
replacement/deletion is owned by normal Backstage processing.

Add the AI Catalog `source-relations` entity card with routed source links on
assets and imported-asset links on source Locations. Custom graph views can
include the provenance relation pair explicitly.
