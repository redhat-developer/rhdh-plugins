# Tasks: AI Catalog Ingestion Safety

This file is a **handoff record with no active local implementation tasks**.
RHIDP-18848 executes none of the entries below. Delegated means "owned
elsewhere", never implemented, dev complete or eligible for automatic archive.
Planning verification is in [acceptance-checklist.md](acceptance-checklist.md).

Existing x.y IDs are retained. Struck-through entries marked REMOVED FROM SHARED
MINIMUM have no checkbox: their expanded obligations were canceled by the
confirmed scope and must not generate coding stories or be marked completed.
Source-specific profile work remains RHIDP-18849/RHIDP-18850; native state,
retries, and coordination stay Backstage-owned.

**Implementation-ownership handoff — December 9 (issue #5875).** The 24 entries
that were active are superseded in place; each superseded entry is the primary
ownership-map row for its ID and names the coverage it must preserve.
Destinations use workspace-qualified owners:
**SDK** = [SDK-contracts tasks](../ai-catalog-provider-sdk-contracts/tasks.md),
**B** = [Boost adoption tasks](../ai-catalog-provider-adoption/tasks.md),
**A** = [ai-integrations adoption tasks](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md).
Identical x.y IDs in different owners are not interchangeable. Each owner is
one future coding story with its x.y tasks as checklist items, per the
[coding-story model and dependency gates](../ai-catalog-provider-sdk-contracts/tasks.md#coding-story-model-and-dependency-gates).
SDK **3.5**, **4.6** and **8.4** share one conformance fixture set with distinct
layers (entity-scoped validation/isolation; native wiring/pacing/page
submission; adopter-facing public contract); they are not three parallel
harnesses, and provider-specific tests stay distinct coverage.
**0 active local implementation tasks remain.** The specifications remain the
normative safety source. **Conditional** below means a retained normative
constraint whose additional implementation belongs to an adopter only when a
concrete accepted profile supports it; no current B/A profile does, so no
placeholder task is created.

## Canonical Touchpoints

Docs-only planning. No PRD, ADR, implemented `openspec/specs`, runtime code,
configuration, or package release is changed here.

## 1. Authoritative completion

- ~~1.1 Implement complete/incomplete reporting through the accepted native/legacy adapter path, covering every configured source and required page without a parallel SDK scan/mark database.~~ **SUPERSEDED** (issue #5875) by B **1.1/1.5/2.1** and A **4.1/4.3/4.6**, **5.1/5.6** and **6.1/6.6** (concrete completion and source enumeration), with shared conformance at SDK **4.6/8.4**. Retained: whole-provider completion over every configured source and required page; no parallel SDK scan/mark database.
- ~~1.2 Distinguish valid complete empty collections from transport, collection-parse, and incomplete-page failures; report failure without substituting a successful empty result.~~ **SUPERSEDED** (issue #5875) by B **1.5/2.6** and A **4.3/4.6**, **5.6** and **6.1**, tested at B **1.7** and A **4.8/5.8/6.8**. Retained: the difference between failed collection/pages and valid empty results.
- ~~1.3 Wire final native completion and passive Location emission for the whole ownership scope; individual rejected records do not force incomplete enumeration.~~ **SUPERSEDED** (issue #5875) by B **1.4/2.3** and A **4.5/5.5/6.4/6.6** (Location emission and whole-scope completion), with shared conformance at SDK **4.6/8.4**. Retained: rejected records do not force incomplete enumeration.
- ~~1.4 Add completion tests for multiple sources, unread pages, valid short final pages, valid empty collections, and completed scans containing individually rejected records.~~ **SUPERSEDED** (issue #5875) by SDK **8.4** (all listed cases on test providers, reusing SDK **3.5** fixtures) and the provider tests B **1.7/2.6** and A **4.8/5.8/6.8**.
- ~~1.5 Withhold ordinary full replacements after failed/incomplete collection reads; add failure-retention and post-restart cache-loss tests without requiring a reconstructed last-good replacement set.~~ **WITHDRAWN — December 10 correction.** The classic rollback work previously mapped to B 1.9 and A 7.5 is retired. Native failed/incomplete-read and restart safety remain B **1.5/1.7/3.2** and A **4.8/5.8/6.8/7.2**; no classic implementation or universal retained replacement store is required.

## 2. Record error isolation

- ~~2.1 Implement per-record mapping/validation catch/log/skip/continue with valid emitted Backstage envelopes and safe available provider/source/entity context.~~ **SUPERSEDED** (issue #5875) by SDK **3.4–3.5** (diagnostics and entity-scoped validation) and the actual mapping loops B **1.5/2.4** and A **4.3/5.6/6.1**, tested at B **1.7/2.6** and A **4.8/5.8/6.8**. Retained: catch/log/skip/continue with valid envelopes and safe available context.
- ~~2.2 Implement universal skipped-record preservation through prior entity payloads or marks.~~ REMOVED FROM SHARED MINIMUM; use normal catalog outcomes without an SDK last-good store.
- ~~2.3 Add isolation/normal-outcome tests for known and unknown identity, omitted prior entries in a completed native/full scan, ordinary delta omission, and admitted-entity catalog processing errors.~~ **SUPERSEDED** (issue #5875) by SDK **3.5** (shared normal-outcome fixtures) and B **1.7/2.6** and A **4.8/5.8/6.8**. Retained: all listed identity and omission cases.
- ~~2.4 Add diagnostic tests for available identity/source context and exclusion of secrets, tokens, fabricated references, and unfiltered source payloads.~~ **SUPERSEDED** (issue #5875) by SDK **3.4** (diagnostic tests with the listed exclusions) and provider tests B **1.7** and A **4.8/5.8/6.8**.

## 3. Source failure resilience

- ~~3.1 Report collection outages safely through the existing platform path and logger, without an empty/partial authoritative replacement or premature native completion.~~ **SUPERSEDED** (issue #5875) by B **1.5** and A **4.6/5.6/6.1** (failed-read handling), tested at B **1.7** and A **4.8/5.8/6.8**, with shared platform-handoff fixtures at SDK **4.6/8.4**.
- ~~3.2 Handle partial pages and rejected pagination requests as incomplete attempts while preserving the platform's normal successful-page behavior; add tests distinguishing those failures from individual malformed records.~~ **SUPERSEDED** (issue #5875) by A **4.3** (failed detail reads yield no final page), A **5.6/5.8** (failed and repeated/expired cursor reads), A **6.8** (partial safety) and B **1.5** (single-page failed read), with shared fixtures at SDK **4.6**.
- ~~3.3 Add poll-cadence tests: one failed source attempt returns control to Backstage without local retries, waits, budgets, or timers; a later platform invocation can try again. Cover HTTP 429/5xx without false empty results.~~ **SUPERSEDED** (issue #5875) by SDK **4.6** (shared handoff fixtures including HTTP 429/5xx and a later scheduled attempt) and B **1.7** and A **4.8/5.8/6.8**. Retained: no provider-local retry timers or budgets, no false empty completion.
- ~~3.4 Implement provider retry budgets, mandatory retry counts, and jitter.~~ REMOVED FROM SHARED MINIMUM; wait for the next Backstage-scheduled invocation.
- ~~3.5 Implement mandatory SDK observation-revision tracking and stale-snapshot storage.~~ REMOVED FROM SHARED MINIMUM; existing source change-detection contracts and concrete profiles govern applicable behavior.

## 4. Removal safety

- ~~4.1 Implement mandatory SDK percentage/empty-source guards and retained removal baselines.~~ REMOVED FROM SHARED MINIMUM; existing platform guards are optional adoption/deployment policy.
- ~~4.2 Implement/test configured passive Location inclusion during valid empty reconciliation and its normal removal after source deconfiguration; a Location alone does not make a failed read complete.~~ **SUPERSEDED** (issue #5875) by B **1.4/2.3** and A **4.5/5.5/6.4**, with adopter tests at B **1.7/2.6** and A **4.8/5.8/6.8**. Retained: passive Locations survive valid empty scans and are removed normally on deconfiguration; a Location never makes a failed read complete.
- ~~4.3 Translate supported explicit deletions/tombstones to owned catalog removals through the accepted integration; test legitimate removal of all assets, scoped ownership, duplicate removal, and tombstones not becoming active entities. Add no generic history/acknowledgment store.~~ **SUPERSEDED** (issue #5875) by SDK **4.5** (existing delta/removal contract fixtures: removal of all owned assets, duplicate removal, scoped ownership) and the native-sweep removals at B **1.7/2.6** and A **5.8/6.8**. Conditional: source-specific deletion/tombstone translation, including tombstones never becoming active entities, for a profile that actually supports explicit deletions. No hypothetical event/history/ACK framework.
- ~~4.4 Implement a shared stale-event/tombstone ordering ledger or generic deletion-race resolver.~~ REMOVED FROM SHARED MINIMUM; concrete source protocol obligations stay in adoption profiles.

## 5. Crash recovery boundaries

- ~~5.1 Integrate/test the actual supported native recovery path using existing platform facilities, allowing trustworthy resume or fresh enumeration; document relevant module limitations without adding an SDK replay queue or editing native tables.~~ **SUPERSEDED** (issue #5875) by B **3.2/3.3** and A **5.2/5.8/5.9**, **6.2/6.8** and **7.2** (actual recovery behavior, tests and limitation documentation), with relevant shared contract tests at SDK **4.1–4.2**. No SDK replay queue or native-table edits.
- ~~5.2 Add legacy mutation-then-cursor tests for the existing delta helper, including cursor-save failure and idempotent reprocessing on a later scheduled invocation.~~ **SUPERSEDED** (issue #5875) by SDK **4.4–4.5** legacy-helper regressions: mutation before cursor save, cursor-save failure, later idempotent reprocessing.
- ~~5.3 Wire/test incomplete-checkpoint handling so that unread sources/pages do not become a completed authoritative scan after restart; reuse platform scan state.~~ **SUPERSEDED** (issue #5875) by A **5.2/5.8**, **6.2/6.6/6.8** and **7.2** and B **3.2**, with shared fixtures at SDK **4.6**. Retained: no premature completion after restart.
- ~~5.4 Use accepted adapter-token reset APIs and test supported fresh enumeration on the next platform invocation; clearing a token starts no fetch, retry, or catalog mutation and never edits native pagination state.~~ **SUPERSEDED** (issue #5875) by SDK **4.4** (legacy token reset starts no work), SDK **4.1–4.2** (source-token contract) and A **5.2/6.2** (supported fresh enumeration on the next invocation).
- ~~5.5 Add replay tests for normal owned catalog upserts/removals under the accepted source/platform path; idempotency does not imply generic source ordering or exactly-once delivery.~~ **SUPERSEDED** (issue #5875) by B **3.2**, A **7.2** (including mark-before-delivery recovery) and A **5.8/6.8**, with legacy idempotent reprocessing at SDK **4.4**. Retained: no exactly-once or source-ordering claim.
- ~~5.6 Implement a universal SDK source-acknowledgment persistence/replay subsystem.~~ REMOVED FROM SHARED MINIMUM; preserve existing or accepted source-specific protocols only where required by a concrete profile.

## 6. Replica coordination safety

- ~~6.1 Wire/test stable native provider registration and effective global Backstage scheduling for supported multi-replica configuration; no duplicate scheduler, provider retry loop, custom locks/fencing, leader election, or replica-transfer mechanism.~~ **SUPERSEDED** (issue #5875) by B **3.1/3.4** and A **7.1/7.3**, with host/adopter tests at B **3.2** and A **7.2**. Retained: none of the listed custom coordination mechanisms.
- ~~6.2 Implement SDK/provider replica-handoff orchestration and transfer of ingestion state.~~ REMOVED FROM SHARED MINIMUM; Backstage exclusively owns replica coordination.
- ~~6.3 Wire/test accepted provider identity and catalog ownership keys through existing platform connections; a rename does not automatically transfer ownership and no SDK overlap-detection registry is introduced.~~ **SUPERSEDED** (issue #5875) by B **3.1/3.4** and A **7.1/7.3**, with host/adopter tests at B **3.2** and A **7.2**. Retained: stable provider identity and catalog ownership; no ownership transfer on rename; no overlap registry.
- ~~6.4 Add an SDK replica-state-transfer mechanism and generalized handoff/fencing test matrix.~~ REMOVED FROM SHARED MINIMUM; qualify the actual supported platform configuration through adoption.

## 7. Integration tests and code documentation

- ~~7.1 Add integration coverage for valid-peer progress, normal skipped-record outcomes, non-destructive failed/partial reads, legitimate empty/deletion results with Location retention, later scheduled polls, and the supported recovery path.~~ **SUPERSEDED** (issue #5875) by SDK **3.5/4.6/8.4** (shared conformance) and the existing provider integration suites B **1.7/2.6/3.2** and A **4.8/5.8/6.8/7.2**, carrying every listed case without duplicate suites.
- ~~7.2 Update implemented SDK public API/JSDoc references for the narrowed safety/ownership contract, preserving accepted signatures and regenerating API reports if exports are changed by the eventual implementation.~~ **SUPERSEDED** (issue #5875) by SDK **1.3** (legacy-surface JSDoc), **6.1** and **6.3** (guide chapters), **8.5** (new-API JSDoc) and **8.2** (API reports).
- ~~7.3 Update affected SDK/adopter conformance fixtures and regression tests to enforce platform ownership without introducing new state, retry, or coordination engines.~~ **SUPERSEDED** (issue #5875) by SDK **3.5/4.6/8.4** and the existing B/A provider integration suites named under 7.1.
- ~~7.4 Update code READMEs with record-error outcomes, failed-poll handling, normal deletions, supported recovery, and the boundary between shared minimum and concrete source-specific profiles.~~ **SUPERSEDED** (issue #5875) by SDK **6.1** (shared README safety chapter) and the provider operational/config/migration docs B **1.8/2.7** and A **4.9/5.9/6.9**.
