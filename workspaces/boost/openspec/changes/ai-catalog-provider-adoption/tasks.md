# Provider adoption implementation tasks

**Status: RHIDP-19957 code, tests and documentation complete in PR #5897; 19 active OGX tasks.**
ID 1.9 is retired by the December 10 maintainer scope correction, not completed.
Only native incremental providers are shipped. Historical planning acceptance
is recorded separately in [acceptance-checklist.md](acceptance-checklist.md).

This Boost execution change owns concrete OGX code, tests and documentation.
[SDK contracts](../ai-catalog-provider-sdk-contracts/tasks.md) own shared SDK
implementation. The [ai-integrations execution change](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md)
owns model-catalog/MCP/skills adoption under RHIDP-19958. Their x.y tasks are
checklists within one coding Jira per workspace-qualified change, not individual
Jira stories. Transferred V/L/F references retain the unique requirements from
the version/lifecycle/safety ownership maps.

Accepted planning baseline: `43ea825b75a0bf99ae0fd9b40742af89d360fe90`, containing
#5876 (#5874), #5878 (#5875), SDK #5881 and normalizer #5890. This implementation
also applies the maintainer's December 10 native-only correction. Complete tasks
only after their code, tests, documentation and required qualification exist.
No deployable RHDH host qualification or owner acceptance is inferred from
planning acceptance or a development-backend fixture.

Canonical touchpoint: task 3.3 reconciles the existing
[OGX capability](../../specs/ogx-entity-provider/spec.md); no second permanent
adoption capability is introduced. Boost model smoke (1.1/1.7 plus 3.1/3.4)
gates RHIDP-19958 NPX qualification, not all ai-integrations development.

## 1. OGX model provider native adoption

- [x] 1.1 Implement native `AIAssetIncrementalEntityProvider` adapter for `OgxModelEntityProvider`: `next()`/`around()` with single-page completion, `getProviderName()` returning `ogx-model-entity-provider`, register via `incrementalIngestionProvidersExtensionPoint.addProvider()`
- [x] 1.2 Extend `readOgxEntityProviderConfig` to read `serverVersion` from `ai-catalog.entityProviders.ogx.serverVersion`; add `serverVersion` to `config.d.ts` declaration; pass the source string or `undefined` to `buildVersionAnnotations` without prefilling a synthetic fallback
- [x] 1.3 Add `rhdh.io/ai-asset-version-scheme` and conditional `rhdh.io/ai-asset-version-original` annotations to model entity; migrate `rhdh.io/ai-asset-source` from bare `ogx` to Location entity reference
- [x] 1.4 Emit passive `kind: Location` entity for the OGX model source with `spec: {}` and `rhdh.io/ai-source-ref` self-reference matching asset source annotation; validate it with `validateSourceLocation`, separately from assets; it is removed normally after source deconfiguration and never makes a failed read complete (carries F 4.2)
- [x] 1.5 Implement native failed-read versus valid-empty distinction: failed `/v1/models` fetch reports failure without a completed native page; valid zero-models response produces one aggregate entity with empty `spec.models.available`; malformed individual model entries logged and skipped with valid peers emitted
- [x] 1.6 Integrate SDK `validateAIAssetMetadata` for model entities with the builder's source options and a warning callback bound to the provider logger
- [x] 1.7 Unit and integration tests for model native adapter: registration, single-page completion, metadata/version/source annotations, Location emission, `serverVersion` config reading, failed-read safety, valid-empty handling, per-record isolation; also declared versus absent `serverVersion` without a synthetic fallback (carries V 5.3), HTTP 429/5xx failed reads returning control to Backstage without provider retry or false empty completion (carries F 3.3), Location removal after deconfiguration (carries F 4.2) and diagnostics without secrets or unfiltered payloads (carries F 2.4)
- [x] 1.8 Code documentation for model provider adoption changes: native adapter, `serverVersion` resolution, metadata compliance, safety guarantees; include an `app-config` example for `ai-catalog.entityProviders.ogx.serverVersion` (carries V 6.3)
- ~~1.9 Implement and qualify a separately deployable ordinary rollback build/version.~~ **RETIRED — December 10 maintainer scope correction.** No classic fallback is shipped; failed-read and restart safety remain native tasks 1.5/1.7/3.2.

## 2. OGX agent provider native adoption

