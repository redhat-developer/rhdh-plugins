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
- [ ] 1.5 Guard `type: 'full'` mutation submissions: when a source fails, include its complete previously committed set, or withhold the replacement if that set cannot be recovered; add provider-neutral failure-retention and post-restart cache-loss conformance tests. Concrete provider migration remains in the adoption profiles.

## 2. Record error isolation

- [ ] 2.1 Implement per-record try/catch isolation in the provider's source-record processing loop, ensuring that a thrown error or validation failure for one record does not skip, abort, or invalidate subsequent records; log each error with diagnostic context (provider name, source Location ref, entity ref when known, kind/type, failure description).
- [ ] 2.2 Implement skipped-record preservation: previously committed entities for records that failed processing remain in the marked set (mark/sweep) or are included in the full mutation entity set; add tests for valid-peers-survive-malformed-record and skipped-record-not-removal-candidate.
- [ ] 2.3 Implement known-versus-unknown record-identity handling: preserve recoverable prior entities; continue valid peers but withhold completion and absence-based removals when identity or prior payload cannot be recovered; log allowlisted non-secret context; add tests for both paths.
- [ ] 2.4 Add diagnostic-context validation tests: verify provider name, source Location ref, entity ref, and kind/type appear in error output; verify no secret values in diagnostics.

## 3. Source failure resilience

- [ ] 3.1 Implement source-outage preservation: when a source returns an HTTP error or is unreachable, preserve previously committed entities and log the failure with source Location ref, HTTP status or transport error, and timestamp; add tests for outage-preserves-committed-entities and intermittent-outage-no-removal-evidence.
- [ ] 3.2 Implement partial-page handling: retain successfully received records from earlier pages; treat the scan as incomplete; preserve previously committed entities not yet re-enumerated; add tests for partial-final-page and pagination-cursor-rejection mid-scan.
- [ ] 3.3 Implement rate-limit handling: respect `Retry-After` header on HTTP 429; apply exponential backoff when no retry-after is provided; ensure rate-limit backoff coexists with native burst pacing independently; add tests for retry-after-respected, backoff-without-header, and rate-limit-within-burst.
- [ ] 3.4 Implement transient-error retry with bounded attempts and backoff (at least one retry, configurable upper bound, jitter); after exhaustion mark source as failed and preserve committed entities; add tests for transient-retry-success and retries-exhausted-preserves-entities.
- [ ] 3.5 Implement stale-state detection using documented source ordering (opaque ETags provide equality only); skip redundant mapping while retaining committed entities in completed scan marks, or withhold completion; log safe revision context; test stale snapshots, equal observations, and retention during unchanged scans.

## 4. Removal safety

- [ ] 4.1 Implement and test native `rejectRemovalsAbovePercentage` / `rejectEmptySourceCollections` wiring after adoption profiles select concrete configuration; use them as defense-in-depth and integrate a qualified platform path enforcing the per-source asset-only policy before enabling absence-based removals; guard full replacements using identity-based candidates against the complete committed baseline; test large/small removals, zero assets despite retained Locations or healthy peer sources, and repeated blocked removals without baseline loss.
- [ ] 4.2 Implement passive Location retention: configured source Locations survive removal guards, source outages, empty results, and are removed only when the source is deconfigured; add tests for Location-survives-empty-source, Location-survives-outage, and Location-removed-on-deconfiguration.
- [ ] 4.3 Implement tombstone/soft-deletion handling only for sources whose accepted adoption profile exposes deletion signals and defines durable ownership-scoped storage and bounded replay retention; eligible signals produce `removed` entries, ambiguous/expired ordering requires revalidation; test explicit deletion, restart retention, no resurrection, and sources needing no tombstone store.
- [ ] 4.4 Implement event-race deletion resolution within the owning source: duplicate deletion is idempotent, proven stale deletions are discarded, and ambiguous ordering defers deletion pending authoritative revalidation; add tests for duplicates, re-created entities, cross-source rejection, and unordered signals.

## 5. Crash recovery boundaries

- [ ] 5.1 Qualify and test a supported native recovery path or upstream fix for the mark/cursor-before-mutation gap: replay undelivered work or restart enumeration before destructive reconciliation; block adoption without that guarantee; document tested ordering without replacing the native engine or editing its internal tables.
- [ ] 5.2 Document and test mutation-cursor ordering for legacy delta: crash between mutation and cursor → at-least-once replay from old cursor; verify catalog receives idempotent upserts with no duplicate entities.
- [ ] 5.3 Implement checkpoint/sweep isolation: a mid-scan checkpoint does not authorize mark/sweep; authoritative completion must be re-established after restart; add tests for mid-scan-crash-no-sweep and fresh-scan-after-partial-marks-discard.
- [ ] 5.4 Implement expired-cursor recovery: delete rejected adapter-owned tokens before initiating full refresh; qualify a supported native reset/restart path, preserving committed entities on unsupported recovery; test expired-token fallback, legacy clear-without-auto-refresh, and rejected native pagination without false completion.
- [ ] 5.5 Add replay-idempotency tests: replayed delta upsert is idempotent, replayed removal is a no-op, replayed full mutation replaces state correctly; verify at-least-once semantics are safe across all mutation types.
- [ ] 5.6 Implement source-acknowledgment ordering: acknowledgment occurs after durable commit; crash between commit and acknowledgment → pending acknowledgment replayed on restart before consuming newer data; add tests for acknowledgment-after-commit and crash-between-commit-and-ack.

## 6. Replica coordination safety

- [ ] 6.1 Verify global platform task ownership and no second scheduler; honor cancellation/deadlines, qualify supported handling of late in-flight completion, and block adoption without safe handoff; test single-owner execution, expired-task writes, and no duplicate scheduler.
- [ ] 6.2 Implement replica-handoff safety: new replica reads from durable state (database cursors, marks, committed sets); mid-scan crash handoff follows crash-recovery contract; in-memory cache loss does not produce unsafe mutation; add tests for clean-handoff, crash-handoff-resume, and in-memory-loss-no-empty-mutation.
- [ ] 6.3 Implement duplicate-owner prevention through deployment/configuration validation and supported catalog ownership checks; stop conflicting writes rather than merely logging them; test renamed-provider-no-inherit and overlapping ownership blocked with diagnostic context.
- [ ] 6.4 Add state-transfer tests: verify rate-limit state is per-replica, lock-expiry gap preserves committed entities, and new replica operates safely without prior replica's in-memory state.

## 7. Integration verification

- [ ] 7.1 Add end-to-end integration tests for the minimum-safety boundary: multi-source scan with one failed source preserving entities, empty-source guard blocking mass removal, crash-replay idempotency, and replica handoff from durable state.
- [ ] 7.2 Run workspace `yarn tsc:full` and `yarn build:api-reports:only` to verify public type compatibility for any changed SDK interfaces.
- [ ] 7.3 Run the workspace test suite (`CI=true yarn test --watchAll=false`) for the affected packages; verify no regressions.
- [ ] 7.4 Run workspace `yarn prettier:fix` and `yarn openspec:validate` to verify formatting and OpenSpec validation pass.
