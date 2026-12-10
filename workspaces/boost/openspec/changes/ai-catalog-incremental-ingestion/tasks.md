# Tasks: AI Catalog Incremental Ingestion

> [RHIDP-18846](https://redhat.atlassian.net/browse/RHIDP-18846) specifies the
> incremental ingestion lifecycle contract. This task file is a **handoff
> record with no active local implementation tasks**: every former
> provisional code/test/code-documentation entry below is struck through and
> delegated to a workspace-qualified execution owner. Delegated means "owned
> elsewhere", never implemented, dev complete or eligible for automatic
> archive. No implementation tasks are completed by merging this planning
> change.
>
> Planning acceptance checks are in
> [acceptance-checklist.md](acceptance-checklist.md), not here.
>
> **Contract inputs and remaining adoption work:**
> SDK integration/API contracts → RHIDP-18847.
> Minimum recovery/removal contract → RHIDP-18848, applied here.
> Concrete profiles and any source-specific protocols → RHIDP-18849 / RHIDP-18850.
>
> These were behavioral implementation placeholders, not approved new SDK APIs,
> configuration keys, physical schemas, or recovery algorithms. The design and
> specification remain the normative lifecycle source; existing code
> identifiers refer to the restored baseline or implementation evidence and do
> not select additional public API surface.
>
> **Implementation-ownership handoff — December 9 (issue #5875).** All 33
> active entries are superseded in place; each superseded entry is the primary
> ownership-map row for its ID. Destinations use workspace-qualified owners:
> **SDK** = [SDK-contracts tasks](../ai-catalog-provider-sdk-contracts/tasks.md),
> **B** = [Boost adoption tasks](../ai-catalog-provider-adoption/tasks.md),
> **A** = [ai-integrations adoption tasks](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md).
> Identical x.y IDs in different owners are not interchangeable. Each owner is
> one future coding story with its x.y tasks as checklist items, per the
> [coding-story model and dependency gates](../ai-catalog-provider-sdk-contracts/tasks.md#coding-story-model-and-dependency-gates).
> **0 active local implementation tasks remain.**
>
> Confirmed boundaries: Backstage owns native cursors, marks, migrations,
> scheduling and coordination. SDK 4.1–4.2 keep `SourceChangeStateStore` as a
> source-token contract (no ACK, last-good-entity or native-pagination fields)
> with contract tests. A 6.2 remains required: Skills keeps its existing
> committed/pending/source-view persistence. **Conditional** below means a
> retained normative constraint whose additional implementation belongs to an
> adopter only when a concrete accepted profile needs it; no current SDK/B/A
> profile selects such work, so no placeholder task or invented API/backend is
> created for it.

## Canonical Touchpoints

Change type: **docs-only** planning. No implementation tasks are executed here.

- Product PRDs under `specifications/prd/`: **None** modified.
- ADRs under `specifications/adr/`: **None** modified.
- Long-lived specifications under `openspec/specs/`: **None** modified.

## 1. Cursor/state persistence

- ~~1.1 Implement the accepted durable state integration, reusing native pagination/mark storage and adding distinct source-change or acknowledgment state only where RHIDP-18847 identifies a gap; do not duplicate platform ingestion tables.~~ **SUPERSEDED** (issue #5875). SDK **4.1** owns the source-token contract; native pagination and marks stay Backstage-owned; A **6.2** owns the required Skills committed/pending/source-view persistence, with its packaging/recovery at A **6.10**, **7.3** and **7.5**. Retained: no duplicated platform ingestion tables. Conditional: a production durable `SourceChangeStateStore` implementation for any other adopter.
- ~~1.2 Represent pagination state and source change state distinctly according to the accepted RHIDP-18847 contract, without treating a new discriminator or physical storage layout as selected here.~~ **SUPERSEDED** (issue #5875) by SDK **4.1** (source-token state distinct from module-owned pagination; legacy `CursorStore` unchanged) and SDK **6.3** (documented ownership); concrete separation at A **5.2** (MCP opaque native cursor, no second checkpoint store) and A **6.2** (Skills source state). Retained: no new discriminator or physical layout is selected.
- ~~1.3 Write unit tests for any additional durable state adapter selected by RHIDP-18847, covering serialization, scope isolation, round-trip/delete and concurrent-access behavior without retesting upstream internals.~~ **SUPERSEDED** (issue #5875) by SDK **4.2** (serialization, scope isolation and round-trip/delete contract tests with test stores) and A **6.8** for the Skills state actually used. Conditional: unit and concurrent-access tests for an additional production state adapter. Upstream internals are not retested.
- ~~1.4 Write real-database integration tests for the accepted native persistence integration and any justified additional state adapter, following workspace testing conventions.~~ **SUPERSEDED** (issue #5875). Backstage-owned native persistence is not retested; A **6.8** and **7.2** own database-backed Skills committed/pending/source-view restart coverage and B **3.2** owns ordinary Backstage-owned native restart recovery for OGX. Conditional: database tests for an additional adapter.

## 2. Scan lifecycle tracking

- ~~2.1 Implement scan-boundary tracking (start, page submission, completion, abandonment) through the integration selected by RHIDP-18847, covering the native provider's entire ownership scope and configured source Locations under RHIDP-18848 authoritative-completion rules.~~ **SUPERSEDED** (issue #5875). Native adapters own actual page submission, completion and failed attempts across each provider's whole ownership scope: B **1.1/2.1** and A **4.1**, **5.1**, **6.1/6.6**, with configured source Locations at B **1.4/2.3** and A **4.5/5.5/6.4**. Shared conformance: SDK **4.6/8.4**. No second scan tracker or lifecycle writer.
- ~~2.2 Integrate native scan lifecycle ownership and any accepted delta-helper composition according to RHIDP-18847; do not introduce a second lifecycle writer or a mandatory new SDK method.~~ **SUPERSEDED** (issue #5875) by B **1.1/2.1** and A **4.1/5.1/6.1** (native lifecycle ownership); SDK **4.6** verifies no second lifecycle writer and SDK **4.3** adds no mandatory new SDK method. Conditional: delta-helper composition (see 6.2).
- ~~2.3 Write unit tests for scan lifecycle transitions: first ingest detection (no prior state), scan start/complete/abandon, multiple sources sharing a provider, configured source Location inclusion, partial-scan preservation, and restart-resume from persisted pagination cursor.~~ **SUPERSEDED** (issue #5875). Shared transitions: SDK **4.6/8.4** (page submission, provider-wide completion, Location inclusion, failed attempts). Concrete: B **1.7/2.6** (first ingest and single-page completion), A **4.8**, A **5.8** (multi-page restart-resume), A **6.8** (burst-boundary continuation, supported restart, partial-scan preservation) and A **6.6** (multiple sources sharing one provider).
- ~~2.4 Write integration tests for scan lifecycle persistence across simulated process restart (database-backed state survives restart).~~ **SUPERSEDED** (issue #5875) by B **3.2** and A **5.8**, **6.8** and **7.2**: simulated restart on each adopted path, database-backed where the adopter persists state.

## 3. Complete-scan reconciliation integration

- ~~3.1 Integrate complete-enumeration reconciliation for sources without change feeds, reusing the accepted Backstage/SDK integration; identify removal candidates without selecting a duplicate reconciliation engine here.~~ **SUPERSEDED** (issue #5875). B **1.1/1.5/2.1** and A **4.1/4.3**, **5.1** and **6.1/6.6** own source interpretation and authoritative complete/incomplete reporting; Backstage native mark/sweep identifies removals. SDK **4.6** asserts no all-entities reconciliation wrapper or duplicate engine.
- ~~3.2 Require positive authoritative scan-completion evidence across the native provider's entire ownership scope before removal eligibility, using APIs from RHIDP-18847 and safety rules from RHIDP-18848; one completed source or a partial scan must not authorize provider-wide sweeping.~~ **SUPERSEDED** (issue #5875) by B **1.5**, A **4.2/4.6** (completeness-qualified producer), A **5.1** (natural exhaustion) and A **6.6** (no provider-wide completion while any source is incomplete); shared fixtures SDK **4.6/8.4**. Retained: one completed source or a partial scan never authorizes provider-wide sweeping.
- ~~3.3 Add reconciliation tests for local digest comparisons and complete, partial, valid empty, and individually rejected-record observations under RHIDP-18848. Configured Locations remain represented; valid empty results may remove all assets and no mandatory SDK veto or last-good store is added.~~ **SUPERSEDED** (issue #5875). Shared fixtures for the accepted empty/partial/record-rejection rules: SDK **3.5**, **4.6** and **8.4**. Concrete: B **1.7/2.6** and A **4.8/5.8/6.8**; local artifact-digest comparison stays with the Skills planner at A **6.6/6.8**. Retained: Locations stay represented, valid empty may remove all assets, no SDK veto or last-good store.
- ~~3.4 Add database-backed reconciliation tests for the restart and checkpoint behavior selected by RHIDP-18847/RHIDP-18848.~~ **SUPERSEDED** (issue #5875) by B **3.2** and A **6.8/7.2** on the actually adopted path.

## 4. Burst pacing

- ~~4.1 Wire native bounded-burst scheduling through the accepted RHIDP-18847 integration; any non-native path requires an explicit evidenced justification rather than a parallel SDK pacing engine.~~ **SUPERSEDED** (issue #5875) by B **3.1/3.4** and A **7.1/7.3** (configured native registration and host wiring). Backstage implements burst/rest/backoff. Conditional: a non-native path with an explicit evidenced justification.
- ~~4.2 Implement the burst-pacing configuration selected by RHIDP-18847 with documented defaults and workspace configuration conventions; new SDK key names and schema shape are not fixed by this task.~~ **SUPERSEDED** (issue #5875) by B **3.4** (existing refresh-key to native rest-interval mapping), A **7.3** (native options and schedule mappings) and A **5.9** (documented MCP burst/rest options replacing provider limits). No new SDK pacing keys.
- ~~4.3 Write pacing integration tests for native time budgets/inter-burst scheduling/rest and failed-request handoff to Backstage; no provider-managed retry, sleep, or second scheduler is introduced.~~ **SUPERSEDED** (issue #5875) by SDK **4.6** (shared burst/rest and failed-request handoff), host-startup fixtures at B **3.4** and A **7.3**, and A **5.8** (compatible native pacing changes). No provider timer, retry engine or second scheduler.

## 5. Recovery and checkpoint integration

- ~~5.1 Wire the supported platform recovery path using module-owned state; implement additional accepted source-token storage only for a concrete profile that needs it. Do not add generic SDK pending-mutation, last-good, or replica-transfer stores.~~ **SUPERSEDED** (issue #5875) by B **3.2** (ordinary Backstage-owned native restart), A **5.2** (MCP cursor compatibility), A **6.2/7.5** (Skills state and ordinary recovery artifact) and A **7.2**; SDK **4.1–4.5** own the applicable legacy-helper/token contracts. Retained: failed/incomplete-scan safety without generic pending-mutation, last-good, replay or replica-transfer stores. Conditional: additional source-token storage.
- ~~5.2 Wire adapter re-entry on a later Backstage-scheduled invocation, using trustworthy resume or supported fresh enumeration under RHIDP-18848; reset of adapter-owned tokens starts no immediate fetch or retry loop.~~ **SUPERSEDED** (issue #5875) by A **5.2** (incompatible resume rejected pending supported fresh enumeration), A **6.2** (incomplete when view state is missing or incompatible) and B **1.1/2.1** (single-page enumeration on each invocation); SDK **4.4** proves legacy token reset starts no fetch or retry.
- ~~5.3 Add tests for the actual adopted recovery outcome and incomplete-scan preservation, without assuming a universal replay algorithm or retesting every platform crash/replica failure window.~~ **SUPERSEDED** (issue #5875) by B **3.2** and A **5.8**, **6.8** and **7.2**, with legacy-helper cases at SDK **4.4**. No universal replay algorithm.
- ~~5.4 Add real-database integration coverage for the actual accepted recovery/state path; preserve existing source-specific safeguards without making them shared SDK machinery.~~ **SUPERSEDED** (issue #5875) by A **6.8/7.2** (database-backed Skills recovery/state) and B **3.2**; existing source-specific safeguards stay at A **6.5**, not shared SDK machinery.

## 6. DeltaSyncManager adaptations

The accepted SDK design already selected retention of the legacy helper; the
adapt/compose/deprecate choice is not reopened.

- ~~6.1 Adapt, compose or deprecate the restored DeltaSyncManager surface as selected by RHIDP-18847, preserving delta capability and RHIDP-18848 recovery policy; clearing state must remain distinct from source enumeration.~~ **SUPERSEDED** (issue #5875) by SDK **4.4–4.5** (retained behavior and regressions, including state clearing distinct from enumeration) and SDK **1.3** (JSDoc).
- ~~6.2 Integrate retained delta support with the accepted full-enumeration reconciliation path, subject to RHIDP-18847/RHIDP-18848.~~ **SUPERSEDED** (issue #5875) by SDK **4.5** (retained legacy `applyDelta` behavior) and SDK **6.3** (helper disposition). Conditional: additional legacy/native or source-event composition belongs to an accepted concrete consumer; it is not a universal integration requirement.
- ~~6.3 Update `DeltaSyncManager` JSDoc and README to document the lifecycle model, the cursor taxonomy, and the relationship to the Backstage incremental ingestion module.~~ **SUPERSEDED** (issue #5875) by SDK **1.3** (JSDoc) and SDK **6.3** (README relationship and disposition); the taxonomy chapter is assigned once under 9.1.
- ~~6.4 Write tests for the accepted delta-support integration, including native event integration where selected, scan-boundary composition and rejected-token fallback, under RHIDP-18847/RHIDP-18848.~~ **SUPERSEDED** (issue #5875) by SDK **4.4–4.5** (scan-boundary independence, omitted-cursor preservation, no relabeling of legacy cursors) and A **5.2/5.8** (rejected or incompatible cursor falling back to supported fresh enumeration). Conditional: native event integration.

## 7. Database migrations

- ~~7.1 Add database migrations only for the physical state schema and owner selected by RHIDP-18847; reuse platform-owned storage where the accepted integration provides it.~~ **SUPERSEDED** (issue #5875). Backstage owns its module tables/migrations; B **3.4** and A **7.3** package them. Conditional: migrations for actually required adapter-owned state; no generic production source-token backend or migration is manufactured.
- ~~7.2 Preserve native module-owned migration-before-scheduling behavior and wire migrations for any additional accepted state through its explicit owner before polling, following RHIDP-18847.~~ **SUPERSEDED** (issue #5875) by B **3.4** and A **7.3** (packaged migrations applied before the first scheduled invocation). Conditional: additional-state migrations as for 7.1.
- ~~7.3 Write integration tests for migration: idempotent re-run, forward migration from clean state, startup sequencing verification.~~ **SUPERSEDED** (issue #5875) by B **3.4** and A **7.3** host-startup fixtures (startup sequencing). Conditional: idempotent re-run and forward-migration tests for adapter-owned migrations an adopter actually adds. Backstage's own migrations are not retested.

## 8. Provider registration and scheduling validation

- ~~8.1 Wire the native module and incremental provider extension point for accepted adopters, preserving stable ownership and effective global SchedulerService execution without a duplicate adapter scheduler.~~ **SUPERSEDED** (issue #5875) by B **3.1/3.4** and A **7.1/7.3**.
- ~~8.2 Add target-host integration checks for compatible resolved dependencies, required module services, packaged migrations and independently deployable dynamic adapters; keep ai-integrations gated on its selected compatibility path.~~ **SUPERSEDED** (issue #5875) by B **3.4** and A **7.3**. Retained: separate host/runtime qualification for both workspaces despite matching Backstage 1.57.4 declarations.
- ~~8.3 Add integration tests that provider registration uses stable identity and effective global platform scheduling without a duplicate loop; rely on Backstage coordination rather than implementing or retesting its lock algorithm.~~ **SUPERSEDED** (issue #5875) by B **3.2/3.4** and A **7.2/7.3**, using the existing adopter integration tests.

## 9. Code documentation

Each chapter is assigned once; SDK **8.5** finalizes them against implemented
APIs, and concrete deployment/config examples stay in B/A documentation.

- ~~9.1 Document the five-concept cursor/state taxonomy in the SDK README with provider examples, including local digest comparison and the explicitly selected digest-version role permitted by RHIDP-18845.~~ **SUPERSEDED** (issue #5875) by SDK **6.3**.
- ~~9.2 Document the ingestion lifecycle phases (first ingest, incremental polling, burst pauses, completed scan/reconciliation, restart recovery) in the SDK README with a decision tree for source-adapter authors; explain native provider-wide completion and configured source Location retention.~~ **SUPERSEDED** (issue #5875) by SDK **6.1** (lifecycle phases and decision tree) and SDK **5.3** (provider-wide completion and configured source Location retention).
- ~~9.3 Document the ownership boundary table (design Decision 3) in the SDK README as the authoritative reference for what belongs to Backstage, the SDK, and the source adapter.~~ **SUPERSEDED** (issue #5875) by SDK **7.1**.
- ~~9.4 Document the per-workspace compatibility matrix and native integration path (design Decision 8), including Boost Backstage 1.57.4, ai-integrations adoption prerequisites and tested host/runtime qualification evidence.~~ **SUPERSEDED** (issue #5875) by SDK **1.4** (compatibility matrix and native integration path), linking tested host/runtime qualification evidence documented by B **3.4** and A **7.3**.
