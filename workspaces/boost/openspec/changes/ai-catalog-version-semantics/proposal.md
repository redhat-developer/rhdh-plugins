# Proposal: AI Catalog Version Semantics

## Why

[RHIDP-18845](https://redhat.atlassian.net/browse/RHIDP-18845), under
[RHIDP-18839](https://redhat.atlassian.net/browse/RHIDP-18839), needs a
version semantics contract covering scheme classification, original-value
preservation, normalization rules, collision/loss properties, and comparison
constraints. Current providers use two incompatible normalizers with different
fallback formats and no shared original-value annotation. Skills snapshots
retain a cleaned source token, and MCP keeps a native version annotation, but
common consumers cannot consistently recover those values or interpret lossy
normalized versions.

## What Changes

- Document current observed version behavior across all five provider classes
  and both normalizers (`normalizeAIAssetVersion` in the entity-provider SDK
  and `resolveVersion` in ai-skills-common), separating observed from proposed.
- Define a version scheme taxonomy covering SemVer, non-SemVer dotted numbers,
  full commit hashes, algorithm-qualified OCI digests, dates, opaque/missing
  values, and mutable tags, with an original/scheme/normalized example matrix.
- Specify the maintainer-agreed `rhdh.io/ai-asset-version-scheme` and
  `rhdh.io/ai-asset-version-original` keys, with placement, conditional presence,
  and scheme values. Their runtime implementation remains deferred.
- Allow documented whitespace cleanup before preserving the selected version
  token; treat missing, empty, and whitespace-only values as unknown.
- Require documented source formats for unambiguous calendar dates and valid
  supported algorithm formats for digests, without locale guessing.
- Define normalization collision, information loss, and comparison constraints.
  Establish that normalized equality is not revision identity and that
  chronological ordering cannot be inferred from hashes or digests.
- Distinguish declared versions, verified artifact digests, derived fallback
  strings, and source observation revisions.
- Distinguish asset identity from revision identity and coordinate
  RHDHPLAN-1508 version-policy consumers without redesigning RBAC.
- Document the `0.0.0-unknown` versus `0.0.0+<digest-hex>` fallback
  divergence and its compatibility implications.

## Capabilities

### New Capabilities

- `ai-catalog-version-semantics`: Version scheme classification,
  original-value preservation, normalization contract, comparison constraints,
  and agreed metadata keys for AI catalog asset versions.

### Modified Capabilities

None. This change specifies new contracts; it does not modify implemented
behavior.

## Non-goals

- Production code, TypeScript changes, runtime migration, or package
  publication.
- Creating coding Jira stories or invoking the apply workflow.
- Shared and per-kind provider SDK APIs — deferred to
  [RHIDP-18847](https://redhat.atlassian.net/browse/RHIDP-18847).
- Incremental ingestion lifecycle — deferred to
  [RHIDP-18846](https://redhat.atlassian.net/browse/RHIDP-18846).
- Recovery and safe-removal behavior — deferred to
  [RHIDP-18848](https://redhat.atlassian.net/browse/RHIDP-18848).
- Concrete provider adoption profiles — deferred to
  [RHIDP-18849](https://redhat.atlassian.net/browse/RHIDP-18849) /
  [RHIDP-18850](https://redhat.atlassian.net/browse/RHIDP-18850).
- Frontend version display, sorting, or filtering decisions.
- Unrelated cleanup or provider standardization beyond version semantics.

## Canonical Touchpoints

Change type: **docs-only** planning with current-behavior documentation corrections.

- Product PRDs under `specifications/prd/`: **None** modified.
- ADRs under `specifications/adr/`: **None** modified.
- Long-lived specifications under `openspec/specs/`: **None** modified. The
  [implemented OGX specification](../../specs/ogx-entity-provider/spec.md)
  remains the release behavior reference.
- [Annotation specification](../../../specifications/annotation-specification.md):
  clarify the observed SDK/skills fallback differences and SDK pass-through
  limits, and link to this change's version example matrix. The document's
  broader annotation/schema-alignment scope remains with
  [upstream-schema-alignment](../upstream-schema-alignment/proposal.md#annotation-specification-document);
  these corrections do not transfer ownership or present the new keys as
  implemented annotation requirements.

## Dependencies

- **Input:**
  [RHIDP-18843](https://redhat.atlassian.net/browse/RHIDP-18843) (provider
  inventory) — provides source/native version fields, hash/digest fallbacks,
  and versioned-vs-unversioned identity evidence.
- **Input:**
  [RHIDP-18844](https://redhat.atlassian.net/browse/RHIDP-18844) (metadata
  provenance) — establishes `rhdh.io/ai-asset-version` as a required
  annotation with non-empty-string validation; defers normalization rules to
  this change.
- **Coordinate RBAC version policy** with the
  [asset-version-policy](../ai-catalog-rbac-versioning-policy/specs/asset-version-policy/spec.md)
  specification under RHDHPLAN-1508.

## Impact

- `workspaces/boost/openspec/changes/ai-catalog-version-semantics/` — this
  change directory (new).
- `workspaces/boost/specifications/annotation-specification.md` — correct
  observed version normalization/fallback documentation and add cross-references
  to the version example matrix and fallback-divergence decision.
- No runtime code, plugin packages, dependencies, or configuration changes.
