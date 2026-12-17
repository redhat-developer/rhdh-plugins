# Design: AI Catalog Version Semantics

> **Maintainer-agreed planning contract — not implemented.** The December 1
> grill-me settled the annotation names and semantic rules below. SDK APIs,
> normalization alignment, and provider adoption remain later work. Current
> behavior is identified separately; this PR does not change runtime behavior.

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
  changing entity mappings. The agreed metadata keys are future requirements;
  this correction does not add them to the implemented annotation contract.

## Context

[RHIDP-18845](https://redhat.atlassian.net/browse/RHIDP-18845) specifies
version semantics for AI Catalog entities under RHDHPLAN-1507. The
[provider inventory](../ai-catalog-provider-adoption/provider-inventory.md)
(RHIDP-18843) documents the current state: five entity providers across two
workspaces with two incompatible version normalizers and no common original-value
annotation. MCP retains a native version, and skills snapshots retain a selected,
trimmed source token before catalog normalization.

The [metadata provenance contract](../ai-catalog-metadata-provenance/design.md)
(RHIDP-18844) established `rhdh.io/ai-asset-version` as a required annotation
with non-empty-string validation, deferring normalization rules to this change.

**Observed SDK 2.x baseline behavior** (inspected at provider inventory
revision `719a89f8061b0ee7f232451e47629d5ef60eea6e`, revalidated at
`8af3d2f4e0dbbf57b8425c688a02551f82289c4a`):

These observations describe the inspected baseline, not the current SDK.
RHIDP-20014 implements the accepted SDK 3 target normalization table in
`normalizeAIAssetVersion`; see the [SDK migration guide](../../../plugins/ai-catalog-entity-provider-sdk/README.md#upgrading-from-sdk-2x-version-normalization).
Concrete provider adoption remains separate work.

| Provider       | Version source                   | Normalizer used           | Fallback                   | Original preserved |
| -------------- | -------------------------------- | ------------------------- | -------------------------- | ------------------ |
| OGX model      | `config.serverVersion`           | `normalizeAIAssetVersion` | `0.0.0-unknown`            | No                 |
| OGX agent      | `agent.version` from config      | `normalizeAIAssetVersion` | `0.0.0-unknown`            | No                 |
| Model catalog  | Source API annotations           | None (SDK not adopted)    | No guaranteed version      | N/A                |
| MCP registry   | `doc.version` from registry JSON | None (native annotation)  | Required field, no default | Raw value kept     |
| Skills catalog | `record.version` from snapshot   | `resolveVersion`          | `0.0.0+<12 hex of digest>` | No                 |

**Two normalizer implementations existed at that baseline:**

1. **`normalizeAIAssetVersion`** (`ai-catalog-entity-provider-sdk`):
   SDK regex pass-through (not full SemVer validation), date → `0.0.0-YYYYMMDD`, short commit hash (7–12
   hex) → `0.0.0-<hash>`, fallback → `0.0.0-unknown` with warning.
   Source: [`normalizeAIAssetVersion.ts`](../../../plugins/ai-catalog-entity-provider-sdk/src/normalizeAIAssetVersion.ts).

2. **`resolveVersion`** (`ai-skills-common`):
   Removes one leading `v`, validates SemVer (including pre-release and build
   metadata), fallback → `0.0.0+<first 12 hex of record.digest>`. Requires a
   valid `sha256:<64 hex>` digest.
   Source: [`catalog-helpers.ts`](../../../../ai-integrations/plugins/ai-skills-common/src/catalog-helpers.ts).

The two normalizers diverge in fallback format: pre-release (`-unknown`)
versus build metadata (`+<hex>`). Under SemVer precedence, these are not
equal. Neither helper returns a separate original-value field or scheme.

## Goals

- Document the complete version input space (SemVer, non-SemVer dotted,
  full commits, algorithm-qualified OCI digests, dates, opaque/mutable tags,
  missing/unknown values) with an original/scheme/normalized example matrix.
- Classify each version input into a scheme taxonomy that enables consumers
  to interpret and compare versions appropriately.
- Specify the agreed metadata keys for original-value preservation and scheme
  classification, with explicit required/optional rules.
- Define normalization collision, information loss, and comparison
  constraints.
- Distinguish declared versions, verified artifact digests, derived fallback
  strings, and source observation revisions.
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

A version's scheme classifies the selected source version token after
documented whitespace cleanup and before lossy version normalization. Date
interpretation also requires a documented source format; digest classification
requires a valid supported algorithm format. Seven scheme values cover the observed input space plus
the classes identified in the Jira AC:

| Scheme value  | Pattern                                                     | Examples                          |
| ------------- | ----------------------------------------------------------- | --------------------------------- |
| `semver`      | Valid SemVer, optionally decorated with one lowercase `v`   | `1.2.3`, `2.0.0-beta.1`, `v1.2.3` |
| `semver-like` | Dotted numeric, not full SemVer                             | `2.1`, `10.3.4.2`                 |
| `commit`      | Full 40-character lowercase hexadecimal                     | `a1b2c3d4...` (40 chars)          |
| `digest`      | Valid digest in a supported algorithm-qualified format      | `sha256:abcdef...` (64 hex)       |
| `date`        | Valid calendar date in a documented supported source format | `20260708`, `2026-07-08`          |
| `opaque`      | Non-empty, none of the above                                | `latest`, `stable`, `custom-v2`   |
| `unknown`     | Empty, whitespace-only, missing, absent                     | `""`, `undefined`                 |

**Rationale:** The taxonomy reflects the actual variety seen across the five
providers and the Jira AC's explicit input classes. Each value defines a
distinct comparison and ordering domain. `semver-like` captures dotted-numeric
versions that are common in upstream registries but do not satisfy full SemVer.
`opaque` captures mutable tags and free-form strings that are not version
identifiers.

**Leading-v rule:** If removing exactly one leading lowercase `v`
yields valid SemVer, classify the supplied value as `semver`, keeping the
selected source token available after the permitted whitespace cleanup. This is a classification rule, not a requirement
to change either existing normalizer. `vv1.2.3` does not satisfy it. Prefix
handling for comparison/normalization must not discard the supplied original.

**Short hex strings (7–12 characters):** The existing SDK normalizer treats
these as commit hashes after its date checks. The target full-length `commit`
rule does not match short `deadbeef`, which falls to `opaque` by exclusion;
that syntactic label does not establish the source's semantic intent. This
neither changes today's SDK heuristic nor expands a short token into an
invented full commit. Final SDK/profile handling remains future work.

**Date interpretation:** Use the source's documented format, not a locale guess.
`20260708` and `2026-07-08` are July 8 under declared `YYYYMMDD` and
`YYYY-MM-DD` formats. `2026-13-01` is invalid under `YYYY-MM-DD` but can be
January 13 under a documented, supported `YYYY-DD-MM` format. Validate real
calendar dates; unknown, unsupported, ambiguous, or invalid date forms are
`opaque`. Chronological comparison uses interpreted dates, never a guess from
the raw string. RHIDP-18847 and provider profiles define supported parsers.

**Digest validation:** A recognized prefix alone is insufficient. For example,
supported `sha256` values require 64 hexadecimal characters; `sha256:a` is
`opaque`, as is an unsupported algorithm format. Preserve such tokens without
repairing them. Algorithm support, canonicalization, and validation APIs remain
RHIDP-18847 work. A source token outside supported date/digest formats must not
be reinterpreted using a locale or short-hash heuristic to bypass these rules.

**Alternative considered:** A three-value taxonomy (`semver`, `hash`,
`other`). Too coarse to distinguish dates, digests, and mutable tags, all of
which have different comparison and ordering properties.

### Version example matrix

The scheme column is the **target classification**, not current provider output.
The two output columns are observed calls to the current helpers, not a selected
future normalized representation. All skills calls use the same valid synthetic
artifact-digest fixture as `record.digest`:
`sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef`.
For non-digest declared versions, that fixture supplies independent artifact
evidence. For the OCI artifact-digest row only, it is also the upstream manifest
digest selected as the version; the URI and record digest would agree for that
OCI record. The fallback derives a short string, not a different full digest.
Provider profiles may supply other inputs; these calls are not a claim that
all providers currently invoke either helper or publish the new keys. Date
rows assume the stated `YYYYMMDD`/`YYYY-MM-DD` source formats are documented
and supported; the digest row assumes supported `sha256`.

| Input class                  | Original supplied value                                                   | Target scheme | Current SDK output                   | Current skills output |
| ---------------------------- | ------------------------------------------------------------------------- | ------------- | ------------------------------------ | --------------------- |
| SemVer                       | `1.2.3`                                                                   | `semver`      | `1.2.3`                              | `1.2.3`               |
| SemVer prerelease            | `2.1.0-rc.1`                                                              | `semver`      | `2.1.0-rc.1`                         | `2.1.0-rc.1`          |
| SemVer build metadata        | `1.2.3+build.1`                                                           | `semver`      | `0.0.0-unknown`                      | `1.2.3+build.1`       |
| SemVer hyphenated prerelease | `1.2.3-alpha-1`                                                           | `semver`      | `0.0.0-unknown`                      | `1.2.3-alpha-1`       |
| Decorated SemVer             | `v1.2.3`                                                                  | `semver`      | `0.0.0-unknown`                      | `1.2.3`               |
| Two-part dotted              | `2.1`                                                                     | `semver-like` | `0.0.0-unknown`                      | `0.0.0+0123456789ab`  |
| Four-part dotted             | `10.3.4.2`                                                                | `semver-like` | `0.0.0-unknown`                      | `0.0.0+0123456789ab`  |
| Full commit                  | `a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2a1b2`                                | `commit`      | `0.0.0-unknown`                      | `0.0.0+0123456789ab`  |
| OCI artifact digest          | `sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef` | `digest`      | `0.0.0-unknown`                      | `0.0.0+0123456789ab`  |
| Compact date                 | `20260708`                                                                | `date`        | `0.0.0-20260708`                     | `0.0.0+0123456789ab`  |
| Dashed date                  | `2026-07-08`                                                              | `date`        | `0.0.0-20260708`                     | `0.0.0+0123456789ab`  |
| Opaque identifier            | `custom-v2`                                                               | `opaque`      | `0.0.0-unknown`                      | `0.0.0+0123456789ab`  |
| Mutable tag                  | `latest`                                                                  | `opaque`      | `0.0.0-unknown`                      | `0.0.0+0123456789ab`  |
| Mutable tag                  | `stable`                                                                  | `opaque`      | `0.0.0-unknown`                      | `0.0.0+0123456789ab`  |
| Ambiguous short hex          | `deadbeef`                                                                | `opaque`      | `0.0.0-deadbeef`                     | `0.0.0+0123456789ab`  |
| Empty supplied string        | `""`                                                                      | `unknown`     | `0.0.0-unknown`                      | `0.0.0+0123456789ab`  |
| Absent source value          | _(absent)_                                                                | `unknown`     | Not called: helper requires a string | `0.0.0+0123456789ab`  |

### Classification boundary examples

These target cases supplement the observed-helper matrix; they do not claim
that today's helpers perform the agreed source-format validation or cleanup.

| Source input       | Documented context                                            | Target scheme       | Original annotation                    |
| ------------------ | ------------------------------------------------------------- | ------------------- | -------------------------------------- |
| `" v1.2.3 "`       | Documented surrounding-whitespace cleanup; normalized `1.2.3` | `semver`            | `v1.2.3`                               |
| `"   "`            | Whitespace cleanup yields no version                          | `unknown`           | Omitted                                |
| `""` or absent     | No meaningful version supplied                                | `unknown`           | Omitted                                |
| `20260230`         | `YYYYMMDD`                                                    | `opaque`            | Preserved if different from normalized |
| `2026-13-01`       | `YYYY-MM-DD`                                                  | `opaque`            | Preserved if different from normalized |
| `2026-13-01`       | Documented, supported `YYYY-DD-MM`                            | `date` (January 13) | Preserved if different from normalized |
| `01/02/2026`       | Unknown or unsupported day/month ordering                     | `opaque`            | Preserved if different from normalized |
| `sha256:a`         | Malformed SHA-256 value                                       | `opaque`            | Preserved if different from normalized |
| `examplehash:abcd` | Unsupported algorithm format                                  | `opaque`            | Preserved if different from normalized |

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

| Key                                 | Type   | Placement  | Condition                                                                              |
| ----------------------------------- | ------ | ---------- | -------------------------------------------------------------------------------------- |
| `rhdh.io/ai-asset-version-scheme`   | string | annotation | Required for adopting AI asset providers                                               |
| `rhdh.io/ai-asset-version-original` | string | annotation | Required for a meaningful source token that differs from normalized; omitted otherwise |

**Status: Names and semantic rules agreed with the maintainer on December 1.**
Their implementation remains deferred. The existing category/version/source
trio is unchanged; passive source Locations do not receive these asset keys.

The original is the selected source version token after documented whitespace
cleanup, before prefix removal, date conversion, truncation, or fallback
substitution. Preserve meaningful distinctions such as `v1.2.3`, `2.1`, full
digests, and mutable tags. Byte-exact raw-payload or whitespace archival is not
required. Missing, empty, and whitespace-only values use scheme `unknown` and
omit the original annotation. Do not substitute an artifact digest or fallback
as an originally declared version. If the cleaned token equals the normalized
value, omit the redundant original annotation; the value remains recoverable.

Existing skills preprocessing already selects and trims source fields before
emitting `record.version`; its catalog mapper currently publishes only the
normalized value. MCP retains a native version used in names and recovery.
This cleanup allowance does not authorize trimming or otherwise changing those
existing MCP identity inputs. Source-field selection belongs to provider profiles.

**Key naming:** Both keys qualify `rhdh.io/ai-asset-version` within the existing
`rhdh.io/ai-asset-*` family. The current processor's prefix guard consequently
recognizes an entity carrying either key as an AI asset and checks the required
trio; it does not yet validate these new scheme/original values. RHIDP-18847
defines that integration. It must preserve the separation from source Locations.

**Alternative considered:** A separate `rhdh.io/ai-version-*` prefix was rejected
in favor of grouping version details under the existing asset-version key.
`spec` fields are kind-specific; annotations apply across AI asset kinds.

After applicable SDK and both workspaces' adoption implementations are
available, ai-integrations adoption task **7.4** owns annotation-guide
reconciliation;
see the [adoption closeout](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md#7-shipping-cohort-cutover-integration-and-canonical-update).
It preserves capability/Boost-owner review. SDK **8.5** owns SDK documentation
and references this later closeout without waiting for consumers.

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
   digits yield the same `0.0.0+<hex>`. The full verified artifact digest
   remains available separately; the short fallback is not a full digest or
   proof of an equal artifact.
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

| Scheme        | Ordering                                                         |
| ------------- | ---------------------------------------------------------------- |
| `semver`      | SemVer precedence rules (semver.org §11)                         |
| `semver-like` | No ordering defined (too varied for a single rule)               |
| `commit`      | No ordering (hashes have no inherent chronology)                 |
| `digest`      | No ordering (content-addressable, no chronology)                 |
| `date`        | Chronological ordering of valid, unambiguously interpreted dates |
| `opaque`      | No ordering                                                      |
| `unknown`     | No ordering                                                      |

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

### Decision 5: Declared versions, artifact digests, fallbacks, and observations

The current skills pipeline carries four different concepts:

1. **Declared version** (`record.version`): the selected, cleaned source token.
   It may be absent even when an artifact digest is known.
2. **Verified artifact digest** (`record.digest`): OCI uses the SHA-256 of raw
   manifest bytes, copied through acquisition and normalization into the
   record. The catalog consumer requires it to match the digest in the OCI URI.
   NPX uses the SHA-256 of downloaded artifact bytes verified against its index.
   Neither path hashes normalized record metadata to produce this field.
3. **Derived fallback string**: `resolveVersion` uses the first 12 hex digits
   of `record.digest` in `0.0.0+<hex>` when the declared value is unsupported or
   absent. Computing/verifying the full digest locally does not make it a
   digest of normalized record content.
4. **Observation revision**: source-service bookkeeping for snapshots and
   reconciliation, distinct from the version and artifact digest. It must not
   be promoted to an asset version by this change.

When an artifact digest is explicitly selected as the source's version
identifier, a valid supported value has scheme `digest` and preserves the full
algorithm-qualified token when normalization changes it. Its dual use does not
create a second digest. When the declared version is absent, a digest-derived
fallback does not invent an original declared version: use scheme `unknown`
and omit the original annotation.

Evidence: [OCI manifest hashing](../../../../ai-integrations/plugins/skill-image-connector-backend/src/services/OciClient.ts),
[OCI normalization handoff](../../../../ai-integrations/plugins/skill-image-connector-backend/src/services/normalizeExtraction.ts),
[record normalization](../../../../ai-integrations/plugins/ai-skills-common/src/normalizer.ts),
[NPX artifact verification](../../../../ai-integrations/plugins/npx-skill-connector-backend/src/services/processArtifacts.ts),
[catalog consumption](../../../../ai-integrations/plugins/catalog-backend-module-skills-catalog-provider/src/snapshot-consumer.ts),
and [observation revisions](../../../../ai-integrations/plugins/skill-image-connector-backend/src/services/ContentStore.ts).

**Rationale:** Keep the meaning of each value explicit without inventing a
normalized-record fingerprint, changing existing source contracts, or assuming
that every provider has a separate content digest. Source services may compute
different digests only when they actually identify different bytes/objects.

### Decision 6: Asset identity versus revision identity

Catalog entity identity is `(kind, namespace, name)`; version annotations are
not additional tuple members. Updating an annotation alone does not rename an
entity. A provider may use a source version when constructing `metadata.name`,
as MCP does today. This contract neither prohibits those version-derived names
nor requires renaming existing entities. A logical asset can therefore have
multiple catalog entities under a provider's existing versioned naming model.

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
inheritance now. The logical cross-version model remains later RHDHPLAN-1507 work consumed by
RHDHPLAN-1508; this story does not select it or implement policy inheritance.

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

Adding two new annotations (`rhdh.io/ai-asset-version-scheme` and
`rhdh.io/ai-asset-version-original`) increases the per-entity metadata surface.

**Mitigation:** `rhdh.io/ai-asset-version-original` is conditional (omitted when
original equals normalized). The annotations are lightweight strings with no
structural overhead.

### Risk 2: Scheme taxonomy evolution

**Likelihood:** Medium
**Impact:** Low

Future providers may supply formats outside the specifically interpreted
schemes, such as `release_2026/autumn`. `2026.11.1-nightly.3` already matches
SemVer and is not an example of an uncovered syntax.

**Mitigation:** `opaque` is the catch-all. The taxonomy can be extended with
new scheme values in future changes. SDK type/API representation and forward-compatibility policy remain
RHIDP-18847 decisions; this draft does not preselect a compile-time type.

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

3. **MCP version adoption — specified by RHIDP-18850:** The
   [adoption profile D17](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/design.md#d17-ai-integrations-metadata-version-and-source-compliance)
   passes raw `serverDoc.version` to the SDK builder while preserving the native
   MCP version annotation and raw-version-derived entity identity. Adoption tasks
   5.4/5.8 own its code/tests; section 4 placeholders are superseded, not additional
   coding-story inputs. This updates planning ownership, not runtime behavior.
