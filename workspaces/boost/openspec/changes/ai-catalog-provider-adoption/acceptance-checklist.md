# Provider adoption acceptance checklist

This checklist completes the inventory, cohort, pilot, and handoff work defined
by the [proposal](proposal.md), [design](design.md), and
[planning acceptance specification](specs/ai-catalog-provider-adoption/spec.md).
The draft artifacts already exist; the items below track their evidence and
acceptance review, not a request to recreate them. Checked items record completed
planning work only. Final maintainer acceptance and merge remain separate.

Sections 1–5 retain the completed RHIDP-18843 inventory evidence, including its
historical no-numbered-tasks state. Section 6 tracks RHIDP-18849's OGX profile
evidence and pending acceptance. RHIDP-18850's profile evidence and pending
acceptance are tracked in the
[ai-integrations checklist](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/acceptance-checklist.md).

Each numbered item is a bounded documentation or verification step intended to
take at most two hours. If evidence or an owner decision is unavailable, record
the blocker and required input instead of marking the item complete.

**Scope:** planning only. These checks may be marked complete when their
planning evidence, verification, or acceptance work is actually finished. They
are not implementation tasks and must not be converted into coding Jira stories.
The separate [implementation task file](tasks.md) is reserved for code, associated
tests, and documentation for that code. Merging this planning change does not
complete any future implementation task. Production migration, runtime
qualification, package publication, and code changes remain deferred.

## Canonical Touchpoints

Change type: completed checklist items retain their **docs-only planning**
evidence. RHIDP-19957 now implements the Boost OGX adoption and reconciles
its canonical behavior, as recorded in the implementation section below.

- Product PRDs under `specifications/prd/`: **None** modified. RHDHPLAN-1507 and
  RHIDP-18843/RHIDP-18849/RHIDP-18850 define the current scope.
- ADRs under `specifications/adr/`: **None** modified. Shared SDK and ingestion
  architecture decisions remain with their owning stories.
- Long-lived specifications under `openspec/specs/`: the existing
  [OGX specification](../../specs/ogx-entity-provider/spec.md) now describes the
  delivered native behavior and matches the change-local MODIFIED delta.
  Task 3.4's repository integration is complete in PR #5897; publication and
  dev-cluster validation use the existing maintenance pipeline outside this
  coding story. Historical planning checks do not claim deployment success.

## 1. Confirm the provider inventory against its evidence

- [x] 1.1 Verify the recorded source revision and registration evidence for all
      five current provider classes in `provider-inventory.md`. Reconcile any
      intervening additions/removals explicitly; distinguish class count from
      configured instance count.
- [x] 1.2 Confirm that KServe/Kubeflow, OCI skill-image, and NPX backends are
      identified as source services with named catalog consumers; keep processors,
      mapping libraries, and archived code outside the registered-provider count.
- [x] 1.3 Review each provider's identity inputs, namespace behavior, provider
      name, mutation locationKey, spec.owner, provenance/management annotations,
      Location emission or absence, version handling, and SDK use against the linked
      code. Record identity/collision constraints without choosing new mappings.
- [x] 1.4 Review current mutation, persistence, restart, retry, and deletion
      behavior for all providers. Preserve the distinction between in-memory
      safeguards and durable ownership/pending-delta/acknowledgment state, including
      the current empty/partial/failed/ready semantics where applicable.

## 2. Resolve or explicitly disposition source-capability evidence

Start after section 1 establishes the inspected source behavior. Work within
the existing inventory and its evidence-gap records; do not implement adapters
or require live credentialed access merely to make a checkbox pass.

- [x] 2.1 For each source-capability claim needed to accept this inventory,
      record the exact claim, evidence level, source/version or inspected revision,
      affected provider/pilot decision, and closure status. Separate unverified
      external guarantees from directly observed local client behavior.
- [x] 2.2 Review the OGX model `/v1/models` request/response evidence and the
      configuration-backed agent source. Cite accessible versioned contract evidence
      for any required external OGX guarantee, or identify the precise limitation
      needing maintainer disposition. Do not infer unsupported source capabilities
      from the single-request client.
- [x] 2.3 Review the model-catalog bridge and KServe informer boundaries: list
      completeness, per-record fetch behavior, in-memory source state, and watch
      resourceVersion usage. Identify which guarantees are local bridge behavior
      and which need external source evidence or a stated limitation.
