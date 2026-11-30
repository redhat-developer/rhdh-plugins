# Design: AI Catalog Version Semantics

## Canonical Touchpoints

Change type: **docs-only** planning. No canonical document updates.

- Product PRDs under `specifications/prd/`: **None** modified.
- ADRs under `specifications/adr/`: **None** modified.
- Long-lived specifications under `openspec/specs/`: **None** modified. The
  [implemented OGX specification](../../specs/ogx-entity-provider/spec.md)
  remains the release behavior reference.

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

| Provider       | Version source                       | Normalizer used            | Fallback                   | Original preserved |
| -------------- | ------------------------------------ | -------------------------- | -------------------------- | ------------------ |
| OGX model      | `config.serverVersion`               | `normalizeAIAssetVersion`  | `0.0.0-unknown`            | No                 |
| OGX agent      | `agent.version` from config          | `normalizeAIAssetVersion`  | `0.0.0-unknown`            | No                 |
| Model catalog  | Source API annotations               | None (SDK not adopted)     | No guaranteed version      | N/A                |
| MCP registry   | `doc.version` from registry JSON     | None (native annotation)   | Required field, no default | Raw value kept     |
| Skills catalog | `record.version` from snapshot       | `resolveVersion`           | `0.0.0+<12 hex of digest>` | No                 |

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

| Scheme value  | Pattern                                                              | Examples                                |
| ------------- | -------------------------------------------------------------------- | --------------------------------------- |
| `semver`      | Valid SemVer (semver.org)                                            | `1.2.3`, `2.0.0-beta.1`                |
| `semver-like` | Dotted numeric, not full SemVer                                      | `2.1`, `10.3.4.2`                       |
| `commit`      | Full 40-character lowercase hexadecimal                              | `a1b2c3d4...` (40 chars)               |
| `digest`      | Algorithm-qualified `<alg>:<hex>`                                    | `sha256:abcdef...` (64 hex)            |
| `date`        | `YYYYMMDD` or `YYYY-MM-DD`                                          | `20260708`, `2026-07-08`               |
| `opaque`      | Non-empty, none of the above                                         | `latest`, `stable`, `custom-v2`        |
| `unknown`     | Empty, missing, absent                                                | `""`, `undefined`                       |

**Rationale:** The taxonomy reflects the actual variety seen across the five
providers and the Jira AC's explicit input classes. Each value defines a
distinct comparison and ordering domain. `semver-like` captures dotted-numeric
versions that are common in upstream registries but do not satisfy full SemVer.
`opaque` captures mutable tags and free-form strings that are not version
identifiers.

**Short hex strings (7–12 characters):** The existing SDK normalizer treats
these as commit hashes. The scheme taxonomy does not reclassify them. Future
SDK alignment (RHIDP-18847) can extend the scheme set or refine the
classification boundary. The 7–12-character range is documented as existing
SDK behavior, not a new scheme value.

**Alternative considered:** A three-value taxonomy (`semver`, `hash`,
`other`). Too coarse to distinguish dates, digests, and mutable tags, all of
which have different comparison and ordering properties.

### Decision 2: Two new annotation keys for original value and scheme

| Key                            | Type   | Placement  | Condition                                      |
| ------------------------------ | ------ | ---------- | ---------------------------------------------- |
| `rhdh.io/ai-version-scheme`   | string | annotation | Required for adopting providers                 |
| `rhdh.io/ai-version-original` | string | annotation | Required when original ≠ normalized; absent otherwise |

**Rationale:** Annotations are the established metadata surface for AI asset
attributes. Two keys keep the contract narrow. The conditional rule for
`rhdh.io/ai-version-original` avoids redundancy when the SemVer value passes
through unchanged, while ensuring every lossy transformation is recoverable.

The scheme annotation is populated from the original value, not the normalized
form. When the original is absent (source provides no version), scheme is
`unknown` and the original annotation is absent (not empty string).

**Key naming:** Follows the existing `rhdh.io/ai-asset-*` pattern established
by the metadata provenance contract. The `ai-version-` infix distinguishes
version semantics keys from the existing asset-level `ai-asset-version`.

**Alternative considered:** Store original and scheme in `spec` fields or
`metadata.labels`. Labels are constrained to 63 characters and cannot hold
long digests. `spec` fields are kind-specific; annotations apply to all entity
kinds.

**Status: Pending maintainer review.** These keys are not implemented by this
planning change. SDK integration belongs to RHIDP-18847.

### Decision 3: Normalization is lossy — collision documentation

Normalization collapses multiple distinct originals to the same normalized
output. The spec documents four collision classes:

1. **`0.0.0-unknown` collapse:** All opaque values (`latest`, `stable`,
   `custom-v2`, etc.) and missing values produce the same normalized output.
2. **Date format collapse:** `YYYYMMDD` and `YYYY-MM-DD` produce the same
   `0.0.0-YYYYMMDD`.
3. **Digest-hex truncation:** Records differing only after the 12th hex digit
   of the skill-record digest produce the same `0.0.0+<hex>`.
4. **Leading-v removal:** `v1.2.3` and `1.2.3` produce the same `1.2.3`.

**Rationale:** Documenting collisions prevents consumers from treating
normalized equality as revision identity. Original-value and scheme metadata
resolve these collisions for consumers that need to distinguish originals.

**Alternative considered:** Define a collision-free normalization that includes
the scheme as a prefix. This would break backward compatibility with existing
consumers of `rhdh.io/ai-asset-version` and is deferred to RHIDP-18847.

### Decision 4: Comparison constraints by scheme

Version comparison is defined within a scheme, not across schemes.

| Scheme        | Ordering                                                     |
| ------------- | ------------------------------------------------------------ |
| `semver`      | SemVer precedence rules (semver.org §11)                     |
| `semver-like` | No ordering defined (too varied for a single rule)           |
| `commit`      | No ordering (hashes have no inherent chronology)             |
| `digest`      | No ordering (content-addressable, no chronology)             |
| `date`        | Chronological ordering by date value                         |
| `opaque`      | No ordering                                                  |
| `unknown`     | No ordering                                                  |

**Cross-scheme:** Undefined. A consumer MUST NOT compare a `semver` version
with a `date` version.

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
