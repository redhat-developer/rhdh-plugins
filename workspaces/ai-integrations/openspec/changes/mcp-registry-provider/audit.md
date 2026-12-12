# RHIDP-19958 native-provider handoff review

**Last audited:** 2026-12-12T01:07:49Z
**Scope:** The new native-adoption handoff banners in proposal/design/tasks
and the provider spec only. This limited local consistency review is not a
new Fullsend audit of the entire historical change.

The handoffs identify the original baseline and the accepted native adoption
owner, preserve historical task checkmarks, and make task 7.4 owner acceptance
pending. MCP native behavior has a reviewable canonical draft; skills stays
with its existing capability owner without a new canonical promotion. Source
mapping/integrity/connector ownership remains unchanged. Local relative links
and shipping/OCI scope were checked by the independent document verifier.

| Severity   | New handoff findings |
| ---------- | -------------------- |
| CRITICAL   | 0                    |
| WARNING    | 0                    |
| SUGGESTION | 0                    |

Earlier reports below are historical snapshots; their dates/counts apply to
the scope they describe, not a fresh full-change audit.

---

## Audit Report: mcp-registry-provider

**Last audited:** 2026-11-10T14:44:19Z (limited task-status reconciliation review)

**Previous full artifact audit:** 2026-09-15T18:03:43Z. Its findings and counts
below remain historical; this follow-up does not clear them.

### Task-status reconciliation follow-up (RHIDP-18761)

Compared the task checklist with the PR base and reviewed the 2026-11-09 journal
entries. Only completion checkboxes changed; task wording, acceptance criteria,
and design/specification contracts are unchanged. Pagination-contract mismatches,
paginated end-to-end coverage, and test execution remain open in the checklist.
This review records the status-only reconciliation, not a new full artifact or
implementation audit. No tests were run for this follow-up.

### Summary

| Category | CRITICAL | WARNING | SUGGESTION |
| -------- | -------- | ------- | ---------- |
| A        | 0        | 0       | 0          |
| B        | 0        | 0       | 0          |
| C        | 0        | 0       | 1          |
| D        | 0        | 0       | 1          |
| E        | 0        | 0       | 0          |
| F        | 0        | 0       | 0          |
| G        | 0        | 0       | 2          |
| H        | 0        | 0       | 1          |

### CRITICAL

- None

### WARNING

- None

### SUGGESTION

- **C** `openspec/changes/mcp-registry-provider/design.md:142` — `ingested entities are pruned on the next catalog reconciliation because they are provider-managed via locationKey`. Clarify rollback/lifecycle: after module removal or absent config (no provider, no empty full mutation), state whether orphaned entities linger, require an explicit empty mutation on shutdown, or depend on catalog reconciliation behavior—so operators know cleanup expectations.
- **D** `openspec/changes/mcp-registry-provider/proposal.md:1` — `# Proposal: MCP Registry Provider`. Shorten the proposal to under 500 words per `openspec/config.yaml` (currently ~996 words); keep ingestion intent and capability summary here and leave pagination, defaults, and error tiers in design.md and the capability spec.
- **G** `openspec/changes/mcp-registry-provider/design.md:96` — `For each server the provider calls the mapping transform, passing defaultOwner as the caller-override owner default and, when configured, baseName as the caller-override identity prefix`. In D5, name the sibling `mcp-registry-server-mapping` public entrypoint (function/module) and the caller-overrides object shape; reference it explicitly in task 5.1 so implementers can trace the cross-change contract without re-reading the sibling change.
- **G** `openspec/changes/mcp-registry-provider/tasks.md:1` — `After each completed task, commit the changes.`. `openspec/config.yaml` requires `journal.jsonl` turn bookending for load-bearing work; add a task or note in group 6 to emit `turn.start`/`turn.end` (and `artifact.revised`) via `scripts/openspec-journal.py` during apply, or drop the per-task commit comment if it is not repo policy.
- **H** `openspec/changes/mcp-registry-provider/design.md:138` — `Unauthenticated registry assumption — Auth is a non-goal`. Add a brief risk that operator-supplied `baseUrl` triggers server-side HTTP fetches (SSRF/classic egress); document that only trusted registry URLs should be configured until auth and allowlisting are in scope.
