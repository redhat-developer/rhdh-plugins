# Acceptance Checklist — AI Catalog Version Semantics

Planning verification for RHIDP-18845. These checks confirm spec completeness
and planning quality. Implementation tasks are in [tasks.md](tasks.md).

The December 1 acceptance review and grill-me checked the planning content and
scope boundaries below. These checks concern specifications, not delivered
runtime behavior. All future implementation tasks remain unchecked. The prior
Fullsend audit was clean at its recorded snapshot; the revised artifacts need
a fresh independent audit before V-4 can be completed.

## Planning completeness

- [x] PC-1: All Jira AC input classes are covered in the version example matrix: SemVer, non-SemVer dotted numbers, full commits, algorithm-qualified OCI digests, dates, opaque/missing/ambiguous values, and mutable tags
- [x] PC-2: Each matrix row has original value, target scheme, and current normalized output (or notes explaining gaps for unhandled classes)
- [x] PC-3: Original-value preservation rules are defined: conditional presence, absent-when-source-absent, no invented data
- [x] PC-4: Declared version, verified artifact digest, derived fallback, and observation revision are distinguished with concrete examples
- [x] PC-5: Normalization collision classes are enumerated with example pairs
- [x] PC-6: Comparison constraints define within-scheme ordering and explicitly mark cross-scheme comparison as undefined
- [x] PC-7: Chronological ordering from hashes/digests is explicitly prohibited
- [x] PC-8: Normalized equality is explicitly not revision identity
- [x] PC-9: Asset identity versus revision identity distinction is documented
- [x] PC-10: RHDHPLAN-1508 version-policy coordination is documented without redesigning RBAC
- [x] PC-11: `0.0.0-unknown` versus `0.0.0+<digest-hex>` fallback divergence is documented with SemVer precedence implications
- [x] PC-12: Maintainer-agreed metadata keys have explicit placement and conditional rules; implementation remains deferred
- [x] PC-13: Frontend decisions are marked as pending

## Boundary verification

- [x] BV-1: No TypeScript, runtime migration, or package publication
- [x] BV-2: No coding Jira stories created
- [x] BV-3: SDK APIs deferred to RHIDP-18847
- [x] BV-4: Ingestion/safety deferred to RHIDP-18846/RHIDP-18848
- [x] BV-5: Adoption profiles deferred to RHIDP-18849/RHIDP-18850
- [x] BV-6: Observed behavior separated from target behavior in design and spec
- [x] BV-7: Accepted source/Location contracts from RHIDP-18843/RHIDP-18844 preserved, not overridden

## Cross-reference verification

- [x] XR-1: Proposal capabilities match spec file names
- [x] XR-2: Design decisions referenced in spec are present in design.md
- [x] XR-3: Active tasks.md implementation items are unchecked future code/conformance-test/code-documentation tasks; superseded OGX IDs are retained only as history
- [x] XR-4: Planning checks are in this file, not tasks.md

## Validation

- [x] V-1: OpenSpec CLI validation passes
- [x] V-2: Markdown formatting valid
- [x] V-3: Relative links resolve to existing files
- [ ] V-4: Independent audit pending for the December 1 grill-me revisions

## Acceptance evidence — December 1

- Proposal and design separate historical restoration/reconciliation from later
  SDK, incremental lifecycle/safety, and provider-adoption work. Jira reads
  confirmed RHIDP-15258/RHIDP-18759 as historical/baseline input and
  RHIDP-18839/RHIDP-18840/RHIDP-18842 as subsequent planning/implementation
  boundaries. No coding stories were created by this work.
- Design Decisions 1–2 and the corresponding spec requirements capture the
  agreed keys, documented whitespace cleanup, blank-version handling, source
  date formats without locale guessing, and valid supported digest formats.
- Design Decision 5 and the artifact-digest scenarios correct the previous
  normalized-record-hash claim against the actual OCI/NPX pipeline.
- Design Decisions 3–4 and 6 document collisions, comparison limits, and
  catalog versus revision identity. Existing version-derived MCP names and
  native recovery inputs remain unchanged; the later logical cross-version
  model belongs to 1507 and is consumed by 1508.
- Frontend decisions and SDK APIs remain deferred. Passive source Locations
  remain outside AI asset version annotation requirements.
- The observed-output matrix keeps separate current SDK and skills outputs;
  the additional classification boundary examples describe future semantics.
  Targeted checks passed: **17 observed-helper rows**, **28 local links**, and
  the date examples agree with their declared formats. OpenSpec validation
  passed **18/18**, full Boost Prettier and whitespace checks passed. These
  checks are not an independent audit verdict.
- All **22 future code/test/documentation tasks remain unchecked**. No runtime,
  package-publication, dependency, or custom schema/config changes are included.

## Independent audit history and freshness

