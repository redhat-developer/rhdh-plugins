## Audit Report: ai-catalog-provider-adoption

**Change:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/`
**Schema:** spec-driven | **Status:** draft
**Last audited:** 2026-12-07T19:06:37Z
**Audited revision:** `676e633c06ffc96a5b361acb193f1801c4a51979`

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
| A — Entity propagation                 | 0        | 0       | 3          |
| B — Enum / vocabulary                  | 0        | 0       | 0          |
| C — Semantic contradiction             | 0        | 0       | 0          |
| D — Codebase & convention grounding    | 0        | 0       | 0          |
| E — Namespace & cross-change ownership | 0        | 1       | 1          |
| F — Template/copy-paste residue        | 0        | 0       | 0          |
| G — Extended coherence                 | 0        | 0       | 0          |
| H — Security lint                      | 0        | 0       | 0          |

| Severity   | Count |
| ---------- | ----- |
| CRITICAL   | 0     |
| WARNING    | 1     |
| SUGGESTION | 4     |

### CRITICAL findings

- None

### WARNING findings

#### W1 — [E] One-directional canonical-destination reconciliation (task 7.4)

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md` (line 82)

> consolidate runtime-delivered model-catalog/MCP behavior into ai-integrations canonical destinations ... reconcile originating ai-integrations changes (`ai-model-server-api-kind`, `mcp-registry-provider`)

The sibling changes `ai-model-server-api-kind` and `mcp-registry-provider` do not acknowledge the planned incoming consolidation into their canonical spec destinations. Task 7.4 plans to consolidate shipped behavior into those destinations after code delivery, but those sibling changes' designs/tasks contain no reciprocal acknowledgment. This creates a future merge conflict risk over canonical spec ownership.

**Recommendation:** Add a cross-reference or coordination note to the sibling changes' tasks/designs acknowledging task 7.4's planned consolidation, or document in this change that the reconciliation requires explicit sibling-side acceptance before execution.

**Autofixable:** No (requires cross-change coordination outside this artifact set)

---

### SUGGESTION findings

#### S1 — [A] MCP cursor loop-detection naming inconsistency

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/design.md` (line 125)

> visited cursor values for loop detection

The MCP cursor loop-detection component is named differently across artifacts: "visited cursor values" (design D14 line 125), "visited cursor information" (spec line 164), and "loop-detection history" (task 5.2 line 40). These refer to the same concept but use inconsistent terminology.

**Recommendation:** Align on a single term — e.g. "visited cursor values" from design D14 — across all three artifacts (design, spec, tasks) for precise entity propagation.

**Autofixable:** Yes (the value is unambiguous from design D14)

---

#### S2 — [A] syncStatus annotation shorthand vs full key

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/design.md` (line 174)

> `syncStatus` annotation

Design D15 safeguard table uses the shorthand "syncStatus annotation" while the spec (line 188) uses the full annotation key `redhat.com/rhdh-mcp-registry-sync-status`. The shorthand is unambiguous in context but reduces cross-artifact traceability.

**Recommendation:** Use the full annotation key `redhat.com/rhdh-mcp-registry-sync-status` in the design safeguard table for unambiguous entity propagation.

**Autofixable:** Yes (the full key is established in the spec)

---

#### S3 — [A] Asset source annotation generic reference

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/design.md` (line 299)

> Every asset source annotation equals its passive Location's canonical full ref

Design D17 refers generically to "asset source annotation" while the spec (line 398) uses the specific annotation key `rhdh.io/ai-asset-source`. Including the full key improves cross-artifact traceability.

**Recommendation:** Include the full annotation key `rhdh.io/ai-asset-source` in the design prose alongside the generic reference.

**Autofixable:** Yes (the full key is established in the spec)

---

#### S4 — [E] Skills provider overlap with oci-npx-skills-registry-demo

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/specs/ai-integrations-provider-adoption/spec.md` (line 62)

> Provider names SHALL remain ... `SkillsCatalogProvider:<config.id>`

The skills provider behavior specified here overlaps with the sibling change `oci-npx-skills-registry-demo` which owns the `skills-catalog-provider` capability. Task 7.4 reconciliation explicitly covers only model-catalog and MCP canonical destinations, not skills. While the gated nonshipping pilot status (section 6) mitigates immediate conflict, the reconciliation path for skills canonical ownership after pilot acceptance is unspecified.

**Recommendation:** Add a brief note in section 6 or task 6.1 acknowledging the overlap with `oci-npx-skills-registry-demo` and stating that skills canonical reconciliation is deferred until pilot acceptance and shipping commitment.

**Autofixable:** No (requires cross-change coordination)

---

### Auditor independence

This audit was performed by an isolated subagent with no access to authoring rationale. The auditor received only the artifact paths, sibling ownership claims, convention document paths, and the A–H checklist.

### Outcome

**Audit clean (no CRITICAL)** — 0 CRITICAL, 1 WARNING, 4 SUGGESTION findings remain.

Fixes to one file can introduce new drift elsewhere — re-run the audit after resolving remaining findings.

### Disposition after this independent snapshot

Source: [Fullsend run 47895798094](https://github.com/redhat-developer/rhdh-plugins/actions/runs/47895798094). The 0 CRITICAL / 1 WARNING / 4 SUGGESTION counts above are the actual independent result, not a local re-audit.

- W1: Task 7.4 now explicitly requires the originating capability owners' acceptance before canonical writes/sync/archive. This clarifies the existing reconciliation/maintainer gate within this plan, without speculative edits to older sibling changes.
- S1: Unified the native cursor term as `visited cursor values` across design, specification and task 5.2.
- S2/S3: Expanded the MCP sync-status and AI asset-source annotation references to their exact full keys in design.
- S4: Section 6 explicitly identifies `oci-npx-skills-registry-demo` ownership and defers skills canonical reconciliation until pilot acceptance plus a separate shipping commitment.

These clarifications require a fresh independent audit before this phase is complete. Earlier audit evidence remains in git history and the workflow links.