- [x] 2.1 Implement native `AIAssetIncrementalEntityProvider` adapter for `OgxAgentEntityProvider`: `next()`/`around()` with single-page config-backed completion, `getProviderName()` returning `ogx-agent-entity-provider`
- [x] 2.2 Add `rhdh.io/ai-asset-version-scheme` and conditional `rhdh.io/ai-asset-version-original` annotations to agent entities; migrate `rhdh.io/ai-asset-source` from bare `ogx` to Location entity reference
- [x] 2.3 Emit passive `kind: Location` entity for the OGX agent configuration source with `spec: {}` and `rhdh.io/ai-source-ref` self-reference; ensure Location persists through valid-empty agent enumeration and is removed normally after source deconfiguration (carries F 4.2); use `validateSourceLocation`
- [x] 2.4 Detect/log colliding sanitized agent names and omit the colliding records while emitting valid peers; preserve names without order-dependent winners, silent renaming or a last-good store; add collision fixtures
- [x] 2.5 Integrate SDK `validateAIAssetMetadata` for agent entities with the builder's source options and a warning callback bound to the provider logger
- [x] 2.6 Unit and integration tests for agent native adapter: registration, single-page config completion, metadata/version/source annotations, Location emission, valid-empty config handling, per-agent isolation, Location removal after deconfiguration (carries F 4.2)
- [x] 2.7 Code documentation for agent provider adoption changes: native adapter, metadata compliance, collision limitation, config-backed safety

## 3. Cutover, integration, and canonical update

After the provider-adapter work, the integration order is **3.1 → 3.4 → 3.2 → 3.3**. Task IDs stay stable for later coding-story mapping; numeric order
does not override these dependencies.

- [x] 3.1 Wire exclusive native registration for both providers with their existing catalog provider names and locationKeys; remove the legacy scheduler registration from that path without adding another coordinator
- [x] 3.2 After tasks 3.1 and 3.4, implement integration tests for cutover: identity preservation (entity names, namespace, `locationKey`), ownership/provenance distinction, successful final legacy baseline before first native scan, quiescent stop/start deployment and Backstage-owned native restart recovery; also idempotent replay of owned upserts/removals without exactly-once or source-ordering claims (carries F 5.5) and a provider rename that does not transfer catalog ownership (carries F 6.3)
- [x] 3.3 Update the existing canonical OGX specification at `openspec/specs/ogx-entity-provider/spec.md` with adopted native registration, metadata/version/Location behavior, and safety requirements; incorporate this change-local profile and reconcile its delta before sync/archive without creating a second canonical OGX capability. Document native-only deployment, metadata/policy/filter migration, cutover preconditions and normal native restart recovery; do not promise a classic fallback or qualified downgrade
- [x] 3.4 Wire the native registration into the existing OGX package and development backend: compatible dependencies/upstream services and migration assets, startup-configured options and legacy refresh-to-rest mapping, with the standalone schema and documentation. Verify automated host-startup fixtures register both providers, run upstream migrations before scheduled invocation and schedule once per stable provider identity without provider retry/scheduler code (carries L 7.2/7.3/8.3 and F 6.1). Reuse the existing export/publication pipeline; installed-plugin/dev-cluster validation is operational maintenance outside RHIDP-19957, not a separate implementation PR or coding completion gate.

## PR #5897 closeout and follow-up boundary

The maintainer assigned remaining 1.7/2.6 coverage, 3.2 replay/rename fixtures
and 3.3 canonical reconciliation to PR #5897. These artifacts and task 3.4's
package/configuration/development-host integration are delivered here. On
December 11 the maintainer clarified that publishing/exporting the new versions,
updating the dev cluster and testing the installed plugins use the existing
maintenance pipeline outside RHIDP-19957. That operational work does not require
a separate implementation PR or keep this coding story open; findings become
bugs or new Jiras. All 19 coding tasks are complete, pending PR merge. This does
not claim published-plugin deployment success or archive the release change.

## Implementation record (RHIDP-19957)

The checklist above is the current implementation contract. The original
planning wording and previous decisions remain in the append-only journal.
Local real-catalog fixtures use SQLite and the same kind modules as the Boost
development backend; they do not qualify RHDH dynamic-plugin deployment.

