<!-- After each completed task, commit the changes. -->

## 1. SDK public API surface and package boundaries

- [ ] 1.1 Define the complete public export list in `src/index.ts`: add `AIAssetVersionScheme`, `classifyVersionScheme`, `buildVersionAnnotations`, `compareVersions`, `validateSourceLocation`, `PacingPolicy`, scan-lifecycle signal types, and `ScanSignal`. Remove any accidentally exported internals (`AIAssetCategorySchema`, regex constants, `escapeDiagnosticValue`). Update `report.api.md` via `yarn tsc:full && yarn build:api-reports:only`.
- [ ] 1.2 Add re-exports of `AIAssetCategory` and `AI_ASSET_SPEC_TYPES` from `boost-common` so provider authors import only from the SDK. Add `boost-common` as a dependency in `package.json` if not already present. Verify no circular dependency with `boost-node` or `boost-backend`.
- [ ] 1.3 Add `@deprecated` JSDoc tags to `AIAssetEntityProvider.entities()` and `AIAssetEntityProvider.delta()` methods with migration guidance pointing to `refresh()` and `DeltaSyncManager.applyDelta`. Verify deprecation warnings compile cleanly.
- [ ] 1.4 Document the semver policy in the SDK package README: minor for new exports and optional members, major for removals or type narrowing, patch for bug fixes.
- [ ] 1.5 Write unit tests verifying the public export inventory: assert all expected symbols are exported and all internal symbols are not exported.

## 2. Version-scheme type and classification

- [ ] 2.1 Implement `AIAssetVersionScheme` as a string union type (`'semver' | 'semver-like' | 'commit' | 'digest' | 'date' | 'opaque' | 'unknown'`). Add an internal Zod schema for validation (not exported). Export only the TS type.
- [ ] 2.2 Implement `classifyVersionScheme(rawVersion: string): AIAssetVersionScheme` with the classification rules from the spec: semver, semver-like (leading `v`, partial), commit (7-12 hex), digest (64 hex), date (YYYYMMDD/YYYY-MM-DD), opaque (everything else). Never returns `'unknown'`.
- [ ] 2.3 Write unit tests for `classifyVersionScheme` covering each scheme, boundary cases (6-char hex = opaque, 7-char = commit, 12-char = commit, 13-char = opaque, 64-char = digest, 65-char = opaque), and edge cases (empty string, mixed case hex).
- [ ] 2.4 Update `normalizeAIAssetVersion` to use the unified fallback `0.0.0-unknown`, normalize commit hashes to `0.0.0-<hash>` (pre-release, not build metadata), and normalize digests to `0.0.0-digest.<first12>`.
- [ ] 2.5 Write unit tests for the updated `normalizeAIAssetVersion`: verify `undefined` → `0.0.0-unknown`, `''` → `0.0.0-unknown`, commit hash → `0.0.0-<hash>`, digest → `0.0.0-digest.<first12>`, semver passthrough, date normalization.
- [ ] 2.6 Implement `buildVersionAnnotations(rawVersion: string | undefined): Record<string, string>` that returns all version annotation key-value pairs. Write unit tests for semver (no original), date (with original), absent (unknown scheme), and commit (with original).
- [ ] 2.7 Implement `compareVersions(a: string, b: string, scheme: AIAssetVersionScheme): number`. Semver comparison uses standard semver precedence. Date comparison uses string sort on normalized YYYYMMDD. Commit, digest, opaque, unknown return 0. Write unit tests.

## 3. Validation contracts

- [ ] 3.1 Add version-scheme annotation validation to `validateAIAssetEntity`: verify `rhdh.io/ai-asset-version-scheme` is a recognized value (warn on unrecognized, do not reject), verify `rhdh.io/ai-asset-version-original` requires scheme to be present. Write unit tests.
- [ ] 3.2 Implement `validateSourceLocation(entity: Entity): void` for Location entities with `rhdh.io/ai-source-ref`. Verify non-empty string for source-ref and valid Location spec. Write unit tests.
- [ ] 3.3 Update `AIAssetValidator` CatalogProcessor to route Location entities with `rhdh.io/ai-source-ref` to `validateSourceLocation` instead of `validateAIAssetEntity`. Write unit tests verifying routing: AI asset entities → `validateAIAssetEntity`, source Locations → `validateSourceLocation`, plain Locations → passthrough.
- [ ] 3.4 Enhance diagnostic messages in `validateAIAssetEntity` to include `kind` and `spec.type` in error output. Write unit tests verifying diagnostic format.
- [ ] 3.5 Add per-entity error isolation to `AIAssetValidator`: wrap each entity's validation in try/catch, accumulate results, report all failures after batch completes. Write unit tests with mixed valid/invalid batches.

