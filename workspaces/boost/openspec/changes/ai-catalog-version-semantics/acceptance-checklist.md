# Acceptance Checklist — AI Catalog Version Semantics

Planning verification for RHIDP-18845. These checks confirm spec completeness
and planning quality. Implementation tasks are in [tasks.md](tasks.md).

## Planning completeness

- [ ] PC-1: All Jira AC input classes are covered in the version example matrix: SemVer, non-SemVer dotted numbers, full commits, algorithm-qualified OCI digests, dates, opaque/missing/ambiguous values, and mutable tags
- [ ] PC-2: Each matrix row has original value, proposed scheme, and current normalized output (or notes explaining gaps for unhandled classes)
- [ ] PC-3: Original-value preservation rules are defined: conditional presence, absent-when-source-absent, no invented data
- [ ] PC-4: Upstream artifact digest versus skill-record digest distinction is documented with concrete examples
- [ ] PC-5: Normalization collision classes are enumerated with example pairs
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

- [ ] XR-1: Proposal capabilities match spec file names
- [ ] XR-2: Design decisions referenced in spec are present in design.md
- [ ] XR-3: tasks.md contains only unchecked provisional future code/conformance-test/code-documentation tasks
- [ ] XR-4: Planning checks are in this file, not tasks.md

## Validation

- [ ] V-1: OpenSpec CLI validation passes
- [ ] V-2: Markdown formatting valid
- [ ] V-3: Relative links resolve to existing files
- [ ] V-4: Independent audit pending until run
