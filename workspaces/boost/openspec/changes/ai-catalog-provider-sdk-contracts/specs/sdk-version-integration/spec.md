# SDK Version Integration

This contract implements the semantics accepted in
[RHIDP-18845](../../../ai-catalog-version-semantics/specs/ai-catalog-version-semantics/spec.md).
Classification uses the meaningful source token before lossy normalization.

**Historical release boundary (December 9, 2026):** the maintainer preserved
v2 normalizer outputs in RHIDP-19956/PR #5881 and left task 2.4 unchecked for
[RHIDP-20014](https://redhat.atlassian.net/browse/RHIDP-20014). The target
annotation builder already supplied the accepted target rules independently;
that deferral did not defer shared validation or native-conformance work.

**RHIDP-20014 implementation:** `normalizeAIAssetVersion` now uses the target
policy below for the next SDK major release. Task 2.4 is checked with evidence
in [tasks.md](../../tasks.md#rhidp-20014-delivery-task-24); release publication
and archive readiness remain separate from implementation completion.

## ADDED Requirements

### Requirement: Version types and context

The SDK SHALL export `AIAssetVersionScheme` with the known values `semver`,
`semver-like`, `commit`, `digest`, `date`, `opaque`, `unknown`, and
`VersionSourceOptions`. The options type has optional `dateFormat` from
`YYYYMMDD | YYYY-MM-DD | YYYY-DD-MM` and optional `digestAlgorithms` from
the supported algorithm catalog (initially only `sha256`). Digest algorithms
default to `['sha256']`; date interpretation has no implicit default.
Runtime readers may warn and preserve external unknown scheme values without
making the TS known-value union an unrestricted string or automatically
promising compatibility for future union expansions.

The SDK SHALL also export `AIAssetVersionInput`:

```ts
type AIAssetVersionInput = {
  rawVersion: string | undefined;
  scheme: AIAssetVersionScheme;
  sourceOptions?: VersionSourceOptions;
};
```

Each comparison operand supplies its own declared scheme and source options.
Source options have the same interpretation/defaults as in classification and
annotation building; one operand's context MUST NOT be used for the other.

#### Scenario: Context supplies a supported date format

- **WHEN** a consumer supplies `{ dateFormat: 'YYYY-DD-MM' }`
- **THEN** the option is accepted by the version helper types

### Requirement: Scheme classification helper

The SDK SHALL export `classifyVersionScheme(rawVersion: string | undefined, options?: VersionSourceOptions): AIAssetVersionScheme`.
It trims documented surrounding whitespace and applies the following rules:

1. Missing, empty or whitespace-only input is `unknown`.
2. Valid SemVer, including exactly one lowercase `v` whose removal yields
   valid SemVer, is `semver`.
3. Dotted-numeric tokens outside full SemVer are `semver-like`.
4. A real calendar date under the explicitly supplied supported format is
   `date`; no locale guessing or malformed-date repair is permitted.
5. Full 40-character lowercase hexadecimal is `commit`.
6. A supported algorithm-qualified digest with the correct length/characters
   is `digest`; SHA-256 requires `sha256:` followed by 64 hex characters.
7. Other nonempty tokens are `opaque`, including short hex, bare 64-hex,
   mutable tags, malformed/unsupported digests and invalid/ambiguous dates.

Date-shaped tokens that fail their declared format remain opaque; they do not
fall through to a short-commit heuristic. The current normalizer's historical
7–12 character hash rule is not the target classifier's rule.

#### Scenario: Strict and decorated SemVer share the scheme

- **WHEN** classification receives `1.2.3`, `2.0.0-beta.1+build.2` or `v1.2.3`
- **THEN** each result is `semver`

#### Scenario: Repeated leading v remains opaque

- **WHEN** classification receives `vv1.2.3`
- **THEN** it returns `opaque`

#### Scenario: Partial dotted numeric is semver-like

- **WHEN** classification receives `2.1` or `10.3.4.2`
- **THEN** it returns `semver-like`

#### Scenario: Full commit differs from abbreviated hex

- **WHEN** classification receives `a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2` and `deadbeef`
- **THEN** the full token is `commit` and the short token is `opaque`

#### Scenario: Qualified digest differs from bare hex

- **WHEN** classification receives `sha256:` followed by 64 hexadecimal characters and the same hex without the prefix
- **THEN** the qualified token is `digest` and the bare token is `opaque`

#### Scenario: Explicit date format resolves compact date

- **WHEN** classification receives `20261201` with `{ dateFormat: 'YYYYMMDD' }`
- **THEN** it returns `date`, not `commit`

#### Scenario: Calendar validation follows the declared source format

- **WHEN** classification receives `2026-13-01` with `{ dateFormat: 'YYYY-DD-MM' }`
- **THEN** it returns `date` for January 13, 2026

#### Scenario: Invalid or unspecified date interpretation remains opaque

- **WHEN** classification receives `20260230` under `YYYYMMDD`, `2026-13-01` under `YYYY-MM-DD`, or `20261201` without date context
- **THEN** each result is `opaque`

#### Scenario: Malformed and unsupported digests remain opaque

- **WHEN** classification receives `sha256:a` or unsupported `examplehash:abcd`
- **THEN** each result is `opaque`, with neither token repaired

#### Scenario: Absent and blank values are unknown

- **WHEN** classification receives `undefined`, `''` or whitespace-only input
- **THEN** each result is `unknown`

### Requirement: Complete normalization policy

The SDK SHALL extend `normalizeAIAssetVersion` to accept absent input and
source options while retaining its existing warning/entity-ref options.
Its selected major-release behavior is:

| Input scheme                               | Normalized value                                                               |
| ------------------------------------------ | ------------------------------------------------------------------------------ |
| Strict SemVer                              | Valid token unchanged, including prerelease/build metadata.                    |
| Decorated SemVer                           | Remove exactly one leading lowercase `v`.                                      |
| Semver-like two canonical numeric segments | Append `.0`; no leading zeroes except zero.                                    |
| Other semver-like values                   | `0.0.0-unknown`.                                                               |
| Valid source-formatted date                | `0.0.0-YYYYMMDD` using the interpreted date.                                   |
| Full commit                                | `0.0.0-<full-hash>`.                                                           |
| Supported SHA-256 digest                   | `0.0.0-digest.<first12 lowercase hex>`.                                        |
| Opaque                                     | `0.0.0-unknown`, with meaningful original preserved by the annotation builder. |
| Unknown                                    | `0.0.0-unknown`, with original omitted.                                        |

Opaque is a valid classification, not an absent source value. A fallback does
not change the original scheme, create a declared source version, or become an
identity/digest/equality key. Applying changed output rules to the existing
normalizer requires a major SDK release and consumer migration evidence.

#### Scenario: Date normalization uses its interpreted calendar value

- **WHEN** normalization receives `2026-13-01` with `YYYY-DD-MM` context
- **THEN** it returns `0.0.0-20260113`

#### Scenario: Semver and semver-like normalization are explicit

- **WHEN** normalization receives `v1.2.3`, `2.1` and `10.3.4.2`
- **THEN** it returns `1.2.3`, `2.1.0` and `0.0.0-unknown`, respectively

#### Scenario: Opaque and absent values share fallback but not metadata

- **WHEN** normalization receives `latest` and `undefined`
- **THEN** each normalized value is `0.0.0-unknown`

#### Scenario: Full commit normalization retains its full hash

- **WHEN** normalization receives a full 40-character lowercase commit
- **THEN** the result is `0.0.0-` followed by all 40 characters

#### Scenario: Digest display normalization does not replace verified digest

- **WHEN** normalization receives a valid supported SHA-256 version token
- **THEN** its normalized string uses `0.0.0-digest.<first12 lowercase hex>`
- **AND** the input artifact digest retains its full verified value

### Requirement: Version-original annotation preservation

The SDK SHALL export `buildVersionAnnotations(rawVersion: string | undefined, options?: VersionSourceOptions): Record<string, string>`.
It returns `rhdh.io/ai-asset-version` and `rhdh.io/ai-asset-version-scheme`;
`rhdh.io/ai-asset-version-original` is present exactly when a meaningful
cleaned token differs from the normalized value. It is absent for unknown
input or equal original/normalized values. A selected digest version and a
locally compared artifact digest may use the same full value in distinct roles.
The builder is for AI assets, never passive source Locations.
It uses the selected target-normalization rules even when published separately
from the future major change to the existing normalizer. Adopters supply the
actual source token or `undefined`, without first replacing absence with a
synthetic `0.0.0-unknown` source token.

#### Scenario: Decorated SemVer original survives prefix removal

- **WHEN** the builder receives `v1.2.3` with documented surrounding-whitespace cleanup
- **THEN** version is `1.2.3`, scheme is `semver`, and original is `v1.2.3`

#### Scenario: Identical SemVer omits redundant original

- **WHEN** the builder receives `1.2.3`
- **THEN** version is `1.2.3`, scheme is `semver`, and original is absent

#### Scenario: Opaque original survives fallback

- **WHEN** the builder receives `latest`
- **THEN** version is `0.0.0-unknown`, scheme is `opaque`, and original is `latest`

#### Scenario: Blank input does not invent an original

- **WHEN** the builder receives `undefined`, empty or whitespace-only input
- **THEN** version is `0.0.0-unknown`, scheme is `unknown`, and original is absent

#### Scenario: Digest original survives display truncation

- **WHEN** the builder receives a full valid supported algorithm-qualified digest version
- **THEN** version is `0.0.0-digest.<first12 lowercase hex>`, scheme is `digest`, and original preserves the full cleaned digest token

### Requirement: Comparison within scheme

The SDK SHALL export `compareVersions(a: AIAssetVersionInput, b: AIAssetVersionInput): -1 | 0 | 1 | undefined`.
It trims each source token using the documented cleanup rules and removes
exactly one leading lowercase `v` when that leaves valid SemVer. It validates
each operand against its declared scheme and its own `sourceOptions` before
ordering. Invalid operands, missing required date format, or different schemes
return `undefined`; no cross-scheme ordering is established. Date operands may
use different declared formats and compare their interpreted calendar values.
Compare valid SemVer by SemVer precedence and dates by their interpreted
calendar values. Invalid inputs and unordered schemes (`semver-like`, `commit`,
`digest`, `opaque`, `unknown`) return `undefined`. Normalization of two-segment
semver-like tokens does not establish ordering or reclassify their source scheme.
Never treat different opaque/commit/digest values as equal by returning zero
for no ordering.
Inputs are source tokens/context, not lossy fallback strings. No cross-scheme
ordering API is defined.

Each value in the following scenarios is a separate `AIAssetVersionInput`
operand; a common scheme/format description means each operand supplies it.

#### Scenario: Compare ordered versions

- **WHEN** comparison receives `1.2.3`, `1.3.0`, scheme `semver`
- **THEN** it returns `-1`

#### Scenario: Comparator owns accepted SemVer cleanup

- **WHEN** comparison receives operands with rawVersion `' v1.2.3 '` and `'1.3.0'`, each declaring scheme `semver`
- **THEN** it returns `-1`

#### Scenario: Repeated leading v is not repaired by comparison

- **WHEN** comparison receives operands with rawVersion `'vv1.2.3'` and `'1.3.0'`, each declaring scheme `semver`
- **THEN** it returns `undefined`

#### Scenario: Compare dates using the declared format

- **WHEN** comparison receives `2026-13-01`, `2026-12-01`, scheme `date`, format `YYYY-DD-MM`
- **THEN** it returns `1` because January 13 follows January 12

#### Scenario: Dates use independent source formats

- **WHEN** operand A has rawVersion `2026-13-01`, scheme `date`, and sourceOptions.dateFormat `YYYY-DD-MM`, and operand B has rawVersion `2026-02-01`, scheme `date`, and sourceOptions.dateFormat `YYYY-MM-DD`
- **THEN** comparison returns `-1` because January 13 precedes February 1

#### Scenario: One operand cannot supply the other's missing date format

- **WHEN** operand A declares scheme `date` and format `YYYY-DD-MM` for `2026-13-01`, and operand B declares scheme `date` for `2026-02-01` without a date format
- **THEN** comparison returns `undefined`

#### Scenario: Different schemes are unordered

- **WHEN** comparison receives one operand declaring `semver` for `1.2.3` and another declaring `date` for `2026-02-01` with format `YYYY-MM-DD`
- **THEN** it returns `undefined`

#### Scenario: Absent or invalid source tokens are unordered

- **WHEN** either operand has rawVersion `undefined` or an invalid calendar date under its declared format
- **THEN** comparison returns `undefined`

#### Scenario: Unordered values do not imply equality

- **WHEN** comparison receives `nightly-1`, `nightly-2`, scheme `opaque`
- **THEN** it returns `undefined`, not `0`

#### Scenario: Convertible semver-like values remain unordered

- **WHEN** comparison receives `2.1`, `2.2`, scheme `semver-like`
- **THEN** it returns `undefined`
- **AND** normalization still returns `2.1.0` and `2.2.0`, respectively
