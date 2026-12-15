# RHIDP-18850 Acceptance Checklist

These checks verify this workspace's planning artifacts. Future implementation
tasks remain unchecked. Shared inventory, OGX acceptance and earlier audit
evidence remain with the Boost change; they do not certify this new local change.

## Provider profile verification

These checks accept planning evidence, not future runtime implementation.
Checked items AC-1–AC-11 record the author's local verification only, not
independent review, audit or maintainer sign-off. Item AC-12 is the separate
maintainer acceptance gate. The merged shared contracts are inputs; final
ai-integrations profile acceptance remains pending. Prior review evidence
remains historical in the Boost journal/checklist.

- [x] AC-1 Verify all three ai-integrations profiles against the actual provider
      implementations, their tests, configuration, and ai-integrations
      conventions (design D12–D17).
- [x] AC-2 Verify the model-catalog profile maps the bridge two-step protocol to
      a single-page enumeration distinguishing failed detail reads from record
      rejection, bridge response verification against consumed `ModelCatalog`
      types, producer/consumer completeness before accepting empty, and the
      version-gap safe limitation (D12/D13).
- [x] AC-3 Verify the MCP-registry profile maps cursor pagination to native
      multi-page enumeration, replaces in-memory state with native persistence,
      preserves per-entry isolation/loop detection, binds cursor configuration,
      and retires the all-scan cap in favor of native pacing (D14/D15).
- [x] AC-4 Verify the SkillsCatalogProvider profile dispositions every existing
      safeguard as retained/replaced/adapted, preserving pending-delta replay,
      partial/ready completion barriers, native multi-page OCI views, OCI
      acknowledgments, cross-source collisions and visibility checks, while
      separating applied upserts from deferred removal/release so ready-source
      v2/v3 updates continue during peer failure (D16).
- [x] AC-5 Verify metadata/version/source annotation compliance for all three
      providers, including source annotation migration, version input sources,
      and passive Location emission (D17).
- [x] AC-6 Verify native cutover/recovery for all three providers, including identity
      preservation, durable-state continuity for skills, fresh MCP traversal,
      and retained metadata/Locations across native restart.
- [x] AC-7 Verify failed-read versus valid-empty safety for all three providers
      against the RHIDP-18848 minimum contract.
- [x] AC-8 Verify all new implementation tasks have unique x.y IDs, remain
      unchecked, and describe code, associated tests, or code documentation.
      Confirm no duplicate with the 20 existing OGX tasks or four superseded
      version-adoption placeholders.
- [x] AC-9 Verify the diff contains no runtime/config/package/canonical changes,
      generated schema/config scaffolding, or expanded stretch scope.
- [x] AC-10 Verify RHIDP-18850 deferral language is updated across all artifacts
      and current owning-artifact deferrals are closed; earlier
      checkpoints/journals remain history.
- [x] AC-11 Complete formatting, OpenSpec validation, relative-link, task-ID, and
      journal checks against the revised artifacts and record actual evidence.
- [ ] AC-12 Obtain maintainer acceptance of the final ai-integrations
      profiles/tasks; no final profile, feature-architect, or merge approval is
      implied.

## Relocation verification

- [x] AC-13 All 33 ai-integrations task IDs are preserved in this change;
      task text now incorporates the four agreed grill-me refinements. Boost
      retains its 20 unchanged OGX tasks and no duplicate active task owners.
- [x] AC-14 Relocation preserved nine requirements/29 scenarios. The subsequent
      grill-me refines those nine requirements and adds regression scenarios;
      source/shared-contract links resolve from the owning workspace.
- [x] AC-15 Shared version-adoption supersession links point to this change's
      tasks and design; inventory/cohort/OGX links remain in Boost.
- [x] AC-16 Both workspaces pass formatting; Boost and the relocated change
      pass OpenSpec; ai-integrations type check runs as required by its AGENTS.md.
- [x] AC-17 Existing journals are append-only; this local journal records origin,
      relocation, review dispositions and the actual independent audit result.

## Remaining acceptance

Maintainer grill-me consensus and the sanity check are complete. The independent
audit cycle is complete, with final profile approval still pending. The
[audit report](audit.md) records the actual snapshot and findings. No production
readiness, runtime migration or completion of implementation tasks is implied.

## Current local verification

The relocation preserved task text and nine requirements/29 scenarios. The
subsequent grill-me intentionally revises profile behavior and task text, keeps
all 33 ai-integrations task IDs and adds targeted regression scenarios. Boost
retains its 20 unchanged OGX tasks and unchanged OGX behavioral requirements;
shared version semantics retains 15 unchecked tasks. All future implementation
tasks remain unchecked.

