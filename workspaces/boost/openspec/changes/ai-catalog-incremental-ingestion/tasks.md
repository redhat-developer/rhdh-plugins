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

## Canonical Touchpoints

Change type: **docs-only** planning. No implementation tasks.

- Product PRDs under `specifications/prd/`: **None** modified.
- ADRs under `specifications/adr/`: **None** modified.
- Long-lived specifications under `openspec/specs/`: **None** modified.

## 1. Cursor/state persistence

- [ ] 1.1 Implement a durable `CursorStore` backed by the catalog database
      (Knex) that stores pagination cursors and source change tokens separately
      per provider location key, with JSON-serializable values.
- [ ] 1.2 Add `CursorState` type discriminator (or separate storage paths)
      distinguishing pagination cursors from source change tokens, as required by
      design Decision 1 and Decision 5 adaptation item 1.
- [ ] 1.3 Write unit tests for the durable `CursorStore`: set/get/delete
      round-trip, JSON serialization validation, rejection of non-serializable
      values, and concurrent-access safety.
- [ ] 1.4 Write integration tests for the durable `CursorStore` using a real
      database backend (not mocks), following the workspace testing convention.

## 2. Scan lifecycle tracking

- [ ] 2.1 Implement a scan lifecycle tracker that records scan boundaries
      (start, page-submitted, complete, abandoned) per provider location key,
      as required by design Decision 5 adaptation item 2.
- [ ] 2.2 Integrate the scan lifecycle tracker with `DeltaSyncManager` or
      provide a composable companion helper that coordinates with it.
- [ ] 2.3 Write unit tests for scan lifecycle transitions: first ingest
      detection (no prior state), scan start/complete/abandon, partial-scan
      preservation, and restart-resume from persisted pagination cursor.
- [ ] 2.4 Write integration tests for scan lifecycle persistence across
      simulated process restart (database-backed state survives restart).

## 3. Mark/sweep reconciliation helper

- [ ] 3.1 Implement a mark/sweep reconciliation helper for sources without
      change feeds that tracks the current mark set during a complete scan and
      computes removal candidates on scan completion, as required by design
      Decision 2 Phase 4.
- [ ] 3.2 Add a safeguard requiring an explicit `scanComplete()` signal before
      sweep runs; partial scans MUST NOT trigger sweep (design Risk 3 mitigation).
- [ ] 3.3 Write unit tests for mark/sweep: complete scan triggers sweep of
      unmarked entities, partial scan preserves all entities, empty-source scan
      correctly marks zero entities and sweeps all previously committed entities.
- [ ] 3.4 Write integration tests for mark/sweep with database-backed state:
      mark set persists through crash recovery, sweep correctness after restart.

## 4. Burst pacing

- [ ] 4.1 Implement a configurable burst-pacing helper for multi-page scans
      that inserts pauses between page submissions, compatible with
      `SchedulerService` task scheduling, as required by design Decision 2 Phase 3.
- [ ] 4.2 Define burst configuration schema (`burstInterval`, `burstLength`)
      with sensible defaults, following the workspace config convention (Zod
      schema, `configScope`, no Zod `.default()`).
- [ ] 4.3 Write unit tests for burst pacing: configurable pause duration,
      page-group sizing, interaction with source API rate limits (independent
      backoff).

## 5. Crash recovery and pending-delta replay

- [ ] 5.1 Implement pending-delta persistence: persist the delta mutation
      payload to durable storage before submitting to the catalog, as required by
      the restart recovery requirement and the skills provider's existing pattern.
- [ ] 5.2 Implement pending-delta replay on startup: detect and replay any
      pending delta mutations before consuming new source data.
- [ ] 5.3 Write unit tests for crash recovery: pending delta persisted before
      mutation, replayed after simulated crash, cleared after successful commit.
- [ ] 5.4 Write integration tests for crash recovery with real database: inject
      crash between persist and commit, verify replay on restart.

## 6. DeltaSyncManager adaptations

- [ ] 6.1 Extend `DeltaSyncManager` (or compose with new helpers) to support
      scan lifecycle integration per design Decision 5 adaptation item 2:
      scan-boundary methods, first-ingest detection via missing state, and
      rejected-token fallback via `clearCursor()`.
- [ ] 6.2 Add mark/sweep composition path for sources without change feeds
      per design Decision 5 adaptation item 3.
- [ ] 6.3 Update `DeltaSyncManager` JSDoc and README to document the lifecycle
      model, the cursor taxonomy, and the relationship to the Backstage
      incremental ingestion module.
- [ ] 6.4 Write unit tests for adapted `DeltaSyncManager`: scan lifecycle
      integration, mark/sweep composition, first-ingest detection, rejected-token
      fallback.

## 7. Database migrations

- [ ] 7.1 Create Knex migration for SDK cursor/state tables (if SDK-owned
      tables are selected per design Open Question 1).
- [ ] 7.2 Ensure migrations run during backend module `init` phase before
      the provider's first scheduled task, following workspace AGENTS.md
      migration patterns (per-step version stamping, per-entity error isolation).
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
