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
> **Contract inputs and remaining adoption work:**
> SDK integration/API contracts → RHIDP-18847.
> Minimum recovery/removal contract → RHIDP-18848, applied here.
> Concrete profiles and any source-specific protocols → RHIDP-18849 / RHIDP-18850.
>
> These are behavioral implementation placeholders, not approved new SDK APIs,
> configuration keys, physical schemas, or recovery algorithms. Coding-story
> mapping under RHIDP-18842 consumes the RHIDP-18847 SDK contracts, the
> RHIDP-18848 minimum applied here, and the later accepted adoption profiles.
> It does not wait for a broader universal replay/deletion policy.
> Existing code identifiers refer to the restored baseline or implementation
> evidence; they do not select additional public API surface.

## Canonical Touchpoints

Change type: **docs-only** planning. No implementation tasks are executed here.

- Product PRDs under `specifications/prd/`: **None** modified.
- ADRs under `specifications/adr/`: **None** modified.
- Long-lived specifications under `openspec/specs/`: **None** modified.

## 1. Cursor/state persistence

- [ ] 1.1 Implement the accepted durable state integration, reusing native pagination/mark storage and adding distinct source-change or acknowledgment state only where RHIDP-18847 identifies a gap; do not duplicate platform ingestion tables.
- [ ] 1.2 Represent pagination state and source change state distinctly according to the accepted RHIDP-18847 contract, without treating a new discriminator or physical storage layout as selected here.
- [ ] 1.3 Write unit tests for any additional durable state adapter selected by RHIDP-18847, covering serialization, scope isolation, round-trip/delete and concurrent-access behavior without retesting upstream internals.
- [ ] 1.4 Write real-database integration tests for the accepted native persistence integration and any justified additional state adapter, following workspace testing conventions.

## 2. Scan lifecycle tracking

- [ ] 2.1 Implement scan-boundary tracking (start, page submission, completion, abandonment) through the integration selected by RHIDP-18847, covering the native provider's entire ownership scope and configured source Locations under RHIDP-18848 authoritative-completion rules.
- [ ] 2.2 Integrate native scan lifecycle ownership and any accepted delta-helper composition according to RHIDP-18847; do not introduce a second lifecycle writer or a mandatory new SDK method.
- [ ] 2.3 Write unit tests for scan lifecycle transitions: first ingest detection (no prior state), scan start/complete/abandon, multiple sources sharing a provider, configured source Location inclusion, partial-scan preservation, and restart-resume from persisted pagination cursor.
- [ ] 2.4 Write integration tests for scan lifecycle persistence across simulated process restart (database-backed state survives restart).

## 3. Complete-scan reconciliation integration

- [ ] 3.1 Integrate complete-enumeration reconciliation for sources without change feeds, reusing the accepted Backstage/SDK integration; identify removal candidates without selecting a duplicate reconciliation engine here.
- [ ] 3.2 Require positive authoritative scan-completion evidence across the native provider's entire ownership scope before removal eligibility, using APIs from RHIDP-18847 and safety rules from RHIDP-18848; one completed source or a partial scan must not authorize provider-wide sweeping.
- [ ] 3.3 Add reconciliation tests for local digest comparisons and complete, partial, valid empty, and individually rejected-record observations under RHIDP-18848. Configured Locations remain represented; valid empty results may remove all assets and no mandatory SDK veto or last-good store is added.
- [ ] 3.4 Add database-backed reconciliation tests for the restart and checkpoint behavior selected by RHIDP-18847/RHIDP-18848.

## 4. Burst pacing

- [ ] 4.1 Wire native bounded-burst scheduling through the accepted RHIDP-18847 integration; any non-native path requires an explicit evidenced justification rather than a parallel SDK pacing engine.
- [ ] 4.2 Implement the burst-pacing configuration selected by RHIDP-18847 with documented defaults and workspace configuration conventions; new SDK key names and schema shape are not fixed by this task.
- [ ] 4.3 Write pacing integration tests for native time budgets/inter-burst scheduling/rest and failed-request handoff to Backstage; no provider-managed retry, sleep, or second scheduler is introduced.

## 5. Recovery and checkpoint integration

- [ ] 5.1 Wire the supported platform recovery path using module-owned state; implement additional accepted source-token storage only for a concrete profile that needs it. Do not add generic SDK pending-mutation, last-good, or replica-transfer stores.
- [ ] 5.2 Wire adapter re-entry on a later Backstage-scheduled invocation, using trustworthy resume or supported fresh enumeration under RHIDP-18848; reset of adapter-owned tokens starts no immediate fetch or retry loop.
- [ ] 5.3 Add tests for the actual adopted recovery outcome and incomplete-scan preservation, without assuming a universal replay algorithm or retesting every platform crash/replica failure window.
- [ ] 5.4 Add real-database integration coverage for the actual accepted recovery/state path; preserve existing source-specific safeguards without making them shared SDK machinery.

## 6. DeltaSyncManager adaptations

- [ ] 6.1 Adapt, compose or deprecate the restored DeltaSyncManager surface as selected by RHIDP-18847, preserving delta capability and RHIDP-18848 recovery policy; clearing state must remain distinct from source enumeration.
- [ ] 6.2 Integrate retained delta support with the accepted full-enumeration reconciliation path, subject to RHIDP-18847/RHIDP-18848.
- [ ] 6.3 Update `DeltaSyncManager` JSDoc and README to document the lifecycle model, the cursor taxonomy, and the relationship to the Backstage incremental ingestion module.
- [ ] 6.4 Write tests for the accepted delta-support integration, including native event integration where selected, scan-boundary composition and rejected-token fallback, under RHIDP-18847/RHIDP-18848.

## 7. Database migrations

- [ ] 7.1 Add database migrations only for the physical state schema and owner selected by RHIDP-18847; reuse platform-owned storage where the accepted integration provides it.
- [ ] 7.2 Preserve native module-owned migration-before-scheduling behavior and wire migrations for any additional accepted state through its explicit owner before polling, following RHIDP-18847.
- [ ] 7.3 Write integration tests for migration: idempotent re-run, forward migration from clean state, startup sequencing verification.

## 8. Provider registration and scheduling validation

- [ ] 8.1 Wire the native module and incremental provider extension point for accepted adopters, preserving stable ownership and effective global SchedulerService execution without a duplicate adapter scheduler.
- [ ] 8.2 Add target-host integration checks for compatible resolved dependencies, required module services, packaged migrations and independently deployable dynamic adapters; keep ai-integrations gated on its selected compatibility path.
- [ ] 8.3 Add integration tests that provider registration uses stable identity and effective global platform scheduling without a duplicate loop; rely on Backstage coordination rather than implementing or retesting its lock algorithm.

## 9. Code documentation

- [ ] 9.1 Document the five-concept cursor/state taxonomy in the SDK README with provider examples, including local digest comparison and the explicitly selected digest-version role permitted by RHIDP-18845.
- [ ] 9.2 Document the ingestion lifecycle phases (first ingest, incremental polling, burst pauses, completed scan/reconciliation, restart recovery) in the SDK README with a decision tree for source-adapter authors; explain native provider-wide completion and configured source Location retention.
- [ ] 9.3 Document the ownership boundary table (design Decision 3) in the SDK README as the authoritative reference for what belongs to Backstage, the SDK, and the source adapter.
- [ ] 9.4 Document the per-workspace compatibility matrix and native integration path (design Decision 8), including Boost Backstage 1.57.4, ai-integrations adoption prerequisites and tested host/runtime qualification evidence.
