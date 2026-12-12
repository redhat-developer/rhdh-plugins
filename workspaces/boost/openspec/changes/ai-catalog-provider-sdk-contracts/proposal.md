# Proposal: AI Catalog Provider SDK Contracts

Implementation-status note (December 9, 2026): this proposal retains the
docs-only planning scope accepted at
`9bdd4ec0ce40b57948195b1278b5c03081bd823c`. The later coding story
[RHIDP-19956](https://redhat.atlassian.net/browse/RHIDP-19956) authorizes SDK
implementation, whose current-release delivery and approved task 2.4 deferral
to RHIDP-20014 are tracked in
[tasks.md](tasks.md#tasks-ai-catalog-provider-sdk-contracts). RHIDP-20014 has
since delivered task 2.4 as a major SDK release. This note does not
change accepted contracts or claim runtime qualification.

## Why

[RHIDP-18847](https://redhat.atlassian.net/browse/RHIDP-18847) defines SDK
contracts that consume the accepted provider inventory, metadata, version and
incremental-ingestion plans from RHIDP-18843 through RHIDP-18846. The recovered
SDK is a compatibility baseline, not a replacement for Backstage's native
incremental-ingestion lifecycle.

## What Changes

- Specify shared AI annotation/version validation and per-kind schema/mapping
  responsibilities, preserving `AiResource`, `AiModelServerAPI` and `API`.
- Add explicit target metadata validation for adopting providers, with shared
  source context and caller-owned warnings; retain legacy asset validation
  behavior for existing consumers and mixed catalogs.
- Define public exports, dependency direction and compatibility against the
  actual SDK v2.0.1 entry point and `ai-catalog-common` taxonomy package.
- Specify version helper APIs and complete normalization rules while preserving
  the RHIDP-18845 classification/original-value contract.
  Comparison interprets each operand using its own source context and the
  accepted whitespace/single-leading-`v` cleanup rules.
- Define a native provider type boundary over Backstage's incremental provider,
  leaving native scheduling, pagination state, marks, pacing and mutations to
  the installed module. Additional source change-token state has a separate
  explicitly scoped contract.
- Retain existing legacy helper/interface APIs, identify actual breaking
  behavior changes, and document consumer migration and conformance evidence.
- Keep point-in-time OGX readiness evidence in this change's design.
- Add the December 11 `AIAssetSourceRelationsProcessor` and common relation
  constant re-exports under RHIDP-19957. The opt-in processor is registered
  once by the host and leaves legacy validation and SDK import side effects
  unchanged; concrete adoption owns host wiring and source navigation.

## Capabilities

### New Capabilities

- `sdk-public-api`: Package boundaries, exports and compatibility policy.
- `sdk-validation-contracts`: Shared annotations, passive Locations, upstream
  kind validation and per-entity error isolation.
- `sdk-version-integration`: Version classification, normalization, original
  preservation and comparison APIs.
- `sdk-delta-sync-contracts`: Native adapter and additional source-state
  boundaries, with the restored delta helper retained for legacy consumers.
- `sdk-adapter-conformance`: Conformance and migration-readiness criteria.

### Modified Capabilities

None. No implemented provider specification is changed by this planning PR.

## RHIDP-18848 Planning Revision

The later [minimum safety contract](../ai-catalog-ingestion-safety/proposal.md#sibling-planning-contract-revisions)
revises this change's per-entity isolation, complete ownership scope/source
Locations, and separate source-token state requirements, corresponding design
text, and future task 3.5. Individual record rejection follows normal catalog
outcomes; complete valid enumeration permits legitimate removals, including all
assets. Failed/incomplete collection reads cannot authorize sweeping.
Additional platform guards remain optional, source-specific acknowledgment
protocols conditional, and no universal SDK replay or last-good store is added.

## Canonical Touchpoints

Change type: **SDK implementation**, following the docs-only planning baseline
accepted at `9bdd4ec0ce40b57948195b1278b5c03081bd823c`. RHIDP-19956
delivers the current-release code/tests/documentation; task 2.4 was
explicitly deferred to RHIDP-20014, which delivers the major normalizer
migration.

- Product PRDs and ADRs under `specifications/`: **None** modified. The companion
  [annotation specification](../../../specifications/annotation-specification.md)
  receives SDK 2.x historical-baseline notes and a migration link only; its
  full provider annotation reconciliation remains ai-integrations adoption
  task 7.4.
- Long-lived specifications under `openspec/specs/`: **None** modified.
- Sibling change contracts are consumed as inputs, not silently overwritten:
  [metadata/provenance](../ai-catalog-metadata-provenance/design.md),
  [versions](../ai-catalog-version-semantics/design.md),
  [incremental lifecycle](../ai-catalog-incremental-ingestion/design.md), and
  the restored [SDK baseline](../ai-catalog-entity-model/specs/entity-provider-sdk/spec.md)
  and [delta framework](../ai-catalog-entity-model/specs/delta-sync-framework/spec.md).
  The entity-model change owns the recovered SDK baseline; this change extends
  the same package with the five named SDK capabilities while retaining its
  existing public interfaces and exports.

## Non-Goals

- Workspace upgrades, package publication or coding Jira creation. Production
  SDK code is now authorized by RHIDP-19956; the original planning story did
  not deliver it.
- Apply/archive or promotion of temporary conformance gaps to canonical specs.
- Defining a separate recovery/replay/deletion policy: consume the RHIDP-18848
  minimum above, with normal per-record outcomes and optional extra guards;
  do not introduce a universal SDK replay, acknowledgment, or last-good store.
- Concrete adoption/rollback profiles, owned by RHIDP-18849/RHIDP-18850.
- Template, configuration or build scaffolding.

## Impact

The accepted planning revision introduced unchecked code/test/documentation
tasks. RHIDP-19956 now delivers 34 tasks in this execution change under
RHIDP-18842, with implementation evidence in tasks.md; task 2.4 stayed
unchecked for RHIDP-20014, which has since delivered and checked it. Shared SDK
fixtures do not establish deployable production-host
qualification or runtime/architect approval. No canonical-spec promotion is
included.
