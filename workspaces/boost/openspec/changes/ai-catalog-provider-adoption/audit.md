## Audit Report: ai-catalog-provider-adoption

**Change:** `workspaces/boost/openspec/changes/ai-catalog-provider-adoption/`
**Schema:** spec-driven | **Status:** draft
**Last audited:** 2026-12-08T21:02:00Z
**Audited revision:** `44c5898f12a028197b2496307128d36f29838610`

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
| C — Semantic contradiction             | 0        | 0       | 2          |
| D — Codebase & convention grounding    | 0        | 0       | 0          |
| E — Namespace & cross-change ownership | 0        | 0       | 0          |
| F — Template/copy-paste residue        | 0        | 0       | 0          |
| G — Extended coherence                 | 0        | 0       | 0          |
| H — Security lint                      | 0        | 0       | 0          |

| Severity   | Count |
| ---------- | ----- |
| CRITICAL   | 0     |
| WARNING    | 0     |
| SUGGESTION | 3     |

### CRITICAL

- None

### WARNING

- None

### SUGGESTION

#### S1 — [A] Scenario name in acceptance evidence table drifted from spec

**File:** `workspaces/boost/openspec/changes/ai-catalog-provider-adoption/acceptance-checklist.md` (line 194)

> Distinguish the OCI enumeration boundaries

