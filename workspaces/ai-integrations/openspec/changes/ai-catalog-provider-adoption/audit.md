## Audit Report: ai-catalog-provider-adoption

**Change:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/`
**Schema:** spec-driven | **Status:** draft
**Last audited:** 2026-12-08T20:22:14Z
**Audited revision:** `d2ba6c4a7c4f1024c689131cdf817b2c8aa4c46a`

### Apply-ready minimum

| Artifact                      | Present | Non-empty |
| ----------------------------- | ------- | --------- |
| proposal.md                   | Yes     | Yes       |
| design.md                     | Yes     | Yes       |
| tasks.md                      | Yes     | Yes       |
| specs/ (at least one spec.md) | Yes     | Yes       |

All required artifacts present. Audit proceeds.

### Summary

| Category                               | CRITICAL | WARNING | SUGGESTION |
| -------------------------------------- | -------- | ------- | ---------- |
| A — Entity propagation                 | 0        | 0       | 0          |
| B — Enum / vocabulary                  | 0        | 0       | 0          |
| C — Semantic contradiction             | 0        | 0       | 1          |
| D — Codebase & convention grounding    | 0        | 0       | 0          |
| E — Namespace & cross-change ownership | 0        | 0       | 0          |
| F — Template/copy-paste residue        | 0        | 0       | 0          |
| G — Extended coherence                 | 0        | 0       | 1          |
| H — Security lint                      | 0        | 0       | 0          |

| Severity   | Count |
| ---------- | ----- |
| CRITICAL   | 0     |
| WARNING    | 0     |
| SUGGESTION | 2     |

### CRITICAL

- None

### WARNING

- None

### SUGGESTION

#### S1 — [C] pageLimit retirement language lacks a parallel runtime-warning scenario

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/specs/ai-integrations-provider-adoption/spec.md` (line 187)

> The exact `pageLimit` count guarantee SHALL be retired with migration warning/documentation

The spec says "migration warning/documentation" (permitting documentation alone), while design D14 (line 163) says "with a migration warning" using identical phrasing to the `maxEntries` requirement that has an explicit runtime-warning scenario (spec lines 206–209). The `maxEntries` retirement has a dedicated scenario verifying the runtime warning; `pageLimit` does not.

**Recommendation:** Either add a `pageLimit` retirement scenario that verifies the runtime warning (paralleling the `maxEntries` scenario at line 206), or align the spec/design language to clarify that documentation alone suffices for `pageLimit` while `maxEntries` requires the runtime warning.

**Autofixable:** No (requires a product-policy judgment on whether a runtime warning is needed for `pageLimit`)

---

#### S2 — [G] Task 5.3 covers maxEntries migration warning but not pageLimit's

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md` (line 43)

> 5.3 Retire native `maxEntries` with a migration warning and remove legacy end-window soft stops

Design D14 requires `pageLimit` retirement "with a migration warning" (line 163), using the same phrasing as the `maxEntries` requirement. Task 5.3 explicitly covers the `maxEntries` runtime migration warning but not `pageLimit`'s. Task 5.9 documents both retirements but is scoped as a documentation task.

**Recommendation:** Expand task 5.3 to include the `pageLimit` migration warning, or add a note to task 5.9 that the runtime warning emission is part of its scope, so the implementation requirement is unambiguously tasked.

**Autofixable:** Yes (if design D14 phrasing is accepted as canonical)

---

### Auditor independence

This audit was performed by an isolated subagent with no access to authoring rationale. The auditor received only the artifact paths, condensed sibling ownership claims, convention document paths, and the A–H checklist.

### Outcome

**Audit clean (no CRITICAL)** — 0 CRITICAL, 0 WARNING, 2 SUGGESTION findings remain.

Fixes to one file can introduce new drift elsewhere — re-run the audit after resolving remaining findings.

### Maintainer-side disposition

Source: [independent Fullsend report](https://github.com/redhat-developer/rhdh-plugins/pull/5869#issuecomment-7528844734). The timestamp, audited revision and finding counts above are the actual published result.

Source workflow: https://github.com/redhat-developer/rhdh-plugins/actions/runs/48149865466. S1/S2 require no change in this scope correction: D14 already requires a pageLimit migration warning, and task 5.9 explicitly documents both retired settings with warnings. The cited wording and task 5.3 predate this PR; a separate per-setting scenario or redistribution among existing MCP tasks is a refinement for later implementation/task reconciliation, not an NPX/OCI regression. No documentation-only alternative to the existing warning requirement is adopted. Profile/task contracts are unchanged after this audited revision.

---

# Earlier independent audit snapshots (historical)

The following reports and their dispositions describe their own revisions, not the current profile.

## Audit Report: ai-catalog-provider-adoption

**Change:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/`
**Schema:** spec-driven | **Status:** draft
**Last audited:** 2026-12-08T19:55:39Z
**Audited revision:** `c9d5ca2848739d86d1ea49f39ad96ea1fbcc61ec`

