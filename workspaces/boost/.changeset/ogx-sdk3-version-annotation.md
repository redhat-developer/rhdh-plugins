---
'@red-hat-developer-hub/backstage-plugin-ogx-entity-provider': minor
---

Adopt the major entity-provider SDK release. The `rhdh.io/ai-asset-version`
annotation now follows the SDK target normalization table: for example agent
version or `serverVersion` `v0.2.1` becomes `0.2.1`, `2.1` becomes `2.1.0`,
and 7–12 character hex or undeclared dates become `0.0.0-unknown`. Entity names
and missing-version output (`0.0.0-unknown`) are unchanged.

This minor release records the annotation changes caused by the SDK major
dependency update; it does not implement the separate provider-adoption work.

Stored annotation values can change after upgrading. Re-ingest affected entities
through the provider's normal scheduled refresh to update those values; no
catalog deletion, identity migration or manual state reset is required.