- [x] 2.4 Review MCP cursor enumeration, page/entry limits, and current failure
      handling with implementation evidence and any required versioned source
      contract. Leave unused or unverified change-feed/deletion guarantees visibly
      unverified rather than claiming either support or absence.
- [x] 2.5 Review OCI discovery pagination, the bounded snapshot contract, and
      durable skills reconciliation/retention evidence. Keep native page cursors,
      observation revisions, and artifact digests separate. Record the future
      shared-ingestion paging boundary as an explicit RHIDP-18846/RHIDP-18850 input;
      do not claim that adaptation is already implemented or tested.
- [x] 2.6 Close each required evidence item with a cited contract/response or
      an explicit maintainer-accepted limitation and owning follow-up. Keep pending
      decisions unresolved. Do not mark this story complete while a required claim
      has neither evidence nor an accepted disposition; later SDK/adapter design
      questions remain assigned to their owning stories rather than solved here.

## 3. Confirm adoption scope and validation progression

Q1/Q2, the subsequent all-provider clarification, and Q3 evidence-limit
acceptance are recorded
maintainer decisions. This section checks their propagation, not a request to
ask those questions again.

- [x] 3.1 Confirm that the initial 2.2 shipping adoption cohort is OGX model,
      OGX agent, model-catalog, and MCP-registry, with KServe as source-service
      support and no automatic OCI/NPX product-delivery commitment.
      **Superseded 2026-12-08:** section 7 records NPX's shipping inclusion;
      this checked item preserves the earlier decision.
- [x] 3.2 Confirm the same explicit validation order in proposal, design,
      inventory, and specification: **OGX model smoke → OCI skills pilot →
      MCP-registry validation later → every remaining provider**. Ensure no current
      artifact identifies MCP as the pilot immediately after OGX.
      **Superseded 2026-12-08:** section 7 records the corrected OGX → NPX skills → MCP qualification order.
- [x] 3.3 Confirm that eventual adoption/conformance coverage includes every
      entity provider across both workspaces, including SkillsCatalogProvider and
      explicitly dispositioned additions found during inventory refresh. Check
      that the initial shipping cohort and selected pilot are not permanent limits
      on coverage.
- [x] 3.4 Check that each selected validation stage has a rationale and stated
      limits. In particular, OGX smoke must not qualify multi-page recovery, and OCI
      connector discovery paging must not be presented as proof of catalog/SDK
      paging. Preserve the OCI retention/replay constraints and the later ownership
      of detailed rollout, upgrade, and rollback criteria.

## 4. Prepare the downstream planning handoff

Start after the evidence review and accepted-scope checks above; keep genuinely
future contract decisions explicit rather than turning them into 18843 work.

- [x] 4.1 Confirm ai-integrations workspace conventions, CODEOWNERS, and the
      cited upstream-tracking model/processor constraints. Ensure local tracking
      references are not described as current upstream verification or permission
      to fork a schema.
- [x] 4.2 Review the design D3 handoff table against all eight specification
      requirements. Map identity/provenance, version, lifecycle, SDK, and safety
      inputs to RHIDP-18844 through RHIDP-18848 without duplicating their contracts.
- [x] 4.3 Prepare a provider-by-provider coverage/disposition record in the
      inventory for RHIDP-18849/RHIDP-18850: initial shipping versus validation or
      reference use, existing identity/state constraints, source evidence and its
      limitations, later profile owner, and prerequisites. Include every registered
      provider; do not create a new Jira issue for each row.
- [x] 4.4 Confirm that final adoption profiles depend on accepted metadata/SDK
      and lifecycle/safety contracts. Record the later one-to-one mapping of coding
      stories to change-local x.y implementation tasks and accepted revisions;
      explicitly exclude this planning checklist from that coding-story generation.

## 5. Verify and accept the planning artifacts

- [x] 5.1 Check all 17 acceptance scenarios against the inventory, accepted
      decisions, and evidence dispositions. Record remaining gaps without claiming
      that future provider runtime tests or migrations have passed.
- [x] 5.2 Verify every changed relative link and heading fragment, consistent
      canonical touchpoints, unchanged active runtime/package/release surfaces, and
      proposal/design/specification/implementation-task scope and acceptance-checklist agreement.
      Preserve append-only journals.
