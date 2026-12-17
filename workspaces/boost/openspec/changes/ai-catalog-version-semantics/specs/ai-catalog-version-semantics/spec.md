# AI Catalog Version Semantics

> **Maintainer-agreed planning contract — not implemented.** Annotation names
> and semantic rules reflect the December 1 grill-me decisions. SDK APIs,
> normalizer alignment, and provider adoption remain deferred. Observed current
> behavior is labeled separately.

The required nonempty `rhdh.io/ai-asset-version` baseline is owned by
[the metadata-provenance specification](../../../ai-catalog-metadata-provenance/specs/ai-catalog-metadata-provenance/spec.md#requirement-rhdhioai-asset-version-annotation-semantics).
It is inherited here rather than added a second time. Source Location records
remain outside AI asset version-annotation requirements.

## ADDED Requirements

### Requirement: Version scheme classification

Each AI asset version MUST be classifiable into one of seven scheme values.
Classification uses the selected source token after documented whitespace
cleanup and before lossy normalization. Date interpretation additionally uses
the documented supported source format. Classification alone does not prove
revision identity or define provider migration behavior.

The scheme values are: `semver` (valid SemVer per semver.org), `semver-like`
(dotted numeric not satisfying full SemVer), `commit` (full 40-character
lowercase hex), `digest` (valid supported algorithm-qualified value), `date`
(valid calendar date in a documented supported source format), `opaque` (any other non-empty string including
mutable tags), and `unknown` (empty, whitespace-only, missing, or absent).

Under this contract, exactly one leading lowercase `v` MAY decorate SemVer:
when removing it yields valid SemVer, the scheme MUST be `semver`, with the
supplied original retained. This rule does not change current normalizer output.
Mutable tags (e.g., `latest`, `stable`) MUST be classified as `opaque`.
Dates MUST be validated against a documented supported source format without
locale guessing. Invalid or ambiguously interpreted dates MUST be `opaque`.
Digests MUST validate against their supported algorithm format; for supported
SHA-256 this requires 64 hexadecimal characters. Malformed or unsupported
digest forms MUST be `opaque` and MUST NOT be repaired. Supported parser and
algorithm catalogs and their APIs remain later SDK/profile work.

#### Scenario: SemVer version classified

- **WHEN** scheme classification is applied to `1.2.3`
- **THEN** the scheme is `semver`

#### Scenario: Single leading v classified as decorated SemVer

- **WHEN** scheme classification is applied to `v1.2.3`
- **THEN** the scheme is `semver`
- **AND** the supplied original remains `v1.2.3`

#### Scenario: Repeated v prefix is not decorated SemVer

- **WHEN** scheme classification is applied to `vv1.2.3`
- **THEN** the scheme is `opaque`

#### Scenario: Two-segment dotted number classified as semver-like

- **WHEN** scheme classification is applied to `2.1`
- **THEN** the scheme is `semver-like`

#### Scenario: Full 40-char commit hash classified

- **WHEN** scheme classification is applied to `a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2`
- **THEN** the scheme is `commit`

#### Scenario: Algorithm-qualified OCI digest classified

- **GIVEN** the source profile supports SHA-256 digest versions
- **WHEN** scheme classification is applied to `sha256:abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890`
- **THEN** the scheme is `digest`

#### Scenario: Compact date classified

- **GIVEN** documented supported source format `YYYYMMDD`
- **WHEN** scheme classification is applied to `20260708`
- **THEN** the scheme is `date`

#### Scenario: Mutable tag classified as opaque

- **WHEN** scheme classification is applied to `latest`
- **THEN** the scheme is `opaque`

#### Scenario: Empty version classified as unknown

- **WHEN** scheme classification is applied to an empty string
- **THEN** the scheme is `unknown`

#### Scenario: Date interpretation follows the documented source format

- **GIVEN** source version `2026-13-01` and documented supported format `YYYY-DD-MM`
- **WHEN** the provider classifies the selected version
- **THEN** the scheme is `date` and the interpreted date is January 13, 2026

#### Scenario: Invalid or ambiguous date format remains opaque

- **GIVEN** `20260230` under `YYYYMMDD`, `2026-13-01` under `YYYY-MM-DD`, or `01/02/2026` without a known supported ordering
- **WHEN** the provider classifies each selected version
- **THEN** each scheme is `opaque`, without repairing the date or guessing a locale

#### Scenario: Malformed or unsupported digest remains opaque

- **GIVEN** source versions `sha256:a` and `examplehash:abcd` with the latter algorithm unsupported
- **WHEN** the provider classifies each selected version
- **THEN** each scheme is `opaque`
- **AND** neither supplied token is repaired or expanded

### Requirement: Original version preservation

Adopting providers MUST preserve the selected source version token after
documented whitespace cleanup and before lossy version normalization, prefix
removal, date conversion, truncation, or fallback substitution. Byte-exact
whitespace or raw-payload archival is not required. Providers MUST NOT invent
source versions. Missing, empty, or whitespace-only versions MUST use scheme
`unknown` and omit the original annotation. Existing native version identity
inputs, including MCP names/recovery values, MUST NOT be changed by applying
this cleanup allowance to current provider behavior.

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
- **WHEN** it builds the target version metadata
- **THEN** the original version `v1.2.3` is preserved in metadata
- **AND** the normalized `rhdh.io/ai-asset-version` is `1.2.3`

#### Scenario: Documented whitespace cleanup preserves the meaningful token

- **GIVEN** a selected source value `" v1.2.3 "` and documented surrounding-whitespace cleanup
- **WHEN** the provider normalizes the cleaned token to `1.2.3` and populates metadata
- **THEN** the original annotation is `v1.2.3` and the scheme is `semver`

#### Scenario: Blank versions omit the original annotation

- **GIVEN** a missing version, an empty string, or a whitespace-only source value
- **WHEN** the provider populates target version metadata
- **THEN** the scheme is `unknown` and the original annotation is absent
- **AND** the required normalized version uses the applicable fallback

### Requirement: Version metadata key placement and rules

Adopting providers MUST populate `rhdh.io/ai-asset-version-scheme` with the scheme
classification of the original value. `rhdh.io/ai-asset-version-original` MUST be
populated when a meaningful cleaned source token differs from the normalized
`rhdh.io/ai-asset-version` (including leading-`v` variants). It MUST be
omitted when original equals normalized, and MUST be absent (not empty string)
when the source provides no meaningful version (including empty or whitespace-only).

The maintainer-agreed keys are `rhdh.io/ai-asset-version-scheme` and
`rhdh.io/ai-asset-version-original`. Implementation and validation APIs remain
RHIDP-18847 work; the existing annotation trio remains required. Source
Locations MUST NOT receive these asset version-detail keys.

#### Scenario: Metadata keys for a SemVer version

- **GIVEN** a source supplies version `1.2.3`
- **WHEN** the adopting provider populates version metadata
- **THEN** `rhdh.io/ai-asset-version` is `1.2.3`
- **AND** `rhdh.io/ai-asset-version-scheme` is `semver`
- **AND** `rhdh.io/ai-asset-version-original` is absent (original equals normalized)

#### Scenario: Metadata keys for a date version

- **GIVEN** a source supplies version `2026-07-08`
- **AND** its documented supported format is `YYYY-MM-DD`
- **AND** the adopting provider uses `normalizeAIAssetVersion` for that supplied value
- **WHEN** the adopting provider populates version metadata
- **THEN** `rhdh.io/ai-asset-version` is `0.0.0-20260708`
- **AND** `rhdh.io/ai-asset-version-scheme` is `date`
- **AND** `rhdh.io/ai-asset-version-original` is `2026-07-08`

#### Scenario: Metadata keys for a digest version

- **GIVEN** a source supplies version `sha256:abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890`
- **AND** SHA-256 digest versions are supported by the source profile
- **WHEN** the adopting provider populates version metadata
- **THEN** `rhdh.io/ai-asset-version-scheme` is `digest`
- **AND** `rhdh.io/ai-asset-version-original` preserves the full algorithm-qualified digest string

#### Scenario: Metadata keys for absent source version

- **GIVEN** a source provides no version
- **WHEN** the adopting provider populates version metadata
- **THEN** `rhdh.io/ai-asset-version-scheme` is `unknown`
- **AND** `rhdh.io/ai-asset-version-original` is absent (not empty string or placeholder)

### Requirement: Declared version distinct from artifact digest, fallback, and observation

Providers MUST distinguish the declared source version, verified artifact
digest, derived normalized fallback, and source observation revision. Current
skills `record.digest` is the verified OCI manifest digest or NPX artifact-byte
digest, not a hash of normalized record metadata. OCI record and source-URI
digests MUST agree under the current skills source contract. This change MUST
NOT require inventing a second digest or promoting observation revisions to
asset versions. A digest-derived fallback MUST NOT become an original declared
version when the source supplies no declared version.

#### Scenario: OCI digest selected as a version

- **GIVEN** an OCI record whose source URI and `record.digest` identify manifest `sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef`
- **AND** its source version identifier is explicitly that full supported digest
- **WHEN** the provider populates version metadata and normalization changes that token
- **THEN** the scheme is `digest`
- **AND** the original annotation contains that same full algorithm-qualified digest

#### Scenario: Absent declared version with verified artifact digest

- **GIVEN** a skill record with no declared version and a valid verified artifact `record.digest`
- **WHEN** the current `resolveVersion` helper generates `0.0.0+<12 hex>` and the target metadata is populated
- **THEN** the suffix is the first 12 hex digits of that artifact digest
- **AND** the scheme is `unknown` and the original annotation is absent

#### Scenario: Observation revision is not the declared asset version

- **GIVEN** a source snapshot has an observation revision and a record has no declared version
- **WHEN** the provider populates the target version metadata
- **THEN** the observation revision is not copied into the original-version annotation
- **AND** the scheme is `unknown`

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
- **WHEN** `resolveVersion` processes the records and the target metadata is populated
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
to infer chronological ordering. Cross-scheme comparison is undefined. Semver-like,
opaque, and unknown versions have no defined ordering. A lossy unknown sentinel MUST
NOT be used as the SemVer precedence value of a recoverable original string;
classification alone does not make a current SDK fallback lossless. Valid dates
SHALL be ordered chronologically only after unambiguous interpretation under
their documented supported source formats; raw date strings MUST NOT be
compared by assuming a locale.

#### Scenario: SemVer versions are comparable by SemVer precedence

- **GIVEN** two entities with scheme `semver` and normalized versions `1.2.3` and `1.3.0`
- **WHEN** a consumer compares them
- **THEN** `1.3.0` has higher SemVer precedence than `1.2.3`

#### Scenario: Date ordering uses interpreted calendar values

- **GIVEN** version `2026-13-01` under supported `YYYY-DD-MM` and `2026-02-01` under supported `YYYY-MM-DD`
- **WHEN** a consumer compares their interpreted dates
- **THEN** January 13, 2026 precedes February 1, 2026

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

#### Scenario: Semver-like, opaque, and unknown versions have no ordering

- **GIVEN** entities with scheme `semver-like`, `opaque`, or `unknown`
- **WHEN** a consumer evaluates ordering
- **THEN** no version ordering or precedence is established

### Requirement: Asset identity distinct from revision identity

Catalog entity identity MUST remain `(kind, namespace, name)`; annotations
MUST NOT become additional identity tuple members. Providers MAY include source
versions in their entity names, as MCP does today. This contract MUST NOT
require renaming those entities. Normalized equality alone MUST NOT establish
revision identity. The logical cross-version identity, multi-version
representation, and relationship model remain later RHDHPLAN-1507 work consumed
by RHDHPLAN-1508; this story SHALL NOT select that model.

This contract does not redesign RBAC or define policy inheritance; those
decisions remain with RHDHPLAN-1508.

#### Scenario: Same asset identity with different versions

- **GIVEN** a provider keeps the same kind, namespace, and name while updating an entity
- **WHEN** the entity's `rhdh.io/ai-asset-version` changes from `1.0.0` to `1.1.0`
- **THEN** the catalog entity identity `(kind, namespace, name)` is unchanged

#### Scenario: Version metadata does not determine asset identity

- **GIVEN** two catalog entities with the same version but different names
- **WHEN** a consumer evaluates identity
- **THEN** they are distinct assets regardless of matching version metadata

#### Scenario: Existing version-derived entity names remain valid

- **GIVEN** an MCP provider constructs separate entity names using distinct native source versions
- **WHEN** the target version-detail annotations are populated
- **THEN** those existing names and entity references are preserved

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
values, and mutable tags. Each observed-helper row MUST record the supplied input, target
scheme, and separate current outputs for the SDK and skills helpers, with
explicit input conditions for absent values, source date formats, digest support, and the skills artifact digest. No row SHALL invent version data the
source did not supply.

#### Scenario: Every AC input class appears in the matrix

- **GIVEN** the Jira AC input class list
- **WHEN** the matrix is reviewed
- **THEN** each listed input class has at least one row with source input, target scheme, and observed normalized values

#### Scenario: Matrix preserves supplied originals

- **GIVEN** any row in the version example matrix
- **WHEN** the matrix records its supplied input
- **THEN** the input column preserves the literal fixture, including any whitespace
- **AND** annotation examples apply the separate agreed cleanup and blank-value rules

### Requirement: Frontend version decisions SHALL remain pending

Frontend version display, sorting, filtering, and comparison behavior MUST NOT
be specified by this change. The annotation baseline provides metadata;
frontend decisions require separate stakeholder agreement.

#### Scenario: Frontend version sorting is not prescribed

- **GIVEN** the version semantics contract specifies metadata keys and comparison constraints
- **WHEN** a frontend component needs to sort or filter by version
- **THEN** the display and sort behavior is determined by a separate frontend decision
