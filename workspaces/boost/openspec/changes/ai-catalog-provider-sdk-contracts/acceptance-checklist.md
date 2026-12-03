# Acceptance Checklist — RHIDP-18847

This is planning evidence for the [proposal](proposal.md), [design](design.md)
and five SDK capability specs. Final maintainer acceptance, an independent
OpenSpec audit, runtime qualification and architect approval are separate.
The [future tasks](tasks.md) remain unchecked and provisional for 1:1 coding
stories under RHIDP-18842 after prerequisite contracts are accepted.
Unchecked specification-acceptance items await the audit/grill-me pass; checked
quality gates record only completed documentation verification.

## Canonical Touchpoints

Change type: **docs-only** planning. No PRD, ADR or implemented long-lived
specification is modified. Sibling metadata/version/lifecycle/delta contracts
are consumed as inputs, not silently rewritten.

## Specification acceptance

- [ ] Shared annotation rules and per-kind upstream schema/mapping boundaries
      match the actual ai-catalog-common taxonomy (design Decision 1).
- [ ] Metadata/source Location rules preserve the accepted RHIDP-18844 contract.
- [ ] Classification, originals and parser context preserve RHIDP-18845,
      including full hashes, qualified digests, real calendar dates,
      leading-v and unknown/opaque distinctions; semver-like values remain
      unordered even when convertible for normalization (Decisions 2–3).
- [ ] The normalization table covers every scheme; changed existing behavior
      has a major-release migration, not a blanket additive claim.
- [ ] Native adapters use upstream page/context APIs and the incremental
      extension point; module scheduling, marks, pacing and mutations are not
      replaced by a full-list helper or required DeltaSyncManager usage.
- [ ] Additional source change-token state is distinguished from native
      pagination and unchanged legacy opaque CursorStore state.
- [ ] Legacy provider, store and delta helper signatures remain valid, including
      AsyncGenerator entities(), optional delta() and manager clearCursor().
- [ ] Public package/export/semver boundaries refer to existing packages and
      actual entry-point exports, with exhaustive-consumer compatibility assessed.
- [ ] Provider-wide completion includes all configured passive source Locations,
      including empty sources, with aggregation/partition migration explicit.
- [ ] OGX readiness stays in change-local design; canonical release specs remain
      untouched, and current readiness does not imply runtime conformance.
- [ ] Detailed safety stays RHIDP-18848; concrete adoption stays 18849/18850;
      architect/maintainer approvals remain pending unless evidenced.

## Review reconciliation

The scaffold cleanup selects spec-driven/draft and adds only real journal
history. The subsequent review reconciliation corrects classification and
normalization coverage, removes the invented full-list scan/pacing/required
refresh path, retains actual legacy APIs and moves temporary OGX gaps out of
the canonical-spec path. The active taxonomy package is ai-catalog-common;
Backstage baselines are Boost 1.57.4 and ai-integrations 1.54.6. Exact native
installation/host compatibility remains a qualification gate, not a result.

## Quality gates

- [x] OpenSpec validation and full workspace Prettier pass: `yarn openspec:validate`
      passed 20/20 changes; `yarn prettier:check` passed.
- [x] Relative links/heading fragments and capability/delta paths resolve:
      all 22 local Markdown links/fragments in this change were checked.
- [ ] Scenario steps are verifiable assertions; planning governance stays prose.
- [x] Original x.y future task IDs are preserved and all remain unchecked:
      all 36 match the previous revision; task 2.7 now explicitly tests the
      accepted unordered behavior for semver-like values.
- [x] No production code, runtime tests, package publication or coding Jira
      creation is included in this PR: the PR diff contains only OpenSpec
      planning artifacts and scaffold cleanup; no coding Jira was created.
