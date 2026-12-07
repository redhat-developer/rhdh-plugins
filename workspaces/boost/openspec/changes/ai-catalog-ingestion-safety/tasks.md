# Tasks: AI Catalog Ingestion Safety

Only active unchecked entries below are future code, associated tests, or code
documentation tasks. RHIDP-18848 executes none of them. They remain provisional
for later 1:1 coding stories under RHIDP-18842 after accepted SDK/adoption inputs.
Planning verification is in [acceptance-checklist.md](acceptance-checklist.md).

Existing x.y IDs are retained. Struck-through entries have no checkbox: their
expanded obligations were canceled by the confirmed scope and must not generate
coding stories or be marked completed. Source-specific profile work remains
RHIDP-18849/RHIDP-18850; native state, retries, and coordination stay Backstage-owned.

## Canonical Touchpoints

Docs-only planning. No PRD, ADR, implemented `openspec/specs`, runtime code,
configuration, or package release is changed here.

## 1. Authoritative completion

- [ ] 1.1 Implement complete/incomplete reporting through the accepted native/legacy adapter path, covering every configured source and required page without a parallel SDK scan/mark database.
- [ ] 1.2 Distinguish valid complete empty collections from transport, collection-parse, and incomplete-page failures; report failure without substituting a successful empty result.
- [ ] 1.3 Wire final native completion and passive Location emission for the whole ownership scope; individual rejected records do not force incomplete enumeration.
- [ ] 1.4 Add completion tests for multiple sources, unread pages, valid short final pages, valid empty collections, and completed scans containing individually rejected records.
- [ ] 1.5 Withhold ordinary full replacements after failed/incomplete collection reads; add failure-retention and post-restart cache-loss tests without requiring a reconstructed last-good replacement set.

## 2. Record error isolation

- [ ] 2.1 Implement per-record mapping/validation catch/log/skip/continue with valid emitted Backstage envelopes and safe available provider/source/entity context.
- ~~2.2 Implement universal skipped-record preservation through prior entity payloads or marks.~~ REMOVED FROM SHARED MINIMUM; use normal catalog outcomes without an SDK last-good store.
- [ ] 2.3 Add isolation/normal-outcome tests for known and unknown identity, omitted prior entries in a completed native/full scan, ordinary delta omission, and admitted-entity catalog processing errors.
- [ ] 2.4 Add diagnostic tests for available identity/source context and exclusion of secrets, tokens, fabricated references, and unfiltered source payloads.

## 3. Source failure resilience

- [ ] 3.1 Report collection outages safely through the existing platform path and logger, without an empty/partial authoritative replacement or premature native completion.
- [ ] 3.2 Handle partial pages and rejected pagination requests as incomplete attempts while preserving the platform's normal successful-page behavior; add tests distinguishing those failures from individual malformed records.
- [ ] 3.3 Add poll-cadence tests: one failed source attempt returns control to Backstage without local retries, waits, budgets, or timers; a later platform invocation can try again. Cover HTTP 429/5xx without false empty results.
- ~~3.4 Implement provider retry budgets, mandatory retry counts, and jitter.~~ REMOVED FROM SHARED MINIMUM; wait for the next Backstage-scheduled invocation.
- ~~3.5 Implement mandatory SDK observation-revision tracking and stale-snapshot storage.~~ REMOVED FROM SHARED MINIMUM; existing source change-detection contracts and concrete profiles govern applicable behavior.

## 4. Removal safety

- ~~4.1 Implement mandatory SDK percentage/empty-source guards and retained removal baselines.~~ REMOVED FROM SHARED MINIMUM; existing platform guards are optional adoption/deployment policy.
- [ ] 4.2 Implement/test configured passive Location inclusion during valid empty reconciliation and its normal removal after source deconfiguration; a Location alone does not make a failed read complete.
- [ ] 4.3 Translate supported explicit deletions/tombstones to owned catalog removals through the accepted integration; test legitimate removal of all assets, scoped ownership, duplicate removal, and tombstones not becoming active entities. Add no generic history/acknowledgment store.
- ~~4.4 Implement a shared stale-event/tombstone ordering ledger or generic deletion-race resolver.~~ REMOVED FROM SHARED MINIMUM; concrete source protocol obligations stay in adoption profiles.

## 5. Crash recovery boundaries

- [ ] 5.1 Integrate/test the actual supported native recovery path using existing platform facilities, allowing trustworthy resume or fresh enumeration; document relevant module limitations without adding an SDK replay queue or editing native tables.
- [ ] 5.2 Add legacy mutation-then-cursor tests for the existing delta helper, including cursor-save failure and idempotent reprocessing on a later scheduled invocation.
- [ ] 5.3 Wire/test incomplete-checkpoint handling so that unread sources/pages do not become a completed authoritative scan after restart; reuse platform scan state.
- [ ] 5.4 Use accepted adapter-token reset APIs and test supported fresh enumeration on the next platform invocation; clearing a token starts no fetch, retry, or catalog mutation and never edits native pagination state.
- [ ] 5.5 Add replay tests for normal owned catalog upserts/removals under the accepted source/platform path; idempotency does not imply generic source ordering or exactly-once delivery.
- ~~5.6 Implement a universal SDK source-acknowledgment persistence/replay subsystem.~~ REMOVED FROM SHARED MINIMUM; preserve existing or accepted source-specific protocols only where required by a concrete profile.

## 6. Replica coordination safety

- [ ] 6.1 Wire/test stable native provider registration and effective global Backstage scheduling for supported multi-replica configuration; no duplicate scheduler, provider retry loop, custom locks/fencing, leader election, or replica-transfer mechanism.
- ~~6.2 Implement SDK/provider replica-handoff orchestration and transfer of ingestion state.~~ REMOVED FROM SHARED MINIMUM; Backstage exclusively owns replica coordination.
- [ ] 6.3 Wire/test accepted provider identity and catalog ownership keys through existing platform connections; a rename does not automatically transfer ownership and no SDK overlap-detection registry is introduced.
- ~~6.4 Add an SDK replica-state-transfer mechanism and generalized handoff/fencing test matrix.~~ REMOVED FROM SHARED MINIMUM; qualify the actual supported platform configuration through adoption.

## 7. Integration tests and code documentation

- [ ] 7.1 Add integration coverage for valid-peer progress, normal skipped-record outcomes, non-destructive failed/partial reads, legitimate empty/deletion results with Location retention, later scheduled polls, and the supported recovery path.
- [ ] 7.2 Update implemented SDK public API/JSDoc references for the narrowed safety/ownership contract, preserving accepted signatures and regenerating API reports if exports are changed by the eventual implementation.
- [ ] 7.3 Update affected SDK/adopter conformance fixtures and regression tests to enforce platform ownership without introducing new state, retry, or coordination engines.
- [ ] 7.4 Update code READMEs with record-error outcomes, failed-poll handling, normal deletions, supported recovery, and the boundary between shared minimum and concrete source-specific profiles.
