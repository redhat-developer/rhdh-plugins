# Tasks: AI Catalog Provider SDK Contracts

These are unchecked future code/test/code-documentation tasks, not work executed
by RHIDP-18847's planning PR. Preserve x.y IDs for later 1:1 coding stories under
RHIDP-18842 only after accepted SDK/safety/adoption prerequisites. RHIDP-18848
owns detailed recovery/replay/deletion; RHIDP-18849/RHIDP-18850 own concrete
adoption profiles. Planning verification belongs in `acceptance-checklist.md`.

## Canonical Touchpoints

Change type: **docs-only** planning. No PRD, ADR or implemented `openspec/specs`
document is modified. SDK code documentation is future implementation output;
temporary OGX readiness observations are not promoted to canonical specs.

<!-- After each completed task, commit the changes. -->

## 1. SDK public API surface and package boundaries

- [ ] 1.1 Extend the SDK entry point with `AIAssetVersionScheme`, `VersionSourceOptions`, version helpers, `validateSourceLocation`, type-only `AIAssetIncrementalEntityProvider`/`EntityIteratorResult`, and `SourceChangeStateStore`. Preserve existing public exports and keep internal schemas/regex helpers private; update API reports.
- [ ] 1.2 Re-export `AI_ASSET_SPEC_TYPES` from the active `ai-catalog-common` package without duplicating its taxonomy or introducing backend/provider dependency cycles; retain the SDK existing `AIAssetCategory` export.
- [ ] 1.3 Update legacy provider and delta/store JSDoc to state the retained signatures, native type alternative and migration boundary; preserve `AsyncGenerator` `entities()`, `connect()`, optional `delta()` and manager `clearCursor()` without required refresh/store-clear additions.
- [ ] 1.4 Document the SDK compatibility matrix and release migration in the package `README`: additive helpers may be minor with evidence; changed existing normalization/validation and required implementer methods require major treatment.
- [ ] 1.5 Add runtime entry-point smoke tests for exported values and compile fixtures for public types, preserving existing imports and checking internal symbols stay private.

## 2. Version-scheme type and classification

- [ ] 2.1 Implement the seven-value `AIAssetVersionScheme` type and `VersionSourceOptions` supported date-format/digest-algorithm context; keep runtime schema validation internal and assess exhaustive-consumer compatibility explicitly.
- [ ] 2.2 Implement `classifyVersionScheme` with the accepted source-token rules: meaningful whitespace cleanup, unknown blanks, strict/single-v SemVer, dotted semver-like, valid explicitly formatted dates, full 40-hex commits, supported algorithm-qualified digests, and opaque fallback.
- [ ] 2.3 Add classifier tests for all schemes and source contexts, including invalid calendar dates, missing date context, short/bare hex, malformed/unsupported digests, full hashes and leading-v boundaries; prevent date-to-short-hash fallthrough.
- [ ] 2.4 Implement the complete target normalization table in the SDK for a planned major release, retaining existing warning/entity-ref options and documenting legacy-versus-target output changes without altering provider identity inputs.
- [ ] 2.5 Add normalizer tests for every table row: strict/decorated SemVer, supported and unsupported semver-like conversion, declared date formats/calendar validity, full commits, qualified digests, opaque and absent/blank inputs.
- [ ] 2.6 Implement `buildVersionAnnotations` with the same source context; test meaningful-original preservation before lossy conversion, omission for blank/equal originals, opaque-versus-unknown metadata, and full digest retention.
- [ ] 2.7 Implement `compareVersions` for validated ordered schemes and return `undefined` for unordered/invalid cases; test SemVer precedence and interpreted dates, plus unordered semver-like values including convertible two-segment tokens, without fallback-string ordering or false opaque equality.

## 3. Validation contracts

- [ ] 3.1 Implement version scheme/original annotation validation with target-versus-legacy compatibility fixtures, warning/preservation for unfamiliar external schemes and explicit major-release assessment for changed existing validation behavior.
- [ ] 3.2 Implement `validateSourceLocation(entity: Entity): void` with Error throws for invalid source metadata, canonical self-reference equality, passive spec shape and exclusion from AI asset/version requirements; add public-signature, positive, mismatched-ref and active-reader-field tests.
- [ ] 3.3 Wire dedicated passive-source Location validation separately from AI asset and ordinary Location processing; add target-host catalog integration fixtures covering valid passive Locations and unchanged normal Location behavior.
- [ ] 3.4 Add `entityRef`/`kind`/`spec.type` to validation diagnostics where available and verify error output while preserving shared annotation rules and upstream `kind` validation.
- [ ] 3.5 Add entity-scoped processor and provider-loop validation tests for mixed valid/invalid inputs; do not invent a batch `CatalogProcessor` API or treat isolated invalid records as safe-deletion evidence (RHIDP-18848).

