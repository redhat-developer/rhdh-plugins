## Audit Report: ai-catalog-provider-adoption

**Change:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/`
**Schema:** spec-driven | **Status:** draft
**Last audited:** 2026-12-07T18:48:24Z
**Audited revision:** `0b6884c27e4b32af68c02f9833abc07f3c5ed96c`

### Apply-ready minimum

| Artifact                      | Present | Non-empty |
| ----------------------------- | ------- | --------- |
| proposal.md                   | Yes     | Yes       |
| design.md                     | Yes     | Yes       |
| tasks.md                      | Yes     | Yes       |
| specs/ (at least one spec.md) | Yes     | Yes       |

All required artifacts present. Audit proceeds.

### Summary

| Severity   | Count |
| ---------- | ----- |
| CRITICAL   | 0     |
| WARNING    | 0     |
| SUGGESTION | 2     |

| Category                               | Findings |
| -------------------------------------- | -------- |
| A — Entity propagation                 | 0        |
| B — Enum / vocabulary                  | 0        |
| C — Semantic contradiction             | 0        |
| D — Codebase & convention grounding    | 0        |
| E — Namespace & cross-change ownership | 1        |
| F — Template/copy-paste residue        | 0        |
| G — Extended coherence                 | 1        |
| H — Security lint                      | 0        |

### CRITICAL findings

- None

### WARNING findings

- None

### SUGGESTION findings

#### S1 — [E] One-directional canonical-destination reconciliation (task 7.4)

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md` (line 82)

> consolidate runtime-delivered model-catalog/MCP behavior into ai-integrations canonical destinations ... reconcile originating ai-integrations changes (`ai-model-server-api-kind`, `mcp-registry-provider`) and this profile before sync/archive

Task 7.4 names canonical destination capabilities (`ai-model-server-entity-provider/spec.md` and `mcp-registry-provider/spec.md`) that are already owned by sibling changes `ai-model-server-api-kind` and `mcp-registry-provider`. The reconciliation note in task 7.4 is one-directional — this change plans to consolidate into those destinations, but the sibling changes' designs/tasks do not acknowledge the incoming consolidation.

**Recommendation:** Request a reciprocal acknowledgment in the sibling changes' designs or tasks noting that the adoption change will consolidate shipped behavior into their canonical specifications after code delivery, subject to maintainer confirmation. This prevents a future merge conflict over canonical spec ownership.

**Autofixable:** No (requires cross-change coordination outside this artifact set)

---

#### S2 — [G] MCP task 5.1 omits `around(burst)` invocation pattern

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md` (line 39)

> 5.1 Implement native `McpRegistryEntityProvider` pages with existing provider/locationKey `mcp-registry-provider`; complete only at natural registry exhaustion

The spec's "Native incremental registration" requirement (spec.md line 55) mandates that `around(burst)` SHALL invoke `burst(context)` for all three providers. Task 4.1 (model-catalog) explicitly mentions `using \`around(burst)\``and task 6.1 (skills) says`invoking \`burst\` from \`around\``, but task 5.1 (MCP) omits this pattern entirely. While the spec requirement is clear and applies to MCP, the task text does not propagate the implementation detail, creating an entity propagation gap.

**Recommendation:** Add `invoking \`burst\` from \`around\``or equivalent`around(burst)` language to task 5.1 for consistent implementation guidance across all three provider tasks, matching the spec requirement.

**Autofixable:** Yes (the pattern is unambiguously established in sibling tasks and the spec)

---

### Auditor independence

This audit was performed by an isolated subagent with no access to authoring rationale. The auditor received only the artifact paths, sibling ownership claims, convention document paths, and the A–H checklist.

### Outcome

**Audit clean (no CRITICAL)** — 0 CRITICAL, 0 WARNING, 2 SUGGESTION findings remain.

Fixes to one file can introduce new drift elsewhere — re-run the audit after resolving remaining findings.

### Maintainer-directed disposition after this pass

Source: [Fullsend audit report](https://github.com/redhat-developer/rhdh-plugins/pull/5827#issuecomment-7492656846), run 47891734062. The counts above describe that independent snapshot, not a new local audit.

- S1: No present change. Task 7.4 already requires reconciliation of the originating changes and maintainer confirmation before post-code canonical consolidation. No canonical destination is modified or claimed as delivered here. Reciprocal implementation-time updates belong to that gated reconciliation, avoiding speculative edits to older sibling plans.
- S2: Task 5.1 now explicitly invokes `burst(context)` from `around(burst)`, matching the shared requirement and the other provider tasks. A new Fullsend audit is requested for this task-text revision.
