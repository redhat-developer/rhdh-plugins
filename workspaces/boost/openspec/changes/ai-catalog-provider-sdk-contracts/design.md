# Design: AI Catalog Provider SDK Contracts

Implementation-status note (December 9, 2026): this design preserves the
planning baseline accepted at `9bdd4ec0ce40b57948195b1278b5c03081bd823c`;
its docs-only scope below describes RHIDP-18847. SDK implementation is now
tracked by [RHIDP-19956](https://redhat.atlassian.net/browse/RHIDP-19956) and
[tasks.md](tasks.md#tasks-ai-catalog-provider-sdk-contracts), which records
delivered and outstanding work. No accepted behavior is redefined here.

## Canonical Touchpoints

Change type: **docs-only** planning. No PRD, ADR or implemented
`openspec/specs/` document is modified. Sibling contracts listed in the
[proposal](proposal.md) are inputs; their accepted semantics remain authoritative.

## Context

[RHIDP-18847](https://redhat.atlassian.net/browse/RHIDP-18847) owns shared and
per-kind SDK contracts under RHIDP-18839. The SDK v2.0.1 exports annotation
constants, `AIAssetEntityProvider`, delta/cursor types, validators and a version
normalizer. Its `entities()` method returns `AsyncGenerator<Entity>`; its
`connect()` takes no catalog connection argument. It is not Backstage's native
incremental provider interface. No active in-repository provider currently uses
`DeltaSyncManager`, but external consumers of published exports remain possible.

Evidence: [SDK entry point](../../../plugins/ai-catalog-entity-provider-sdk/src/index.ts),
[legacy provider interface](../../../plugins/ai-catalog-entity-provider-sdk/src/AIAssetEntityProvider.ts),
[delta helper/store](../../../plugins/ai-catalog-entity-provider-sdk/src/DeltaSyncManager.ts),
[normalizer](../../../plugins/ai-catalog-entity-provider-sdk/src/normalizeAIAssetVersion.ts),
[single-entity catalog processor](../../../plugins/ai-catalog-entity-provider-sdk/src/AIAssetValidator.ts),
and [current taxonomy](../../../plugins/ai-catalog-common/src/aiAssetTaxonomy.ts).
`boost-common` is a stale package reference for this checkout; the active
taxonomy package is `ai-catalog-common`.
Inherited workspace guidance cleanup is tracked in
[#5806](https://github.com/redhat-developer/rhdh-plugins/issues/5806).

Backstage baselines are Boost **1.57.4** and ai-integrations **1.57.4**
(ai-integrations reverified 2026-12-08 after its upgrade), against their
[Boost](../../../backstage.json) and
[ai-integrations](../../../../ai-integrations/backstage.json) manifests.
The [accepted lifecycle design](../ai-catalog-incremental-ingestion/design.md)
records the evaluated native module v0.9.1 API and per-workspace installation,
dependency and host/runtime qualification gates. No module was installed by
that planning work; the SDK now has the declaration dependency and shared test
host documented in its README. Production-host qualification remains adoption
work.

## Goals / Non-Goals

Define implementable SDK boundaries and compatibility, preserving accepted
metadata/version/lifecycle semantics. Production code, package publication,
provider migration and concrete adoption profiles remain outside this story.
The RHIDP-18848 minimum is applied to the SDK contracts; no separate universal
recovery/retention policy is designed here. Architect/maintainer approvals remain
pending unless separately evidenced.

## Decisions

### Decision 1: Shared annotation rules, upstream kind schemas

The three required AI asset annotations use common validation independent of
kind. Kind-specific structural validation remains with the catalog's applicable
upstream schemas/processors, rather than a duplicated SDK kind validator.

Retain `validateAIAssetEntity(entity)` and `AIAssetValidator`'s existing asset
validation behavior: the current annotation/category checks do not start
rejecting legacy source strings or requiring version-scheme annotations.
Adopting providers explicitly call the new
`validateAIAssetMetadata(entity: Entity, options: AIAssetMetadataValidationOptions): void`.
This separate export enforces target metadata before emission; adding it does
not globally switch a mixed catalog to target asset validation.

`AIAssetMetadataValidationOptions` has optional
`sourceOptions?: VersionSourceOptions` and required
`warn: (message: string) => void`. Providers pass the same source options used
by `buildVersionAnnotations`, including declared date format and digest
selection. Strict date validation fails with `Error` if the required format is
missing. It does not infer formats, query the catalog or add another annotation.
Invalid target metadata throws `Error`; valid metadata returns normally.
Recoverable warnings, including unfamiliar external schemes, are delivered
through the supplied callback with entity context and preserve the input.
Providers bind it to their existing Backstage logger. The new validator does
not construct a logger, write directly to the console or silently drop warnings.

| Mapping                                 | Kind-specific responsibility                                                                           |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `AiResource` / `agent`, `skill`, `rule` | Source mapping and applicable upstream resource schema; coordinate agent evolution with RHIDP-16557.   |
| `AiModelServerAPI` / `ai-model-server`  | Preserve the current server/model API structure and source mapping.                                    |
| `API` / `mcp-server`                    | Preserve MCP API schema and native source fields.                                                      |
| Passive source `Location`               | Separate source-record validation under RHIDP-18844, without AI asset/version annotation requirements. |

Category annotation values such as `ai-model` and `model-server` are not
alternative `spec.type` spellings for `AiModelServerAPI`. Schema evolution and
provider-specific required fields need explicit compatibility evidence; this
story does not invent a grace-period schema override.

Dedicated source validation exports `validateSourceLocation(entity: Entity): void`,
using `Entity` from `@backstage/catalog-model`. It returns normally for valid
passive source metadata and throws `Error` for invalid source metadata, matching
the existing `validateAIAssetEntity` convention.

### Decision 2: Classification preserves the accepted version taxonomy

Export `AIAssetVersionScheme`, `VersionSourceOptions`, `classifyVersionScheme`
and `buildVersionAnnotations`. Options document supported date interpretation
and digest algorithms. The initial date parser catalog is `YYYYMMDD`,
`YYYY-MM-DD`, `YYYY-DD-MM`; the initial digest algorithm is `sha256`.
Omitted date context does not enable locale/pattern guessing.

The [accepted version contract](../ai-catalog-version-semantics/specs/ai-catalog-version-semantics/spec.md)
controls classification after documented surrounding-whitespace cleanup:
strict/decorated SemVer, dotted-numeric semver-like values, validated dates in
the declared supported format, full 40-character lowercase commits, supported
algorithm-qualified digests, other meaningful tokens as opaque, and absent or
blank tokens as unknown. Short hex and bare 64-hex strings remain opaque;
malformed dates/digests must not fall through into short-hash heuristics.

Use a TS string union for known schemes, with runtime validation independent
of representation. Union expansion is not automatically non-breaking:
exhaustive consumers must be assessed under Decision 10.

### Decision 3: Complete normalization and comparison policy

`classifyVersionScheme(rawVersion: string | undefined, options?: VersionSourceOptions)`
returns all seven schemes, including unknown. `buildVersionAnnotations` accepts
the same input/context, classifies the cleaned original before normalization,
and preserves it whenever it differs from the normalized value. Missing/blank
inputs omit the original annotation; opaque inputs retain their meaningful token.

| Scheme/input                                                                   | Selected target normalized representation                          |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| Strict SemVer                                                                  | Pass through the valid token, including prerelease/build metadata. |
| One leading lowercase `v` followed by valid SemVer                             | Strip that one `v`; scheme remains `semver`, original preserved.   |
| Semver-like, two canonical numeric segments without leading zeroes except zero | Append `.0`, e.g. `2.1` becomes `2.1.0`.                           |
| Other semver-like dotted numbers                                               | `0.0.0-unknown`; preserve original and scheme `semver-like`.       |
| Valid date in the declared supported format                                    | `0.0.0-YYYYMMDD` using the interpreted calendar date.              |
| Full lowercase 40-hex commit                                                   | `0.0.0-<full-hash>`.                                               |
| Supported `sha256:<64 hex>` digest                                             | `0.0.0-digest.<first12 lowercase digest hex>`.                     |
| Opaque nonempty token                                                          | `0.0.0-unknown`; retain the opaque original and scheme.            |
| Unknown input                                                                  | `0.0.0-unknown`; omit original and use scheme `unknown`.           |

This explicitly selects the normalized fallback for future SDK adoption; it
does not change the existing skills normalizer or deployed entity identities
in this PR. Digest truncation is display normalization, never an identity,
integrity or deduplication key. Preserve the full supported digest/original;
local digest content comparison remains permitted under RHIDP-18846.

New builder/validator helpers may share private target-normalization rules;
they must not silently change the existing public normalizer before its planned
major release. Adopters pass the actual source token or absence to the builder,
not a pre-filled fallback that would disguise absence as a declared SemVer.

Export `AIAssetVersionInput` with `rawVersion: string | undefined`,
`scheme: AIAssetVersionScheme` and optional `sourceOptions?: VersionSourceOptions`.
`compareVersions(a: AIAssetVersionInput, b: AIAssetVersionInput)` returns
`-1 | 0 | 1 | undefined`. Each operand uses its own source context; two date
operands may use different declared supported formats. Missing required date
context, invalid inputs, a declared scheme inconsistent with its source token,
or different schemes return `undefined`. Neither operand lends its format to
the other. Comparison applies the same documented surrounding-whitespace
cleanup and exactly-one-lowercase-`v` handling as classification; for example,
`' v1.2.3 '` precedes `'1.3.0'`, while `'vv1.2.3'` is invalid for SemVer ordering.

SemVer uses SemVer precedence, and dates compare interpreted calendar dates.
Invalid inputs or unordered schemes (`semver-like`, `commit`, `digest`,
`opaque`, `unknown`) return `undefined`, not a false assertion that different
values are equal. This preserves RHIDP-18845's
[comparison and ordering constraints](../ai-catalog-version-semantics/specs/ai-catalog-version-semantics/spec.md#requirement-comparison-and-ordering-constraints):
even convertible two-segment semver-like tokens have no defined ordering.
Appending `.0` is a normalization rule only; it does not change the source scheme
or authorize comparison of the normalized fallback as SemVer.
There is no cross-scheme comparator. Use original tokens/context, not fallback
strings as an invented ordering domain.

These normalizer behavior changes require a future **major** SDK release and
consumer migration tests. Additive helper exports may land separately without
silently changing v2 behavior. No fallback string creates source identity,
revision uniqueness or runtime compatibility evidence.

### Decision 4: Native pagination and additional source state are separate

This resolves the SDK handoff from RHIDP-18846's
[five-concept cursor/state taxonomy](../ai-catalog-incremental-ingestion/design.md#decision-1-five-concept-cursorstate-taxonomy).
`SourceChangeStateStore` addresses concept 2, the cross-scan source change token,
only when an accepted change feed requires additional state. Native pagination
(concept 1) and mark/sweep state (concept 5) remain platform-owned. Artifact
digests (concept 3) and observation revisions (concept 4) retain their distinct
roles; neither is relabeled as a change-feed token without verified semantics.
Native-only enumeration does not require a second source-token store.

Native pagination cursors and marks belong to the installed incremental module.
The SDK must not copy them into a second CursorStore. If an adapter consumes a
verified server-side change feed, export `SourceChangeStateStore` with
`get(key)`, `set(key, state)`, `delete(key)`. The key is
`{ providerName, sourceRef }`, where sourceRef is the canonical configured
Location entity reference; state is `{ token, lastSyncTimestamp }`.
`lastSyncTimestamp` is an ISO-8601 string for the last successful source sync,
following the existing `CursorState.lastSyncTimestamp` format convention.
Get resolves to the stored state or undefined; set/delete resolve to void.
Tokens are JSON-serializable strings with documented changed-record semantics.
An ETag alone does not establish such a feed.

Retain the existing `CursorStore.get/set/delete(locationKey)` and legacy
`CursorState` unchanged. Legacy opaque cursors are not silently relabeled as
change tokens. Migration must establish their actual meaning before transferring
state; serialization, acknowledgment and commit/replay boundaries are qualified
under RHIDP-18848; concrete legacy-consumer interpretation, storage and migration
wiring remain in RHIDP-18849/RHIDP-18850 before state is transferred. No new
required `CursorStore.clear` method is introduced.

### Decision 5: Native incremental adapter boundary

Export a type-only `AIAssetIncrementalEntityProvider<TCursor, TContext>` alias
of Backstage's `IncrementalEntityProvider<TCursor, TContext>` and re-export
`EntityIteratorResult` for its page results. Adapters implement
`getProviderName()`, `next(context, cursor?)`, and `around(burst)`; results use
explicit `done` and `cursor` semantics. Provider modules register through
`incrementalIngestionProvidersExtensionPoint.addProvider({ provider, options })`
with the upstream incremental module installed in the host.

The platform owns native scheduling, time-bounded burst/rest pacing, cursor/mark
storage, delta submission and sweep. Native completion covers the entire
registered ownership scope and marks all configured passive source Locations,
including empty sources. A provider must not run a parallel mutation/scheduler
loop or collect every page into `completeScan(allEntities)` for this native path.
Telemetry signals do not authorize deletion or independently trigger a sweep.
Optional upstream event deltas follow the RHIDP-18848 minimum; adoption profiles
verify the selected source's event-delivery and reconciliation semantics.

### Decision 6: Durable state ownership follows the selected integration

Native module tables/migrations remain module-owned. Only concrete sources that
need additional token/protocol state require an explicitly owned durable store;
a generic cache is not proof of crash durability. SDK interfaces remain separate
from host database initialization. Adoption profiles supply concrete storage
and migration wiring for accepted additional state, not duplicate native
ingestion tables. `SourceChangeStateStore` covers verified source tokens only;
it gains no acknowledgment or last-good entity fields. Existing acknowledgment
protocols remain source-specific. `InMemoryCursorStore` remains development/test-only.

### Decision 7: Legacy delta helper remains available, not mandatory

`DeltaSyncManager.applyDelta`, `getCursor`, `clearCursor`, `CursorStore` and
`InMemoryCursorStore` retain their existing signatures and behavior.
`applyDelta` retains `updated?` and the optional string `nextCursor`; absent
nextCursor leaves legacy state unchanged. `clearCursor()` deletes the manager's
construction-time locationKey state; it neither starts source work nor clears
unrelated sources. No `completeScan`, `PacingPolicy` or mandatory ScanSignal API
is selected. Future deprecation requires an evidenced migration and semver plan.

### Decision 8: Preserve the legacy interface; expose native types separately

Do not add required `refresh()` or change legacy `connect()`/`entities()`.
The existing interface remains a legacy compatibility surface, with its actual
`AsyncGenerator<Entity>` return type documented. Native adapters use Decision 5
instead of pretending the legacy interface is the upstream contract.
Full-refresh exceptions require the explicit justification already required by
RHIDP-18846; direct legacy mutation use is not by itself a failure of the native
path before an adapter has migrated.

### Decision 9: Provider identity, source partitioning and local readiness

A registered native provider may own one or multiple configured logical sources.
Its complete ownership scope, identified by stable `getProviderName()`, is the
sweep boundary. Per-source state uses source Location refs; `locationKey` remains
a conflict-resolution key, not a separate provider identity/sweep partition.
Concrete aggregation/partition and ownership migration are documented per
adoption profile. Preserve current identity or plan its migration explicitly.

| Current OGX evidence                                         | Planning readiness                                                                                 |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| Required annotation trio exists                              | Baseline presence conformant; target source refs need adoption work.                               |
| No scheme/original annotations or passive source Locations   | Adaptable, subject to accepted metadata/version contracts.                                         |
| Current direct full mutations, no native module registration | Native adoption remains RHIDP-18849; absence of DeltaSyncManager is not the conformance criterion. |
| Architect/maintainer approvals                               | Pending unless separately evidenced.                                                               |

This is point-in-time change-local evidence, not an enduring OGX requirement.
Do not promote it into the implemented OGX specification.

### Decision 10: Public boundary and compatibility classification

The existing package entry point is the compatibility baseline. Keep its actual
exports, including `AI_ASSET_CATEGORIES` and existing option/state types.
New public types include `AIAssetVersionInput` and
`AIAssetMetadataValidationOptions`; the new target metadata validator is
`validateAIAssetMetadata`. Its stricter rules do not change the existing asset
validator exports or their defaults.
Internal schemas/regex/diagnostic utilities are already absent from that entry
point; do not call their hypothetical removal a performed compatibility change.
The active taxonomy dependency is `ai-catalog-common`; SDK consumers can use
its `AI_ASSET_SPEC_TYPES` re-export without a backend/provider dependency.

Native type re-exports require compatible published declarations from the
selected incremental module; a type-only import must not register/start the
module. Record the dependency/host qualification gates from RHIDP-18846,
including ai-integrations' separate baseline, before adoption.

| Change                                                                 | Compatibility treatment                                                                               |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Independent helper/type exports preserving existing inputs/outputs     | Minor when consumer fixtures prove compatibility.                                                     |
| Required interface/store method; removed/renamed export; narrowed type | Major with explicit migration. None is required by the legacy integration selected here.              |
| Changed existing normalization or validation semantics                 | Major with behavior/consumer fixtures; normalization table targets a later major release.             |
| Expanded output union                                                  | Assess exhaustive consumers; representation as a string union does not guarantee minor compatibility. |
| Documentation/behavior-preserving bug fix                              | Patch subject to verification.                                                                        |

## Risks / Trade-offs

- Native declaration/host compatibility remains a qualification gate; no
  runtime deployment or architect approval is established by source inspection.
- Normalizer output migration may affect consumers. Preserve native identity
  inputs and exercise SDK/skills behavior in adoption profiles before switching.
- Source failures, partial scans, event ordering, replay and deletion eligibility
  remain RHIDP-18848. Its confirmed smaller minimum accepts normal catalog
  outcomes for individually skipped records, permits valid empty reconciliation,
  and leaves extra platform guards optional; no SDK retention/retry/coordination
  subsystem is implied.
- Native ownership must cover every aggregated source; partition changes need
  migration evidence and cannot be inferred from `locationKey`.

## Open Questions

The RHIDP-18848 minimum failure/recovery/removal contract is applied here.
Concrete source-specific replay/acknowledgment protocols, necessary additional
storage, rollout and rollback remain RHIDP-18849/RHIDP-18850. Host runtime
qualification and architect/maintainer approvals remain pending. Calendar
validation and the leading-v classification are already settled by RHIDP-18845
and are not reopened as implementation-time choices.

### December 11 source-navigation addition

Export `AIAssetSourceRelationsProcessor` and re-export common
`RELATION_SOURCED_FROM` / `RELATION_SOURCE_OF` constants. Register the processor
once per catalog host; the Boost OGX module supplies that registration. It emits
both provenance directions from the asset, leaving the legacy validator
unchanged. Canonical full Location references and recognized AI categories opt
in; legacy source labels and Locations are no-ops. Relation cleanup follows
Backstage processing, not a source-side inventory query. This implements the
maintainer's visible-source correction in metadata-provenance.