The [Fullsend audit](https://github.com/redhat-developer/rhdh-plugins/pull/5750#issuecomment-7292926801)
initially reviewed `4f67f00b457f07032350d9f9a0879011178b1614` and reported
**0 critical findings, 2 warnings, and 1 suggestion**. After scope-touchpoint
and scenario-prose corrections, its rerun reviewed
`862f5cabf521de4975fc839d9089de7668adfe97` and reported **0 critical findings,
0 warnings, and 0 suggestions**.

That clean result applies to the recorded snapshot, before the December 1
grill-me revisions. The maintainer will review/sign/push these revisions and
request a fresh audit. V-4 remains unchecked until that current-artifact audit
is reviewed; the earlier clean result is not carried forward as a fresh pass.

## OGX ownership follow-up — December 6

RHIDP-18849 now defines the concrete OGX mappings and tests. Section 3 of
[tasks.md](tasks.md#3-provider-adoption--ogx-superseded) marks its three former
OGX items superseded and points to provider-adoption tasks 1.3, 2.2, 1.7 and 2.6.
The December 1 count above is historical: **19 active tasks remain unchecked**,
and the three superseded IDs must not create duplicate coding stories. The
version semantic contract and remaining task scopes are unchanged. This
ownership correction does not claim a new audit of this entire change.

## RHIDP-18850 ai-integrations ownership handoff

The earlier 22/19 counts are historical checkpoints. Provider-adoption now owns
all four section 4 placeholders through tasks 4.3–4.4/4.8, 5.4/5.8 and 6.7/6.8;
the old IDs are struck through and excluded from coding-story generation.
**15 active future tasks remain unchecked** in this version-semantics change.
Shared semantic contracts and runtime/canonical files are unchanged. MCP raw
version handling is specified in adoption D17; its stale open question is closed
as a planning ownership update. This handoff is not a new independent audit or
maintainer approval of RHIDP-18850.

### Workspace relocation of the RHIDP-18850 handoff

The section 4 supersession now targets
[ai-integrations tasks](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md), qualified by the full workspace path.
Its D17 profile and 33 tasks moved out of Boost; the 15 active shared version
tasks and semantic contracts are unchanged. Historical handoff/audit counts
above retain their recorded scope and do not certify the relocated change.

## RHIDP-18850 task-ownership handoff audit

[Fullsend run 47915927926](https://github.com/redhat-developer/rhdh-plugins/actions/runs/47915927926) audited revision `98e2109073`: 0 CRITICAL, 0 WARNING and 2 SUGGESTION. The [audit report](audit.md) preserves the actual findings and dispositions. Both observations predate the task-handoff edits: optional historical normalization traceability and an unchanged scenario's Jira-based precondition. Neither requires changing this PR's workspace-qualified supersession mappings.

All 15 active tasks remain unchecked. The seven superseded provider placeholders remain historical IDs, not duplicate coding-story inputs. No version semantic, source classification or runtime behavior changes were made during this audit cycle.

## SDK-owner consolidation — December 8

Issue #5874 supersedes seven duplicate entries in favor of their existing
owners in [SDK-contracts tasks](../ai-catalog-provider-sdk-contracts/tasks.md):
1.1 → 2.1–2.2, 1.2 → 2.3, 1.3 → 1.1, 2.3 → 2.6 (consuming 2.4), 2.4 → 2.6,
5.1 → 2.3, and 5.4 → 2.3/2.6. The original IDs and text are struck through,
not checked; nothing was implemented. SDK task 2.3 now names this change's
[version example matrix](design.md#version-example-matrix) and
[classification boundary examples](design.md#classification-boundary-examples),
and 2.6 names the whitespace-cleanup and missing/empty/whitespace-only cases.

**8 active future tasks remain unchecked:** 2.1, 2.2, 5.2, 5.3 and 6.1–6.4.
The seven provider supersessions in sections 3–4 are unchanged. The 22/19/15
counts, audit results and journal lines above describe their own revisions.
This mechanical handoff used targeted local checks, not a new independent
audit. Semantic rules, taxonomy and runtime behavior are unchanged.

## Remaining ownership handoff — December 9

Issue #5875 supersedes the remaining eight entries in [tasks.md](tasks.md):
2.1–2.2 → SDK 1.1 (now explicitly creating both annotation constants) with
export checks in SDK 1.5; 5.2 → SDK 2.5–2.6; 5.3 → SDK 2.5–2.6 plus A 6.5/6.7/6.8
and B 1.7 fixtures; 6.1 → SDK 6.1 (finalized by 8.5); 6.2 → SDK 8.5; 6.3 →
B 1.8, with an evidenced conditional for A docs; 6.4 → A 7.4, referenced from
SDK 8.5. Each superseded entry records its retained cases. **0 active local
implementation tasks remain**; that means delegated, not implemented. The
#5874 and provider supersessions are unchanged, and the 22/19/15/8 counts above
remain historical. The design, specification and example matrices remain the
semantic source. This ownership edit used targeted local checks, not a new
independent audit.
