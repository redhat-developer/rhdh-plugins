# Tasks: AI Catalog Ingestion Safety

These are unchecked future code/test/code-documentation tasks, not work executed
by RHIDP-18848's planning PR. Preserve x.y IDs for later 1:1 coding stories under
RHIDP-18842 only after accepted SDK/safety/adoption prerequisites. RHIDP-18849/
RHIDP-18850 own concrete adoption profiles and storage wiring. Planning
verification belongs in `acceptance-checklist.md`.

## Canonical Touchpoints

Change type: **docs-only** planning. No PRD, ADR or implemented `openspec/specs`
document is modified. SDK code documentation is future implementation output.

<!-- After each completed task, commit the changes. -->

## 1. Authoritative completion

- [ ] 1.1 Implement provider-wide authoritative-completion tracking across all configured sources, requiring successful enumeration of every source before `done: true` is signaled; add per-source enumeration-status tracking (success/failed/partial/not-started) with diagnostic logging.
- [ ] 1.2 Add empty-source-versus-failed-source distinction: HTTP 200 with zero records is authoritative empty; transport errors, timeouts, and HTTP error statuses are failures that preserve previously committed entities.
- [ ] 1.3 Implement completion-evidence validation before sweep eligibility: verify all sources are authoritatively enumerated, all configured passive source Locations are in the marked set, and the removal-safety guards pass before removals execute.
- [ ] 1.4 Add authoritative-completion tests: multi-source scans with one failed source, all-sources-succeeded, partial-page failure preventing completion, timeout-is-not-empty, and empty-source-with-Location-retention.
- [ ] 1.5 Guard `type: 'full'` mutation submissions: when a source fails, include previously cached/committed entities from the failed source in the mutation rather than silently omitting them; add tests for the OGX empty-mutation gap fix.

## 2. Record error isolation

- [ ] 2.1 Implement per-record try/catch isolation in the provider's source-record processing loop, ensuring that a thrown error or validation failure for one record does not skip, abort, or invalidate subsequent records; log each error with diagnostic context (provider name, source Location ref, entity ref when known, kind/type, failure description).
- [ ] 2.2 Implement skipped-record preservation: previously committed entities for records that failed processing remain in the marked set (mark/sweep) or are included in the full mutation entity set; add tests for valid-peers-survive-malformed-record and skipped-record-not-removal-candidate.
- [ ] 2.3 Implement known-versus-unknown record-identity handling: known-identity failures preserve prior entities; unknown-identity records are logged and skipped without affecting any existing entity; add tests for both paths.
- [ ] 2.4 Add diagnostic-context validation tests: verify provider name, source Location ref, entity ref, and kind/type appear in error output; verify no secret values in diagnostics.

## 3. Source failure resilience

- [ ] 3.1 Implement source-outage preservation: when a source returns an HTTP error or is unreachable, preserve previously committed entities and log the failure with source Location ref, HTTP status or transport error, and timestamp; add tests for outage-preserves-committed-entities and intermittent-outage-no-removal-evidence.
- [ ] 3.2 Implement partial-page handling: retain successfully received records from earlier pages; treat the scan as incomplete; preserve previously committed entities not yet re-enumerated; add tests for partial-final-page and pagination-cursor-rejection mid-scan.
- [ ] 3.3 Implement rate-limit handling: respect `Retry-After` header on HTTP 429; apply exponential backoff when no retry-after is provided; ensure rate-limit backoff coexists with native burst pacing independently; add tests for retry-after-respected, backoff-without-header, and rate-limit-within-burst.
- [ ] 3.4 Implement transient-error retry with bounded attempts and backoff (at least one retry, configurable upper bound, jitter); after exhaustion mark source as failed and preserve committed entities; add tests for transient-retry-success and retries-exhausted-preserves-entities.
- [ ] 3.5 Implement stale-state detection: when source provides observation metadata (timestamps, revisions, ETags), skip redundant processing for stale/equal observations; log stale observations with source Location ref, stale revision, and last processed revision; add tests for stale-snapshot-skipped and equal-observation-idempotent.

## 4. Removal safety

