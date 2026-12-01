# Tasks: AI Catalog Incremental Ingestion

> [RHIDP-18846](https://redhat.atlassian.net/browse/RHIDP-18846) specifies the
> incremental ingestion lifecycle contract. This task file contains provisional
> future code, associated tests, and code documentation tasks for later 1:1
> coding-story mapping under
> [RHIDP-18842](https://redhat.atlassian.net/browse/RHIDP-18842). No
> implementation tasks are completed by merging this planning change.
>
> Planning acceptance checks are in
> [acceptance-checklist.md](acceptance-checklist.md), not here.
>
> **Deferrals:**
> SDK API surface design → RHIDP-18847.
> Recovery and safe-removal behavior → RHIDP-18848.
> Provider adoption profiles → RHIDP-18849 / RHIDP-18850.
>
> These are behavioral implementation placeholders, not approved new SDK APIs,
> configuration keys, physical schemas, or recovery algorithms. RHIDP-18847
> must settle integration/API choices and RHIDP-18848 must settle applicable
> replay/deletion safety before coding stories are created under RHIDP-18842.
> Existing code identifiers refer to the restored baseline or implementation
> evidence; they do not select additional public API surface.

## Canonical Touchpoints

Change type: **docs-only** planning. No implementation tasks are executed here.

- Product PRDs under `specifications/prd/`: **None** modified.
- ADRs under `specifications/adr/`: **None** modified.
- Long-lived specifications under `openspec/specs/`: **None** modified.

## 1. Cursor/state persistence

- [ ] 1.1 Implement the accepted durable persistence integration for distinct pagination and source-change state, scoped by provider instance and logical source; use the API and storage ownership selected by RHIDP-18847.
- [ ] 1.2 Represent pagination state and source change state distinctly according to the accepted RHIDP-18847 contract, without treating a new discriminator or physical storage layout as selected here.
- [ ] 1.3 Write unit tests for the durable `CursorStore`: set/get/delete
      round-trip, JSON serialization validation, rejection of non-serializable
      values, and concurrent-access safety.
- [ ] 1.4 Write integration tests for the durable `CursorStore` using a real
      database backend (not mocks), following the workspace testing convention.

## 2. Scan lifecycle tracking

- [ ] 2.1 Implement scan-boundary tracking (start, page submission, completion, abandonment) through the integration selected by RHIDP-18847, using RHIDP-18848 authoritative-completion rules.
- [ ] 2.2 Integrate the accepted lifecycle tracking with the retained delta helper and/or Backstage mechanisms according to RHIDP-18847; do not assume a new mandatory SDK method.
- [ ] 2.3 Write unit tests for scan lifecycle transitions: first ingest
      detection (no prior state), scan start/complete/abandon, partial-scan
      preservation, and restart-resume from persisted pagination cursor.
- [ ] 2.4 Write integration tests for scan lifecycle persistence across
      simulated process restart (database-backed state survives restart).

## 3. Complete-scan reconciliation integration

- [ ] 3.1 Integrate complete-enumeration reconciliation for sources without change feeds, reusing the accepted Backstage/SDK integration; identify removal candidates without selecting a duplicate reconciliation engine here.
- [ ] 3.2 Require positive authoritative scan-completion evidence before removal eligibility, using APIs from RHIDP-18847 and safety rules from RHIDP-18848; partial scans must not authorize sweeping.
- [ ] 3.3 Add reconciliation tests for complete, partial, and empty observations under the accepted RHIDP-18848 policy; an empty response alone must not be treated as authorization to delete everything.
- [ ] 3.4 Add database-backed reconciliation tests for the restart and checkpoint behavior selected by RHIDP-18847/RHIDP-18848.

## 4. Burst pacing

- [ ] 4.1 Implement configurable burst pacing through the accepted platform/SDK integration, following RHIDP-18847 rather than prescribing an additional helper here.
- [ ] 4.2 Implement the burst-pacing configuration selected by RHIDP-18847 with documented defaults and workspace configuration conventions; new SDK key names and schema shape are not fixed by this task.
- [ ] 4.3 Write unit tests for burst pacing: configurable pause duration,
      page-group sizing, interaction with source API rate limits (independent
      backoff).

## 5. Recovery and checkpoint integration

- [ ] 5.1 Implement durable recovery checkpoints and any pending-mutation storage required by the accepted RHIDP-18847 integration and RHIDP-18848 recovery policy; do not assume one pending-delta algorithm for all providers.
- [ ] 5.2 Implement the accepted startup recovery/replay ordering from RHIDP-18848 through the RHIDP-18847 integration before admitting conflicting new source work.
- [ ] 5.3 Add tests for recovery checkpointing and replay/commit boundaries selected by RHIDP-18848; preserve existing provider safeguards during adoption.
- [ ] 5.4 Add real-database recovery tests for crash/restart windows and replay outcomes specified by RHIDP-18848, rather than selecting those mechanics in this lifecycle story.

## 6. DeltaSyncManager adaptations

- [ ] 6.1 Adapt or compose the retained DeltaSyncManager surface for accepted lifecycle integration from RHIDP-18847 and recovery policy from RHIDP-18848; preserve the distinction between clearing stored state and initiating source enumeration.
- [ ] 6.2 Integrate retained delta support with the accepted full-enumeration reconciliation path, subject to RHIDP-18847/RHIDP-18848.
- [ ] 6.3 Update `DeltaSyncManager` JSDoc and README to document the lifecycle
      model, the cursor taxonomy, and the relationship to the Backstage
      incremental ingestion module.
- [ ] 6.4 Write unit tests for adapted `DeltaSyncManager`: scan lifecycle
      integration, mark/sweep composition, first-ingest detection, rejected-token
      fallback.

## 7. Database migrations

- [ ] 7.1 Add database migrations only for the physical state schema and owner selected by RHIDP-18847; reuse platform-owned storage where the accepted integration provides it.
- [ ] 7.2 Wire required migrations into the owning module initialization before polling, following the selected SDK/platform migration contract and workspace conventions.
- [ ] 7.3 Write integration tests for migration: idempotent re-run, forward
      migration from clean state, startup sequencing verification.

## 8. Provider registration and scheduling validation

- [ ] 8.1 Verify that all provider modules use `SchedulerService` with
      `scope: 'global'` for multi-replica coordination per the multi-replica
      coordination requirement.
- [ ] 8.2 Verify that provider scheduled task identifiers are stable across
      restarts and configuration-compatible across replicas.
- [ ] 8.3 Write integration tests for multi-replica locking: simulate
      concurrent scheduler invocations, verify single-instance execution.

## 9. Code documentation

- [ ] 9.1 Document the five-concept cursor/state taxonomy in the SDK README
      with examples mapping each concept to current provider implementations.
- [ ] 9.2 Document the ingestion lifecycle phases (first ingest, incremental
      polling, burst pauses, completed scan/reconciliation, restart recovery) in
      the SDK README with a decision tree for source-adapter authors.
- [ ] 9.3 Document the ownership boundary table (design Decision 3) in the
      SDK README as the authoritative reference for what belongs to Backstage,
      the SDK, and the source adapter.
- [ ] 9.4 Document the Backstage incremental ingestion module compatibility
      gap and the integration path (design Decision 8) for future Backstage
      upgrade planning.
