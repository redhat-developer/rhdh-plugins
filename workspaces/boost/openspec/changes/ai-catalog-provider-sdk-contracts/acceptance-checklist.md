# Acceptance Checklist — RHIDP-18847

Implementation-status note (December 9, 2026): this file preserves the planning
acceptance evidence accepted at `9bdd4ec0ce40b57948195b1278b5c03081bd823c`.
Its docs-only scope and unchecked-task statements below describe that baseline.
[RHIDP-19956](https://redhat.atlassian.net/browse/RHIDP-19956) now delivers SDK
implementation; [tasks.md](tasks.md#tasks-ai-catalog-provider-sdk-contracts)
tracks current-release delivery, task 2.4's approved RHIDP-20014 deferral and
its later RHIDP-20014 delivery.
Checked planning evidence here does not
certify implemented behavior or runtime qualification.

This is planning evidence for the [proposal](proposal.md), [design](design.md)
and five SDK capability specs. Final maintainer acceptance, an independent
OpenSpec audit, runtime qualification and architect approval are separate.
The [future tasks](tasks.md) remain unchecked checklist items within one coding
story for this workspace-qualified execution change under RHIDP-18842 after
prerequisite contracts are accepted.
Checked specification items record artifact-level review against the accepted
sibling contracts and confirmed grill-me decisions, not runtime implementation
or architect approval. The PR records the current revision's independent audit;
artifact changes require a fresh run. Quality gates record documentation checks.

## Canonical Touchpoints

Change type: **docs-only** planning. No PRD, ADR or implemented long-lived
specification is modified. Sibling metadata/version/lifecycle/delta contracts
are consumed as inputs, not silently rewritten.

## Specification acceptance

- [x] Shared annotation rules and per-kind upstream schema/mapping boundaries
      match the actual ai-catalog-common taxonomy (design Decision 1).
- [x] Metadata/source Location rules preserve the accepted RHIDP-18844 contract.
- [x] Classification, originals and parser context preserve RHIDP-18845,
      including full hashes, qualified digests, real calendar dates,
      leading-v and unknown/opaque distinctions; semver-like values remain
      unordered even when convertible for normalization (Decisions 2–3).
- [x] The normalization table covers every scheme; changed existing behavior
      has a major-release migration, not a blanket additive claim.
- [x] The native adapter contract uses upstream page/context APIs and the incremental
      extension point; module scheduling, marks, pacing and mutations are not
      replaced by a full-list helper or required DeltaSyncManager usage.
- [x] Additional source change-token state is distinguished from native
      pagination and unchanged legacy opaque CursorStore state.
- [x] Specs retain legacy provider, store and delta helper signatures, including
      AsyncGenerator entities(), optional delta() and manager clearCursor().
- [x] Public package/export/semver boundaries refer to existing packages and
      actual entry-point exports, with exhaustive-consumer compatibility assessed.
- [x] The completion contract includes all configured passive source Locations,
      including empty sources, with aggregation/partition migration explicit.
- [x] OGX readiness stays in change-local design; canonical release specs remain
      untouched, and current readiness does not imply runtime conformance.
- [x] The RHIDP-18848 minimum safety contract is applied; concrete adoption
      and source-specific protocols stay 18849/18850. Architect/maintainer
      approvals remain pending unless evidenced.

## Confirmed contract review

The [target validation contract](specs/sdk-validation-contracts/spec.md#requirement-explicit-target-metadata-validation)
records explicit adopter selection, a separate `validateAIAssetMetadata` export,
shared builder/validator source context, failure for missing required date
format, and caller-owned warnings. Existing asset validation defaults remain
legacy-compatible; source Locations use their dedicated validator.

The [comparison contract](specs/sdk-version-integration/spec.md#requirement-comparison-within-scheme)
records independent operand context and the accepted whitespace/single-`v`
cleanup, with invalid inputs and unsupported ordering returning `undefined`.
Scenarios cover mixed-format dates, missing context, invalid tokens and mixed
legacy/target validation. Tasks 1.1, 1.5, 2.1, 2.6–2.7, 3.1–3.5 and 8.1–8.4
carry the associated future implementation/type/regression coverage.

## Review reconciliation

The scaffold cleanup selects spec-driven/draft and adds only real journal
history. The subsequent review reconciliation corrects classification and
normalization coverage, removes the invented full-list scan/pacing/required
refresh path, retains actual legacy APIs and moves temporary OGX gaps out of
the canonical-spec path. The active taxonomy package is ai-catalog-common;
Backstage baselines were then Boost 1.57.4 and ai-integrations 1.54.6; as of
2026-12-08 both workspaces declare 1.57.4. Exact native
installation/host compatibility remains a qualification gate, not a result.

## Quality gates

- [x] OpenSpec validation and full workspace Prettier pass: `yarn openspec:validate`
      passed 20/20 changes; `yarn prettier:check` passed.
- [x] Relative links/heading fragments and capability/delta paths resolve:
      all 25 local Markdown links/fragments in this change were checked.
- [x] Scenario steps are verifiable assertions; planning governance stays prose.
- [x] Original x.y future task IDs are preserved and all remain unchecked:
      all 36 match the pre-grill revision; wording now includes the accepted
      target validation, comparison context/cleanup and warning contracts.
- [x] No production code, runtime tests, package publication or coding Jira
      creation is included in this PR: the PR diff contains only OpenSpec
      planning artifacts and scaffold cleanup; no coding Jira was created.

## Version-semantics consolidation — December 8

Issue #5874 retires seven duplicate
[version-semantics tasks](../ai-catalog-version-semantics/tasks.md) in favor
of existing tasks here: 1.1 (export), 2.1–2.2 (type/classifier), 2.3
(classifier tests) and 2.6 (`buildVersionAnnotations`, consuming 2.4). Tasks
1.1, 2.3 and 2.6 gained precise references to the version example matrix,
classification boundaries and blank/original cases. No task was added,
renumbered or checked; all 36 IDs remain unchecked. The quality-gate results
above describe their own revision; this handoff is not a new audit.

## Implementation-ownership consolidation — December 9

Issue #5875 makes this list the SDK execution owner for shared
implementation, public surface, tests and code documentation. Task 5.1 is
superseded by 4.3 (struck through, not implemented). Existing tasks gained
back-references for transferred version, lifecycle and safety coverage: 1.1
now creates both version annotation constants and 1.5 checks their export;
2.5–2.6 carry the collision and identity limits; 3.5/4.6/8.4 are distinct
layers of one shared conformance fixture set; 4.1–4.5 carry the source-token
and legacy-helper cases; 1.3/1.4/5.3/6.1/6.3/7.1/8.5 own the consolidated
documentation chapters. **35 active tasks remain, all unchecked**; no ID was
added or renumbered. The tasks header now records one coding story per
workspace-qualified execution change and the dependency gates (SDK blocks B
and A; SDK completion does not depend on them). The current proposal and
checklist introduction use the same model. Historical checked records retain
their original scope. This ownership edit used targeted local
checks, not a new audit.
