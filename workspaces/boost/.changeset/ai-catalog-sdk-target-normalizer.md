---
'@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk': major
---

**BREAKING:** `normalizeAIAssetVersion` now applies the target version
normalization table shared with `buildVersionAnnotations`, and returns the same
normalized value for the same input and source context.

- It accepts `undefined` input and `options.sourceOptions`
  (`VersionSourceOptions`). Invalid source options throw. The `entityRef` and
  `warn` options and the `console.warn` default are unchanged.
- Changed outputs: `v1.2.3` → `1.2.3`; `2.1` → `2.1.0`; SemVer build metadata
  and hyphenated prereleases pass through; full 40-hex commits →
  `0.0.0-<hash>`; `sha256:<64 hex>` → `0.0.0-digest.<first 12>`; valid dates
  are interpreted only with a declared `dateFormat`.
- Now `0.0.0-unknown` with a warning: 7–12 character hex, date-shaped tokens
  without a declared format or with an invalid calendar date, and tokens
  that are not valid SemVer 2.0.0 (for example `1.2.3-` or `1.0.0-rc.01`).
- Semver-like and missing/blank fallbacks have new warning texts. Opaque tokens
  keep the `Unrecognized version format` text.

Re-ingest affected entities to refresh stored `rhdh.io/ai-asset-version`
values. Entity names and other provider identity inputs are not derived from
the normalizer. See the package README section "Upgrading from SDK 2.x
version normalization" for the complete before/after table and migration steps.