### Apply-ready minimum

| Artifact                      | Present | Non-empty |
| ----------------------------- | ------- | --------- |
| proposal.md                   | Yes     | Yes       |
| design.md                     | Yes     | Yes       |
| tasks.md                      | Yes     | Yes       |
| specs/ (at least one spec.md) | Yes     | Yes       |

All required artifacts present. Audit proceeds.

### Summary

| Category                               | CRITICAL | WARNING | SUGGESTION |
| -------------------------------------- | -------- | ------- | ---------- |
| A — Entity propagation                 | 0        | 0       | 1          |
| B — Enum / vocabulary                  | 0        | 0       | 0          |
| C — Semantic contradiction             | 0        | 0       | 0          |
| D — Codebase & convention grounding    | 0        | 0       | 1          |
| E — Namespace & cross-change ownership | 0        | 0       | 0          |
| F — Template/copy-paste residue        | 0        | 0       | 0          |
| G — Extended coherence                 | 0        | 0       | 0          |
| H — Security lint                      | 0        | 0       | 0          |

| Severity   | Count |
| ---------- | ----- |
| CRITICAL   | 0     |
| WARNING    | 0     |
| SUGGESTION | 2     |

### CRITICAL

- None

### WARNING

- None

### SUGGESTION

#### S1 — [A] Tasks 5.5 and 6.4 omit `validateSourceLocation` function name

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md` (line 45)

> Emit/validate the passive registry Location and matching source annotations

The spec requirement (spec.md line 407) explicitly states "Use `validateSourceLocation`, not the AI asset validator" and task 4.5 already names this function. However, tasks 5.5 and 6.4 describe Location validation without propagating the explicit function name, creating a minor entity-propagation gap across task sections.

**Recommendation:** Propagate the explicit function name `validateSourceLocation` into tasks 5.5 and 6.4, matching the spec requirement and task 4.5 which already names it. For example, change task 5.5 to include "validate it separately with `validateSourceLocation`" and add the same qualifier to task 6.4.

**Autofixable:** Yes (if spec.md naming is accepted as canonical)

---

#### S2 — [D] Audit predates the 2026-12-08 scope correction

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/acceptance-checklist.md` (line 165)

> AC-24 Fresh Fullsend review and an independent Fullsend OpenSpec audit of this revision. Not yet performed; audit.md still describes revision `00730a7bb5`.

Per the workspace AGENTS.md review guideline (spec review section), when specification files are modified in the PR the audit should not predate those changes. The 2026-12-08 scope correction changed profile and task contracts (D16, Context, scenarios, sections 6/7). AC-24 correctly tracks this pending state, but the stale condition exists until a fresh audit runs against the current revision.

**Recommendation:** This audit run itself addresses AC-24. Update the acceptance checklist to record the current audit's revision, run ID and finding counts once this report is published.