## 4. `CursorStore` and delta-sync adaptations

- [ ] 4.1 Implement the additional `SourceChangeStateStore` contract keyed by `providerName` and canonical `sourceRef`; keep native pagination state module-owned and legacy `CursorStore` signatures/opaque semantics unchanged.
- [ ] 4.2 Add source-state isolation and serialization contract tests using test stores, including ISO-8601 `lastSyncTimestamp` round trips, and preserve `InMemoryCursorStore` legacy behavior tests without claiming production durability.
- [ ] 4.3 Expose the type-only native incremental provider/page-result boundary using the selected compatible upstream package declarations; test that SDK imports do not register a module or start scheduling/database work.
- [ ] 4.4 Add regression tests proving `DeltaSyncManager.getCursor()`/`clearCursor()` retain manager-scoped retrieval/deletion and start no source refresh, full mutation or sweep.
- [ ] 4.5 Retain `ApplyDeltaOptions` `added`/`updated`/`removed`/optional-string-`nextCursor` behavior and add legacy consumer fixtures, including omitted-`cursor` preservation; do not silently relabel legacy cursors as source change tokens.
- [ ] 4.6 Add native module integration tests for platform-owned burst/rest scheduling and page submission without a second SDK pacing policy, duplicate mutation writer or all-entities `completeScan` wrapper; qualify detailed safety under RHIDP-18848.

## 5. Provider interface evolution

- [ ] 5.1 Publish the native adapter type contract over `getProviderName()`, `next(context, cursor?)` and `around(burst)`, with explicit `done`/`cursor` page results; compile fixtures must require no legacy `entities()` or new `refresh()` method.
- [ ] 5.2 Add compatibility fixtures for existing `AIAssetEntityProvider` and `CursorStore` implementers and retain current `AsyncGenerator` `entities()`, `connect()`, optional `delta()` and `get`/`set`/`delete` signatures without forced deprecation behavior.
- [ ] 5.3 Document provider identity versus source Location refs/`locationKey`, complete registered ownership scope, and aggregation/partition migration requirements in SDK code documentation; concrete provider mappings remain RHIDP-18849/RHIDP-18850.

## 6. Adapter conformance and migration readiness

- [ ] 6.1 Create an SDK conformance guide covering common metadata, per-`kind` upstream schemas, original/version rules, passive source refs, native synchronization and entity isolation with verifiable examples.
- [ ] 6.2 Document current-versus-target readiness examples and verify them against the accepted adoption profile when implemented; absence of `DeltaSyncManager` usage alone is not native nonconformance, and temporary gaps stay out of canonical behavior specs.
- [ ] 6.3 Document legacy/native helper disposition and additional-state ownership with a compatibility/migration table matching the implemented SDK API.
- [ ] 6.4 Carry pending catalog architect/maintainer approvals into implementation migration documentation unless actual approval evidence closes them.

## 7. Native integration code documentation

- [ ] 7.1 Document SDK native provider registration and target-host prerequisites in the package `README`, including the upstream module, extension point, compatible dependencies, packaged migrations and separately gated ai-integrations adoption.

## 8. Verification

- [ ] 8.1 Add and run SDK type-check fixtures for both the native provider contract and retained legacy provider/store interfaces; run workspace `tsc:full` to verify public type compatibility.
- [ ] 8.2 Generate and verify the implemented public API reports with `yarn tsc:full` and `yarn build:api-reports:only`, including accurate compatibility/release notes for changed contracts.
- [ ] 8.3 Run the SDK unit suite against implemented version, validation and legacy delta behavior and retain fixtures for all supported source formats and boundary cases.
- [ ] 8.4 Add SDK conformance integration fixtures that exercise native extension-point wiring, entity metadata and provider-wide completion/source Locations under the accepted RHIDP-18848 policy; keep runtime qualification evidence separate from planning checks.
- [ ] 8.5 Finalize SDK code documentation and migration examples against implemented APIs and accepted task-linked tests, running workspace formatting and link checks for those delivered documents.
