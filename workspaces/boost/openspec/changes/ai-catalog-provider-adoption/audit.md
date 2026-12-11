## Audit Report: ai-catalog-provider-adoption

**Change:** `workspaces/boost/openspec/changes/ai-catalog-provider-adoption/`
**Schema:** spec-driven | **Status:** draft
**Last audited:** 2026-12-11T03:45:12Z
**Audited revision:** `039d74d6a69232e5df4555cfbdb50954fce11619`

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
| SUGGESTION | 2     |

### CRITICAL

- None

### WARNING

- None

### SUGGESTION

#### S1 — [C] design.md Canonical Touchpoints stale after RHIDP-19957 implementation

**File:** `workspaces/boost/openspec/changes/ai-catalog-provider-adoption/design.md` (line 46)

> Change type: **docs-only** planning. No canonical document updates in this spec-only change.

The design.md Canonical Touchpoints section still declares "docs-only planning" and states "Long-lived specifications under `openspec/specs/`: **None** modified in this spec-only change. ... Implementation task 3.3 specifies a future update after code delivery; it is not performed here." However, task 3.3 is now open with reconciled artifacts in this PR, and design D18 (in this same file) explicitly describes consolidating the profile into the canonical `ogx-entity-provider` capability. The proposal.md touchpoints have been updated to reflect this ("the existing OGX specification now describes the delivered native behavior"), creating an inconsistency between the design and proposal touchpoint sections.

**Recommendation:** Update the design.md Canonical Touchpoints section to acknowledge that RHIDP-19957 modifies the canonical OGX specification at `openspec/specs/ogx-entity-provider/spec.md`, consistent with the proposal’s updated touchpoints and design D18’s reconciliation details.

**Autofixable:** No (judgment call on wording)

---

#### S2 — [C] acceptance-checklist.md Canonical Touchpoints stale after RHIDP-19957 implementation

**File:** `workspaces/boost/openspec/changes/ai-catalog-provider-adoption/acceptance-checklist.md` (line 30)

> Change type: **docs-only** planning. No canonical document updates.

The acceptance-checklist.md Canonical Touchpoints section declares "docs-only planning" with "None modified" for long-lived specs. This is inconsistent with the proposal’s updated touchpoints and with the RHIDP-19957 implementation reconciliation section at the bottom of the same file (lines 419–433), which acknowledges the canonical behavior and delta requirements are reconciled.

**Recommendation:** Update the acceptance-checklist.md Canonical Touchpoints section to reflect the RHIDP-19957 canonical OGX spec modification, consistent with the proposal touchpoints and the reconciliation section already in this file.

**Autofixable:** No (judgment call on wording)

---

### Auditor context

The independent auditor was an isolated general-purpose subagent that received only the artifact paths, condensed sibling ownership claims from 14 active Boost sibling changes and 4 ai-integrations sibling changes, convention document paths, and the A–H checklist. No authoring rationale was provided. All eight audit categories were evaluated; none ran degraded.

No ownership conflicts were detected between this change’s claims (`ai-catalog-provider-adoption`, `ogx-entity-provider`) and the sibling map. The change explicitly consumes the sibling contracts (RHIDP-18844 through RHIDP-18848) as inputs via D3/D6–D11 references and assigns profile ownership to RHIDP-18849 (OGX, local) and RHIDP-18850 (ai-integrations counterpart). The linked ai-integrations counterpart at `workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/` is correctly treated as a separate workspace change, not a Boost capability or duplicate spec.

The canonical OGX spec at `openspec/specs/ogx-entity-provider/spec.md` and the change-local delta at `specs/ogx-entity-provider/spec.md` are consistent in all requirement bodies and scenario steps, confirming task 3.3’s reconciliation. The old `specs/ogx-provider-adoption/spec.md` has been correctly removed; no duplicate adoption capability is introduced.

