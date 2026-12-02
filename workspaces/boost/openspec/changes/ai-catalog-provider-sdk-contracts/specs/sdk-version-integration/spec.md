## ADDED Requirements

### Requirement: Version-scheme type export

The SDK SHALL export an `AIAssetVersionScheme` type as a string union with the values: `'semver'`, `'semver-like'`, `'commit'`, `'digest'`, `'date'`, `'opaque'`, `'unknown'`. This type SHALL be the compile-time representation for the `rhdh.io/ai-asset-version-scheme` annotation value. A string union is chosen over an enum to allow forward-compatible minor additions.

#### Scenario: Type includes all seven schemes

- **GIVEN** the SDK exports `AIAssetVersionScheme`
- **WHEN** a consumer inspects the type
- **THEN** it accepts exactly `'semver'`, `'semver-like'`, `'commit'`, `'digest'`, `'date'`, `'opaque'`, and `'unknown'`

#### Scenario: String union allows unknown values at runtime

- **GIVEN** a provider reads a scheme value from an external source
- **WHEN** the value is `'custom-v2'` which is not in the union
- **THEN** the value can be assigned to a `string` variable without cast
- **AND** the SDK does not reject it at runtime (forward compatibility)

### Requirement: Scheme classification helper

The SDK SHALL export a `classifyVersionScheme(rawVersion: string): AIAssetVersionScheme` function. The function SHALL NOT return `'unknown'`; that value is reserved for absent versions.

Classification rules: strict semver → `'semver'`; leading-v or partial semver
→ `'semver-like'`; 7-12 lowercase hex → `'commit'`; 64 lowercase hex →
`'digest'`; `YYYYMMDD` or `YYYY-MM-DD` → `'date'`; everything else →
`'opaque'`.

#### Scenario: Classify a strict semver string

- **WHEN** `classifyVersionScheme('1.2.3')` is called
- **THEN** it returns `'semver'`

#### Scenario: Classify a semver with pre-release

- **WHEN** `classifyVersionScheme('2.0.0-beta.1')` is called
- **THEN** it returns `'semver'`

#### Scenario: Classify a leading-v version

- **WHEN** `classifyVersionScheme('v1.2.3')` is called
- **THEN** it returns `'semver-like'`

#### Scenario: Classify a commit hash

- **WHEN** `classifyVersionScheme('a1b2c3d')` is called
- **THEN** it returns `'commit'`

#### Scenario: Classify a SHA-256 digest

- **WHEN** `classifyVersionScheme('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')` is called
- **THEN** it returns `'digest'`

#### Scenario: Classify a compact date

- **WHEN** `classifyVersionScheme('20261201')` is called
- **THEN** it returns `'date'`

#### Scenario: Classify an opaque string

- **WHEN** `classifyVersionScheme('nightly-build-42')` is called
- **THEN** it returns `'opaque'`

### Requirement: Unified fallback format

The `normalizeAIAssetVersion` function SHALL use `0.0.0-unknown` as the single fallback for absent or unclassifiable versions. Commit hashes SHALL normalize to `0.0.0-<hash>` (pre-release, not build metadata). Digests SHALL normalize to `0.0.0-digest.<first12chars>`.

Pre-release is chosen over build metadata because semver sort treats build
metadata as equal, making sorted lists unstable.

#### Scenario: Absent version falls back to unknown

- **WHEN** `normalizeAIAssetVersion(undefined)` is called
- **THEN** it returns `'0.0.0-unknown'`

#### Scenario: Empty string falls back to unknown

- **WHEN** `normalizeAIAssetVersion('')` is called
- **THEN** it returns `'0.0.0-unknown'`

#### Scenario: Commit hash normalizes to pre-release segment

- **WHEN** `normalizeAIAssetVersion('a1b2c3d')` is called
- **THEN** it returns `'0.0.0-a1b2c3d'`

#### Scenario: Digest normalizes to truncated pre-release

- **WHEN** `normalizeAIAssetVersion('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')` is called
- **THEN** it returns `'0.0.0-digest.e3b0c44298fc'`

### Requirement: Version-original annotation preservation

When `normalizeAIAssetVersion` transforms a raw version, the provider SHALL set `rhdh.io/ai-asset-version-original` to the untransformed input and `rhdh.io/ai-asset-version-scheme` to the classified scheme. The SDK SHALL provide a `buildVersionAnnotations(rawVersion: string)` helper that returns all version-related annotation key-value pairs in one call.

#### Scenario: Build annotations for a semver version

- **WHEN** `buildVersionAnnotations('1.2.3')` is called
- **THEN** it returns annotations with `rhdh.io/ai-asset-version` = `'1.2.3'`, `rhdh.io/ai-asset-version-scheme` = `'semver'`
- **AND** it does not include `rhdh.io/ai-asset-version-original` (no transformation occurred)

#### Scenario: Build annotations for a date version

- **WHEN** `buildVersionAnnotations('2026-12-01')` is called
- **THEN** it returns annotations with `rhdh.io/ai-asset-version` = `'0.0.0-20261201'`, `rhdh.io/ai-asset-version-scheme` = `'date'`, `rhdh.io/ai-asset-version-original` = `'2026-12-01'`

#### Scenario: Build annotations for absent version

- **WHEN** `buildVersionAnnotations(undefined)` is called
- **THEN** it returns annotations with `rhdh.io/ai-asset-version` = `'0.0.0-unknown'`, `rhdh.io/ai-asset-version-scheme` = `'unknown'`
- **AND** it does not include `rhdh.io/ai-asset-version-original`

### Requirement: Comparison within scheme

The SDK SHALL NOT provide a general cross-scheme version comparison function. Comparison is meaningful only within the same scheme. The SDK SHALL export a `compareVersions(a: string, b: string, scheme: AIAssetVersionScheme): number` function that returns a standard comparator result (-1, 0, 1) for versions of the same scheme. For schemes where ordering is undefined (`opaque`, `unknown`, `digest`), the function SHALL return 0 (equality, no ordering).

#### Scenario: Compare two semver versions

- **WHEN** `compareVersions('1.2.3', '1.3.0', 'semver')` is called
- **THEN** it returns -1 (first is less)

#### Scenario: Compare two date versions

- **WHEN** `compareVersions('0.0.0-20261201', '0.0.0-20261115', 'date')` is called
- **THEN** it returns 1 (first is greater)

#### Scenario: Compare opaque versions

- **WHEN** `compareVersions('nightly-1', 'nightly-2', 'opaque')` is called
- **THEN** it returns 0 (no ordering defined)

#### Scenario: Compare commit versions

- **WHEN** `compareVersions('0.0.0-a1b2c3d', '0.0.0-d4e5f6a', 'commit')` is called
- **THEN** it returns 0 (commit hashes have no inherent order)