The scenario coverage table in the acceptance evidence section references the scenario name "Distinguish the OCI enumeration boundaries," but the corresponding scenario in `specs/ai-catalog-provider-adoption/spec.md` was renamed to "Distinguish the skills enumeration boundaries" during the NPX/OCI scope correction (issue #5868). The evidence table row no longer matches the current spec scenario title.

**Recommendation:** Update the scenario name in the acceptance evidence table row (line 194) from "Distinguish the OCI enumeration boundaries" to "Distinguish the skills enumeration boundaries" to match the current spec.

**Autofixable:** Yes (one unambiguous canonical spelling in the spec)

---

#### S2 — [C] Checked item 3.1 describes a four-member cohort superseded by five-member D1

**File:** `workspaces/boost/openspec/changes/ai-catalog-provider-adoption/acceptance-checklist.md` (line 99)

> Confirm that the initial 2.2 shipping adoption cohort is OGX model, OGX agent, model-catalog, and MCP-registry, with KServe as source-service support and no automatic OCI/NPX product-delivery commitment.

Checked item 3.1 describes a four-member cohort with no NPX delivery commitment, but design D1 now lists five members including SkillsCatalogProvider for NPX-backed sources and states "NPX-backed skills ship in 2.2." Section 7 of the checklist acknowledges this as preserved historical text, but a reader encountering 3.1 alone would see a checked assertion that contradicts the current design without a local indicator that it has been superseded.

**Recommendation:** Consider adding an inline dated note to item 3.1 (following the section 7 header pattern) so a reader does not need to reach section 7 to discover that the verified content has been superseded by the 2026-12-08 correction.

**Autofixable:** No (requires judgment on historical-evidence presentation)

---

#### S3 — [C] Evidence row still claims D4 records "OCI pilot" after NPX supersession

**File:** `workspaces/boost/openspec/changes/ai-catalog-provider-adoption/acceptance-checklist.md` (line 177)

> Design D4 and inventory pilot/disposition sections record OGX smoke → OCI pilot → MCP → all remaining providers, with limits and owners.

This evidence row makes a factual claim about what design D4 currently records, but D4 now records "OGX model smoke → NPX skills qualification → MCP-registry qualification → every remaining provider." Section 7 acknowledges the correction, but this row still asserts that D4 says "OCI pilot." The factual assertion in the evidence cell no longer matches the artifact it describes.

**Recommendation:** Append a dated correction note to this evidence cell, or add a footnote pointer to section 7, so the row's claim matches the current state of D4.

**Autofixable:** No (requires judgment on historical-evidence presentation)

---

### Auditor context

The independent auditor was an isolated general-purpose subagent that received only the artifact paths, condensed sibling ownership claims from 26 active sibling changes across three workspaces (14 Boost, 11 ai-integrations including the linked counterpart, 1 mcp-integrations), convention document paths, and the A–H checklist. No authoring rationale was provided. All eight audit categories were evaluated; none ran degraded.

No ownership conflicts were detected between this change's claims and the sibling map. The change explicitly consumes the sibling contracts (RHIDP-18844 through RHIDP-18848) as inputs via D3/D6–D11 references and assigns profile ownership to RHIDP-18849 (OGX, local) and RHIDP-18850 (ai-integrations counterpart).

---

**Audit clean (no CRITICAL)**

No CRITICAL or WARNING findings remain. Three SUGGESTIONs are advisory — all relate to the acceptance-checklist evidence rows that describe historical decisions now superseded by the 2026-12-08 NPX/OCI scope correction. The underlying design, spec, proposal, inventory, and task artifacts are internally consistent after the correction. This audit is advisory output; it does not gate `/openspec-apply-change` or `/openspec-archive-change`.

Fixes to one file can introduce new drift elsewhere — re-run the audit after resolving remaining findings.

### Maintainer-side disposition

Source: [independent Fullsend report](https://github.com/redhat-developer/rhdh-plugins/pull/5869#issuecomment-7528844734). The timestamp, audited revision and finding counts above are the actual published result.

Source workflow: https://github.com/redhat-developer/rhdh-plugins/actions/runs/48168702896 (created 2026-12-08T21:45:05Z; completed 2026-12-08T22:01:04Z). The report-supplied Last audited timestamp above predates its workflow; it is preserved verbatim, with the verified workflow/revision providing provenance. Actual result: 0 CRITICAL, 0 WARNING, 3 SUGGESTION. S1/S3 accepted: current evidence rows now name the skills-boundary scenario and OGX → NPX → MCP order. S2 accepted: an inline dated supersession note preserves the historical checked cohort. Only acceptance evidence changed; design, specs, inventory and implementation tasks remain as audited. Targeted local checks suffice; no repeat Fullsend audit for these evidence-only edits.

---

# Earlier independent audit snapshots (historical)

The following reports and their dispositions describe their own revisions, not the current profile.

## Audit Report: ai-catalog-provider-adoption

**Change:** `workspaces/boost/openspec/changes/ai-catalog-provider-adoption/`
**Schema:** spec-driven | **Status:** draft
**Last audited:** 2026-12-07T20:39:41Z
**Audited revision:** `4b33fa2c679b25d0866e4172e24a2aaf785c4b39`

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
| B — Enum / vocabulary                  | 0        | 0       | 1          |
| C — Semantic contradiction             | 0        | 0       | 0          |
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

#### S1 — [B] Direct-array response format lacks scenario coverage in OGX spec

**File:** `workspaces/boost/openspec/changes/ai-catalog-provider-adoption/specs/ogx-provider-adoption/spec.md` (line 79)

> accept a direct array or `data` array response

The OGX model single-page enumeration requirement prose specifies two accepted response formats (direct array and `data` array) but only the `data` array format has explicit scenario coverage (line 105). The direct array format is exercised in the current implementation (`OgxModelEntityProvider.ts` lines 153–156) and should have its own acceptance scenario to prevent regression.

**Recommendation:** Add a scenario under "OGX model single-page enumeration" covering the direct-array response case, e.g.: `GIVEN the /v1/models response is a direct array of model entries / WHEN the model provider processes the response / THEN it emits one AiModelServerAPI entity with those model IDs in spec.models.available`.

**Autofixable:** Yes (if the dual-format requirement is accepted)

---

#### S2 — [G] Task 1.1 omits scheduling options declared required by design D6

**File:** `workspaces/boost/openspec/changes/ai-catalog-provider-adoption/tasks.md` (line 54)

> register via `incrementalIngestionProvidersExtensionPoint.addProvider()`

Task 1.1 specifies native adapter registration but omits the scheduling options that design D6 (lines 324–330) declares required by the v0.9.1 registration API: `burstInterval` (5 s), `burstLength` (model 2 min, agent 4 min), `restLength` (from existing refresh keys), and a 1-minute scheduler timeout margin. Task 3.4 covers rest-interval mapping but not burst parameters. Without a cross-reference, implementers may miss these required registration options.

**Recommendation:** Add a parenthetical to task 1.1 noting the required `burstInterval`/`burstLength`/`restLength` options per D6, or cross-reference D6 explicitly, so the scheduling parameters are not overlooked during implementation.

**Autofixable:** No (requires judgment on task granularity)

---

### Auditor context

The independent auditor was an isolated general-purpose subagent that received only the artifact paths, condensed sibling ownership claims from 26 active sibling changes across three workspaces, convention document paths, and the A–H checklist. No authoring rationale was provided. All eight audit categories were evaluated; none ran degraded. The sibling ownership map covered:

- 14 Boost workspace changes
- 11 ai-integrations workspace changes (including the linked ai-catalog-provider-adoption counterpart)
- 1 mcp-integrations workspace change

No ownership conflicts were detected between this change's claims and the sibling map.

---

**Audit clean (no CRITICAL)**

No CRITICAL or WARNING findings remain. Two SUGGESTIONs are advisory. This audit is advisory output; it does not gate `/openspec-apply-change` or `/openspec-archive-change`.

Fixes to one file can introduce new drift elsewhere — re-run the audit after resolving remaining findings.

### Disposition after this independent snapshot

Source: [Fullsend run 47910219688](https://github.com/redhat-developer/rhdh-plugins/actions/runs/47910219688). The counts above preserve the actual independent result. The [historical RHIDP-18843 report](audit-rhidp-18843.md) is preserved separately, unchanged.

- S1: No change for this PR. The existing normative enumeration requirement already accepts both direct arrays and `data` arrays; task 1.7 tests the model adapter against that contract. An additional separately titled scenario is optional test presentation, not a missing requirement introduced by the workspace split. Accepted OGX behavior is unchanged.
- S2: No change for this PR. D6 explicitly specifies all required burst/rest options and timing; task 3.4 requires host-startup registration with the expected options. Task 1.1 is read with its design/spec, not as a standalone replacement for them. Repeating D6 values in another task is unnecessary.

Neither inherited advisory identifies an ownership-split regression or an unresolved contract. No normative OGX/profile/task changes follow this snapshot. Separate version-semantics handoff audit follows.

## December 10 scoped local reconciliation — PR #5897

The maintainer withdrew the classic-provider fallback added during OpenSpec
planning. Boost task 1.9 and ai-integrations task 7.5 are retired, with 19 and
32 active tasks respectively; IDs are not renumbered or marked complete.
The current artifacts and handoffs retain source completeness, failed-read
safety, stable catalog identities, required Skills source state and native
restart/recovery. No classic implementation or alternate deployment mode is
required. Historical audit counts and journal decisions above describe their
recorded revisions; they do not certify this revised scope.

Local verification after the correction: Boost OpenSpec validation passes
21/21; the ai-integrations adoption change passes 1/1 using the same installed
CLI. All 148 relative links/anchors in changed Markdown resolve, active task
IDs are unique, and existing journal bytes are preserved. Both workspace type
checks pass. OGX has 74 passing tests, including real catalog/SQLite native
cutover and recovery; frontend has 213 passing tests. API reports, package
lint and the full Boost build pass. The rebuilt OGX package has no ordinary
entry point or compiled fallback files.

This is targeted local reconciliation, not a new independent Fullsend audit or
RHDH dynamic-host qualification. Task 3.4's dynamic-export/host gate remains
open; task 3.2 still identifies its missing replay/ownership-rename fixtures.
