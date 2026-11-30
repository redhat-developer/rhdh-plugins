# Design: AI Catalog Version Semantics

> **Proposed target contract — pending maintainer review.** Candidate keys and
> version rules below are not accepted or implemented merely because the draft
> uses normative language. Current-helper observations are identified separately.

## Canonical Touchpoints

Change type: **docs-only** planning with current-behavior documentation corrections.

- Product PRDs under `specifications/prd/`: **None** modified.
- ADRs under `specifications/adr/`: **None** modified.
- Long-lived specifications under `openspec/specs/`: **None** modified. The
  [implemented OGX specification](../../specs/ogx-entity-provider/spec.md)
  remains the release behavior reference.
- [Annotation specification](../../../specifications/annotation-specification.md):
  clarify the observed SDK/skills fallback differences and SDK pass-through
  limits, and add matrix/decision cross-references. This intentionally updates
  the document covered by
  [upstream-schema-alignment](../upstream-schema-alignment/proposal.md#annotation-specification-document)
  without transferring its broader annotation/schema-alignment ownership or
  changing entity mappings. The proposed metadata keys remain pending review;
  this correction does not add them to the current annotation contract.

## Context

[RHIDP-18845](https://redhat.atlassian.net/browse/RHIDP-18845) specifies
version semantics for AI Catalog entities under RHDHPLAN-1507. The
[provider inventory](../ai-catalog-provider-adoption/provider-inventory.md)
(RHIDP-18843) documents the current state: five entity providers across two
workspaces with two incompatible version normalizers and no original-value
preservation.

The [metadata provenance contract](../ai-catalog-metadata-provenance/design.md)
(RHIDP-18844) established `rhdh.io/ai-asset-version` as a required annotation
with non-empty-string validation, deferring normalization rules to this change.

**Current observed version behavior** (inspected at provider inventory
revision `719a89f8061b0ee7f232451e47629d5ef60eea6e`, revalidated at
`8af3d2f4e0dbbf57b8425c688a02551f82289c4a`):

| Provider       | Version source                   | Normalizer used           | Fallback                   | Original preserved |
| -------------- | -------------------------------- | ------------------------- | -------------------------- | ------------------ |
| OGX model      | `config.serverVersion`           | `normalizeAIAssetVersion` | `0.0.0-unknown`            | No                 |
| OGX agent      | `agent.version` from config      | `normalizeAIAssetVersion` | `0.0.0-unknown`            | No                 |
| Model catalog  | Source API annotations           | None (SDK not adopted)    | No guaranteed version      | N/A                |
| MCP registry   | `doc.version` from registry JSON | None (native annotation)  | Required field, no default | Raw value kept     |
| Skills catalog | `record.version` from snapshot   | `resolveVersion`          | `0.0.0+<12 hex of digest>` | No                 |

**Two normalizer implementations exist:**

1. **`normalizeAIAssetVersion`** (`ai-catalog-entity-provider-sdk`):
   SemVer pass-through, date → `0.0.0-YYYYMMDD`, short commit hash (7–12
   hex) → `0.0.0-<hash>`, fallback → `0.0.0-unknown` with warning.
   Source: [`normalizeAIAssetVersion.ts`](../../../plugins/ai-catalog-entity-provider-sdk/src/normalizeAIAssetVersion.ts).

2. **`resolveVersion`** (`ai-skills-common`):
   Removes one leading `v`, validates SemVer (including pre-release and build
   metadata), fallback → `0.0.0+<first 12 hex of record.digest>`. Requires a
   valid `sha256:<64 hex>` digest.
   Source: [`catalog-helpers.ts`](../../../../ai-integrations/plugins/ai-skills-common/src/catalog-helpers.ts).

The two normalizers diverge in fallback format: pre-release (`-unknown`)
versus build metadata (`+<hex>`). Under SemVer precedence, these are not
equal. Neither preserves the original value or records the scheme.

## Goals

- Document the complete version input space (SemVer, non-SemVer dotted,
  full commits, algorithm-qualified OCI digests, dates, opaque/mutable tags,
  missing/unknown values) with an original/scheme/normalized example matrix.
- Classify each version input into a scheme taxonomy that enables consumers
  to interpret and compare versions appropriately.
- Propose metadata keys for original-value preservation and scheme
  classification, with explicit required/optional rules.
- Define normalization collision, information loss, and comparison
  constraints.
- Distinguish upstream artifact digests from derived skill-record digests.
- Distinguish asset identity from revision identity and document
  RHDHPLAN-1508 version-policy coordination.
- Document the `0.0.0-unknown` versus `0.0.0+<digest-hex>` divergence.

## Non-Goals

- Production code, TypeScript changes, runtime migration, package
  publication, or coding Jira stories.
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
- Selecting a unified normalizer or proposing a reconciled fallback format.
- Proposing new entity kinds, additional AI asset annotations beyond version
  semantics, or modifying the existing annotation-scheme taxonomy.

## Decisions

### Decision 1: Seven-value scheme taxonomy

A version's scheme is a syntactic classification of the original
supplied value. Seven scheme values cover the observed input space plus
the classes identified in the Jira AC:

| Scheme value  | Pattern                                                   | Examples                          |
| ------------- | --------------------------------------------------------- | --------------------------------- |
| `semver`      | Valid SemVer, optionally decorated with one lowercase `v` | `1.2.3`, `2.0.0-beta.1`, `v1.2.3` |
| `semver-like` | Dotted numeric, not full SemVer                           | `2.1`, `10.3.4.2`                 |
| `commit`      | Full 40-character lowercase hexadecimal                   | `a1b2c3d4...` (40 chars)          |
| `digest`      | Algorithm-qualified `<alg>:<hex>`                         | `sha256:abcdef...` (64 hex)       |
| `date`        | `YYYYMMDD` or `YYYY-MM-DD`                                | `20260708`, `2026-07-08`          |
| `opaque`      | Non-empty, none of the above                              | `latest`, `stable`, `custom-v2`   |
| `unknown`     | Empty, missing, absent                                    | `""`, `undefined`                 |

**Rationale:** The taxonomy reflects the actual variety seen across the five
providers and the Jira AC's explicit input classes. Each value defines a
distinct comparison and ordering domain. `semver-like` captures dotted-numeric
versions that are common in upstream registries but do not satisfy full SemVer.
`opaque` captures mutable tags and free-form strings that are not version
identifiers.

**Proposed leading-v rule:** If removing exactly one leading lowercase `v`
yields valid SemVer, classify the supplied value as `semver`, keeping the exact
supplied original available. This is a classification rule, not a requirement
to change either existing normalizer. `vv1.2.3` does not satisfy it. Prefix
handling for comparison/normalization must not discard the supplied original.

**Short hex strings (7–12 characters):** The existing SDK normalizer treats
these as commit hashes after its date checks. The proposed full-length `commit`
rule does not match short `deadbeef`, which falls to `opaque` by exclusion;
that syntactic label does not establish the source's semantic intent. This
neither changes today's SDK heuristic nor expands a short token into an
invented full commit. Final SDK/profile handling remains future work.

**Alternative considered:** A three-value taxonomy (`semver`, `hash`,
`other`). Too coarse to distinguish dates, digests, and mutable tags, all of
which have different comparison and ordering properties.

### Version example matrix

The scheme column is a **proposed classification**, not current provider output.
The two output columns are observed calls to the current helpers, not a selected
future normalized representation. All skills calls use the same valid derived
record digest:
`sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef`.
That fixture is distinct from the upstream OCI artifact digest in the table.
Provider profiles may supply other inputs; these calls are not a claim that
all providers currently invoke either helper or publish the proposed keys.

| Input class                  | Original supplied value                                                   | Proposed scheme | Current SDK output                   | Current skills output |
| ---------------------------- | ------------------------------------------------------------------------- | --------------- | ------------------------------------ | --------------------- |
| SemVer                       | `1.2.3`                                                                   | `semver`        | `1.2.3`                              | `1.2.3`               |
| SemVer prerelease            | `2.1.0-rc.1`                                                              | `semver`        | `2.1.0-rc.1`                         | `2.1.0-rc.1`          |
| SemVer build metadata        | `1.2.3+build.1`                                                           | `semver`        | `0.0.0-unknown`                      | `1.2.3+build.1`       |
| SemVer hyphenated prerelease | `1.2.3-alpha-1`                                                           | `semver`        | `0.0.0-unknown`                      | `1.2.3-alpha-1`       |
| Decorated SemVer             | `v1.2.3`                                                                  | `semver`        | `0.0.0-unknown`                      | `1.2.3`               |
| Two-part dotted              | `2.1`                                                                     | `semver-like`   | `0.0.0-unknown`                      | `0.0.0+0123456789ab`  |
| Four-part dotted             | `10.3.4.2`                                                                | `semver-like`   | `0.0.0-unknown`                      | `0.0.0+0123456789ab`  |
| Full commit                  | `a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2`                                | `commit`        | `0.0.0-unknown`                      | `0.0.0+0123456789ab`  |
| OCI artifact digest          | `sha256:abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890` | `digest`        | `0.0.0-unknown`                      | `0.0.0+0123456789ab`  |
| Compact date                 | `20260708`                                                                | `date`          | `0.0.0-20260708`                     | `0.0.0+0123456789ab`  |
| Dashed date                  | `2026-07-08`                                                              | `date`          | `0.0.0-20260708`                     | `0.0.0+0123456789ab`  |
| Opaque identifier            | `custom-v2`                                                               | `opaque`        | `0.0.0-unknown`                      | `0.0.0+0123456789ab`  |
| Mutable tag                  | `latest`                                                                  | `opaque`        | `0.0.0-unknown`                      | `0.0.0+0123456789ab`  |
| Mutable tag                  | `stable`                                                                  | `opaque`        | `0.0.0-unknown`                      | `0.0.0+0123456789ab`  |
| Ambiguous short hex          | `deadbeef`                                                                | `opaque`        | `0.0.0-deadbeef`                     | `0.0.0+0123456789ab`  |
| Empty supplied string        | `""`                                                                      | `unknown`       | `0.0.0-unknown`                      | `0.0.0+0123456789ab`  |
| Absent source value          | _(absent)_                                                                | `unknown`       | Not called: helper requires a string | `0.0.0+0123456789ab`  |

Original values above are literal, complete inputs; full commits and digests are
not abbreviated. The absent row supplies `undefined` only to `resolveVersion`;
`normalizeAIAssetVersion` requires a string, so its provider must first decide
what input to supply. No missing upstream version is fabricated in this matrix.
A caller-supplied unknown sentinel is a compatibility input, not an original
version reported by the source.

A leading `v` does not make the current SDK strip that prefix. Likewise, a
strictly valid SemVer scheme does not imply the SDK's narrower regex preserves
the value: build metadata and hyphenated prereleases fall back to unknown today.
These are compatibility observations, not runtime changes. The eventual
normalization/API and adoption decisions remain RHIDP-18847 and
RHIDP-18849/RHIDP-18850 responsibilities.

### Decision 2: Two new annotation keys for original value and scheme

| Key                           | Type   | Placement  | Condition                                             |
| ----------------------------- | ------ | ---------- | ----------------------------------------------------- |
| `rhdh.io/ai-version-scheme`   | string | annotation | Required for adopting providers                       |
| `rhdh.io/ai-version-original` | string | annotation | Required when original ≠ normalized; absent otherwise |

**Rationale:** Annotations are the established metadata surface for AI asset
attributes. Two keys keep the contract narrow. The conditional rule for
`rhdh.io/ai-version-original` avoids redundancy when the SemVer value passes
through unchanged, while ensuring every lossy transformation is recoverable.

The scheme annotation is populated from the original value, not the normalized
form. When the original is absent (source provides no version), scheme is
`unknown` and the original annotation is absent (not empty string).

**Key naming:** The proposed keys deliberately use `rhdh.io/ai-version-*`
rather than the baseline `rhdh.io/ai-asset-*` prefix. They share the existing
annotation metadata surface, while grouping scheme and original-value details
separately from the required asset category, version, and source annotations.
This naming proposal does not rename or extend the baseline annotation trio.

**Alternative considered:** Store original and scheme in `spec` fields or
`metadata.labels`. Labels are constrained to 63 characters and cannot hold
long digests. `spec` fields are kind-specific; annotations apply to all entity
kinds.

**Status: Pending maintainer review.** These keys are not implemented by this
planning change. SDK integration belongs to RHIDP-18847. Once accepted, the
future code-documentation work must reconcile the annotation specification
with the final contract without presenting proposed keys as implemented now;
see [future code documentation tasks](tasks.md#6-code-documentation).

### Decision 3: Normalization is lossy — collision documentation

Normalization can collapse distinct inputs; the following observations are
specific to the named helper and the matrix fixtures:

1. **SDK unknown collapse — `normalizeAIAssetVersion`:** `latest`, `stable`,
   `custom-v2`, and an empty string produce `0.0.0-unknown`. Valid SemVer
   `1.2.3+build.1` and `1.2.3-alpha-1` also reach this fallback because the
   helper's regex is narrower than SemVer. A missing value requires an explicit
   provider-supplied string; this helper does not accept `undefined`.
2. **SDK date-format collapse — `normalizeAIAssetVersion`:** `20260708` and
   `2026-07-08` both produce `0.0.0-20260708`. This is not a property of
   `resolveVersion`, which instead uses the supplied record-digest fallback
   for either date-shaped string.
3. **Skills digest-prefix collision — `resolveVersion`:** With no valid
   declared version, different full record digests sharing the first 12 hex
   digits yield the same `0.0.0+<hex>`. The full locally derived digest remains
   distinct from an upstream version or OCI artifact digest.
4. **Skills leading-v collapse — `resolveVersion`:** `v1.2.3` and `1.2.3`
   both produce `1.2.3`. The current SDK does not exhibit this pairwise
   collision: it produces unknown for the former and `1.2.3` for the latter.

**Rationale:** Original/scheme metadata can distinguish transformed supplied
strings; it does not guarantee unique revision identity. In particular, two
unversioned skill records can both have absent originals and `unknown` schemes
while their distinct full record digests share a 12-character prefix. Mutable
tags can also retain the same original while content changes. Full content or
source-revision evidence must remain separate; its SDK/profile representation
belongs to RHIDP-18847/RHIDP-18850. No new revision-identity field is selected
here, and normalized equality is never sufficient proof of equal revisions.

**Alternative considered:** Define a collision-free normalization that includes
the scheme as a prefix. This would break backward compatibility with existing
consumers of `rhdh.io/ai-asset-version` and is deferred to RHIDP-18847.

### Decision 4: Comparison constraints by scheme

Version comparison is defined within a scheme, not across schemes.

| Scheme        | Ordering                                           |
| ------------- | -------------------------------------------------- |
| `semver`      | SemVer precedence rules (semver.org §11)           |
| `semver-like` | No ordering defined (too varied for a single rule) |
| `commit`      | No ordering (hashes have no inherent chronology)   |
| `digest`      | No ordering (content-addressable, no chronology)   |
| `date`        | Chronological ordering by date value               |
| `opaque`      | No ordering                                        |
| `unknown`     | No ordering                                        |

**Cross-scheme:** No ordering is defined between different schemes. A consumer
MUST NOT infer one by comparing their normalized fallback strings. Within a
scheme, comparison needs recoverable source values; a lossy SDK unknown
sentinel is not the source's SemVer precedence value. Exact shared comparison
APIs remain with RHIDP-18847.

**Rationale:** Only SemVer and date schemes have well-defined ordering.
Commit hashes and digests are content-addressable identifiers; lexicographic
ordering of hex strings does not imply chronology. Opaque and unknown values
are not ordered by definition.

**Alternative considered:** Define a total order across all schemes using
scheme as a primary sort key. This would be arbitrary (is a `date` newer than
a `semver`?) and misleading.

### Decision 5: Upstream artifact digest versus skill-record digest

Two distinct uses of "digest" exist in the codebase:

1. **Upstream artifact digest** (`sha256:...`) — an immutable
   content-addressable identifier from the upstream source (e.g., OCI image
   manifest). When used as a version, scheme is `digest`.
2. **Skill-record digest** (`record.digest`) — a locally computed SHA-256 over
   the normalized record content. Used by `resolveVersion` as a fallback
   version source. This is a local computation, not an upstream identifier.

The two digests may differ for the same artifact when the normalization
pipeline changes. The skills `resolveVersion` fallback `0.0.0+<hex>` uses the
skill-record digest; this is documented as a locally derived value, not an
upstream version.

**Rationale:** Conflating these two digest concepts would lead consumers to
treat a local computation artifact as an upstream version identifier, which
could produce incorrect identity and comparison decisions.

**Alternative considered:** Treat both as equivalent "content digests." This
would mask the semantic difference and create false equivalences.

### Decision 6: Asset identity versus revision identity

Asset identity is the catalog tuple `(kind, namespace, name)`. Version is not
part of asset identity. This is consistent with Backstage's entity model.

Revision identity — whether two entities represent the same or different
revisions of the same logical asset — requires evaluating source, original
version, and scheme together. Normalized version alone is insufficient due
to collision (Decision 3).

RHDHPLAN-1508 version-policy consumers (cross-version identity, multi-version
representation, version-scoped authorization) are documented as metadata
consumers, not as dependencies this change must satisfy. The
[asset-version-policy](../ai-catalog-rbac-versioning-policy/specs/asset-version-policy/spec.md)
specification defers inheritance until RHDHPLAN-1507 supplies stable
cross-version identity.

**Rationale:** Version metadata supports future policy consumers without
creating a circular dependency. The RBAC contract does not need to be
redesigned for version semantics to be useful.

**Alternative considered:** Define cross-version relationships and policy
inheritance now. This is premature without the RHDHPLAN-1508 entity model.

### Decision 7: Fallback divergence is documented, not reconciled

The two normalizers produce structurally incompatible fallback values:
`0.0.0-unknown` (pre-release) and `0.0.0+<hex>` (build metadata). Under
SemVer, `0.0.0-unknown` has lower precedence than `0.0.0`, while
`0.0.0+<hex>` equals `0.0.0` for precedence.

This change documents the divergence and its SemVer implications. Selecting a
unified fallback format is an RHIDP-18847 SDK alignment decision.

**Rationale:** Reconciling fallback formats requires SDK API changes that cross
multiple provider implementations. This planning change establishes the
documentation needed for that decision without preempting it.

### Decision 8: Frontend version decisions are pending

Frontend version display, sorting, filtering, and comparison are not
specified. The annotation baseline provides metadata; frontend behavior
requires separate stakeholder agreement, consistent with
[Decision 7 of the metadata provenance design](../ai-catalog-metadata-provenance/design.md#decision-7-frontend-feedback-status).

**Rationale:** Frontend behavior depends on annotation availability, sort
semantics, and UI design that have not been reviewed by frontend stakeholders.
Prescribing behavior would create obligations without agreement.

## Risks / Trade-offs

### Risk 1: Annotation surface growth

**Likelihood:** Low
**Impact:** Low

Adding two new annotations (`rhdh.io/ai-version-scheme` and
`rhdh.io/ai-version-original`) increases the per-entity metadata surface.

**Mitigation:** `rhdh.io/ai-version-original` is conditional (omitted when
original equals normalized). The annotations are lightweight strings with no
structural overhead.

### Risk 2: Scheme taxonomy evolution

**Likelihood:** Medium
**Impact:** Low

Future providers may supply version formats not covered by the seven-value
taxonomy. For example, a compound version like `2026.11.1-nightly.3`.

**Mitigation:** `opaque` is the catch-all. The taxonomy can be extended with
new scheme values in future changes. The scheme annotation is a string, not a
compile-time enum, allowing forward-compatible additions.

### Risk 3: Existing consumer assumptions about normalized format

**Likelihood:** Medium
**Impact:** Medium

Consumers may assume `rhdh.io/ai-asset-version` is always a valid SemVer
string. The `0.0.0-unknown` and `0.0.0-<date>` forms are valid SemVer, but
`0.0.0+<hex>` from the skills normalizer, while valid SemVer, has different
precedence behavior.

**Mitigation:** Scheme metadata allows consumers to handle different version
classes explicitly. The divergence is documented so SDK alignment (RHIDP-18847)
can address it.

## Open Questions

1. **Normalization rules for unhandled input classes:** How should `semver-like`
   (e.g., `2.1`), `commit` (full 40-char), and `digest` (algorithm-qualified)
   values be normalized? This is an RHIDP-18847 SDK decision. This change
   documents the gap; it does not propose normalization for these classes.

2. **Short hex string reclassification:** Should the existing SDK's 7–12
   character hex handling be reclassified or deprecated in favor of full
   40-character `commit` scheme? Deferred to RHIDP-18847.

3. **MCP version adoption:** The MCP registry provider currently stores
   version as `modelcontextprotocol.io/version` without SDK normalization.
   Its adoption path (RHIDP-18850) must decide how to populate
   `rhdh.io/ai-asset-version` and the new scheme/original annotations while
   preserving the native version annotation.