- [x] 5.3 Run workspace-required formatting, OpenSpec validation, journal
      validation, and `git diff --check`; record actual results. Type/API/build and
      runtime suites are required only if later authorized changes affect those
      surfaces; do not revive archived packages to validate this planning change.
- [x] 5.4 Run the independent `openspec-audit-change` workflow against the full
      artifact set and current sibling ownership map. Record the dated audit
      findings; address agreed corrections and re-audit changed artifacts. Do not
      claim a clean audit before it runs or leave audit results stale after edits.
- [x] 5.5 Obtain maintainer acceptance of the planning handoff after unresolved
      required evidence items and blocking audit findings have dispositions. Record
      pending shared-contract/profile dependencies accurately. Commit, push, PR
      creation, and Jira lifecycle updates remain subject to later instructions.

## Acceptance evidence — 2026-11-13

The inventory baseline remains repository revision
`719a89f8061b0ee7f232451e47629d5ef60eea6e`; this branch has no runtime changes.
The port revalidates those inputs against PR #5565 source baseline
`8af3d2f4e0dbbf57b8425c688a02551f82289c4a`; package-only provider updates and
the NPX logging/test changes do not invalidate the recorded behavior.
Sections 1–4 above are documentation reviews against the linked implementation
evidence, convention files, accepted Q1/Q2 scope/order, and Q3 source-evidence
dispositions. External verification remains explicitly unperformed where stated.

| RHIDP-18843 acceptance criterion                             | Evidence / current disposition                                                                                                                                                                   |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Provider classes, packages, boundaries, implementation links | Inventory registration and source-service sections cover all five classes and their distinct source services.                                                                                    |
| Mutation/persistence and source paging/change evidence       | Inventory source and recovery sections record local behavior; source-evidence dispositions identify exact external unknowns, Q3 acceptance, follow-up owners, and later profile gates.           |
| Initial shipping, reference, and deferred scope              | Design D1 and inventory cohort/coverage tables preserve accepted scope and eventual all-provider coverage.                                                                                       |
| Representative pilot/order with explicit source limitations  | Design D4 and inventory now record OGX model smoke → NPX skills qualification → MCP → all remaining providers; the 2026-12-08 correction supersedes the OCI pilot, preserving limits and owners. |
| Upstream-tracking ownership constraints                      | Inventory SDK/ownership section links ai-integrations conventions, CODEOWNERS, and local tracking evidence without claiming independent upstream verification.                                   |
| Feed later OpenSpecs without coding stories                  | Design D3/D5, provider-by-provider handoff, and implementation-only tasks.md assign later work without generating coding stories.                                                                |

### Scenario coverage review

