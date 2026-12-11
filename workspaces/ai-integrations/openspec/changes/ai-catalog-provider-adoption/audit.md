## Audit Report: ai-catalog-provider-adoption

**Change:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/`
**Schema:** spec-driven | **Status:** draft
**Last audited:** 2026-12-11T19:42:00Z
**Audited revision:** `5f1aacbcd94b6b819c39502f8ad4a9d5979cd2c3`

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

#### S1 — [A] D18 identifier not propagated to proposal.md

**File:** `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/proposal.md` (line ~14)

> Relocate the source-grounded adoption profiles and design D12–D17 into this change

The proposal describes the December 11 D18 scope addition in substance (lines 32–35: startup ingestion options, explicit defaults, migration, source relations, shared SDK processor) and references RHIDP-19958, but never uses the identifier "D18" while every other artifact (design.md, tasks.md ×13, spec.md ×3, acceptance-checklist.md ×2, journal.jsonl) references D18 by name. The earlier decision range reference at line 14 says "D12–D17", which is now incomplete.

**Recommendation:** Add an explicit D18 reference in the What Changes section of `proposal.md`. Either update the decision range from "D12–D17" to "D12–D18" where the relocated decisions are described, or add a parenthetical D18 reference to the fifth bullet (lines 32–35) that describes the startup configuration and source-relation content. This aligns the proposal's decision-identifier coverage with the other artifacts.

**Autofixable:** Yes (if "D12–D18" is accepted as the correct current range)

---

### Auditor independence

This audit was performed by an isolated subagent with no access to authoring rationale. The auditor received only the artifact paths, condensed sibling ownership claims, convention document paths, and the A–H checklist.

### Verification notes

- **Requirement/scenario counts:** The spec contains 10 requirements and 41 scenarios (confirmed by heading count). The acceptance checklist's December 11 section correctly states "10 requirements / 41 scenarios" and "32 active coding tasks." Historical counts (36 scenarios post-grill, 35 after December 10) are explicitly dated as historical snapshots.
- **Task count:** 32 active unchecked tasks confirmed; retired task 7.5 is correctly marked with strikethrough and not counted as active.
- **D18 consistency:** All six native ingestion option names (`burstInterval`, `burstLength`, `restLength`, `backoff`, `rejectEmptySourceCollections`, `rejectRemovalsAbovePercentage`) are consistent between design D18 and the spec's "Configurable native ingestion options" requirement. Config paths match. Default timing tables match. Source-relation types (`sourcedFrom`/`sourceOf`) and processor name (`AIAssetSourceRelationsProcessor`) are consistent.
- **Provider names:** `ModelCatalogResourceEntityProvider:<config.id>`, `mcp-registry-provider`, `SkillsCatalogProvider:<config.id>` — consistent across design, spec, and tasks.
- **Category values:** `model-server`, `mcp-server`, `skill` — consistent between design D17 and spec.
- **Helper signatures:** `buildVersionAnnotations`, `validateAIAssetMetadata`, `validateSourceLocation` — consistent across all artifacts.
- **Location name recipe:** Tuples, hash algorithm and namespace rules match between design D17 and spec.
- **Sibling ownership reconciliation:** D14 and task 7.4 explicitly note reconciliation with the `mcp-registry-provider` capability owner; `oci-npx-skills-registry-demo` capability ownership is acknowledged in the task section 6 header and task 7.4.
- **Cross-workspace references:** Links to Boost contracts (metadata, version, lifecycle, SDK, safety) are relative-path references; they point to existing files in the checkout.

### Outcome

**Audit clean (no CRITICAL)** — 0 CRITICAL, 0 WARNING, 1 SUGGESTION finding remains.

Fixes to one file can introduce new drift elsewhere — re-run the audit after resolving remaining findings.

### Maintainer disposition — PR #5897

Source: [Fullsend audit run 48856398164](https://github.com/redhat-developer/rhdh-plugins/actions/runs/48856398164). The report above preserves the independent findings and audited revision; previous snapshots remain in git history.

- S1: added an explicit linked D18 reference to the proposal bullet describing startup configuration and visible source relations. The D12–D17 range remains unchanged because it correctly identifies the earlier relocated decisions; D18 was added later in this change.

This is a proposal cross-reference correction only. Requirements, design, task count and runtime behavior are unchanged; all 32 future coding tasks remain unchecked under RHIDP-19958. No further audit is warranted for this documentation-only correction. This disposition records the post-audit edit without claiming a new independent audit revision.

### Post-audit maintainer deployment-boundary correction — December 11

The maintainer confirmed that the existing release/export and dev-cluster
maintenance pipeline owns published-plugin rollout validation outside
RHIDP-19957/RHIDP-19958. The task/design/spec text now distinguishes that
operational work from required repository code, configuration, automated
development-host integration/recovery fixtures and documentation. Runtime
prerequisites and ingestion/source-relation safety are preserved. Deployment
defects become bugs or new Jiras; rollout is not a separate coding PR or a
story-completion gate. This correction supersedes earlier qualification-gate
wording without claiming an executed deployment or a fresh independent audit.
