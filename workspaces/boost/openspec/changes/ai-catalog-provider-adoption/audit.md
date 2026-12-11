## Audit Report: ai-catalog-provider-adoption

**Last audited:** 2026-12-11T18:54:11Z
**Audited revision:** `5f1aacbcd94b6b819c39502f8ad4a9d5979cd2c3`
**Change directory:** `workspaces/boost/openspec/changes/ai-catalog-provider-adoption/`
**Capabilities:** `ai-catalog-provider-adoption` (planning), `ogx-entity-provider` (MODIFIED), `ai-catalog-entity-extensions` (ADDED source-relations)

### Summary

| Category                             | CRITICAL | WARNING | SUGGESTION |
| ------------------------------------ | -------- | ------- | ---------- |
| A Entity propagation                 | 0        | 0       | 0          |
| B Enum / vocabulary                  | 0        | 0       | 0          |
| C Semantic contradiction             | 0        | 0       | 0          |
| D Codebase & convention grounding    | 0        | 1       | 0          |
| E Namespace & cross-change ownership | 0        | 0       | 0          |
| F Template/copy-paste residue        | 0        | 0       | 0          |
| G Extended coherence                 | 0        | 0       | 1          |
| H Security lint                      | 0        | 0       | 0          |

All eight audit categories were evaluated against the complete artifact set and 18 sibling ownership claims across 3 workspaces (14 Boost, 4 ai-integrations). No category ran degraded. The independent auditor subagent returned valid, parseable findings.

### CRITICAL

- None

### WARNING

- **[D] Broken link to deleted `ogx-provider-adoption/spec.md` in SDK README** (`workspaces/boost/plugins/ai-catalog-entity-provider-sdk/README.md`, line 590)
  Quote: `[OGX adoption profile](../../openspec/changes/ai-catalog-provider-adoption/specs/ogx-provider-adoption/spec.md)`
  The SDK README references the old `specs/ogx-provider-adoption/spec.md` path, which was deleted in this PR when RHIDP-19957 consolidated the OGX profile into the existing `ogx-entity-provider` capability (design D18). The file no longer exists at HEAD; the link is broken.
  **Recommendation:** Update the link target from `specs/ogx-provider-adoption/spec.md` to `specs/ogx-entity-provider/spec.md` to match the consolidated canonical capability path. Autofixable: yes.

### SUGGESTION

- **[G] Source-relations frontend card has no numbered implementation task** (`workspaces/boost/openspec/changes/ai-catalog-provider-adoption/tasks.md`, line 108)
  Quote: `source-relations entity card provides navigation in both directions`
  The proposal claims `ai-catalog-entity-extensions` as a MODIFIED capability (ADDED source-relations), and the delta spec at `specs/ai-catalog-entity-extensions/spec.md` defines 3 frontend card scenarios (asset source link, source asset links, unrelated entity). The card is implemented (`SourceRelationsCard.tsx` exists), but all 19 active tasks in `tasks.md` cover OGX backend provider work (1.x model, 2.x agent, 3.x cutover/integration). The December 11 maintainer source-navigation correction section mentions the card but assigns no task ID.
  **Recommendation:** Consider adding a task item (e.g. 3.5) for the AI Catalog source-relations card, or document in the December 11 section that its implementation is tracked outside the OGX task list with a cross-reference to the owning work item. Autofixable: no.

---

**Audit clean (no CRITICAL)** — 0 CRITICAL, 1 WARNING, 1 SUGGESTION.

Fixes to one file can introduce new drift elsewhere — re-run the audit after resolving remaining findings.

### Maintainer disposition — PR #5897

Source: [Fullsend audit run 48850177213](https://github.com/redhat-developer/rhdh-plugins/actions/runs/48850177213). The counts and revision above preserve the independent result. Previous snapshots remain in git history.

- D warning: corrected the SDK README link to `specs/ogx-entity-provider/spec.md`, the consolidated OGX capability.
- G suggestion: the December 11 source-navigation section in `tasks.md` now explicitly identifies RHIDP-19957 / PR #5897 as the owner of the delivered frontend card, tests and documentation outside the 19-task OGX provider checklist, and links its capability delta. No new provider task or completion mark is introduced.

These are a link repair and implementation-traceability clarification only. They do not change runtime behavior, requirements, task ownership or the remaining dynamic-host qualification gate. They do not warrant another Boost audit; the ai-integrations planning audit proceeds separately.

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
