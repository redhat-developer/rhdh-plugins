# Acceptance Checklist — AI Catalog Version Semantics

Planning verification for RHIDP-18845. These checks confirm spec completeness
and planning quality. Implementation tasks are in [tasks.md](tasks.md).

Unchecked PC, BV, and XR items await the planned acceptance review; they do
not assert that the corresponding content is missing. The initial independent
OpenSpec audit ran; its findings and pending rerun are recorded below (V-4).
These corrections do not complete the remaining acceptance checks or replace
the audit rerun. Check items only after recording the applicable verification
evidence.

## Planning completeness

- [x] PC-1: All Jira AC input classes are covered in the version example matrix: SemVer, non-SemVer dotted numbers, full commits, algorithm-qualified OCI digests, dates, opaque/missing/ambiguous values, and mutable tags
- [x] PC-2: Each matrix row has original value, proposed scheme, and current normalized output (or notes explaining gaps for unhandled classes)
- [ ] PC-3: Original-value preservation rules are defined: conditional presence, absent-when-source-absent, no invented data
- [ ] PC-4: Upstream artifact digest versus skill-record digest distinction is documented with concrete examples
- [x] PC-5: Normalization collision classes are enumerated with example pairs
- [ ] PC-6: Comparison constraints define within-scheme ordering and explicitly mark cross-scheme comparison as undefined
- [ ] PC-7: Chronological ordering from hashes/digests is explicitly prohibited
- [ ] PC-8: Normalized equality is explicitly not revision identity
- [ ] PC-9: Asset identity versus revision identity distinction is documented
- [ ] PC-10: RHDHPLAN-1508 version-policy coordination is documented without redesigning RBAC
- [ ] PC-11: `0.0.0-unknown` versus `0.0.0+<digest-hex>` fallback divergence is documented with SemVer precedence implications
- [ ] PC-12: Proposed metadata keys have explicit placement, required/optional rules, and pending-review status
- [ ] PC-13: Frontend decisions are marked as pending

## Boundary verification

- [ ] BV-1: No TypeScript, runtime migration, or package publication
- [ ] BV-2: No coding Jira stories created
- [ ] BV-3: SDK APIs deferred to RHIDP-18847
- [ ] BV-4: Ingestion/safety deferred to RHIDP-18846/RHIDP-18848
- [ ] BV-5: Adoption profiles deferred to RHIDP-18849/RHIDP-18850
- [ ] BV-6: Observed behavior separated from proposed behavior in design and spec
- [ ] BV-7: Accepted source/Location contracts from RHIDP-18843/RHIDP-18844 preserved, not overridden

## Cross-reference verification

- [x] XR-1: Proposal capabilities match spec file names
- [ ] XR-2: Design decisions referenced in spec are present in design.md
- [x] XR-3: tasks.md contains only unchecked provisional future code/conformance-test/code-documentation tasks
- [x] XR-4: Planning checks are in this file, not tasks.md

## Validation

- [x] V-1: OpenSpec CLI validation passes
- [x] V-2: Markdown formatting valid
- [x] V-3: Relative links resolve to existing files
- [ ] V-4: Independent audit rerun pending after initial findings were addressed

## Fullsend review reconciliation

This follow-up adds the missing observed-output matrix, proposes a single
leading-v classification rule, attributes collisions to the actual helper,
and exposes future-task prerequisites visibly. Proposed keys/rules still await
maintainer review; source Location contracts are unchanged. The initial
independent audit is recorded below; the broader local explore/grill-me pass
remains pending.

The matrix uses complete commit/digest fixtures and separate SDK/skills outputs.
The current SDK's narrow SemVer regex remains documented behavior, not a runtime
fix. Missing originals and record-digest-prefix collisions are not claimed to be
resolved by scheme/original metadata alone.

Verification of this follow-up:

- OpenSpec validation: **18/18 items passed**.
- Full Boost `yarn prettier:check` and `git diff --check`: **passed**.
- **14 local file/heading links** resolve.
- **17 matrix rows** match executed calls to the current helpers under the
  documented fixture conditions; full commit/digest lengths were checked.
- The local interaction journal validates without errors or warnings and records
  only this follow-up, not reconstructed Fullsend generation history.
- All **22 provisional future implementation tasks remain unchecked**. The
  custom schema/config scaffolding remains removed.
- Independent OpenSpec audit rerun remains pending; these focused checks do not
  replace it or complete the broader acceptance checklist.

## Initial independent audit and remediation

The [Fullsend audit](https://github.com/redhat-developer/rhdh-plugins/pull/5750#issuecomment-7292926801)
reviewed snapshot `4f67f00b457f07032350d9f9a0879011178b1614` and reported
**0 critical findings, 2 warnings, and 1 suggestion**. This follow-up records
the annotation-guide edits in proposal/design touchpoints and impact,
acknowledges the sibling change's broader ownership, and moves the RBAC scope
note out of the scenario steps. The maintainer will sign/push and rerun the
audit; these edits have not yet received an independent audit verdict.
