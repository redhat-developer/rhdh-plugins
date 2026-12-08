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