**Autofixable:** No (requires checklist update referencing this run's results)

---

### Auditor independence

This audit was performed by an isolated subagent with no access to authoring rationale. The auditor received only the artifact paths, condensed sibling ownership claims, convention document paths, and the A–H checklist.

### Outcome

**Audit clean (no CRITICAL)** — 0 CRITICAL, 0 WARNING, 2 SUGGESTION findings remain.

Fixes to one file can introduce new drift elsewhere — re-run the audit after resolving remaining findings.

### Maintainer-side disposition

Source: [independent Fullsend report](https://github.com/redhat-developer/rhdh-plugins/pull/5869#issuecomment-7528844734). The timestamp, audited revision and finding counts above are the actual published result.

S1 accepted as a mechanical clarification: tasks 5.5/6.4 now name the validateSourceLocation function already required by the normative spec. S2 accepted: AC-24 now records the actual review/audit revisions; the next independent pass is pending. No implementation task was completed or added.

---

# Earlier independent audit snapshots (historical)

The following reports and their dispositions describe their own revisions, not the current profile.

## Audit Report: ai-catalog-provider-adoption

**Change:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/`
**Schema:** spec-driven | **Status:** draft
**Last audited:** 2026-12-08T19:35:40Z
**Audited revision:** `8482b8775d4be474f9cfaca40b9733f8359b3f3d`

### Apply-ready minimum

| Artifact                      | Present | Non-empty |
| ----------------------------- | ------- | --------- |
| proposal.md                   | Yes     | Yes       |
| design.md                     | Yes     | Yes       |
| tasks.md                      | Yes     | Yes       |
| specs/ (at least one spec.md) | Yes     | Yes       |

All required artifacts present. Audit proceeds.

### Summary

| Category                               | CRITICAL | WARNING | SUGGESTION |
| -------------------------------------- | -------- | ------- | ---------- |
| A — Entity propagation                 | 0        | 0       | 0          |
| B — Enum / vocabulary                  | 0        | 0       | 0          |
| C — Semantic contradiction             | 0        | 0       | 0          |
| D — Codebase & convention grounding    | 0        | 0       | 0          |
| E — Namespace & cross-change ownership | 0        | 0       | 1          |
| F — Template/copy-paste residue        | 0        | 0       | 0          |
| G — Extended coherence                 | 0        | 0       | 0          |
| H — Security lint                      | 0        | 0       | 0          |

| Severity   | Count |
| ---------- | ----- |
| CRITICAL   | 0     |
| WARNING    | 0     |
| SUGGESTION | 1     |

### CRITICAL

- None

### WARNING

- None

### SUGGESTION

#### S1 — [E] MCP adoption sections do not explicitly name the sibling capability owner

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/design.md` (line 129)

> ### D14: MCP-registry native multi-page registration

The skills sections (tasks.md section 6, design D16) explicitly name `oci-npx-skills-registry-demo` as the originating capability owner for `skills-catalog-provider`, with reconciliation deferred to task 7.4. The MCP sections (D14/D15) do not comparably name the sibling `mcp-registry-provider` change as the existing capability owner for decisions D1–D8 of that change. Task 7.4 references the canonical destination `mcp-registry-provider/spec.md` but does not name the sibling change that currently owns the scheduled provider's design decisions. The reconciliation is implied but not explicitly stated.

**Recommendation:** Add a brief reconciliation note to D14 (or the MCP adoption context) explicitly naming the sibling `mcp-registry-provider` change as the existing capability owner, comparable to the skills section's statement about `oci-npx-skills-registry-demo`. This would make the bilateral coordination obligation visible in both directions.

**Autofixable:** No (requires cross-change coordination outside this artifact set)

---

### Auditor independence

This audit was performed by an isolated subagent with no access to authoring rationale. The auditor received only the artifact paths, condensed sibling ownership claims, convention document paths, and the A–H checklist.

### Outcome

**Audit clean (no CRITICAL)** — 0 CRITICAL, 0 WARNING, 1 SUGGESTION finding remains.

Fixes to one file can introduce new drift elsewhere — re-run the audit after resolving remaining findings.

### Maintainer-side disposition

Source: [independent Fullsend report](https://github.com/redhat-developer/rhdh-plugins/pull/5869#issuecomment-7528844734). The timestamp, audited revision and finding counts above are the actual published result.

S1 accepted: D14 now explicitly names active `mcp-registry-provider` as the existing capability owner and ties the future native adaptation to task 7.4 owner acceptance. No capability ownership or implementation scope changed. The profile changed after this snapshot; a fresh independent audit is pending.

---

# Earlier independent audit snapshots (historical)

The following reports and their dispositions describe their own revisions, not the current profile.

## Audit Report: ai-catalog-provider-adoption

**Change:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/`
**Schema:** spec-driven | **Status:** draft
**Last audited:** 2026-12-07T20:16:50Z
**Audited revision:** `00730a7bb591f1f95ab6f092dd4ecc3731142d94`

### Apply-ready minimum

| Artifact                      | Present | Non-empty |
| ----------------------------- | ------- | --------- |
| proposal.md                   | Yes     | Yes       |
| design.md                     | Yes     | Yes       |
| tasks.md                      | Yes     | Yes       |
| specs/ (at least one spec.md) | Yes     | Yes       |

All required artifacts present. Audit proceeds.

### Summary

| Category                               | CRITICAL | WARNING | SUGGESTION |
| -------------------------------------- | -------- | ------- | ---------- |
| A — Entity propagation                 | 0        | 0       | 1          |
| B — Enum / vocabulary                  | 0        | 0       | 0          |
| C — Semantic contradiction             | 0        | 0       | 0          |
| D — Codebase & convention grounding    | 0        | 0       | 0          |
| E — Namespace & cross-change ownership | 0        | 0       | 2          |
| F — Template/copy-paste residue        | 0        | 0       | 0          |
| G — Extended coherence                 | 0        | 0       | 0          |
| H — Security lint                      | 0        | 0       | 0          |

| Severity   | Count |
| ---------- | ----- |
| CRITICAL   | 0     |
| WARNING    | 0     |
| SUGGESTION | 3     |

### CRITICAL findings

- None

### WARNING findings

- None

### SUGGESTION findings

#### S1 — [A] Spec retirement clause omits sibling retired config keys from design D15

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/specs/ai-integrations-provider-adoption/spec.md` (line 178)

> maxEntries SHALL be retired for native adoption with a migration warning

Design D15 (line 168) groups `maxEntries`, `endCursor`, and `endCursorMaxEntries` together for retirement with migration warnings. The normative spec retirement clause at line 178 names only `maxEntries` by its config key. Task 5.3 covers the others implicitly as "legacy end-window soft stops" and task 5.9 mentions `maxEntries` explicitly but not the other two config keys.

**Recommendation:** Explicitly name `endCursor` and `endCursorMaxEntries` alongside `maxEntries` in the spec’s retirement clause, matching the design D15 safeguard disposition table, so the normative contract is unambiguous about which config keys trigger migration warnings.

**Autofixable:** Yes (if the design D15 grouping is accepted as the canonical set)

---

#### S2 — [E] One-directional canonical-destination reconciliation (task 7.4)

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md` (line 86)

> consolidate runtime-delivered model-catalog/MCP behavior into ai-integrations canonical destinations ... reconcile originating ai-integrations changes (`ai-model-server-api-kind`, `mcp-registry-provider`)

Sibling changes `ai-model-server-api-kind` (which owns the `ai-model-server-entity-provider` capability/spec) and `mcp-registry-provider` (which owns the `mcp-registry-provider` canonical specs) have no reciprocal acknowledgment of task 7.4’s planned consolidation into their canonical spec destinations. Task 7.4 itself requires explicit acceptance from originating capability owners before canonical writes/sync/archive, which provides a local mitigation, but bilateral awareness would reduce coordination risk.

**Recommendation:** Add a cross-reference note or open question in both sibling changes (`ai-model-server-api-kind` and `mcp-registry-provider`) acknowledging that task 7.4 of `ai-catalog-provider-adoption` plans future consolidation into their canonical destinations, or document in this change that the reconciliation requires explicit sibling-side acceptance before execution.

**Autofixable:** No (requires cross-change coordination outside this artifact set)

---

#### S3 — [E] SkillsCatalogProvider D16 adaptation not cross-referenced by originating owner

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/design.md` (line 185)

> D16: SkillsCatalogProvider native pages and source-specific safeguards

D16 specifies parallel adaptation of the SkillsCatalogProvider store for native pages, but the originating `oci-npx-skills-registry-demo` change that owns the `skills-catalog-provider` capability does not cross-reference D16. The section-6 gate text in tasks.md (lines 55–58) explicitly defers canonical reconciliation, and D16 itself states it is a proposed nonshipping validation design. These local mitigations exist but bilateral awareness would reduce coordination risk if the originating owner evolves its canonical specs.

**Recommendation:** Add a cross-reference in `oci-npx-skills-registry-demo` acknowledging D16’s planned adaptation of the store for native pages, or document the missing bilateral acknowledgment in this change’s open questions.

**Autofixable:** No (requires cross-change coordination outside this artifact set)

---

### Auditor independence

This audit was performed by an isolated subagent with no access to authoring rationale. The auditor received only the artifact paths, condensed sibling ownership claims, convention document paths, and the A–H checklist.

### Outcome

**Audit clean (no CRITICAL)** — 0 CRITICAL, 0 WARNING, 3 SUGGESTION findings remain.

Fixes to one file can introduce new drift elsewhere — re-run the audit after resolving remaining findings.

### Disposition after this independent snapshot

Source: [Fullsend run 47906503262](https://github.com/redhat-developer/rhdh-plugins/actions/runs/47906503262). Counts above preserve the actual independent result. No additional profile changes were made after this snapshot.

- S1: No change. `endCursor` and `endCursorMaxEntries` are private runtime fields in the MCP provider (lines 109–110), not configuration keys. Native retirement of those soft stops is already required by D15/task 5.3. `maxEntries` is the actual retired configuration key requiring a migration warning; adding nonexistent user configuration keys would misstate the contract.
- S2: No further change. Task 7.4 requires originating capability-owner acceptance before canonical writes/sync/archive, satisfying the recommendation's local-documentation alternative. No present canonical writes are authorized.
- S3: No further change. Section 6 explicitly identifies the originating skills owner and defers canonical reconciliation until pilot acceptance plus a separate shipping commitment. The nonshipping profile does not claim canonical delivery; bilateral implementation coordination remains future work.

The ai-integrations audit cycle has no remaining findings judged actionable for this planning PR. The three suggestions remain visible as independent observations, not relabeled as zero findings. Separate audits of changed Boost areas follow.

## December 10 local scope reconciliation — PR #5897

The maintainer withdrew the parallel classic-provider fallback. Boost task 1.9
and ai-integrations task 7.5 are retired without completion marks or renumbering.
Current handoffs preserve required Skills source state and native recovery.
Both workspace type checks pass; Boost OpenSpec passes 21/21 and the
ai-integrations adoption change passes 1/1. Changed Markdown links and active
task IDs were checked. Earlier independent audit snapshots do not certify this
scope revision; no new independent audit or runtime qualification is claimed.
