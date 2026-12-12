## Audit Report: ai-catalog-version-semantics

**Last audited:** 2026-12-07T21:04:38Z
**Audited commit:** `98e2109073302f45608e639052814f19fce880b9`
**Change directory:** `workspaces/boost/openspec/changes/ai-catalog-version-semantics/`
**Schema:** spec-driven | **Status:** draft

### Summary

| Category                               | CRITICAL | WARNING | SUGGESTION |
| -------------------------------------- | -------- | ------- | ---------- |
| A — Entity propagation                 | 0        | 0       | 0          |
| B — Enum / vocabulary                  | 0        | 0       | 0          |
| C — Semantic contradiction             | 0        | 0       | 0          |
| D — Codebase & convention grounding    | 0        | 0       | 1          |
| E — Namespace & cross-change ownership | 0        | 0       | 1          |
| F — Template/copy-paste residue        | 0        | 0       | 0          |
| G — Extended coherence                 | 0        | 0       | 0          |
| H — Security lint                      | 0        | 0       | 0          |
| **Total**                              | **0**    | **0**   | **2**      |

### CRITICAL

- None

### WARNING

- None

### SUGGESTION

1. **[E] Missing reconciliation note for entity-model D6 version normalization overlap**
   - **File:** `workspaces/boost/openspec/changes/ai-catalog-version-semantics/design.md` (line 54)
   - **Quote:** `normalizeAIAssetVersion (ai-catalog-entity-provider-sdk): SDK regex pass-through`
   - **Finding:** The sibling change `ai-catalog-entity-model` Decision 6 originally documented the SDK version normalization scheme with its 4-rule taxonomy. This change's 7-value classification taxonomy extends that claim. The sibling ownership map assigns "version normalization scheme" to entity-model D6, but no explicit reconciliation note distinguishes current-behavior documentation (entity-model) from future classification rules (version-semantics).
   - **Recommendation:** Add a reconciliation note in the Context section acknowledging that `ai-catalog-entity-model` D6 documented the SDK version normalization scheme and that this change's 7-value taxonomy extends, rather than overrides, that existing claim. An explicit cross-reference avoids ambiguity about which change owns current-behavior documentation versus future classification rules.
   - **Autofixable:** No

2. **[D] Scenario step references external work item instead of testable assertion**
   - **File:** `workspaces/boost/openspec/changes/ai-catalog-version-semantics/specs/ai-catalog-version-semantics/spec.md` (line 363)
   - **Quote:** `GIVEN RHDHPLAN-1508 defines version-scoped authorization requirements`
   - **Finding:** Per workspace `AGENTS.md` scenario step discipline, each GIVEN/WHEN/THEN bullet must be a testable assertion verifiable at runtime. The GIVEN clause references an external Jira work item (RHDHPLAN-1508) rather than stating a testable precondition.
   - **Recommendation:** Rewrite the GIVEN to describe a testable precondition, e.g., `GIVEN a policy system evaluates version-scoped authorization for AI catalog entities`. Move the RHDHPLAN-1508 cross-reference to prose above or below the scenario block.
   - **Autofixable:** Yes (single unambiguous rewrite)

---

**Audit clean (no CRITICAL)** — 0 CRITICAL, 0 WARNING, 2 SUGGESTION findings remain.

Fixes to one file can introduce new drift elsewhere — re-run the audit after resolving remaining findings.

### Disposition for the RHIDP-18850 ownership handoff

Source: [Fullsend run 47915927926](https://github.com/redhat-developer/rhdh-plugins/actions/runs/47915927926). The counts above preserve the actual independent result for the stated snapshot.

- S1: No change for this PR. The existing Context labels the legacy normalizers as current observed behavior; the opening maintainer-agreed contract labels the seven-value rules as future, unimplemented planning. The handoff edits only supersede duplicate provider tasks and resolve their owner. An additional historical entity-model link is optional traceability, not an ownership conflict introduced here. The accepted later SDK compatibility/normalization contract is not amended.
- S2: Valid inherited scenario-wording cleanup, deferred from this ownership PR. The cited scenario/spec file is unchanged by this PR. The issue concerns expressing an existing policy-consumer precondition as runtime-testable prose; it does not invalidate provider task supersession or add a missing policy requirement. No new policy/code scope is introduced to address it here.

The changed handoff has no remaining findings judged actionable for this PR. All 15 active version-semantics implementation tasks remain unchecked; superseded provider placeholders remain history and map to the workspace-qualified adoption tasks. No semantic contract or runtime implementation changes follow this audited snapshot.