| Task          | Status                                    | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1, 2.1, 3.1 | Complete                                  | Native adapters `OgxModelEntityProvider`/`OgxAgentEntityProvider` (`around()` builds the page, `next()` returns `done: true` without a cursor). `module.ts` registers both providers only through `incrementalIngestionProvidersExtensionPoint`, with no provider scheduler task; the existing catalog-processing extension point registers the shared source-relations processor. Tests: `OgxModelEntityProvider.test.ts`, `OgxAgentEntityProvider.test.ts`, `module.integration.test.ts`. |
| 1.2           | Complete                                  | `config.ts` reads `serverVersion` (raw value, or `undefined` when blank). Declared in `config.d.ts`. Tests: `module.test.ts`.                                                                                                                                                                                                                                                                                                                                                               |
| 1.3, 2.2      | Complete                                  | `ogxEntities.ts` builds version annotations with `buildVersionAnnotations` from raw values, with no synthetic fallback. Source annotations use Location references. Tests cover declared, absent, prefixed, date-shaped and opaque versions.                                                                                                                                                                                                                                                |
| 1.4, 2.3      | Complete                                  | Passive Locations `ai-source-ogx-models`/`ai-source-ogx-agents` (`spec: {}`, self-referencing `rhdh.io/ai-source-ref`) validated with `validateSourceLocation`. Unit tests cover source equality, safe descriptions and Location-only valid-empty agent pages. Removal after deconfiguration is covered by the SQLite fixture under 1.7/2.6.                                                                                                                                                |
| 1.5           | Complete                                  | `OgxModelSource` throws on network errors, non-2xx and malformed bodies, and skips malformed entries by index. Valid empty lists keep the aggregate. Tests cover 429, 503, network, unreadable and unexpected-shape reads with no completed page and exactly one request.                                                                                                                                                                                                                   |
| 1.6, 2.5      | Complete                                  | `toValidatedPage` uses `validateAIAssetMetadata` with `OGX_VERSION_SOURCE_OPTIONS` and a logger-bound `warn`. Tests: `ogxEntities.test.ts` (rejected-record isolation, unfamiliar-scheme warning).                                                                                                                                                                                                                                                                                          |
| 2.4           | Complete                                  | `buildAgentPage` omits every colliding sanitized name and logs its IDs, independent of order. Tests: collision fixture in `OgxAgentEntityProvider.test.ts`.                                                                                                                                                                                                                                                                                                                                 |
| 1.8, 2.7      | Complete                                  | Package `README.md`, JSDoc, `config.d.ts`, and the `serverVersion` example in the workspace `app-config.yaml`.                                                                                                                                                                                                                                                                                                                                                                              |
| 1.7, 2.6      | Complete                                  | Model/agent unit coverage plus `nativeHost.integration.test.ts`: valid-empty agents retain their Location; unloading the OGX module on catalog restart with default orphan-provider cleanup removes both providers' assets and passive Locations. The real catalog/SQLite fixtures pass; no production cleanup code is added.                                                                                                                                                               |
| 3.4           | Complete — source/development integration | Existing OGX package depends on the compatible incremental module; development backend installs it once. Config schema/reader/options wiring and documentation are present. `nativeHost.integration.test.ts` verifies upstream migrations before invocation, one task per provider and no legacy `:refresh` task. Existing publication/dev-cluster validation proceeds outside this coding story.                                                                                           |
| 3.2           | Complete                                  | Cutover/restart/failure recovery and SQLite replay/rename cases pass: real OGX page upserts and owned removals preserve survivor UIDs; renamed ownership cannot take over roots with conflicting keys. These are repository integration tests, not claims about an installed-plugin rollout.                                                                                                                                                                                                |
| 3.3           | Complete — artifacts reconciled           | Canonical behavior and MODIFIED delta requirements agree; design D18 maps all eight former profile groups. Source/config/TLS/deconfiguration guidance matches delivered behavior. Maintainer merge/release review remains normal workflow; deployment maintenance is not an unfinished coding task. No sync/archive is performed.                                                                                                                                                           |

**OGX model smoke evidence for the NPX qualification milestone:** the
native model adapter tests (single page, metadata, failed reads, valid
empty) and the native registration tests pass. The real-host model smoke
(the `nativeHost.integration.test.ts` host fixture) passes locally with the real catalog, model-server and agent kind modules,
and SQLite. Published-plugin rollout validation uses the existing maintenance pipeline outside RHIDP-19957.

## ai-integrations handoff

The [workspace-local adoption tasks](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md) own model-catalog, MCP and
SkillsCatalogProvider (NPX shipping path, OCI demo imports). They are not additional Boost tasks. The shared contracts and
inventory stay in Boost; no task is completed or cancelled by this move.

## December 11 maintainer source-navigation correction

Existing OGX source tasks 1.4/2.3 also include registering the shared SDK
source-relations processor and proving persisted `sourcedFrom` / `sourceOf`
links for both OGX kinds. Matching annotations alone are insufficient. The
source-relations entity card provides navigation in both directions. Shared
processor code/tests live in the SDK and relation constants in common; no new
provider writer or scheduler is introduced.

The frontend card implementation, tests and documentation are tracked as the
maintainer-directed source-navigation addition under
[RHIDP-19957](https://redhat.atlassian.net/browse/RHIDP-19957) /
[PR #5897](https://github.com/redhat-developer/rhdh-plugins/pull/5897), outside the
19-item OGX provider checklist above. Its owning capability is the
[AI Catalog entity extensions delta](specs/ai-catalog-entity-extensions/spec.md):
`SourceRelationsCard.tsx` and `SourceRelationsCard.test.tsx` supply both navigation
directions and unrelated-entity coverage, with the NFS card extension, API report,
translations and package README delivered in the same PR. This completed
frontend addition creates no separate provider task or future implementation
backlog. Published-plugin deployment validation follows the maintenance boundary above.