- [ ] 4.1 Enable and configure native incremental module `rejectRemovalsAbove` and `rejectEmptySourceCursor` guards for native adapters; implement equivalent threshold guard for `type: 'full'` mutation providers (compare new count against previous committed count before submission); add tests for large-removal-blocked, small-removal-passes, and empty-source-guard.
- [ ] 4.2 Implement passive Location retention: configured source Locations survive removal guards, source outages, empty results, and are removed only when the source is deconfigured; add tests for Location-survives-empty-source, Location-survives-outage, and Location-removed-on-deconfiguration.
- [ ] 4.3 Implement tombstone/soft-deletion handling: explicit deletion signals from change feeds produce `removed` delta entries; tombstone records are tracked to prevent resurrection; add tests for explicit-deletion-via-change-feed and tombstone-not-resurrected.
- [ ] 4.4 Implement event-race deletion resolution: duplicate deletion is idempotent (no-op); stale deletion signals for re-created entities are discarded; add tests for duplicate-deletion-idempotent and stale-deletion-discarded.

## 5. Crash recovery boundaries

- [ ] 5.1 Document and test mutation-checkpoint ordering for native ingestion: crash between marks and mutation → resume replays the page; verify entities are not lost due to crash between marks and mutation.
- [ ] 5.2 Document and test mutation-cursor ordering for legacy delta: crash between mutation and cursor → at-least-once replay from old cursor; verify catalog receives idempotent upserts with no duplicate entities.
- [ ] 5.3 Implement checkpoint/sweep isolation: a mid-scan checkpoint does not authorize mark/sweep; authoritative completion must be re-established after restart; add tests for mid-scan-crash-no-sweep and fresh-scan-after-partial-marks-discard.
- [ ] 5.4 Implement expired-cursor recovery: rejected/expired source tokens trigger full-scan fallback with the expired token deleted before full scan begins; add tests for expired-token-triggers-full-scan and unrecognized-cursor-cleared.
- [ ] 5.5 Add replay-idempotency tests: replayed delta upsert is idempotent, replayed removal is a no-op, replayed full mutation replaces state correctly; verify at-least-once semantics are safe across all mutation types.
- [ ] 5.6 Implement source-acknowledgment ordering: acknowledgment occurs after durable commit; crash between commit and acknowledgment → pending acknowledgment replayed on restart before consuming newer data; add tests for acknowledgment-after-commit and crash-between-commit-and-ack.

## 6. Replica coordination safety

- [ ] 6.1 Verify single-owner execution: `SchedulerService` with `scope: 'global'` ensures only one replica runs; native module creates its own task; adapter does not register a second concurrent scheduler; add tests for single-replica-execution and no-duplicate-scheduler.
- [ ] 6.2 Implement replica-handoff safety: new replica reads from durable state (database cursors, marks, committed sets); mid-scan crash handoff follows crash-recovery contract; in-memory cache loss does not produce unsafe mutation; add tests for clean-handoff, crash-handoff-resume, and in-memory-loss-no-empty-mutation.
- [ ] 6.3 Implement duplicate-owner prevention: log conflicting `locationKey` or entity references when two providers with different names write to the same ownership scope; add tests for renamed-provider-no-inherit and concurrent-duplicate-detected.
- [ ] 6.4 Add state-transfer tests: verify rate-limit state is per-replica, lock-expiry gap preserves committed entities, and new replica operates safely without prior replica's in-memory state.

## 7. Integration verification

- [ ] 7.1 Add end-to-end integration tests for the minimum-safety boundary: multi-source scan with one failed source preserving entities, empty-source guard blocking mass removal, crash-replay idempotency, and replica handoff from durable state.
- [ ] 7.2 Run workspace `yarn tsc:full` and `yarn build:api-reports:only` to verify public type compatibility for any changed SDK interfaces.
- [ ] 7.3 Run the workspace test suite (`CI=true yarn test --watchAll=false`) for the affected packages; verify no regressions.
- [ ] 7.4 Run workspace `yarn prettier:fix` and `yarn openspec:validate` to verify formatting and OpenSpec validation pass.