This is inspection of planning artifacts, not execution of future runtime tests.
The current [planning specification](specs/ai-catalog-provider-adoption/spec.md)
has **16 formal scenarios** (2026-12-09). The table also retains one historical
row for the replaced coding-story governance scenario; that row is excluded
from the current count. Its replacement is the
[shared planning model](../ai-catalog-provider-sdk-contracts/tasks.md#coding-story-model-and-dependency-gates).

| Scenario                                                             | Evidence in the planning artifacts                                                                                                                                           |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Inventory the inspected provider baseline                            | Inventory baseline, five registration entries, resolving source links                                                                                                        |
| Separate source services and support modules                         | Source-services table and named catalog consumers                                                                                                                            |
| Reconcile changed provider discovery                                 | Inventory coverage/handoff refresh rule; unchanged inspected HEAD                                                                                                            |
| Compare different version and identity models                        | Inventory identity/ownership/metadata table                                                                                                                                  |
| Record ownership changes as migration inputs                         | Identity migration caveats and provider handoff constraints                                                                                                                  |
| A client does not consume pagination or change feeds                 | Source-enumeration table distinguishes local omission from external unknown                                                                                                  |
| Distinguish the skills enumeration boundaries                        | Inventory OCI/NPX snapshot rows and design D4 native-page adaptation boundary                                                                                                |
| Close a required capability evidence gap                             | Q3 source-evidence dispositions, owning stories, later profile gate                                                                                                          |
| Preserve differences between current recovery mechanisms             | Inventory failure/restart/deletion table and SDK-use section                                                                                                                 |
| Account for OCI retention before later replacement                   | Inventory durable replay, catalog visibility, revision, acknowledgment, and cleanup evidence                                                                                 |
| Record the initial shipping cohort                                   | Design D1 and inventory cohort table                                                                                                                                         |
| Cover providers beyond the smoke path and pilot                      | Design D1/D4 and all-five-provider handoff table                                                                                                                             |
| Read the agreed validation order                                     | Proposal, design D4, and inventory pilot section                                                                                                                             |
| Define what the smoke path cannot establish                          | Design D4 smoke limitation and inventory pilot comparison                                                                                                                    |
| A provider uses an upstream-tracking entity model                    | Inventory ownership section and linked conventions/tracking evidence                                                                                                         |
| Prepare later provider profiles                                      | Design D3 and per-provider handoff with shared-contract/source-verification prerequisites                                                                                    |
| ~~Keep the coding-story mapping deferred~~ **REPLACED — 2026-12-09** | Historical RHIDP-18843 planning evidence. The scenario is replaced by links to the shared planning model and acceptance evidence; it is not one of the current 16 scenarios. |

### Accepted-source verification — 2026-11-13

This subsection records the RHIDP-18843 inventory stage only. The later OGX
profile/task evidence is in section 6; historical task and validation counts
below describe their original revision.

- OpenSpec validation: **16/16 items passed**.
- Formatting: all change Markdown files passed Prettier.
- Local references: **59 relative links/heading fragments resolved**, including
  the audit report reference.
- Structure: **8 requirements, 17 scenarios, 23 unique acceptance checks**;
  `tasks.md` has no numbered implementation tasks.
- Scope: tracked changes are confined to this OpenSpec change; no runtime,
  package, dependency, release, or canonical specification changes.
- Journal and whitespace checks: passed. Journal history is append-only.
- Independent source-branch OpenSpec audit: **0 CRITICAL, 0 WARNING, 0 SUGGESTION**.
  The historical [RHIDP-18843 audit report](audit-rhidp-18843.md) covers the port verification below.
  All required artifacts are present; apply remains blocked because implementation
  tasks are deferred. Audit completion does not imply implementation readiness.

The maintainer accepted all **23 source-branch planning checks** and the handoff, and
authorized a local commit on 2026-11-13. PR creation, push, merge, and Jira
completion remain separate; these checks do not complete future implementation
work.

### PR #5565 port verification

The source acceptance above is retained as history. Checks **5.2–5.4** were
repeated against the port and are complete. All **23 planning checks** are now
complete; at that inventory revision the task file contained no numbered implementation tasks. The Fullsend journal prefix is preserved;
source-branch decisions are carried forward by explicit journal records.
Presentation changes and the RHIDP-18850 bridge-schema follow-up do not add
runtime or implementation scope at that stage. No numbered implementation tasks
had been created by RHIDP-18843; RHIDP-18849 now defines the OGX subset.

Port results (2026-11-13):

- OpenSpec validation: **16/16 items passed**; formatting passed.
- **69 local links/heading fragments** resolved.
- **8 requirements / 17 scenarios** retained; all 23 planning checks accounted for.
- Six core inventory sections are identical to the accepted source; all original
  provider registration/output/state entries were retained in the new profiles.
- `tasks.md` is identical to the accepted source and has no implementation tasks.
- Independent port audit: **0 CRITICAL, 0 WARNING, 0 SUGGESTION**.
- Journal and whitespace checks passed; original Fullsend journal records remain
  an unchanged prefix. New records identify the accepted-source port and audit.
- Changes are limited to this OpenSpec directory. The PR branch's newer main
  history, runtime packages, dependencies, and canonical specifications are intact.

The maintainer approved the port for a local commit on 2026-11-13. Signing,
push, PR merge, and Jira completion remain separate; this does not complete
future provider implementation work.

## 6. RHIDP-18849 OGX provider adoption profiles

These checks accept planning evidence, not future runtime implementation.
The merged shared contracts are inputs; final OGX profile acceptance remains
pending. Original RHIDP-18843 evidence above is retained as historical evidence.

- [x] 6.1 Verify both profiles against the [canonical 2.1 OGX spec](../../specs/ogx-entity-provider/spec.md),
      provider implementations, configuration and existing tests (design D6/D7).
- [x] 6.2 Verify the model profile maps one nonpaged response to one aggregate
      AiModelServerAPI plus a passive Location, including zero models. Record
      its nonpaged-source limitation and later deployment qualification gate.
- [x] 6.3 Verify the agent profile reads startup configuration as AiResource
      entries, with no invented remote API; empty agent sets retain their Location.
- [x] 6.4 Verify source/version mapping consumes RHIDP-18844/18845/18847, passes
      actual raw versions to the builder, omits conditional originals correctly,
      and validates assets and passive Locations through separate SDK functions.
- [x] 6.5 Verify native adapter/extension-point registration and host wiring
      consume merged lifecycle/SDK contracts without another scheduling loop.
- [x] 6.6 Verify failed collection reads never signal completion, while rejected
      records and valid empty inputs follow the RHIDP-18848 minimum.
- [x] 6.7 Verify D10 covers provider-name continuity, the scheduler-ID difference,
      final old-release baseline, quiescent stop/start cutover and Backstage-owned
      native recovery; no separately maintained classic fallback is required.
- [x] 6.8 Verify the unread serverVersion config/schema gap maps to task 1.2.
- [x] 6.9 Verify all 20 OGX implementation tasks have stable x.y IDs, remain
      unchecked, and describe code, associated tests or code documentation.
      RHIDP-18850 defines ai-integrations tasks in its [workspace-local change](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md); later
      1:1 coding-story creation remains pending for all tasks.
- [x] 6.10 Verify collision handling logs/omits colliding agent IDs without
      changing names or blocking valid peers (D7, task 2.4).
- [x] 6.11 Verify the diff contains no runtime/config/package/canonical changes,
      generated schema/config scaffolding or expanded stretch scope.
- [x] 6.12 Verify RHIDP-18844–18848 are merged planning baselines and their
      parent epics are Dev Complete; do not claim runtime or architect approval.
- [ ] 6.13 Obtain maintainer acceptance of the final OGX profiles/tasks;
      no final profile, feature-architect or merge approval is implied.
- [x] 6.14 Complete formatting, OpenSpec, relative-link, task-ID and journal
      checks against the revised artifacts and record actual evidence.
- [x] 6.15 Reconcile the fresh Fullsend review of the grill-me updates until no actionable findings remain.
- [x] 6.16 Complete the independent Fullsend audit after the maintainer's grill-me review.
- [x] 6.17 Superseded by the December 10 maintainer correction: remove the
      classic fallback requirement/task 1.9 and retain native-only cutover,
      identity preservation and Backstage-owned restart/recovery. The original
      grill-me decisions remain in the journal as historical context.

Current local verification (2026-12-06): formatting and OpenSpec **21/21** pass;
**92** local links/fragments resolve. The OGX profile has **8 requirements / 25
scenarios**, and the inventory retains **8 / 17**. All **20** future implementation
tasks are unchecked, including separate ordinary rollback task 1.9 and packaged
host integration task 3.4. The journals are append-only. Related version-semantics
task/checklist/journal updates supersede three duplicate OGX placeholders and
leave its 19 other tasks unchecked; no semantic contract changes. Runtime and
canonical specifications are unchanged.
This evidence does not establish independent audit or maintainer acceptance.

The pre-grill Fullsend review findings are reconciled in the
[PR discussion](https://github.com/redhat-developer/rhdh-plugins/pull/5824).
The maintainer confirmed shared understanding of the three grill-me decisions
and authorized a fresh Fullsend review followed by the independent audit.
The post-grill review is reconciled: duplicate OGX task ownership is superseded,
the profile's canonical consolidation is explicit, and remaining scope/granularity
advisories have recorded dispositions in the PR. The independent audit is
complete; final maintainer acceptance remains separate.

## Independent Fullsend audit — December 6

The [Fullsend audit report](https://github.com/redhat-developer/rhdh-plugins/pull/5824#issuecomment-7464182210)
checked snapshot `7f0227ecaf818f96aaa0f582a706dc8eb01269e7` and reported
**0 CRITICAL, 0 WARNING, 0 SUGGESTION** at 2026-12-06T20:17:09Z. All eight
categories were evaluated against the complete change and 14 sibling ownership
claims; none ran degraded. The version-semantics ownership handoff is covered.

This checkpoint changes evidence only. The linked Fullsend comment is the
authoritative current-head audit report and will be refreshed for this final
evidence revision. The separate [historical audit](audit-rhidp-18843.md) retains the
RHIDP-18843 record. All 20 OGX implementation tasks remain unchecked; audit
completion does not create coding stories or establish runtime qualification.

## RHIDP-18850 workspace ownership handoff

The [ai-integrations change](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/proposal.md) now owns its profiles, D12–D17,
33 tasks 4.1–7.5 and [acceptance checks](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/acceptance-checklist.md). Boost retains the original
20 OGX tasks, shared inventory/cohort and contracts. Existing journal/review
history is preserved. Local author verification is re-run in both workspaces;
no prior audit or acceptance automatically transfers to the new local change.

**December 10 correction:** The handoff counts above describe the relocation
snapshot. ai-integrations now has 32 active tasks plus retired ID 7.5;
Boost has 19 active OGX tasks plus retired ID 1.9.

## RHIDP-18850 post-relocation Boost audit

[Fullsend run 47910219688](https://github.com/redhat-developer/rhdh-plugins/actions/runs/47910219688) audited revision `4b33fa2c67`: 0 CRITICAL, 0 WARNING and 2 SUGGESTION. All eight categories were evaluated with 26 sibling ownership claims across three workspaces; none ran degraded. The [current report](audit.md) records the exact findings and dispositions. Both suggestions concern unchanged OGX material already specified by its normative requirement or D6/task 3.4; no further profile changes are warranted. The original inventory report remains at [audit-rhidp-18843.md](audit-rhidp-18843.md), byte-for-byte preserved.

All 20 OGX tasks remain unchecked. This audit does not implement or qualify runtime behavior. The separate version-semantics ownership-handoff audit is also complete; its report is recorded in [version-semantics audit.md](../ai-catalog-version-semantics/audit.md).

## 7. Skills cohort correction — 2026-12-08 (issue #5868)

Checked items 3.1, 3.2 and 3.4 and the coverage tables above record the
2026-11-12 OCI-pilot decision as verified at the time; they are not rewritten.
The maintainer has since superseded the skills part of D1/D4: NPX-backed
skills join the 2.2 shipping cohort and are the representative skills path
(OGX model smoke → NPX skills → MCP-registry), and OCI-backed skills remain a
nonshipping demo with working imports through the shared SkillsCatalogProvider
lifecycle. Checked items below are the author's local verification only.

- [x] 7.1 Proposal, design D1/D4, inventory cohort/pilot sections and the
      behavioral spec state the corrected cohort and order consistently, with
      dated supersession notes instead of rewritten history.
- [x] 7.2 Links to the renamed D4 anchor resolve, and the OGX profile and its
      20 unchecked tasks are unchanged apart from that link.
- [x] 7.3 The inventory records both workspaces at Backstage 1.57.4 in a dated
      baseline note, without claiming native module qualification.
- [x] 7.4 Fresh Fullsend review and independent audit completed for the
      corrected cohort/profile. Latest audit: workflow `48168702896`, revision
      `44c5898f12`, 0 CRITICAL / 0 WARNING / 3 SUGGESTION. The actual report
      and earlier snapshot are preserved in `audit.md`. The three suggestions
      are addressed by evidence-table corrections and the historical-checkpoint
      note above; no profile or implementation-task changes follow this audit.

Follow-up local verification (2026-12-08): workspace-configured formatting and
`yarn prettier:check` pass; `yarn openspec:validate` passes 21/21 with the
installed OpenSpec CLI 1.4.1. All 20 OGX implementation task IDs remain
unchecked. Cross-workspace local links/anchors and append-only journals check
cleanly. These local checks are separate from the independent audit recorded
under item 7.4; neither claims runtime qualification or maintainer acceptance.

## Implementation-ownership consolidation — December 9

Issue #5875 makes this list the B execution owner for concrete OGX provider
behavior, provider tests and deployable Boost host integration. The tasks
header now maps this change to one coding story (SDK-blocked) with x.y tasks as
checklist items. Tasks 1.4, 1.7, 1.8, 2.3, 2.6, 3.2 and 3.4 gained
back-references for transferred version, lifecycle and safety cases (for
example the `serverVersion` config example, Location deconfiguration, HTTP
429/5xx handoff and migration-before-scheduling). B records the OGX model smoke
evidence that gates A's NPX qualification. **All 20 tasks remain unchecked**;
none was added or renumbered. Item 6.3 retains its historical scope. Current
proposal, design and spec ownership prose now use one coding story per
workspace-qualified execution change. Planning governance is recorded as prose
outside runtime scenario steps. Ownership verification used targeted local
checks, not a new audit.

## December 10 native-only scope correction (RHIDP-19957)

The dated planning evidence above certifies its recorded snapshots. The current
execution checklist has 19 active OGX tasks and retired ID 1.9.
OGX profile coverage is now **8 requirements / 24 scenarios**. Normal native
restart and failed-read safety remain required; classic fallback code, packaging
and qualification are withdrawn. ai-integrations independently retires ID 7.5
and retains 32 active tasks plus required source-state/native recovery work.
Current implementation evidence belongs in tasks.md and PR #5897; these edits
do not establish release/dynamic-host qualification or final owner acceptance.

## RHIDP-19957 implementation reconciliation

The historical profile count was 8 requirements / 24 scenarios before runtime
consolidation. Task 3.3 now places the runtime delta under
[specs/ogx-entity-provider/spec.md](specs/ogx-entity-provider/spec.md), matching
the existing canonical capability and requirement names. [Design D18](design.md#d18-rhidp-19957-canonical-reconciliation)
records coverage of all eight original profile groups. The runtime delta has
**12 requirements / 35 scenarios**, matching the canonical requirement bodies.
The old profile path and earlier counts are historical; no separate canonical adoption capability
will be created. Planning acceptance above does not establish implementation
completion. The [tasks implementation record](tasks.md#implementation-record-rhidp-19957)
records completed repository tests/artifact reconciliation. Earlier text held
these behind task 3.4's deployment qualification; the December 11 boundary
correction below supersedes that operational gate. The subsequent
[Fullsend audit run 48705176381](https://github.com/redhat-developer/rhdh-plugins/actions/runs/48705176381)
assessed revision `039d74d6a6`: zero CRITICAL, zero WARNING and two SUGGESTIONs
about these canonical touchpoint summaries. The [audit report](audit.md) preserves
that independent snapshot and records both wording corrections. Earlier audit
snapshots remain historical.

## December 11 native configuration clarification

The maintainer requested editable YAML defaults for OGX testing. D6 and the
canonical/delta native-registration requirements now explicitly expose the
per-provider burst, upstream backoff and removal settings at startup. Previously
only rest-interval mapping was required as configuration; other values were
specified as fixed defaults. This is an explicit configuration-contract addition,
not a claim that an earlier coding task unambiguously required these YAML keys.
The independent audit above predates this uncommitted addition and does not
certify it. Local schema/registration tests and validation provide its current
evidence; final maintainer acceptance remains pending.

### December 11 visible-source correction

The maintainer requires visible catalog connections in addition to matching
source annotations. The shared SDK processor emits `sourcedFrom` / `sourceOf`
relations; the OGX module registers it, and the AI Catalog frontend adds a
source-relations card for both directions. The existing 12 requirements / 35
scenarios now include these runtime assertions without changing provider
ownership. The deployment-qualification gate retained at that point is
superseded by the December 11 maintenance-boundary correction below. Local test
evidence for this addition is separate from earlier Fullsend audit results.

## December 11 coding-story versus deployment-maintenance boundary

The maintainer confirmed that integration tests mean TypeScript test files in
`rhdh-plugins`. Provider code, compatible dependencies, startup configuration,
automated development-host integration/recovery and source-navigation fixtures,
and documentation remain in the owning coding story. Existing publication/export
and dev-cluster configuration/smoke testing are operational maintenance outside
RHIDP-19957/RHIDP-19958, not another implementation PR or a story-completion
gate. Defects found there are filed as bugs or new Jiras. This supersedes earlier
references to a separate deployed-RHDH qualification gate; it does not claim any
new deployment outcome or weaken runtime module/safety requirements.

Boost tasks 3.2/3.3/3.4 now record completed repository work in PR #5897; all
19 active tasks are checked with ID 1.9 still retired. The existing native host
fixture covers migrations, one native schedule per provider, ingestion/recovery
and source relations. No additional coding PR under RHIDP-19957 is required for
the normal rollout. Release archival and maintainer merge remain separate.
