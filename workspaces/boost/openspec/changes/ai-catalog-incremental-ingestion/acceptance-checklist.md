# RHIDP-18846 acceptance checklist

This checklist records planning evidence for the [proposal](proposal.md),
[design](design.md), and
[specification](specs/ai-catalog-incremental-ingestion/spec.md). Checked items
establish completed documentation/verification work only. Final maintainer
acceptance and merge remain separate. Runtime qualification is not implied.

The separate [tasks.md](tasks.md) is a requirement-to-owner handoff record with
zero active local implementation tasks. SDK and the two workspace adoption
changes own the unchecked code, test and code-documentation checklists, with
one coding story per workspace-qualified execution change under
[RHIDP-18842](https://redhat.atlassian.net/browse/RHIDP-18842). No implementation
task is completed by merging this planning change. No
production code, provider migration, publication, or coding stories are
included.

## Canonical Touchpoints

Change type: **docs-only** planning. No canonical document updates.

- Product PRDs under `specifications/prd/`: **None** modified.
- ADRs under `specifications/adr/`: **None** modified.
- Long-lived specifications under `openspec/specs/`: **None** modified. The
  [implemented OGX specification](../../specs/ogx-entity-provider/spec.md)
  remains the release behavior reference.

## Acceptance-criteria evidence

| RHIDP-18846 criterion                                                           | Planning evidence                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cursor/state taxonomy distinguishing five concepts                              | Design Decision 1 and seven taxonomy scenarios distinguish pagination, change tokens, digests, observation revisions and mark/sweep; digest comparison and declared digest-version roles remain permitted.          |
| First ingest, incremental polling, burst pauses, completed scans/reconciliation | Design Decision 2 (Phases 1–4) and lifecycle scenarios cover provider-wide native completion and configured source Locations, including sources yielding zero assets.                                               |
| Restart recovery and multiple replicas                                          | Design Decision 2 (Phase 5) and spec restart-recovery and multi-replica coordination requirements.                                                                                                                  |
| Persistence, scheduling, mutation submission, retry ownership assignment        | Design Decision 3 ownership table assigning each responsibility to Backstage, SDK, or source adapter.                                                                                                               |
| Provider naming, serializable cursors, stateless burst context                  | Design Decision 6 and spec serializable-cursor-state and stateless-burst-context requirements.                                                                                                                      |
| Database/migrations, registration, dynamic-plugin wiring, startup migration     | Design Decisions 6 and 7 covering registration, migration patterns, and startup sequencing.                                                                                                                         |
| Paging ≠ changed-only synchronization                                           | Design Decision 1 (taxonomy), Decision 2 (Phase 2), Decision 4; spec incremental-polling requirement explicitly distinguishes the two.                                                                              |
| Sources with/without change feeds                                               | Design Decision 4 with per-source-type classification and spec requirements for both source categories.                                                                                                             |
| DeltaSyncManager API disposition and consumer migration                         | Design Decision 5 retains delta support as an input to RHIDP-18847 adaptation/deprecation decisions; native lifecycle reuse takes precedence; no current helper consumers to migrate.                               |
| Target Backstage/RHDH version and compatibility verification                    | Design Context and Decision 8 document both workspaces at Backstage 1.57.4/catalog-node 3.x; published candidate evidence does not replace ai-integrations' separate native-module host/runtime qualification gate. |
| Defers SDK API details to RHIDP-18847                                           | Proposal/design deferrals and behavioral tasks leave new method names, config keys and physical schemas to RHIDP-18847.                                                                                             |
| Applies RHIDP-18848 minimum safety contract                                     | Complete valid enumeration permits normal removals, including all assets; failed reads do not sweep. Recovery uses existing facilities; additional native guards remain optional policy.                            |
| Defers provider profiles to RHIDP-18849/RHIDP-18850                             | Proposal non-goals, design non-goals, and tasks file header defer provider adoption profiles.                                                                                                                       |
| tasks.md contains only unchecked provisional tasks                              | All task items are unchecked `- [ ]` with x.y numbering; no planning checkboxes or completion claims.                                                                                                               |

## 1. Confirm cursor/state taxonomy against implementation evidence

- [x] 1.1 Verify five concepts are defined: pagination cursor, source change
      token, artifact digest, observation revision, and mark/sweep state.
      **Evidence:** Design Decision 1 table with per-concept purpose, scope,
      and example.
- [x] 1.2 Confirm pagination cursor is not conflated with source change token;
      spec scenario explicitly tests this. **Evidence:** Spec scenario
      "Pagination cursor is not a source change token."
- [x] 1.3 Confirm digest roles follow RHIDP-18845 Decision 5: local content
      comparison and explicitly selected digest versions are permitted,
      while pagination and source change-token roles remain distinct.
      **Evidence:** Design Decision 1 and the spec's digest-role,
      local-comparison and explicitly selected digest-version scenarios.
- [x] 1.4 Confirm observation revisions map to skills provider's `observedAt`
      usage. **Evidence:** Design Decision 1 names `observedAt` timestamp from
      `SkillsCatalogProvider`; spec scenario tests stale-snapshot skipping.
- [x] 1.5 Confirm current `CursorStore.cursor` ambiguity is documented as an
      RHIDP-18847 adaptation requirement. **Evidence:** Design Decision 1 and
      Decision 5 adaptation item 1.

## 2. Confirm lifecycle phases against provider inventory

- [x] 2.1 Verify first ingest (Phase 1) is defined for providers with no prior
      state. **Evidence:** Design Decision 2 Phase 1; spec first-ingest
      requirement with two scenarios.
- [x] 2.2 Verify incremental polling (Phase 2) distinguishes sources with and
      without change feeds. **Evidence:** Design Decision 2 Phase 2 and
      Decision 4; spec requirements for both source categories.
- [x] 2.3 Verify bounded bursts (Phase 3) use a time budget and inter-burst scheduling, not a mandatory inter-page pause.
      **Evidence:** Design Decision 2 Phase 3; spec burst-pacing requirement.
- [x] 2.4 Verify completed scan reconciliation (Phase 4) requires explicit
      scan completion signal; partial scans do not trigger sweep. **Evidence:**
      Design Decision 2 Phase 4 and Risk 3; spec completed-scan requirement
      with partial-scan preservation scenario.
- [x] 2.5 Verify restart recovery and multi-replica coordination (Phase 5).
      **Evidence:** Design Decision 2 Phase 5; spec restart-recovery and
      multi-replica requirements.
- [x] 2.6 Confirm native completion covers the registered provider's entire
      ownership scope, not one logical source in isolation. **Evidence:**
      Design Decisions 2 and 6; spec scenario "One completed source does not
      complete a shared provider scan."
- [x] 2.7 Confirm configured passive source Locations are included in every
      completed native scan even when their sources yield zero assets.
      **Evidence:** Design Decision 2 Phase 4 and Decision 6; spec scenario
      "Empty configured source retains its passive Location."

## 3. Confirm ownership boundaries

- [x] 3.1 Verify every row in the ownership table (design Decision 3) assigns
      responsibility to one of: Backstage, SDK, or source adapter.
- [x] 3.2 Confirm scheduling and distributed locking are assigned to Backstage
      `SchedulerService`; source adapters do not implement custom locking.
      **Evidence:** Design Decision 3; spec multi-replica coordination
      requirement.
- [x] 3.3 Confirm mutation submission is Backstage's responsibility via
      `EntityProviderConnection`. **Evidence:** Design Decision 3 table row.
- [x] 3.4 Confirm source enumeration, entity construction, and change-feed
      interpretation are source adapter responsibilities. **Evidence:** Design
      Decision 3 table rows.

## 4. Confirm DeltaSyncManager disposition

- [x] 4.1 Verify delta-mutation support uses the restored helper as the
      adaptation baseline. **Evidence:** Design Decision 5; exact future
      cursor/first-ingest APIs and compatibility policy remain RHIDP-18847.
- [x] 4.2 Verify five adaptation requirements are documented for RHIDP-18847.
      **Evidence:** Design Decision 5 covers (1) cursor semantics
      disambiguation, (2) scan lifecycle integration, (3) mark/sweep support,
      (4) platform burst-pacing reuse, and (5) additional durable storage only
      where the accepted integration requires it.
- [x] 4.3 Confirm no current DeltaSyncManager consumers exist; migration
      affects future adopters only. **Evidence:** Design Decision 5 consumer
      migration path section.
- [x] 4.4 Confirm `AIAssetEntityProvider.delta()` cursor-parameter ambiguity
      is documented. **Evidence:** Design Decision 5 consumer migration
      paragraph.

## 5. Confirm Backstage version and compatibility evidence

- [x] 5.1 Verify Boost `backstage.json` declares **1.57.4**, following the
      release-pipeline upgrade. **Evidence:** Design Context links the local
      baseline and SDK/OGX/backend manifests.
- [x] 5.2 Verify Boost SDK/OGX `catalog-node ^3.0.0` and relevant backend
      dependency ranges align with candidate v0.9.1 declarations, while
      ai-integrations remains **1.54.6 / catalog-node ^2.2.4**. **Evidence:**
      Context compatibility matrix and linked workspace manifests.
- [x] 5.3 Inspect the pinned module's published metadata, types and runtime.
      **Evidence:** Context cites the v0.9.1 metadata/tarball, API shape,
      extension-point registration, burst time budget, module-owned state,
      migrations, scheduler and optional event deltas. These are ordinary
      dependencies; the former peer-dependency claim was incorrect.
- [x] 5.4 Record native-first Boost integration, separate ai-integrations
      adoption gating, and explicit host/database/runtime qualification
      prerequisites. **Evidence:** Decisions 6–8 and Risk 1. These checks
      verify documented planning evidence; no candidate installation or
      dynamic-plugin runtime qualification was performed.

## 6. Confirm deferral boundaries

- [x] 6.1 SDK API details deferred to RHIDP-18847 in proposal non-goals,
      design non-goals, and tasks header.
- [x] 6.2 Apply the RHIDP-18848 minimum safety contract. This supersedes the
      original deferral; concrete source protocols remain profile-specific.
- [x] 6.3 Provider profiles deferred to RHIDP-18849/RHIDP-18850.
- [x] 6.4 No TypeScript, runtime migration, publication, coding-story
      creation, apply/archive, or graph/bundle scope in any artifact.

## 7. Confirm tasks.md contract

- [x] 7.1 All task items are unchecked (`- [ ]`); no checked boxes exist.
- [x] 7.2 Tasks use x.y numbering for later 1:1 coding-story mapping.
- [x] 7.3 No planning checkboxes or completion claims in tasks.md.
- [x] 7.4 Tasks header references RHIDP-18842 for coding-story mapping.

## Initial Fullsend review reconciliation

The follow-up corrects the three actual skills reconciliation table names and
separates the provider's `getProviderName()` identity from `locationKey`.
Current OCI/skills snapshots are classified as full enumeration plus local
comparison, without claiming that catalog delta mutations imply a source feed.
The related proposal, lifecycle design, spec and future tasks use that distinction.

Future tasks retain their x.y identifiers and remain unchecked. New SDK API,
configuration and physical schema choices are deferred to RHIDP-18847. The
RHIDP-18848 minimum now supersedes the earlier broader replay/deletion-policy
framing. Recovery and reconciliation responsibilities remain part of this
lifecycle contract. Proposal touchpoints
and the descriptive spec heading now match the neighboring planning artifacts.

These are scoped review corrections, not a full architecture review or an
independent OpenSpec audit. The initial follow-up did not reverify the upstream compatibility analysis.
The post-rebase reconciliation below supersedes that historical limitation
with direct inspection of the pinned published package; it does not claim
installation or runtime qualification.

Scoped follow-up verification: OpenSpec validation **19/19 passed**, full Boost
Prettier and whitespace checks passed, and **20 local links/heading fragments**
resolve. All **33 future task identifiers** are unchanged and unchecked. The
store names were checked against source constants. Six requirement openings
were rephrased to expose existing MUST wording to the installed validator;
this changes no lifecycle behavior. The parent epic reference is RHIDP-18840.

## Second Fullsend review reconciliation

The scheduling note distinguishes explicit/default effective `global` scope
from deployer-supplied `local` overrides. The default is verified in the
installed scheduler runtime and official API documentation; an omitted scope
setting is not an OGX/model-catalog coordination implementation gap. This
does not qualify every deployment or complete replica-handoff safety review.

The restored delta-helper scenarios record current behavior: missing cursor
returns `undefined`, and clearing state initiates no source refresh. They do
not freeze future SDK signaling/API shapes. RHIDP-18847 owns adaptation and
compatibility/migration guidance; the retained requirement concerns delta
support, not immutable method signatures.

The proposal no longer labels ETags as source change tokens; draft metadata is
explicit. Task formatting is uniform, with all 33 task IDs, descriptions and
unchecked states preserved. This is a scoped follow-up, not a new independent
OpenSpec audit or completion of the broader architecture review.

## Post-rebase version and native-integration reconciliation

Boost now targets Backstage 1.57.4; ai-integrations remains on 1.54.6. The
Context matrix, native-first Decision 8, Risk 1, proposal and future tasks
replace the stale universal version blocker. The pinned v0.9.1 package uses
ordinary dependencies and exposes `next(context, cursor)` with explicit
`done`/`cursor` results, time-bounded bursts, module-owned persistence and
scheduling, and optional event deltas. Registration, migration timing and
temporary burst context now match that evidence. Existing planning checks
above have been reconciled against those facts.

This changes the lifecycle integration direction, not production code. The
SDK contracts and additional state remain RHIDP-18847. The RHIDP-18848 minimum
now defines authoritative completion, legitimate removals, and a supported safe
recovery path. In particular, v0.9.1 writes marks before catalog mutation
submission, so persisted marks alone do not prove atomic delivery or safe crash
recovery. Adoption must select/test its actual supported path using existing
facilities, without a universal SDK replay algorithm or every-window platform
failure certification.

All 33 future x.y task identifiers remain unchecked. Host installation,
resolved dependencies, migration packaging and runtime behavior still require
later implementation evidence. This scoped source review is not an independent
OpenSpec audit.

Scoped post-rebase checks: OpenSpec validation **19/19 passed**, all **25 local
links/heading fragments** resolve, and the **33 future task IDs** remain
unchanged and unchecked. The specification now contains **35 scenarios**,
including explicit per-workspace/native-contract checks.

## Grill-me reconciliation

The lifecycle now distinguishes digest roles without forbidding local content
comparison or an explicitly selected digest version under RHIDP-18845. Native
scan completion covers the registered provider's entire ownership scope and
includes its configured passive source Locations, even for empty sources,
preserving RHIDP-18844's metadata lifecycle.

RHIDP-18847 and adoption profiles still select how sources map to registered
providers; RHIDP-18848 defines complete/failed-read and supported recovery
outcomes. Complete valid enumeration permits normal removal of all assets while
retaining configured passive Locations. Additional native guards are optional
adoption/deployment policy, not mandatory per-source asset-only SDK protection.
The future tasks carry this minimum without introducing new SDK methods,
partitioning APIs or recovery algorithms. All task IDs remain
unchanged and unchecked. These edits do not constitute a new independent audit
or runtime qualification.

Current coverage after RHIDP-18848 reconciliation: **41 runtime scenarios**,
including seven taxonomy scenarios, and the same **33 unchecked future task
IDs**.

## RHIDP-18848 normative contract revision

RHIDP-18848 revises the earlier lifecycle requirements and future tasks, not
only references. Restart/stateless-context scenarios now cover both selected
trustworthy resume and supported fresh enumeration. Rejected-token handling
clears adapter state and returns control; missing-token startup enumerates when
the source supports it. Backstage owns polling, native backoff, and all replica
coordination. No provider retry loop or SDK last-good/replay/replica-transfer
store is required. Individual rejected-record omission follows normal catalog
outcomes; a failed/incomplete collection read cannot authorize sweeping.

This supersedes the earlier broader guard/replay wording in this checklist.
The historical verification counts above remain records of their original
passes. These revisions do not claim runtime implementation or qualification.

## Scenario discipline reconciliation

The ai-integrations compatibility/adoption prerequisites remain normative prose
in the per-workspace qualification requirement. They are not a runtime scenario
or a newly required version gate. The pagination and skills snapshot scenarios
now assert observable complete-source inputs, state comparison and catalog
mutation outputs. The lifecycle summary uses the authoritative Phase 2 name,
incremental polling. These wording corrections preserve the accepted lifecycle
and the RHIDP-18847 SDK boundary while applying the RHIDP-18848 minimum.

## 2026-12-08 ai-integrations baseline and skills scope correction

The checked items above record evidence at their own dates and are not
rewritten. Since then ai-integrations has also upgraded to Backstage 1.57.4:
its `backstage.json` declares 1.57.4 and its lockfile resolves `catalog-node`
3.0.0, `backend-plugin-api` 1.12.0, `backend-defaults` 0.19.1 and
`catalog-backend` 4.0.6. The proposal, Context matrix row, Decision 8
integration path and per-workspace qualification requirement now state that
baseline. Neither workspace depends on the incremental-ingestion module yet,
so host/module/runtime qualification remains a future gate (tasks 8.2/9.4).
The rollout step now follows the corrected order, OGX model smoke → NPX skills
qualification → MCP, with OCI skills as a nonshipping demo (issue #5868). No
lifecycle contract, task ID or task status changed.

**Independent audit completion:** Fullsend workflow `48161905547` audited
revision `44c5898f12` at 2026-12-08T21:23:33Z and reported 0 CRITICAL,
0 WARNING and 1 SUGGESTION. The actual report and earlier snapshots are
preserved in `audit.md`. The remaining suggestion expressly permits the
existing historical-record convention: checked item 5.2 is superseded by
the dated reconciliation above. No further profile or task change is needed;
subsequent edits record evidence only and do not claim runtime qualification.

## Implementation-ownership handoff — December 9

Issue #5875 supersedes all 33 active entries in [tasks.md](tasks.md) with
SDK, Boost adoption (B) and ai-integrations adoption (A) destinations recorded
per entry, together with retained cases and evidenced conditional dispositions
(additional production source-token storage, adapter-owned migrations,
delta/source-event composition, native event integration and non-native
pacing). **0 active local implementation tasks remain**; that means delegated,
not implemented. Confirmed boundaries are unchanged: Backstage owns native
cursors, marks, migrations and coordination; SDK 4.1–4.2 keep
`SourceChangeStateStore` as a source-token contract; A 6.2 Skills persistence
remains required; SDK 4.4–4.5 retain `DeltaSyncManager` behavior; both hosts
keep separate qualification. Documentation chapters 9.1–9.4 are each assigned
once (SDK 6.3, 6.1/5.3, 7.1 and 1.4). Checked items above, including the 7.2
"1:1" wording, describe their own revision; the current model is one coding
story per workspace-qualified execution change. No lifecycle requirement
changed. This ownership edit used targeted local checks, not a new independent
audit.
