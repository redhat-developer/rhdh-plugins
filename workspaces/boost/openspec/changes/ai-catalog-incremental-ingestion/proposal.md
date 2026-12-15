# Proposal: AI Catalog Incremental Ingestion

## Why

[RHIDP-18846](https://redhat.atlassian.net/browse/RHIDP-18846), under
[RHIDP-18840](https://redhat.atlassian.net/browse/RHIDP-18840), needs an
incremental ingestion lifecycle contract covering first ingest, page
enumeration, burst pauses, completed scans and reconciliation, restart
recovery, and multi-replica coordination. Current providers span three
distinct ingestion strategies — full-replace on every cycle (OGX, model
catalog), cursor-based multi-sync pagination with full mutation (MCP registry),
and source-scoped delta mutations with durable reconciliation (skills catalog)
— with no shared lifecycle model. The restored `DeltaSyncManager` in the
entity-provider SDK provides a cursor/delta helper but does not orchestrate
scheduling, page enumeration, first-refresh fallback, or mark-and-sweep
reconciliation. Backstage's upstream
`@backstage/plugin-catalog-backend-module-incremental-ingestion` offers
paginated burst ingestion, mark-and-sweep deletion and optional event deltas.
Boost now targets Backstage 1.57.4 after the release-pipeline upgrade, with
`@backstage/plugin-catalog-node ^3.0.0`; the former Boost version blocker no
longer applies. Prefer native integration against the evaluated module
v0.9.1, subject to complete dependency/host/runtime qualification.
ai-integrations has since also moved to Backstage 1.57.4 / catalog-node 3.x
(verified 2026-12-08); its native-module host/runtime qualification remains a
separate adoption gate in its own change.

See [Design Decision 2](design.md#decision-2-ingestion-lifecycle-phases) for
the authoritative five-phase lifecycle structure.

This change specifies the ingestion lifecycle contract — responsibility
boundaries between Backstage, the SDK, and source adapters — so that the later
SDK API design (RHIDP-18847) and provider adoption profiles
(RHIDP-18849/RHIDP-18850) can build on a shared model.

## What Changes

- Document the five cursor/state concepts that the ingestion lifecycle
  distinguishes: pagination cursors, source change tokens, artifact
  digests, observation revisions, and mark/sweep state. Establish that
  page enumeration alone is not changed-only synchronization. Permit local
  digest comparisons and explicitly selected digest versions under RHIDP-18845
  while keeping those roles distinct from pagination and source change tokens.
- Specify the ingestion lifecycle phases: first ingest (full scan),
  incremental polling (changed-only or page-enumeration bursts), completed
  scans with reconciliation, restart recovery, and multi-replica
  coordination. Native scan completion covers the registered provider's
  entire ownership scope, including configured source Locations even for
  sources yielding zero assets.
- Assign ownership of persistence, scheduling, mutation submission, and retry
  to Backstage platform services, the entity-provider SDK, or the source
  adapter, grounded in the five current providers' observed behavior and the
  Backstage `SchedulerService` / `EntityProviderConnection` / incremental
  ingestion contracts.
- Cover provider naming, serializable cursor requirements, stateless burst
  context, database table ownership and migrations, catalog-backend module
  registration, dynamic-plugin wiring, and startup migration sequencing.
- Classify verified source capabilities: server-side change feeds versus
  full enumeration with local comparison. The current OCI/skills snapshot path
  belongs to the latter; emitting catalog deltas does not establish a source
  change feed. Conditional HTTP validation alone does not provide record deltas.
- State the disposition of the restored `DeltaSyncManager` APIs: retained
  interfaces, adaptation requirements, and consumer migration path.
- Verify target Backstage/RHDH versions, `@backstage/plugin-catalog-node`
  dependencies, and `@backstage/plugin-catalog-backend-module-incremental-ingestion`
  compatibility constraints against workspace manifests. Cite evidence and
  document per-workspace compatibility and remaining host/runtime gates.
  Reuse native cursor/mark storage, scheduling, burst pacing and reconciliation
  rather than duplicating them solely because of the former Boost baseline.

This change is authored as docs-only planning. The
[design](design.md) records ingestion lifecycle decisions; the
[behavioral specification](specs/ai-catalog-incremental-ingestion/spec.md)
defines acceptance scenarios. The [acceptance checklist](acceptance-checklist.md)
tracks planning verification; [tasks](tasks.md) is a requirement-to-owner handoff
record with no active local implementation tasks. SDK and the two workspace
adoption changes own the delegated code, test and code-documentation checklists.
Delegation and file presence do not establish implementation readiness.

## Capabilities

### New Capabilities

- `ai-catalog-incremental-ingestion`: Ingestion lifecycle contract covering
  first ingest, incremental polling, page enumeration, burst pauses, completed
  scans with reconciliation, restart recovery, multi-replica coordination,
  cursor/state taxonomy, ownership boundaries, and DeltaSyncManager API
  disposition.

### Modified Capabilities

None under `openspec/specs/`. This change specifies new lifecycle contracts;
it does not modify implemented behavior or canonical requirements.

## RHIDP-18848 Planning Revision

The later [minimum safety contract](../ai-catalog-ingestion-safety/proposal.md#sibling-planning-contract-revisions)
revises this change's completed-scan, burst-pacing, restart-recovery, and
stateless-context requirements and their associated scenarios/future tasks.
Valid complete empty enumeration may remove assets; failed/incomplete reads
cannot sweep. Individually rejected records follow normal catalog outcomes.
Recovery uses supported trustworthy resume or fresh enumeration through
existing facilities. Backstage owns polling/backoff and all replica
coordination; no provider retry loop or SDK last-good/replay subsystem is added.

## Non-Goals

- Production code, TypeScript changes, runtime migration, or package
  publication.
- Creating coding Jira stories or invoking the apply workflow.
- Shared and per-kind provider SDK API surface — deferred to
  [RHIDP-18847](https://redhat.atlassian.net/browse/RHIDP-18847).
- Defining a separate recovery/deletion policy: apply the
  [RHIDP-18848](https://redhat.atlassian.net/browse/RHIDP-18848) minimum above.
  Additional existing platform guards and source-specific protocols are
  adoption choices, not mandatory shared SDK machinery.
- Concrete provider adoption and upgrade/rollback profiles — deferred to
  [RHIDP-18849](https://redhat.atlassian.net/browse/RHIDP-18849) /
  [RHIDP-18850](https://redhat.atlassian.net/browse/RHIDP-18850).
- Neo4j knowledge graph, SkillBundle/skillcard.yaml, or graph/bundle scope.
- Changes outside the `openspec/` directory.

## Canonical Touchpoints

Change type: **docs-only** planning. No canonical document updates.

- Product PRDs under `specifications/prd/`: **None** modified.
- ADRs under `specifications/adr/`: **None** modified.
- Long-lived specifications under `openspec/specs/`: **None** modified. The
  [implemented OGX specification](../../specs/ogx-entity-provider/spec.md)
  remains the release behavior reference.

## Impact

- `openspec/changes/ai-catalog-incremental-ingestion/` — new planning
  artifacts (proposal, design, spec, tasks, acceptance checklist).
- Downstream consumers: RHIDP-18847 (SDK API design), RHIDP-18848 (safety
  policy), RHIDP-18849/RHIDP-18850 (provider adoption profiles) depend on
  the lifecycle model and ownership boundaries specified here.
- `plugins/ai-catalog-entity-provider-sdk/` — the restored `DeltaSyncManager`,
  `CursorStore`, and `AIAssetEntityProvider` interfaces are assessed for
  retention, adaptation, or retirement. No code changes are made in this
  planning change.
- Native integration for Boost and the separate ai-integrations compatibility
  gate are inputs for RHIDP-18847 SDK design and later provider adoption.
  This OpenSpec follow-up changes no workspace baseline or runtime package.