This PR includes both OpenSpec artifact changes and runtime implementation changes (native OGX providers, SDK integration, tests, canonical spec update, changeset). The audit covers cross-artifact consistency of the OpenSpec artifacts; runtime code correctness is outside the OpenSpec audit scope.

---

**Audit clean (no CRITICAL)**

No CRITICAL or WARNING findings remain. Two SUGGESTIONs are advisory — both concern stale Canonical Touchpoints sections in design.md and acceptance-checklist.md that have not been updated to reflect RHIDP-19957’s canonical OGX spec modification, while the proposal.md touchpoints and design D18 already acknowledge it. This audit is advisory output; it does not gate `/openspec-apply-change` or `/openspec-archive-change`.

Fixes to one file can introduce new drift elsewhere — re-run the audit after resolving remaining findings.

### Maintainer-authorized disposition — PR #5897

Source: [Fullsend audit](https://github.com/redhat-developer/rhdh-plugins/pull/5897#issuecomment-7603085185), [successful retry run 48705176381](https://github.com/redhat-developer/rhdh-plugins/actions/runs/48705176381). Counts and findings above preserve the independent result at the recorded revision. The prior attempt (48703491182) failed GitHub connectivity preflight before the agent; its artifact contained no recoverable audit result and supplies no audit coverage.

- S1: Updated design.md Canonical Touchpoints to distinguish the completed planning stage from RHIDP-19957's actual canonical OGX modification and D18 reconciliation, retaining owner-review and 3.4 qualification gates.
- S2: Updated the acceptance-checklist.md touchpoints consistently, preserving historical planning acceptance as historical evidence and linking this independent snapshot.

These corrections change only scope-summary/evidence wording; runtime behavior, requirement bodies, task ownership and completion gates are unchanged. No additional audit is warranted solely for these two summary corrections and report/journal updates. The canonical and delta requirement bodies remain aligned; 1.7/2.6 tests are complete, 3.2's remaining fixtures are present with its overall 3.4 gate retained, and 3.3 artifacts await maintainer acceptance. Actual RHDH dynamic export/host qualification remains a separate PR under RHIDP-19957.

### December 11 uncommitted native-configuration addition

The maintainer subsequently requested functional YAML controls for native
OGX burst, backoff and removal options. The schema, reader, registration,
examples and canonical/delta requirements now describe those controls with
the previous defaults preserved. This is an explicit contract addition;
the independent audit above certifies its recorded earlier revision only.

Local verification: 86 OGX tests in 7 suites pass, including startup-option
forwarding, unchanged/partial defaults, invalid configuration and schema
visibility. Typecheck, API reports, package lint/build, app-config validation
and OpenSpec validation (21/21) pass. These are local checks, not a new
independent audit or RHDH host qualification. The addition remains uncommitted
for maintainer testing and review.

## December 11 local source-navigation verification

Maintainer-requested addition after the prior Fullsend audit: shared SDK
`AIAssetSourceRelationsProcessor`, common relation constants, OGX host
registration and an AI Catalog source-relations card. These changes are local
and uncommitted; earlier Fullsend results do not certify them.

The existing real OGX catalog/SQLite startup fixture first reproduced missing
relations, then passed with asset-to-Location and inverse relations for both
OGX kinds. A shared catalog fixture verifies source replacement and asset
delete cleanup without removing configured source Locations. Frontend tests
verify real routed links in both directions, duplicate suppression and omission
for unrelated entities.

Local package suites pass: OGX 86, SDK 448, AI Catalog 216 and common 27 tests
(777 total). Workspace TypeScript, all four package lints, SDK/frontend/OGX
builds, generated API report checks and 21/21 OpenSpec items pass. Canonical OGX
and frontend requirement bodies match their change-local deltas. Journals are
append-only. A live browser verification was not available because the local
frontend was not listening on port 3000; the maintainer's restarted development
host remains the manual UI check. No dynamic-host qualification gate is closed
by this local verification.
