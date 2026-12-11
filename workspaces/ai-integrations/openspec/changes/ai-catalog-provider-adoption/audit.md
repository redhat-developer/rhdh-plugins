## Audit Report: ai-catalog-provider-adoption

**Change:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/`
**Schema:** spec-driven | **Status:** draft
**Current revision status:** December 11 D18/configuration and source-relation changes await a fresh independent audit. Historical result below does not certify those edits.

**Last audited:** 2026-12-10T23:06:46Z
**Audited revision:** `76ea76ca380a4251fb883292a42c003265ebe399`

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

#### S1 — [B] Scenario count references say 36 but the spec contains 35

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/acceptance-checklist.md` (lines 105, 159)

> The profile now has nine requirements and 36 scenarios.
> and 36 scenarios (eight skills scenarios replaced by eight NPX/OCI ones).

The December 10 native-only scope correction removed the "MCP rollback cannot prune the native tail" scenario from the behavioral spec, bringing the total from 36 to 35. The acceptance checklist’s post-grill verification (line 105) and AC-21 (line 159) still reference "36 scenarios." The nine-requirement count is correct. The journal entries mentioning 36 scenarios are historical (append-only) and correctly described their snapshot.

**Recommendation:** Update the two current-state scenario count references in `acceptance-checklist.md` from "36 scenarios" to "35 scenarios" at lines 105 and 159, or add a note in the December 10 scope-correction section explicitly recording the scenario count reduction from 36 to 35 (one rollback scenario retired with the classic-fallback scope).

**Autofixable:** Yes (if 35 is accepted as the correct current count, which is confirmed by enumerating `#### Scenario:` headings in the spec)

---

### Auditor independence

This audit was performed by an isolated subagent with no access to authoring rationale. The auditor received only the artifact paths, condensed sibling ownership claims, convention document paths, and the A–H checklist.

### Outcome

**Audit clean (no CRITICAL)** — 0 CRITICAL, 0 WARNING, 1 SUGGESTION finding remains.

Fixes to one file can introduce new drift elsewhere — re-run the audit after resolving remaining findings.

### Maintainer-authorized disposition — PR #5897

Source: [Fullsend audit](https://github.com/redhat-developer/rhdh-plugins/pull/5897#issuecomment-7603085185), [run 48666675170](https://github.com/redhat-developer/rhdh-plugins/actions/runs/48666675170). The counts above preserve the independent result at the recorded revision.

- S1: The December 10 acceptance correction now records **9 requirements / 35 scenarios**. Earlier 36-scenario evidence and append-only journals retain their historical snapshots.

This is an evidence-count correction only: no requirement, task ownership, completion mark or runtime behavior changes. Previous audit.md snapshots remain in git history. Runtime ai-integrations adoption and host qualification remain future work under RHIDP-19958.

### December 11 scope addition pending audit

Updated proposal, D18/design, existing implementation-task text, behavioral
requirements/scenarios and acceptance evidence for native startup config and
visible catalog source relations. No ai-integrations runtime/canonical/package
files are changed. All 32 active tasks remain unchecked. The prior summary
counts are historical; the next Fullsend audit must assess this changed scope.
