# AI Catalog Version Semantics

> **Proposed target contract — pending maintainer review.** Normative wording
> defines the candidate contract for later acceptance and implementation; it
> does not establish accepted keys or current provider behavior. Observed
> normalizer results are labeled separately.

The required nonempty `rhdh.io/ai-asset-version` baseline is owned by
[the metadata-provenance specification](../../../ai-catalog-metadata-provenance/specs/ai-catalog-metadata-provenance/spec.md#requirement-rhdhioai-asset-version-annotation-semantics).
It is inherited here rather than added a second time. Source Location records
remain outside AI asset version-annotation requirements.

## ADDED Requirements

### Requirement: Version scheme classification

Each AI asset version MUST be classifiable into one of seven scheme values.
These values describe the syntactic form of the original supplied version,
not its semantic meaning to the upstream source.

The scheme values are: `semver` (valid SemVer per semver.org), `semver-like`
(dotted numeric not satisfying full SemVer), `commit` (full 40-character
lowercase hex), `digest` (algorithm-qualified `<alg>:<hex>`), `date`
(`YYYYMMDD` or `YYYY-MM-DD`), `opaque` (any other non-empty string including
mutable tags), and `unknown` (empty, missing, or absent).

Under this proposal, exactly one leading lowercase `v` MAY decorate SemVer:
when removing it yields valid SemVer, the scheme MUST be `semver`, with the
supplied original retained. This rule does not change current normalizer output.
Mutable tags (e.g., `latest`, `stable`) MUST be classified as `opaque`.

#### Scenario: SemVer version classified

- **WHEN** scheme classification is applied to `1.2.3`
- **THEN** the scheme is `semver`

#### Scenario: Single leading v classified as decorated SemVer

- **WHEN** scheme classification is applied to `v1.2.3`
- **THEN** the proposed scheme is `semver`
- **AND** the supplied original remains `v1.2.3`

#### Scenario: Repeated v prefix is not decorated SemVer

- **WHEN** scheme classification is applied to `vv1.2.3`
- **THEN** the proposed scheme is `opaque`

#### Scenario: Two-segment dotted number classified as semver-like

- **WHEN** scheme classification is applied to `2.1`
- **THEN** the scheme is `semver-like`

#### Scenario: Full 40-char commit hash classified

- **WHEN** scheme classification is applied to `a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2`
- **THEN** the scheme is `commit`

#### Scenario: Algorithm-qualified OCI digest classified

- **WHEN** scheme classification is applied to `sha256:abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890`
- **THEN** the scheme is `digest`

#### Scenario: Compact date classified

- **WHEN** scheme classification is applied to `20260708`
- **THEN** the scheme is `date`

#### Scenario: Mutable tag classified as opaque

- **WHEN** scheme classification is applied to `latest`
- **THEN** the scheme is `opaque`

#### Scenario: Empty version classified as unknown

- **WHEN** scheme classification is applied to an empty string
- **THEN** the scheme is `unknown`

### Requirement: Original version preservation

Adopting providers MUST preserve the original version string as supplied by the
upstream source, before normalization, prefix removal, or fallback
substitution. Providers MUST NOT invent version data that the source did not
supply. When the source provides no version, the original MUST be absent.

#### Scenario: SemVer original preserved alongside normalized value

- **GIVEN** a source supplies version `1.2.3`
- **WHEN** the adopting provider builds entity metadata
- **THEN** the original version `1.2.3` is preserved in metadata
- **AND** the normalized `rhdh.io/ai-asset-version` is `1.2.3`

#### Scenario: Non-SemVer original preserved when normalization changes value

- **GIVEN** a source supplies version `2.1`
- **WHEN** the adopting provider builds entity metadata
- **THEN** the original version `2.1` is preserved in metadata

#### Scenario: Absent source version preserved as absent

- **GIVEN** a source provides no version field
- **WHEN** the adopting provider builds entity metadata
- **THEN** the original version is absent from metadata (not a synthesized placeholder)

#### Scenario: Skills leading v prefix removed but preserved as original

- **GIVEN** a source supplies version `v1.2.3`
- **AND** the adopting provider uses the existing skills `resolveVersion` helper
- **WHEN** it builds the proposed version metadata
- **THEN** the original version `v1.2.3` is preserved in metadata
- **AND** the normalized `rhdh.io/ai-asset-version` is `1.2.3`

### Requirement: Version metadata key placement and rules

Adopting providers MUST populate `rhdh.io/ai-version-scheme` with the scheme
classification of the original value. `rhdh.io/ai-version-original` MUST be
populated when the original value differs from the normalized
`rhdh.io/ai-asset-version` (including leading-`v` variants). It MUST be
omitted when original equals normalized, and MUST be absent (not empty string)
when the source provides no version.

All proposed keys are pending maintainer review.

#### Scenario: Metadata keys for a SemVer version

- **GIVEN** a source supplies version `1.2.3`
- **WHEN** the adopting provider populates version metadata
- **THEN** `rhdh.io/ai-asset-version` is `1.2.3`
- **AND** `rhdh.io/ai-version-scheme` is `semver`
- **AND** `rhdh.io/ai-version-original` is absent (original equals normalized)

#### Scenario: Metadata keys for a date version

- **GIVEN** a source supplies version `2026-07-08`
- **AND** the adopting provider uses `normalizeAIAssetVersion` for that supplied value
- **WHEN** the adopting provider populates version metadata
- **THEN** `rhdh.io/ai-asset-version` is `0.0.0-20260708`
- **AND** `rhdh.io/ai-version-scheme` is `date`
- **AND** `rhdh.io/ai-version-original` is `2026-07-08`

#### Scenario: Metadata keys for a digest version

- **GIVEN** a source supplies version `sha256:abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890`
- **WHEN** the adopting provider populates version metadata
- **THEN** `rhdh.io/ai-version-scheme` is `digest`
- **AND** `rhdh.io/ai-version-original` preserves the full algorithm-qualified digest string

#### Scenario: Metadata keys for absent source version

- **GIVEN** a source provides no version
- **WHEN** the adopting provider populates version metadata
- **THEN** `rhdh.io/ai-version-scheme` is `unknown`
- **AND** `rhdh.io/ai-version-original` is absent (not empty string or placeholder)

### Requirement: Upstream artifact digest distinct from skill-record digest

Providers MUST NOT conflate upstream artifact digests (content-addressable
identifiers from the source, e.g., OCI manifest `sha256:...`) with
skill-record digests (locally computed over normalized record content).
The skills `resolveVersion` fallback `0.0.0+<hex>` uses the skill-record
digest, not an upstream artifact digest. Providers MUST NOT substitute a
locally derived content digest for an absent upstream version.

#### Scenario: OCI artifact digest is an upstream version identifier

- **GIVEN** an OCI skill artifact with manifest digest `sha256:abcdef...`
- **WHEN** that digest is used as the version identifier
- **THEN** the scheme is `digest`
- **AND** the original preserves the full algorithm-qualified digest string

#### Scenario: Skill-record digest is not an upstream version

- **GIVEN** a skill record with no declared version and a locally computed `record.digest`
- **WHEN** `resolveVersion` falls back to `0.0.0+<hex>`
- **THEN** the `+<hex>` suffix is derived from the record digest, not an upstream artifact digest
- **AND** the original version is absent

#### Scenario: Upstream artifact digest and skill-record digest can differ

- **GIVEN** an OCI artifact with upstream manifest digest `sha256:aaa...` and a skill record with computed digest `sha256:bbb...`
- **WHEN** both values are available
- **THEN** they are stored and interpreted independently

### Requirement: Normalization collision and information loss constraints

Consumers MUST NOT treat normalized version equality as proof of equal revisions.
The SDK collapses unsupported strings to unknown and compact/dashed dates to
one value; skills truncates fallback record digests and removes one leading v.
These are helper-specific observations. Original/scheme metadata distinguishes
supplied strings when available, but absent originals, mutable tags, and digest
prefix collisions still require separate source/content evidence. Exact
revision-identity APIs and representation remain deferred.

#### Scenario: Two opaque values normalize to same fallback

- **GIVEN** entity A with original version `latest` and entity B with original version `stable`
- **WHEN** both are normalized by `normalizeAIAssetVersion`
- **THEN** both produce `0.0.0-unknown`
- **AND** their original values remain distinguishable through the original-value annotation

#### Scenario: Two date formats normalize to same value

- **GIVEN** entity A with original version `20260708` and entity B with original version `2026-07-08`
- **WHEN** both are normalized by `normalizeAIAssetVersion`
- **THEN** both produce `0.0.0-20260708`
- **AND** their original values are preserved separately

#### Scenario: Valid SemVer can reach the current SDK unknown fallback

- **GIVEN** versions `1.2.3+build.1` and `1.2.3-alpha-1`
- **WHEN** the current `normalizeAIAssetVersion` processes each string
- **THEN** both outputs are `0.0.0-unknown`

#### Scenario: Unknown source versions do not resolve a record-digest collision

- **GIVEN** two skill records without declared versions have different full record digests sharing their first 12 hex digits
- **WHEN** `resolveVersion` processes the records and the proposed metadata is populated
- **THEN** both normalized versions are equal
- **AND** both original annotations are absent and both schemes are `unknown`
- **AND** those metadata values alone do not establish equal revisions

#### Scenario: Normalized equality is not revision identity

- **GIVEN** two entities with the same normalized `rhdh.io/ai-asset-version`
- **WHEN** a consumer compares them
- **THEN** equal normalized values alone MUST NOT establish that they represent the same upstream revision

### Requirement: Comparison and ordering constraints

Consumers MUST respect scheme-specific ordering rules. SemVer versions SHALL
be compared by SemVer precedence. Commit hashes and digests MUST NOT be used
to infer chronological ordering. Cross-scheme comparison is undefined. Opaque
and unknown versions have no defined ordering. A lossy unknown sentinel MUST
NOT be used as the SemVer precedence value of a recoverable original string;
classification alone does not make a current SDK fallback lossless.

#### Scenario: SemVer versions are comparable by SemVer precedence

- **GIVEN** two entities with scheme `semver` and normalized versions `1.2.3` and `1.3.0`
- **WHEN** a consumer compares them
- **THEN** `1.3.0` has higher SemVer precedence than `1.2.3`

#### Scenario: Chronological ordering cannot be inferred from commit hashes

- **GIVEN** two entities with scheme `commit`
- **WHEN** a consumer evaluates ordering
- **THEN** no chronological or precedence relationship is inferred from the hash values alone

#### Scenario: Chronological ordering cannot be inferred from digests

- **GIVEN** two entities with scheme `digest`
- **WHEN** a consumer evaluates ordering
- **THEN** no chronological or precedence relationship is inferred from the digest values alone

#### Scenario: Cross-scheme comparison is undefined

- **GIVEN** entity A with scheme `semver` and entity B with scheme `date`
- **WHEN** a consumer attempts version comparison
- **THEN** no ordering relationship is defined between different schemes

#### Scenario: Opaque and unknown versions have no ordering

- **GIVEN** entities with scheme `opaque` or `unknown`
- **WHEN** a consumer evaluates ordering
- **THEN** no version ordering or precedence is established

### Requirement: Asset identity distinct from revision identity

Asset identity in the Backstage catalog MUST be the tuple `(kind, namespace,
name)`. Version metadata MUST NOT be part of asset identity. Revision identity
requires evaluating source, original version, and scheme together — not
normalized version alone. Cross-version identity, multi-version
representation, and version-scoped authorization are RHDHPLAN-1508
prerequisites that this change SHALL NOT define.

This contract does not redesign RBAC or define policy inheritance; those
decisions remain with RHDHPLAN-1508.

#### Scenario: Same asset identity with different versions

- **GIVEN** a provider updates a single catalog entity with a new version
- **WHEN** the entity's `rhdh.io/ai-asset-version` changes from `1.0.0` to `1.1.0`
- **THEN** the catalog entity identity `(kind, namespace, name)` is unchanged

#### Scenario: Version metadata does not determine asset identity

- **GIVEN** two catalog entities with the same version but different names
- **WHEN** a consumer evaluates identity
- **THEN** they are distinct assets regardless of matching version metadata

#### Scenario: RHDHPLAN-1508 version-policy consumers coordinate through metadata

- **GIVEN** RHDHPLAN-1508 defines version-scoped authorization requirements
- **WHEN** those requirements need version metadata for policy evaluation
- **THEN** they consume the scheme, original, and normalized version annotations

### Requirement: Fallback format divergence SHALL be documented

The contract SHALL document the two current normalizers' structurally different fallback values:
`normalizeAIAssetVersion` produces `0.0.0-unknown` (SemVer pre-release) and
`resolveVersion` produces `0.0.0+<12 hex>` (SemVer build metadata). Under
SemVer, `0.0.0-unknown` has lower precedence than `0.0.0`, while
`0.0.0+<build>` equals `0.0.0` for precedence. These two fallback forms
MUST NOT be treated as equivalent unknown values. Future alignment is an
RHIDP-18847 SDK decision.

#### Scenario: SDK fallback produces pre-release format

- **WHEN** `normalizeAIAssetVersion` processes `unknown-format-xyz`
- **THEN** the result is `0.0.0-unknown` (SemVer pre-release)

#### Scenario: Skills fallback produces build-metadata format

- **WHEN** `resolveVersion` processes a missing declared version with record digest `sha256:abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890`
- **THEN** the result is `0.0.0+abcdef123456` (SemVer build metadata)

#### Scenario: The two fallback formats are not SemVer-equal

- **GIVEN** `0.0.0-unknown` and `0.0.0+abcdef123456`
- **WHEN** compared using SemVer precedence rules
- **THEN** they are not equal

### Requirement: Version example matrix SHALL cover all AC input classes

The version example matrix in [design.md](../../design.md#version-example-matrix) MUST include at
least one row for each Jira AC input class: SemVer, non-SemVer dotted numbers,
full commits, algorithm-qualified OCI digests, dates, opaque/missing/ambiguous
values, and mutable tags. Each row MUST record the original value, proposed
scheme, and separate current outputs for the SDK and skills helpers, with
explicit input conditions for absent values and the skills record digest. No row SHALL invent version data the
source did not supply.

#### Scenario: Every AC input class appears in the matrix

- **GIVEN** the Jira AC input class list
- **WHEN** the matrix is reviewed
- **THEN** each listed input class has at least one row with original, scheme, and normalized values

#### Scenario: Matrix preserves supplied originals

- **GIVEN** any row in the version example matrix
- **WHEN** the original value is non-empty
- **THEN** the original-supplied-value column records the exact supplied value

### Requirement: Frontend version decisions SHALL remain pending

Frontend version display, sorting, filtering, and comparison behavior MUST NOT
be specified by this change. The annotation baseline provides metadata;
frontend decisions require separate stakeholder agreement.

#### Scenario: Frontend version sorting is not prescribed

- **GIVEN** the version semantics contract specifies metadata keys and comparison constraints
- **WHEN** a frontend component needs to sort or filter by version
- **THEN** the display and sort behavior is determined by a separate frontend decision