Formatting passes in both workspaces; ai-integrations `yarn tsc` passes. Boost
OpenSpec validation passes 21/21; the ai-integrations adoption change passes
1/1. Full ai-integrations validation reports 6/11 passing with five failing
legacy changes. A clean HEAD snapshot has the identical five failures and
issue payloads (5/10 passing before adding this valid change), so they are
inherited rather than relocation regressions. No unrelated specs are repaired.

The relocation check resolves 168 local links/fragments and checks 39 external
URL strings for syntax, proves no runtime/package/canonical changes, and
verifies existing journal prefixes. This is local verification, not independent
audit or maintainer approval. The independent result is recorded separately in `audit.md`.

### Post-grill verification

All four agreed refinements are reflected in proposal/design/spec/tasks: KServe
completeness, healthy skills-source progress independent of deferred release,
MCP cursor/configuration compatibility, and retirement of the native whole-scan
cap. The profile now has nine requirements and 36 scenarios. Task IDs/counts,
OGX behavior, shared version semantics and the nonshipping pilot boundary are
preserved. The structural/link/journal checks pass with the same 168 local
links and 39 external URL syntax checks.

Fresh immutable installs, both formatting checks, ai-integrations `yarn tsc`,
Boost OpenSpec (21/21) and the ai-integrations target change (1/1) pass after
these edits. The inherited full-workspace validation result above remains a
baseline qualification, not a claim to have fixed the five unrelated changes.
Fullsend review and the maintainer sanity check are complete. The latest
independent ai-integrations audit (run 47906503262, revision `00730a7bb5`) reports
0 CRITICAL, 0 WARNING and 3 SUGGESTION. Their source-grounded dispositions are
recorded in `audit.md`; none requires another profile change. Earlier task and
terminology clarifications are covered by this snapshot. Separate audits of
the changed Boost areas are also complete; final maintainer approval remains pending.

### Complete cross-workspace audit evidence

| Selected change                   | Audited revision | Workflow run | CRITICAL | WARNING | SUGGESTION |
| --------------------------------- | ---------------- | ------------ | -------- | ------- | ---------- |
| ai-integrations provider adoption | `00730a7bb5`     | 47906503262  | 0        | 0       | 3          |
| Boost provider adoption           | `4b33fa2c67`     | 47910219688  | 0        | 0       | 2          |
| Boost version-semantics handoff   | `98e2109073`     | 47915927926  | 0        | 0       | 2          |

Each workspace-local audit report preserves the independent counts and records
why its remaining suggestions are not actionable for this PR. Subsequent commits
record evidence/checklist/journal updates only; the audited profile and task
contracts have not changed. All future implementation tasks remain unchecked.
AC-12 remains the final maintainer gate; this evidence does not claim runtime
qualification or authorize merge.

## 2026-12-08 NPX/OCI scope correction (issue #5868)

This revision **changes the audited profile and task contracts**, so the
audit results above certify only their recorded revisions, not the current
text. Checked items below record the author's local verification only.

- [x] AC-18 NPX-backed skills are in the 2.2 shipping cohort with the order
      OGX model smoke → NPX skills → MCP-registry in the proposal, design
      Context/D16, behavioral spec, task sections 6/7 and the Boost cohort
      references (Boost design D1/D4, inventory, behavioral spec).
- [x] AC-19 SkillsCatalogProvider's required native lifecycle
      (`getProviderName()`, `around(burst)`, `next(context, cursor)`) is
      functional for NPX and OCI with platform-owned scheduling, mutation and
      mark-and-sweep; no OCI unsupported stub or false successful completion
      is specified, and a basic OCI catalog-import regression is required
      (task 6.8 and the OCI demo scenarios).
- [x] AC-20 Deferred OCI-only obligations are listed with replacement ownership
      in D16 and are not shared/SDK or NPX shipping requirements; NPX
      safeguards (duplicate owners, collisions, integrity, partial/failed
      preservation, whole-provider completion) are retained.
- [x] AC-21 All 33 task IDs 4.1–7.5 are preserved, 6.1–6.10 and 7.1–7.5 carry
      the corrected intent, section 7 includes NPX-backed skills, and every
      task remains unchecked. The behavioral spec retains nine requirements
      and 36 scenarios (eight skills scenarios replaced by eight NPX/OCI ones).
- [x] AC-22 Current Backstage statements reflect both workspaces at 1.57.4 and
      the resolved ai-integrations dependencies; native module host/runtime
      qualification remains future work (task 7.3). Dated history is kept.
- [x] AC-23 Formatting, OpenSpec validation, local-link and task-reference
      checks were run on this revision; results are recorded below.
