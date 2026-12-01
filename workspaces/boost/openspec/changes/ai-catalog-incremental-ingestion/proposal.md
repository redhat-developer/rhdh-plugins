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
paginated burst ingestion with mark-and-sweep deletion, but its current peer
dependency (`@backstage/plugin-catalog-node` ≥3.0.0) is incompatible with the
workspace's installed `^2.2.4` (Backstage 1.54.6).

This change specifies the ingestion lifecycle contract — responsibility
boundaries between Backstage, the SDK, and source adapters — so that the later
SDK API design (RHIDP-18847) and provider adoption profiles
(RHIDP-18849/RHIDP-18850) can build on a shared model.

## What Changes

- Document the five cursor/state concepts that the ingestion lifecycle
  distinguishes: pagination cursors, source change tokens/ETags, artifact
  digests, observation revisions, and mark-and-sweep state. Establish that
  page enumeration alone is not changed-only synchronization.
- Specify the ingestion lifecycle phases: first ingest (full scan),
  incremental polling (changed-only or page-enumeration bursts), completed
  scans with reconciliation, restart recovery, and multi-replica
  coordination.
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
  peer dependencies, and `@backstage/plugin-catalog-backend-module-incremental-ingestion`
  compatibility constraints against workspace manifests. Cite evidence and
  document unresolved version gaps.

This change is authored as docs-only planning. The
[design](design.md) records ingestion lifecycle decisions; the
[behavioral specification](specs/ai-catalog-incremental-ingestion/spec.md)
defines acceptance scenarios. The [acceptance checklist](acceptance-checklist.md)
tracks planning verification; [tasks](tasks.md) is reserved for future code,
associated tests, and code documentation. File presence does not establish
implementation readiness.

## Capabilities

### New Capabilities

- `ai-catalog-incremental-ingestion`: Ingestion lifecycle contract covering
  first ingest, incremental polling, page enumeration, burst pauses, completed
  scans with reconciliation, restart recovery, multi-replica coordination,
  cursor/state taxonomy, ownership boundaries, and DeltaSyncManager API
  disposition.

### Modified Capabilities

None. This change specifies new lifecycle contracts; it does not modify
implemented behavior or existing specification requirements.

## Non-Goals

- Production code, TypeScript changes, runtime migration, or package
  publication.
- Creating coding Jira stories or invoking the apply workflow.
- Shared and per-kind provider SDK API surface — deferred to
  [RHIDP-18847](https://redhat.atlassian.net/browse/RHIDP-18847).
- Recovery and safe-removal behavior — deferred to
  [RHIDP-18848](https://redhat.atlassian.net/browse/RHIDP-18848).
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
- Backstage incremental ingestion module compatibility gap is documented as
  an input for RHIDP-18847 SDK design decisions.