## 4. CursorStore and delta-sync adaptations

- [ ] 4.1 Extend `CursorState` type to include an optional `purpose: 'pagination' | 'change-token'` field. Update `CursorStore` interface: `get(locationKey, purpose?)`, `set(locationKey, state)` where state includes purpose, `delete(locationKey, purpose?)`, and new `clear(locationKey)` that removes all purposes.
- [ ] 4.2 Update `InMemoryCursorStore` to implement the purpose-aware interface. Storage key becomes `(locationKey, purpose)`. Write unit tests for purpose isolation, clear, and backward compatibility (omitted purpose defaults to `'change-token'`).
- [ ] 4.3 Define scan-lifecycle signal types: `ScanSignal = { type: 'scan-started', scanType: 'full' | 'incremental' } | { type: 'page-complete', entityCount: number } | { type: 'scan-complete', totalEntityCount: number } | { type: 'scan-failed', error: Error }`. Export from the SDK.
- [ ] 4.4 Add `completeScan(entities: DeferredEntity[]): Promise<void>` to `DeltaSyncManager`. Implementation calls `connection.applyMutation({ type: 'full', entities })`. Write unit tests verifying full mutation is called.
- [ ] 4.5 Update `ApplyDeltaOptions.nextCursor` to accept either a string (backward-compatible, defaults to change-token purpose) or `{ value: string, purpose: 'pagination' | 'change-token' }`. Update `applyDelta` to persist cursor with the correct purpose. Write unit tests for both formats.
- [ ] 4.6 Define the `PacingPolicy` interface: `beforeBatch(batchSize: number): Promise<void>`. Add optional `pacingPolicy` to `DeltaSyncManagerOptions`. Call `policy.beforeBatch` in `applyDelta` before mutation. Write unit tests with a mock policy.

## 5. Provider interface evolution

- [ ] 5.1 Add `refresh(): Promise<void>` to `AIAssetEntityProvider` interface as a required method. Update the interface JSDoc with usage guidance explaining that `refresh` uses `DeltaSyncManager` internally.
- [ ] 5.2 Deprecate `entities(): Promise<Entity[]>` with `@deprecated` tag. Add a console warning on first call. Write a unit test verifying the deprecation warning.
- [ ] 5.3 Document the one-provider-per-source partitioning rule in the interface JSDoc: each instance owns one `locationKey`, one scan lifecycle, and one set of cursor state.

## 6. Adapter conformance and migration readiness

- [ ] 6.1 Create an `sdk-conformance-checklist.md` document in the SDK package listing each conformance item (annotation completeness, version correctness, source-identity emission, synchronization boundary, per-entity isolation) with testable criteria.
- [ ] 6.2 Create a migration-readiness table for `ogx-entity-provider` in the conformance doc: annotation completeness = Conformant, version annotation correctness = Adaptable (needs scheme/original), source-identity emission = Adaptable (needs Location), synchronization boundary = Adaptable (needs DeltaSyncManager), per-entity isolation = Adaptable.
- [ ] 6.3 Document delta-helper API disposition table (retained/adapted/deprecated/new) in the conformance doc with compatibility guidance for each API.
- [ ] 6.4 Add a note that catalog architect and maintainer approvals remain pending for entity-model and annotation decisions unless specific evidence is cited.

## 7. Canonical spec updates

- [ ] 7.1 Update `openspec/specs/ogx-entity-provider/spec.md` to add a non-behavioral note section documenting the conformance gap assessment against the SDK contracts. This is informational; no behavioral scenarios change.

## 8. Verification

- [ ] 8.1 Run `yarn tsc:full` in the workspace root to verify all type changes compile.
- [ ] 8.2 Run `yarn tsc:full && yarn build:api-reports:only` and commit the updated `report.api.md`.
- [ ] 8.3 Run `CI=true yarn workspace @red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk test --watchAll=false` to verify all unit tests pass.
- [ ] 8.4 Run `yarn openspec:validate` to verify OpenSpec artifacts.
- [ ] 8.5 Run `yarn prettier:fix` from the workspace root and commit any reformatted files.