- [x] AC-24 Fresh Fullsend review and independent Fullsend OpenSpec audits
      completed for the corrected profile. Review on `8482b8775d` had no
      remaining actionable items. Latest audit: workflow `48149865466`,
      revision `d2ba6c4a7c`, 0 CRITICAL / 0 WARNING / 2 SUGGESTION, recorded
      with the prior snapshots and dispositions in `audit.md`. Both suggestions
      concern inherited MCP warning detail already required by D14/task 5.9;
      no additional profile change is warranted. Later edits here record
      evidence only; no runtime qualification or maintainer acceptance is claimed.
- [ ] AC-25 Maintainer acceptance of the corrected NPX/OCI scope (AC-12 still
      applies).

**Local evidence (2026-12-08, follow-up review environment):** immutable
workspace installs succeeded. Workspace-configured formatting and
`yarn prettier:check` pass in both workspaces, and ai-integrations `yarn tsc`
passes. With the installed OpenSpec CLI 1.4.1, the two edited ai-integrations
changes pass individually; the workspace-wide check passes 13/14. Its only
failure is the unchanged canonical `ai-resource-entity-schema` requirement
for optional `spec.scope`, whose opening uses MAY rather than SHALL/MUST.
The same CLI reports the identical error on the unmodified base
`f3a399557bc43aeec06b32f01630edde109d2ce2`. No canonical file is edited here.
Boost's workspace-wide check passes 21/21. These observed results supersede
the initial coder's different validation counts; its journal entry remains
unchanged as history.

A check of 344 local Markdown links/anchors across the active OpenSpecs in
both workspaces reports none broken. The 20 Boost and 33 ai-integrations
adoption task IDs are preserved and unchecked, with task references resolving
locally or through the explicit relocation handoff. Modified journals retain
their prior bytes and parse as JSONL. These are local checks, not an independent
audit or runtime qualification. The separate independent audit evidence is
recorded under AC-24 and in `audit.md`.

## Implementation-ownership consolidation — December 9

Issue #5875 makes this list the A execution owner for concrete model-catalog,
MCP and Skills behavior, source-service adaptations, provider tests and
ai-integrations host integration. The tasks header now maps this change to one
coding story (SDK-blocked) with x.y tasks as checklist items, and records the
OGX smoke (Boost evidence) → NPX → MCP sequence as qualification milestones.
Tasks 4.8, 5.8, 6.5, 6.7, 6.8, 7.2, 7.3 and 7.4 gained back-references for
transferred version, lifecycle and safety cases. A 7.4 now also owns the
cross-workspace `annotation-specification.md` closeout after the applicable
SDK and both workspaces' adoption implementations, retaining the
capability/Boost-owner review boundary. A 6.2 Skills persistence remains
required. **All 33 tasks remain unchecked**; none was added or renumbered. This
ownership edit used targeted local checks; `audit.md` is intentionally not
refreshed and no independent audit result is claimed.

## December 10 native-only scope correction (RHIDP-19957 / RHIDP-19958)

The earlier 33-task counts and audit snapshots are historical. The current
checklist has 32 active tasks; 7.5 is retired rather than completed. The profile
now has **9 requirements / 35 scenarios** after retiring one classic-fallback
scenario; the earlier 36-scenario counts record their historical snapshots. No classic
fallback implementation or packaging is required. Updated native cutover and
restart scenarios retain completeness, committed/pending/source-view state,
mark-before-delivery recovery and the NPX/OCI shipping distinction. No runtime
ai-integrations implementation is claimed by this scope correction. The
subsequent [December 10 Fullsend audit](audit.md) records the independent
artifact-coherence result and does not qualify runtime behavior.

## December 11 startup configuration and visible-source correction

RHIDP-19957 manual browser/debugger testing confirmed the Boost implementation.
RHIDP-19958 retains all ai-integrations TypeScript/config/host implementation;
this correction only amends this workspace's OpenSpecs. D18 and existing task
IDs now require all six startup-consumed native options, explicit per-provider
defaults and legacy frequency migration, schema/backend visibility, independent
overrides, ownership comments and native guard semantics. The shared SDK
processor must supply actual bidirectional source relations, once per host,
with source-change/delete cleanup and documentation of the shared frontend card.

Current profile: **10 requirements / 41 scenarios**. All **32 active coding
tasks remain unchecked**; 7.5 remains retired. No task is added or renumbered.
NPX shipping and the functional OCI demo exception are unchanged. Earlier
checklists/audits describe their recorded snapshots; they do not certify D18.
Fresh Fullsend review/audit results will be recorded separately in audit.md.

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

ai-integrations tasks 6.10/7.2/7.3 retain their future TypeScript fixtures and
configuration/host wiring in RHIDP-19958. All 32 active tasks remain unchecked;
retired ID 7.5 stays retired. The profile remains 10 requirements / 41 scenarios.
No ai-integrations runtime code or deployment is delivered by this correction.
