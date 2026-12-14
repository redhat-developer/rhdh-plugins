# Tasks: AI Catalog Provider SDK Contracts

These code/test/code-documentation tasks were introduced unchecked by
RHIDP-18847's planning PR. Their current checkboxes track implementation under
[RHIDP-19956](https://redhat.atlassian.net/browse/RHIDP-19956), except the
major normalizer migration in task 2.4, originally deferred and now implemented
under [RHIDP-20014](https://redhat.atlassian.net/browse/RHIDP-20014). This change is
the **SDK** execution owner: after accepted SDK/safety/adoption specification
prerequisites, current-release work maps to that coding story under RHIDP-18842,
with each preserved x.y ID kept as a traceable checklist item in that story (see
[coding-story model and dependency gates](#coding-story-model-and-dependency-gates)).
RHIDP-18848 owns detailed recovery/replay/deletion requirements;
RHIDP-18849/RHIDP-18850 own concrete adoption profiles. Planning verification
belongs in `acceptance-checklist.md`.

Version-semantics consolidation (December 8, issue #5874): tasks 1.1, 2.1–2.3
and 2.6 below are the single execution owners for the superseded
[version-semantics tasks](../ai-catalog-version-semantics/tasks.md) 1.1–1.3,
2.3–2.4, 5.1 and 5.4. The version specification and design remain the source
of the accepted semantic rules and example matrices. At that planning baseline,
all 36 task IDs were unchanged and unchecked; no parallel entries were added.

Implementation-ownership consolidation (December 9, issue #5875): this list
(SDK), the [Boost adoption tasks](../ai-catalog-provider-adoption/tasks.md) (B)
and the
[ai-integrations adoption tasks](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md)
(A) are the only executable RHDHPLAN-1507 implementation task lists. The
remaining [version](../ai-catalog-version-semantics/tasks.md) (V) 2.1, 2.2,
5.2, 5.3 and 6.1–6.4 entries, all 33 active
[lifecycle](../ai-catalog-incremental-ingestion/tasks.md) (L) entries and all
24 active [safety](../ai-catalog-ingestion-safety/tasks.md) (F) entries are
superseded there. Each superseded entry is the primary ownership-map row for
its ID: it names the destination task(s), retained cases and any conditional
disposition. [Metadata/provenance](../ai-catalog-metadata-provenance/tasks.md)
(M) keeps a requirement-to-owner map. A clause below that cites a source ID
(for example "carries V 5.2") is a back-reference to that row, not a second
map. Task 5.1 is superseded by 4.3. No ID was added or renumbered; 35 of the 36
IDs remained active and unchecked at the accepted planning revision
`9bdd4ec0ce40b57948195b1278b5c03081bd823c`. Current implementation progress is
recorded below.

Implementation progress (December 9,
[RHIDP-19956](https://redhat.atlassian.net/browse/RHIDP-19956)): the coding
story started from accepted revision
`9bdd4ec0ce40b57948195b1278b5c03081bd823c` (after #5876 and #5878). Checked
tasks below have delivered code, tests and SDK documentation in the
[SDK package](../../../plugins/ai-catalog-entity-provider-sdk/README.md).
The original coding commit delivered 28 of 35 tasks. Subsequent completion
work is reflected in the current checkboxes only after independent verification;
the approved release deferral below remains distinct from unfinished SDK work.

**RHIDP-19956 release boundary (December 9, 2026, historical):** the maintainer
preserved v2 `normalizeAIAssetVersion` outputs in RHIDP-19956/PR #5881 and
left task 2.4 unchecked for the separate major SDK migration in
[RHIDP-20014](https://redhat.atlassian.net/browse/RHIDP-20014). The six other
completion tasks were required in #5881, yielding 34 delivered tasks and one
explicit deferral at that baseline. The RHIDP-20014 delivery below now
implements task 2.4; it was not a prerequisite for adoption through the target
builder. No release publication or archive readiness is implied by a checkbox.

**RHIDP-19956 delivery:** 34 tasks were implemented; task 2.4 was the sole
unchecked, approved follow-up, later delivered by RHIDP-20014 (see
[below](#rhidp-20014-delivery-task-24)). The six review-completion tasks passed
independent verification against the following executable evidence:

| Task | Delivered evidence                                                                                                                                                                                                           |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3.3  | [Catalog integration](../../../plugins/ai-catalog-entity-provider-sdk/src/catalogValidation.integration.test.ts): passive Locations, ordinary Locations, mixed legacy/target assets and upstream kind schemas.               |
| 3.4  | [Shared diagnostics](../../../plugins/ai-catalog-entity-provider-sdk/src/validationDiagnostics.test.ts): safe identity/type context across legacy, target and invalid-option paths, with payload redaction.                  |
| 3.5  | Catalog integration plus [native conformance](../../../plugins/ai-catalog-entity-provider-sdk/src/nativeIngestionConformance.test.ts): independent valid peers, provider rejection/removal and catalog processing retention. |
| 4.6  | Native conformance through the actual incremental module and SQLite: platform bursts/rest/backoff, page submission, failed/incomplete reads and later scheduled recovery.                                                    |
| 6.2  | [Verified readiness mapping](../../../plugins/ai-catalog-entity-provider-sdk/README.md#current-versus-target-readiness) against unchanged OGX source, accepted adoption profiles and the shared integration fixtures.        |
| 8.4  | Reused native/catalog fixtures: source context and warnings, whole-provider scope, unread pages, short final pages, valid empty results, source Locations and record rejection.                                              |

The shared test host qualifies SDK contracts, not the deployable production
hosts or concrete provider migrations owned by RHIDP-19957/RHIDP-19958.

Tasks 2.5 and 2.6 are delivered for the new target builder and its private
normalization implementation. They use the accepted table without depending
on the deferred switch of the existing `normalizeAIAssetVersion` API tracked
by task 2.4. That legacy output change remained unchecked at RHIDP-19956
completion; the independent builder/tests do not claim that migration.

### RHIDP-20014 delivery (task 2.4)

[RHIDP-20014](https://redhat.atlassian.net/browse/RHIDP-20014) started from
accepted revision `804191dde83dec022f48ebfa564c56a350a785c9` (main after PR
#5881). It switches the existing `normalizeAIAssetVersion` export to the
Decision 3 target table for a **major** SDK release. All 35 active task IDs are
now checked; task 5.1 remains superseded by 4.3.

| Requirement                                       | Delivered evidence                                                                                                                                                                                                                                                                                           |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Shared target rules, absent input, source context | [Normalizer](../../../plugins/ai-catalog-entity-provider-sdk/src/normalizeAIAssetVersion.ts) delegates to the private classifier used by `buildVersionAnnotations`; accepts `undefined` and `sourceOptions`; keeps `entityRef`/`warn` and the `console.warn` default.                                        |
| Every table row, boundaries and collisions        | [Normalizer tests](../../../plugins/ai-catalog-entity-provider-sdk/src/normalizeAIAssetVersion.test.ts): all Decision 3 rows, invalid/ambiguous dates, omitted context, short/bare hex, malformed/unsupported digests, whitespace, collisions, builder parity, invalid options and warning context/defaults. |
| Before/after fixtures                             | [Migration fixtures](../../../plugins/ai-catalog-entity-provider-sdk/src/__fixtures__/normalizerMigrationFixtures.ts) checked against a frozen copy of the SDK 2.x rules; the test lists every changed 2.x output.                                                                                           |
| Consumer compatibility                            | [Public API compile fixtures](../../../plugins/ai-catalog-entity-provider-sdk/src/publicApi.test.ts) for 2.x and 3.x call shapes; OGX model/agent provider tests show changed annotation values with unchanged entity names and no OGX source change.                                                        |
| API report, release and migration docs            | Updated `report.api.md`, a major SDK changeset, an OGX minor changeset and the README [migration guide](../../../plugins/ai-catalog-entity-provider-sdk/README.md#upgrading-from-sdk-2x-version-normalization).                                                                                              |

Builder, classifier, validator and comparator behavior is unchanged. No
provider migration, host qualification or canonical promotion is claimed. The
companion `annotation-specification.md` normalizer text remains for the
ai-integrations adoption task 7.4 closeout.

## Coding-story model and dependency gates

Maintainer-agreed model (issue #5875): one coding Jira story per
workspace-qualified execution change — **SDK** (this change), **B**
(`workspaces/boost/openspec/changes/ai-catalog-provider-adoption/`) and **A**
(`workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/`).
Individual x.y tasks remain traceable checklist items within their story;
identical x.y IDs in different changes are not interchangeable. M, V, L and F
remain normative requirement/example owners with handoff records, not coding
backlogs. RHIDP-19956 owns current-release SDK implementation; RHIDP-19957 and
RHIDP-19958 own B and A adoption respectively. The maintainer explicitly assigned
task 2.4's major normalizer migration to RHIDP-20014 as a release-boundary
exception to the original one-story grouping; it is not delegated to adopters.

| Prerequisite / milestone                                                                                                             | Gated work                                              |
| ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| SDK implementation, its own tests and SDK documentation, available as a consumable compatible SDK package/version                    | B and A provider implementation/adoption                |
| Boost OGX model smoke demonstrating SDK/native wiring (B 1.1/1.7 with host wiring 3.1/3.4)                                           | A NPX skills qualification                              |
| A NPX skills qualification                                                                                                           | A MCP qualification                                     |
| Applicable SDK implementation (1.1, 2.x, 3.x) plus B (1.3/2.2 with 3.1/3.4) and A (4.4/5.4/6.3/6.7 with 7.1/7.3) annotation adoption | A 7.4 end-to-end `annotation-specification.md` closeout |

- Story-level blocking links: SDK blocks B; SDK blocks A. SDK
  completion does not depend on B or A completion. Shared SDK conformance uses
  contract fixtures/test providers and its own native integration tests;
  concrete dependency/configuration wiring and automated development-host fixtures
  stay with B 3.4 and A 7.3. Per the December 11 maintainer correction,
  publication/export and installed-plugin/dev-cluster smoke tests use the existing
  maintenance pipeline outside RHIDP-19957/RHIDP-19958. They are not extra coding
  PRs or story-completion gates; defects become bugs or new Jiras.
- B and A provider work may progress once the SDK prerequisite is met. OGX
  smoke → NPX → MCP is a qualification milestone sequence, not a requirement
  that the whole B story finish before A work starts. The Boost evidence named
  above gates A qualification and closeout only; it never becomes a reverse
  dependency blocking SDK delivery.
- Task 8.5 delivers SDK-owned API/README/JSDoc/migration documentation and
  references the later A 7.4 closeout without waiting for consumers. A 7.4
  keeps its local canonical/capability-owner coordination; no semantic
  ownership transfer or canonical promotion is authorized here.
- Each workspace keeps its internal cutover/rollback order and separately
  qualified host integration; matching Backstage 1.57.4 declarations do not
  substitute for either host's qualification.

## Canonical Touchpoints

Change type: **implementation in progress**, following the docs-only planning
baseline accepted at `9bdd4ec0ce40b57948195b1278b5c03081bd823c`. RHIDP-19956
adds SDK code, tests, API reports, release metadata and SDK documentation;
RHIDP-20014 adds the task 2.4 major normalizer migration. No
PRD, ADR or implemented `openspec/specs` document is modified; temporary OGX
readiness observations are not promoted to canonical specs.

<!-- After each completed task, commit the changes. -->

## 1. SDK public API surface and package boundaries

- [x] 1.1 Extend the SDK entry point with `AIAssetVersionScheme`, `VersionSourceOptions`, `AIAssetVersionInput`, `AIAssetMetadataValidationOptions`, version helpers (`classifyVersionScheme`, `buildVersionAnnotations`, `compareVersions`), `validateAIAssetMetadata`, `validateSourceLocation`, type-only `AIAssetIncrementalEntityProvider`/`EntityIteratorResult`, and `SourceChangeStateStore`. Create the `rhdh.io/ai-asset-version-original` and `rhdh.io/ai-asset-version-scheme` annotation constants alongside the existing annotation constants and export them (carries V 2.1–2.2). Preserve existing public exports and keep internal schemas/regex helpers private; update API reports.
- [x] 1.2 Re-export `AI_ASSET_SPEC_TYPES` from the active `ai-catalog-common` package without duplicating its taxonomy or introducing backend/provider dependency cycles; retain the SDK existing `AIAssetCategory` export.
- [x] 1.3 Update legacy provider, validator and delta/store JSDoc to state retained behavior, the explicit target metadata API, native type alternative and migration boundary; preserve `AsyncGenerator` `entities()`, `connect()`, optional `delta()` and manager `clearCursor()` without required refresh/store-clear additions. The `DeltaSyncManager`/`CursorStore` JSDoc states the retained lifecycle behavior and its relationship to the Backstage incremental module (carries L 6.3 JSDoc) and the narrowed safety/ownership contract on these legacy surfaces (carries F 7.2 legacy JSDoc).
- [x] 1.4 Document the SDK compatibility matrix and release migration in the package `README`: additive helpers may be minor with evidence; changed existing normalization/validation and required implementer methods require major treatment. Include the per-workspace compatibility matrix and native integration path from lifecycle Decision 8 (Boost and ai-integrations Backstage 1.57.4 declarations, ai-integrations adoption prerequisites), linking tested host/runtime qualification evidence from B 3.4 and A 7.3 rather than claiming it (carries L 9.4).
- [x] 1.5 Add runtime entry-point smoke tests for exported values and compile fixtures for public types, including per-operand version context, the target validator's required warning callback and both version annotation constants from task 1.1 (carries V 2.1–2.2 export checks); preserve existing imports and check internal symbols stay private.

## 2. Version-scheme type and classification

- [x] 2.1 Implement the seven-value `AIAssetVersionScheme` type, `VersionSourceOptions` supported date-format/digest-algorithm context and `AIAssetVersionInput` per-operand descriptor; keep runtime schema validation internal and assess exhaustive-consumer compatibility explicitly.
- [x] 2.2 Implement `classifyVersionScheme` with the accepted source-token rules: meaningful whitespace cleanup, unknown blanks, strict/single-v SemVer, dotted semver-like, valid explicitly formatted dates, full 40-hex commits, supported algorithm-qualified digests, and opaque fallback.
- [x] 2.3 Add classifier tests for all schemes and source contexts, covering every row of the [version example matrix](../ai-catalog-version-semantics/design.md#version-example-matrix) and the [classification boundary examples](../ai-catalog-version-semantics/design.md#classification-boundary-examples), including invalid calendar dates, missing date context, short/bare hex, malformed/unsupported digests, full hashes, leading-v boundaries and missing/empty/whitespace-only inputs classified as `unknown`; prevent date-to-short-hash fallthrough.
- [x] 2.4 Implement the complete target normalization table in the SDK for a planned major release, retaining existing warning/entity-ref options and documenting legacy-versus-target output changes without altering provider identity inputs. **DEFERRED by the maintainer to [RHIDP-20014](https://redhat.atlassian.net/browse/RHIDP-20014); not part of RHIDP-19956 completion and not implemented by it.** Delivered by RHIDP-20014 for the SDK 3.0 major release; see [RHIDP-20014 delivery](#rhidp-20014-delivery-task-24).
- [x] 2.5 Add normalizer tests for every table row: strict/decorated SemVer, supported and unsupported semver-like conversion, declared date formats/calendar validity, full commits, qualified digests, opaque and absent/blank inputs. Include the helper-specific [normalization-collision cases](../ai-catalog-version-semantics/design.md#decision-3-normalization-is-lossy--collision-documentation) (legacy unknown and date-format collapse versus target output) against the version example matrix and boundary references, normalizing declared/digest tokens without inventing identity guarantees (carries V 5.2 and the SDK part of V 5.3).
- [x] 2.6 Implement `buildVersionAnnotations` with source context and the selected task 2.4 target-normalization rules independently of changes to the legacy normalizer; test actual absent input, documented whitespace cleanup, meaningful-original preservation before lossy conversion, omission for empty/whitespace-only and equal originals, `unknown` scheme for missing/empty/whitespace-only input, opaque-versus-unknown metadata, and full digest retention. Consume the version annotation constants created by task 1.1. Also test preservation of distinct supplied originals that normalize to the same value, and assert that absent originals, normalized equality and digest-prefix matches establish no revision identity and that no normalized-record fingerprint is produced (carries V 5.2 and the SDK part of V 5.3); actual source version, artifact URI/digest and observation-revision fixtures stay with the adopter tests named by V 5.3.
- [x] 2.7 Implement `compareVersions(a: AIAssetVersionInput, b: AIAssetVersionInput)` with independent source context and accepted trim/single-leading-`v` cleanup; test SemVer precedence, mixed-format interpreted dates, missing context, invalid/absent tokens, different schemes and unordered semver-like values returning `undefined`, without fallback-string ordering or false opaque equality.

## 3. Validation contracts

- [x] 3.1 Implement `validateAIAssetMetadata(entity: Entity, options: AIAssetMetadataValidationOptions): void` with common target metadata/version checks, builder-matching source context, required `warn` callback and `Error` failures; test missing date context, inconsistent formation, unfamiliar-scheme preservation/warnings and unchanged legacy validator/processor asset defaults.
- [x] 3.2 Implement `validateSourceLocation(entity: Entity): void` with `Error` throws for invalid source metadata, canonical self-reference equality, passive spec shape and exclusion from AI asset/version requirements; add public-signature, positive, mismatched-ref and active-reader-field tests.
- [x] 3.3 Wire dedicated passive-source Location validation separately from AI asset and ordinary Location processing, without globally enabling target asset checks; add target-host integration fixtures covering passive Locations, unchanged ordinary Location behavior and mixed legacy/target assets.
- [x] 3.4 Add `entityRef`/`kind`/`spec.type` to validation diagnostics where available and verify error output while preserving shared annotation rules and upstream `kind` validation. Diagnostic tests also verify available identity/source context and the exclusion of secrets, tokens, fabricated references and unfiltered source payloads (carries F 2.1/2.4 shared diagnostics).
- [x] 3.5 Add entity-scoped processor and provider-loop validation tests for mixed valid/invalid inputs, normal catalog outcomes for rejected/omitted records, and safe failed-collection handling under RHIDP-18848; add no batch `CatalogProcessor` API or SDK last-good retention store. These fixtures are the entity-scoped validation/isolation layer of shared conformance, reused by 4.6 and 8.4 rather than duplicated (carries F 2.1/2.3/7.1/7.3 shared cases).

## 4. `CursorStore` and delta-sync adaptations

- [x] 4.1 Implement the additional `SourceChangeStateStore` contract keyed by `providerName` and canonical `sourceRef`; keep native pagination state module-owned and legacy `CursorStore` signatures/opaque semantics unchanged. The contract gains no ACK, last-good-entity or native-pagination fields; a production durable implementation belongs only to a concrete accepted adopter that needs this additional state (carries L 1.1/1.2 contract side).
- [x] 4.2 Add source-state isolation and serialization contract tests using test stores, including ISO-8601 `lastSyncTimestamp` round trips, and preserve `InMemoryCursorStore` legacy behavior tests without claiming production durability (carries L 1.3 contract tests).
- [x] 4.3 Expose the type-only native incremental provider/page-result boundary using the selected compatible upstream package declarations, publishing the native adapter type contract over `getProviderName()`, `next(context, cursor?)` and `around(burst)` with explicit `done`/`cursor` page results (absorbs superseded task 5.1); compile fixtures must require no legacy `entities()` or new `refresh()` method; test that SDK imports do not register a module or start scheduling/database work.
- [x] 4.4 Add regression tests proving `DeltaSyncManager.getCursor()`/`clearCursor()` retain manager-scoped retrieval/deletion and start no source refresh, full mutation or sweep. Include legacy mutation-before-cursor-save, cursor-save failure followed by idempotent reprocessing on a later scheduled invocation, and token reset that starts no fetch, retry or catalog mutation and never edits native pagination state (carries L 5.2/6.1/6.4 and F 5.2/5.4/5.5 legacy-helper cases).
- [x] 4.5 Retain `ApplyDeltaOptions` `added`/`updated`/`removed`/optional-string-`nextCursor` behavior and add legacy consumer fixtures, including omitted-`cursor` preservation; do not silently relabel legacy cursors as source change tokens. Legacy `removed` fixtures cover removal of all owned assets, duplicate removals and scoped ownership without a generic tombstone/history/acknowledgment store (carries L 6.1/6.2 and F 4.3 shared delta/removal fixtures).
- [x] 4.6 Add native module integration tests for platform-owned burst/rest scheduling and page submission without a second SDK pacing policy, duplicate mutation writer or all-entities `completeScan` wrapper; verify the applied RHIDP-18848 minimum on the selected integration path. These tests are the native wiring/pacing/page-submission layer of shared conformance: test-provider pages across bursts, provider-wide completion including configured source Locations, and failed or partial attempts (including HTTP 429/5xx) handed back to Backstage without false empty completion, provider retry, wait, budget or timer, with a later scheduled attempt; reuse 3.5 fixtures (carries L 2.1–2.3/3.1–3.3/4.3 and F 1.1/1.3/3.1–3.3/5.3/7.1/7.3 shared cases).

## 5. Provider interface evolution

- ~~5.1 Publish the native adapter type contract over `getProviderName()`, `next(context, cursor?)` and `around(burst)`, with explicit `done`/`cursor` page results; compile fixtures must require no legacy `entities()` or new `refresh()` method.~~ **SUPERSEDED** by task **4.3** (issue #5875), which now owns the native adapter type contract, page-result boundary and compile fixtures. Historical only: not implemented, not an active checklist item.
- [x] 5.2 Add compatibility fixtures for existing `AIAssetEntityProvider` and `CursorStore` implementers and retain current `AsyncGenerator` `entities()`, `connect()`, optional `delta()` and `get`/`set`/`delete` signatures without forced deprecation behavior.
- [x] 5.3 Document provider identity versus source Location refs/`locationKey`, complete registered ownership scope, and aggregation/partition migration requirements in SDK code documentation; concrete provider mappings remain RHIDP-18849/RHIDP-18850. Include management annotations versus source refs and mutation ownership, and explain native provider-wide completion with configured source Location retention (carries L 9.2 completion/Location chapter).

## 6. Adapter conformance and migration readiness

- [x] 6.1 Create an SDK conformance guide covering the explicit target validator, shared builder/validator source options, provider logger warning callback, per-`kind` upstream schemas, original/version rules, passive source refs, native synchronization and entity isolation with verifiable examples. This guide and its `README` entry own the version-annotation section (constants, seven-value taxonomy, original/scheme rules; carries V 6.1), the ingestion lifecycle phases with a source-adapter decision tree (carries L 9.2 lifecycle chapter) and the shared safety chapter: record-error outcomes, failed-poll handling, normal deletions, supported recovery and the shared-minimum versus concrete-profile boundary (carries F 7.2/7.4 shared guide chapters).
- [x] 6.2 Document current-versus-target readiness examples and verify them against the accepted adoption profile when implemented; absence of `DeltaSyncManager` usage alone is not native nonconformance, and temporary gaps stay out of canonical behavior specs.
- [x] 6.3 Document legacy/native helper disposition and additional-state ownership with a compatibility/migration table matching the implemented SDK API. Include the five-concept cursor/state taxonomy with provider examples, local artifact-digest comparison and the selected digest-version role (carries L 9.1), and the `DeltaSyncManager` relationship to the Backstage incremental module (carries L 6.3 README).
- [x] 6.4 Carry pending catalog architect/maintainer approvals into implementation migration documentation unless actual approval evidence closes them.

## 7. Native integration code documentation

- [x] 7.1 Document SDK native provider registration and target-host prerequisites in the package `README`, including the upstream module, extension point, compatible dependencies, packaged migrations and separately gated ai-integrations adoption, with the Backstage/SDK/source-adapter ownership boundary table from lifecycle Decision 3 (carries L 9.3).

## 8. Verification

- [x] 8.1 Add and run SDK type-check fixtures for native provider, per-operand comparison and explicit target validation contracts alongside retained legacy provider/store interfaces; run workspace `tsc:full` to verify public type compatibility.
- [x] 8.2 Generate and verify the implemented public API reports with `yarn tsc:full` and `yarn build:api-reports:only`, including accurate compatibility/release notes for changed contracts (carries F 7.2 API reporting).
- [x] 8.3 Run the SDK unit suite against implemented version, target/legacy validation and legacy delta behavior; retain fixtures for all supported source formats, comparison cleanup and warning/error boundaries.
- [x] 8.4 Add SDK conformance integration fixtures that exercise explicit adopter target validation with source context and provider-owned warnings, native extension-point wiring, and provider-wide completion/source Locations under the accepted RHIDP-18848 policy; keep runtime qualification evidence separate from planning checks. These fixtures are the adopter-facing public-contract layer of shared conformance, reusing 3.5/4.6 fixtures and covering multiple sources, unread pages, valid short final pages, valid empty collections and completed scans with individually rejected records (carries L 2.1/2.3/3.2/3.3 and F 1.1/1.3/1.4/3.1/7.1/7.3 shared cases).
- [x] 8.5 Finalize SDK code documentation and migration examples against implemented APIs and accepted task-linked tests, running workspace formatting and link checks for those delivered documents. Include JSDoc for the version taxonomy and comparison constraints (no cross-scheme or fallback-string ordering) and the narrowed safety/ownership contract on new public APIs (carries V 6.1–6.2 finalization and F 7.2), and reference the later A 7.4 `annotation-specification.md` closeout without waiting for consumers (carries the SDK reference for V 6.4).

## December 11 source-navigation addition

The shared metadata/conformance implementation now also includes
`AIAssetSourceRelationsProcessor`, common relation constants, legacy no-op
coverage and a real catalog test of relation replacement/deletion. This is
additional source-correlation behavior, not stricter legacy validation or a
new synchronization framework. Concrete host registration belongs to adoption.
