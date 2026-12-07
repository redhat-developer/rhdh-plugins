## Audit Report: ai-catalog-provider-adoption

**Change:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/`
**Schema:** spec-driven | **Status:** draft
**Last audited:** 2026-12-07T19:58:03Z
**Audited revision:** `476fd4bb16620ef9e46b2145e6a073efaeef944b`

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
| E — Namespace & cross-change ownership | 0        | 1       | 0          |
| F — Template/copy-paste residue        | 0        | 0       | 0          |
| G — Extended coherence                 | 0        | 0       | 1          |
| H — Security lint                      | 0        | 0       | 0          |

| Severity   | Count |
| ---------- | ----- |
| CRITICAL   | 0     |
| WARNING    | 1     |
| SUGGESTION | 1     |

### CRITICAL findings

- None

### WARNING findings

#### W1 — [E] One-directional canonical-destination reconciliation (task 7.4)

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md` (line 86)

> consolidate runtime-delivered model-catalog/MCP behavior into ai-integrations canonical destinations ... reconcile originating ai-integrations changes (`ai-model-server-api-kind`, `mcp-registry-provider`)

Sibling changes `ai-model-server-api-kind` (which claims `ai-model-server-entity-provider` capability) and `mcp-registry-provider` (which claims `mcp-registry-provider` canonical specs) have no reciprocal acknowledgment of task 7.4's planned consolidation into their canonical spec destinations. While task 7.4 itself requires explicit acceptance from originating capability owners before canonical writes/sync/archive, the absence of a reciprocal note in those sibling changes creates coordination risk: the siblings could evolve their canonical specs in ways that complicate future consolidation.

**Recommendation:** Add a cross-reference note or open question in both sibling changes (`ai-model-server-api-kind` and `mcp-registry-provider`) acknowledging that task 7.4 of `ai-catalog-provider-adoption` plans future consolidation into their canonical destinations, or document in this change that the reconciliation requires explicit sibling-side acceptance before execution.

**Autofixable:** No (requires cross-change coordination outside this artifact set)

---

### SUGGESTION findings

#### S1 — [G] Task 6.7 incomplete builder signature reference

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md` (line 66)

> Replace legacy `resolveVersion` display fallback with `buildVersionAnnotations(record.version or undefined)` and matching metadata validation

Task 6.7 shows only the first argument of `buildVersionAnnotations`, while the canonical signature in design D17 (line 282) and the spec (line 357–358) is `buildVersionAnnotations(rawVersion, sourceOptions)` with two arguments. Sibling tasks 4.7 and 5.7 explicitly mention "source options" for their metadata integration, but 6.7 does not. The phrase "matching metadata validation" implies alignment but does not explicitly name `sourceOptions` for the builder call.

**Recommendation:** Expand task 6.7 to `buildVersionAnnotations(record.version or undefined, sourceOptions)` or append "with matching source options" to align with sibling tasks and the design/spec canonical signature.

**Autofixable:** No (judgment call — the task text's "matching" may be intentionally terse; expanding to include `sourceOptions` explicitly requires confirming the author's intent)

---

### Auditor independence

This audit was performed by an isolated subagent with no access to authoring rationale. The auditor received only the artifact paths, sibling ownership claims, convention document paths, and the A–H checklist.

### Outcome

**Audit clean (no CRITICAL)** — 0 CRITICAL, 1 WARNING, 1 SUGGESTION findings remain.

Fixes to one file can introduce new drift elsewhere — re-run the audit after resolving remaining findings.

### Disposition after this independent snapshot

Source: [Fullsend run 47902613239](https://github.com/redhat-developer/rhdh-plugins/actions/runs/47902613239). Counts above are the actual independent result for the stated snapshot.

- W1: No further change. The finding explicitly acknowledges task 7.4 already requires acceptance from originating capability owners before canonical writes/sync/archive, which is the local-documentation alternative its recommendation requests. Future coordination remains gated; no present canonical change or ownership conflict is being introduced. Reciprocal edits to older sibling plans are not necessary for this planning PR.
- S1: Task 6.7 now includes `sourceOptions` in both the version-builder call and its matching metadata validation. This propagates the accepted D17/spec signature without changing behavior or task IDs. A fresh audit follows.
