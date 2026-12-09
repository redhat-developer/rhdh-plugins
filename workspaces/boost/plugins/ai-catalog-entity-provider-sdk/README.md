# @red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk

SDK for AI asset entity providers in the Backstage catalog.

Exports annotation constants, validation utilities, entity-provider interfaces, and the delta sync framework for the AI catalog entity model.

The provider interfaces, validators, category vocabulary, and delta helpers were
recovered for RHDH 2.2 reconciliation under
[RHIDP-18760](https://redhat.atlassian.net/browse/RHIDP-18760) and reconciled
under [RHIDP-18762](https://redhat.atlassian.net/browse/RHIDP-18762) to the
agreed 2.2 minimum baseline. The category vocabulary covers the five minimum
categories (`agent`, `skill`, `mcp-server`, `ai-model`, `model-server`) plus
retained `rule` compatibility. `skill-bundle` is excluded from the active
vocabulary.

Provider SDK helpers remain unregistered with live providers. Consuming providers
own durable cursor persistence, first/full refresh, source-cursor recovery, and
the choice to request deltas. Metadata/per-kind SDK design, incremental-sync
design, and provider adoption remain deferred. See the
[recovery manifest](../../specifications/RHIDP-18760-recovery-manifest.md).

## Installation

```bash
yarn add @red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk
```

## Annotation constants

Every entity emitted by an AI asset provider must carry three required annotations:

| Constant                       | Value                       | Description                             |
| ------------------------------ | --------------------------- | --------------------------------------- |
| `AI_ASSET_CATEGORY_ANNOTATION` | `rhdh.io/ai-asset-category` | Asset category                          |
| `AI_ASSET_VERSION_ANNOTATION`  | `rhdh.io/ai-asset-version`  | Semver-normalized version string        |
| `AI_ASSET_SOURCE_ANNOTATION`   | `rhdh.io/ai-asset-source`   | Provider/registry provenance identifier |

```ts
import {
  AI_ASSET_CATEGORY_ANNOTATION,
  AI_ASSET_VERSION_ANNOTATION,
  AI_ASSET_SOURCE_ANNOTATION,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';
```

## Category validation

The `AIAssetCategory` type defines the allowed AI asset categories as a string union: `agent`, `skill`, `rule`, `mcp-server`, `ai-model`, `model-server`. The `AI_ASSET_CATEGORIES` constant provides the full list for display and validation.

Agent contract documentation, examples, and fixtures use `kind: AiResource`, `spec.type: agent`. The former `Component` / `ai-agent` mapping is historical, not an active fallback.

```ts
import {
  AI_ASSET_CATEGORIES,
  type AIAssetCategory,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';

const category: AIAssetCategory = 'agent';
console.log(AI_ASSET_CATEGORIES); // ['agent', 'skill', ...]
```

### Upgrading from SDK 1.x

SDK 1.2.1 exported `skill-bundle` as a public `AIAssetCategory` member.
The 2.0 release removes it from the public type, category list, and validation
schema. Remove `skill-bundle` from consumer typed values and provider annotation
inputs before upgrading. SDK validation rejects entities with that category.

Already-ingested catalog entities carrying
`rhdh.io/ai-asset-category: skill-bundle` also fail when passed through SDK 2.x
validation. Correct their source/provider output to an appropriate supported
category and re-ingest them, or retire the unsupported entities. Upgrading the
SDK does not automatically migrate or delete existing catalog entities.

## Entity validation

The `validateAIAssetEntity` function checks that an entity carries the required AI asset annotations with valid values. The `AIAssetValidator` class implements the Backstage `CatalogProcessor` interface for integration with the catalog processing pipeline.

```ts
import {
  validateAIAssetEntity,
  AIAssetValidator,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';
```

## Entity-provider interface

The `AIAssetEntityProvider` interface defines the contract for providers that emit AI asset catalog entities from external registries. It supports both full-refresh (`entities()`) and incremental delta sync (`delta()`) patterns.

```ts
import type { AIAssetEntityProvider } from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';
```

## Delta sync framework

`DeltaSyncManager` wraps Backstage's `applyMutation({ type: 'delta' })` API and manages cursor persistence via the `CursorStore` interface. `CursorStore` is an interface; `InMemoryCursorStore` is provided for development and testing. Consuming providers own durable persistence, first/full refresh, source-cursor recovery, and the choice to request deltas. Clearing a cursor only deletes stored cursor state — it does not initiate a full refresh.

```ts
import {
  DeltaSyncManager,
  InMemoryCursorStore,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';
```

## Version normalization

`normalizeAIAssetVersion(sourceVersion, options?)` returns the target
normalized `rhdh.io/ai-asset-version` value for a source version token. It
applies the same classification and
[target normalization table](#version-annotations-target-contract) as
`buildVersionAnnotations`, and always returns the same normalized value for the
same input and source context.

- `sourceVersion` is the actual source token, or `undefined` when the source
  has none.
- `options.sourceOptions` is the same `VersionSourceOptions` passed to
  `buildVersionAnnotations` (`dateFormat`, `digestAlgorithms`). Invalid source
  options throw.
- `options.entityRef` adds entity context to warnings.
- `options.warn` receives warnings (default `console.warn`).

| Input                    | `sourceOptions`                | Output                    | Warning |
| ------------------------ | ------------------------------ | ------------------------- | ------- |
| `1.2.3`, `1.2.3+build.1` | —                              | Unchanged                 | No      |
| `v1.2.3`                 | —                              | `1.2.3`                   | No      |
| `2.1`                    | —                              | `2.1.0`                   | No      |
| `10.3.4.2`, `02.1`       | —                              | `0.0.0-unknown`           | Yes     |
| `2026-13-01`             | `{ dateFormat: 'YYYY-DD-MM' }` | `0.0.0-20260113`          | No      |
| `20260708`               | — (no date guessing)           | `0.0.0-unknown`           | Yes     |
| Full 40-hex commit       | —                              | `0.0.0-<full hash>`       | No      |
| `sha256:<64 hex>`        | —                              | `0.0.0-digest.<first 12>` | No      |
| `latest`, `deadbeef`     | —                              | `0.0.0-unknown`           | Yes     |
| `undefined`, `''`, `' '` | —                              | `0.0.0-unknown`           | Yes     |

A warning is emitted whenever a `semver-like`, `opaque` or `unknown` token falls
back to `0.0.0-unknown`. A valid SemVer token such as `0.0.0-unknown` passes
through without a warning.

```ts
import { normalizeAIAssetVersion } from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';

normalizeAIAssetVersion('v1.2.3'); // '1.2.3'
normalizeAIAssetVersion('2026-07-08', {
  sourceOptions: { dateFormat: 'YYYY-MM-DD' },
}); // '0.0.0-20260708'
normalizeAIAssetVersion(source.version, {
  entityRef: 'airesource:default/my-agent',
  warn: msg => logger.warn(msg),
}); // '0.0.0-unknown' and a warning when source.version is absent or opaque
```

The result is a lossy display value. It does not replace provider identity
inputs (entity names, `locationKey`) or full artifact digests, and it does not
establish revision identity or equality. Use `buildVersionAnnotations` when
the scheme and original must also be published. SDK 3.0 changed this
function's outputs; see
[Upgrading from SDK 2.x version normalization](#upgrading-from-sdk-2x-version-normalization).

## Version annotations (target contract)

Adopting providers classify each source version token and emit two additional
annotations alongside `rhdh.io/ai-asset-version`:

| Constant                               | Value                               | Description                                                 |
| -------------------------------------- | ----------------------------------- | ----------------------------------------------------------- |
| `AI_ASSET_VERSION_SCHEME_ANNOTATION`   | `rhdh.io/ai-asset-version-scheme`   | One of the seven `AIAssetVersionScheme` values              |
| `AI_ASSET_VERSION_ORIGINAL_ANNOTATION` | `rhdh.io/ai-asset-version-original` | Cleaned source token, only when it differs from the version |

`AIAssetVersionScheme` has seven values: `semver`, `semver-like`, `date`,
`commit`, `digest`, `opaque` and `unknown`. `VersionSourceOptions` declares the
source context: `dateFormat` (`YYYYMMDD`, `YYYY-MM-DD` or `YYYY-DD-MM`, with no
default and no guessing) and `digestAlgorithms` (default `['sha256']`).

`classifyVersionScheme(rawVersion, options?)` trims surrounding whitespace, then
applies these rules in order:

1. Missing, empty or whitespace-only input is `unknown`.
2. Valid SemVer, optionally with exactly one leading lowercase `v`, is `semver`.
3. Other dotted numeric tokens are `semver-like`.
4. A real calendar date in the declared `dateFormat` is `date`.
5. A full 40-character lowercase hex hash is `commit`.
6. `sha256:` followed by 64 hex characters is `digest`.
7. Anything else is `opaque`: short hex, bare digests, mutable tags, invalid
   dates, malformed or unsupported digests, and `vv1.2.3`.

`buildVersionAnnotations(rawVersion, options?)` returns the annotations using
the target normalization table:

| Scheme / input                       | `rhdh.io/ai-asset-version`      | Original kept     |
| ------------------------------------ | ------------------------------- | ----------------- |
| `semver` (`1.2.3`, `1.2.3+build.1`)  | Unchanged                       | No                |
| `semver` with one leading `v`        | `v` removed (`1.2.3`)           | Yes (`v1.2.3`)    |
| `semver-like`, two canonical numbers | `.0` appended (`2.1` → `2.1.0`) | Yes               |
| Other `semver-like` (`10.3.4.2`)     | `0.0.0-unknown`                 | Yes               |
| `date`                               | `0.0.0-YYYYMMDD` (interpreted)  | Yes               |
| `commit`                             | `0.0.0-<full hash>`             | Yes               |
| `digest`                             | `0.0.0-digest.<first 12 hex>`   | Yes (full digest) |
| `opaque` (`latest`)                  | `0.0.0-unknown`                 | Yes               |
| `unknown` (absent, empty, blank)     | `0.0.0-unknown`                 | No                |

```ts
import {
  buildVersionAnnotations,
  classifyVersionScheme,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';

const sourceOptions = { dateFormat: 'YYYY-DD-MM' } as const;
classifyVersionScheme('2026-13-01', sourceOptions); // 'date' (January 13)
buildVersionAnnotations('2026-13-01', sourceOptions);
// {
//   'rhdh.io/ai-asset-version': '0.0.0-20260113',
//   'rhdh.io/ai-asset-version-scheme': 'date',
//   'rhdh.io/ai-asset-version-original': '2026-13-01',
// }
buildVersionAnnotations(undefined);
// { 'rhdh.io/ai-asset-version': '0.0.0-unknown',
//   'rhdh.io/ai-asset-version-scheme': 'unknown' }
```

Pass the real source token or `undefined`, never a pre-filled fallback.
Normalized values are lossy display values. Distinct originals can share one
normalized value, and a digest prefix is never an identity, integrity or
deduplication key. The helpers produce no fingerprint and establish no revision
identity. A full digest can be both the selected `digest` version and the
locally compared artifact digest; these are distinct roles.

### Upgrading from SDK 2.x version normalization

SDK 3.0 replaces the SDK 2.x rules of `normalizeAIAssetVersion` with the target
table above. The export name, the `entityRef`/`warn` options and the
`console.warn` default are unchanged, and SDK 2.x call sites still compile. The
function now also accepts `undefined` and `options.sourceOptions`.

Changed outputs (from
[`normalizerMigrationFixtures.ts`](src/__testUtils__/normalizerMigrationFixtures.ts),
which checks each SDK 2.x value against a frozen copy of the 2.x rules):

| Input                                      | SDK 2.x                            | SDK 3.x                   |
| ------------------------------------------ | ---------------------------------- | ------------------------- |
| `1.2.3+build.1`, `2.0.0-beta.1+build.2`    | `0.0.0-unknown`                    | Unchanged token           |
| `1.2.3-alpha-1`                            | `0.0.0-unknown`                    | `1.2.3-alpha-1`           |
| `1.2.3-`, `1.0.0-rc.01`, `1.2.3-beta_1`    | Unchanged token (invalid SemVer)   | `0.0.0-unknown` + warning |
| `v1.2.3`, `' v1.2.3 '`                     | `0.0.0-unknown`                    | `1.2.3`                   |
| `2.1`, `0.0`                               | `0.0.0-unknown`                    | `2.1.0`, `0.0.0`          |
| Full 40-hex commit                         | `0.0.0-unknown`                    | `0.0.0-<full hash>`       |
| `sha256:<64 hex>`                          | `0.0.0-unknown`                    | `0.0.0-digest.<first 12>` |
| `20260708`, `2026-07-08` without context   | `0.0.0-20260708`                   | `0.0.0-unknown` + warning |
| `2026-13-01` with `YYYY-DD-MM`             | `0.0.0-20261301` (no validation)   | `0.0.0-20260113`          |
| `2026-13-01` with `YYYY-MM-DD`, `20260230` | `0.0.0-20261301`, `0.0.0-20260230` | `0.0.0-unknown` + warning |
| 7–12 character hex (`a1b2c3d`, `deadbeef`) | `0.0.0-<hex>`                      | `0.0.0-unknown` + warning |
| Absent (`undefined`)                       | Not callable (`TypeError`)         | `0.0.0-unknown` + warning |

Unchanged: strict SemVer without build metadata, `10.3.4.2`, `02.1`, `vv1.2.3`,
opaque tags, malformed or unsupported digests, empty or blank strings (all
`0.0.0-unknown` in both), dates with their declared format, and the
`0.0.0-unknown` sentinel string.

Warning changes: semver-like fallbacks warn
`Semver-like version '<token>' has no SemVer conversion…`, and missing or blank
input warns `Missing or blank version…` instead of
`Unrecognized version format ''…`. Opaque tokens keep the
`Unrecognized version format '<token>'…` text. Control characters in tokens are
escaped. Every message still ends with `Normalized to 0.0.0-unknown`.

To migrate:

1. Pass the source's declared `dateFormat` (and `digestAlgorithms`, if not
   `sha256`) as `sourceOptions`. Date tokens without it now become
   `0.0.0-unknown`.
2. Pass the actual source token or `undefined`, not a pre-filled fallback.
   Pre-filled `'0.0.0-unknown'` still passes through unchanged without a
   warning, so existing providers keep their output until they adopt this.
3. Do not rely on short hex becoming `0.0.0-<hex>`. Short hashes are `opaque`;
   publish full commits or keep the short value in
   `rhdh.io/ai-asset-version-original` through `buildVersionAnnotations`.
4. Re-ingest affected entities to update stored `rhdh.io/ai-asset-version`
   values. Entity names, `locationKey` values and other identity inputs are
   not derived from the normalizer and do not change.

The in-repository OGX providers need no code change. Their emitted version
annotation follows the table above (for example `v0.2.1` becomes `0.2.1`), as
covered by the OGX provider tests.

### Comparing versions

`compareVersions(a, b)` takes two `AIAssetVersionInput` operands. Each operand
has its own `rawVersion`, `scheme` and optional `sourceOptions`. It returns
`-1 | 0 | 1` only for two valid `semver` operands (SemVer precedence) or two
valid `date` operands (interpreted calendar dates, even in different formats).
It returns `undefined` for different schemes, invalid or absent tokens, a
declared scheme that does not match its token, a missing date format, and the
unordered schemes `semver-like`, `commit`, `digest`, `opaque` and `unknown`.
There is no cross-scheme or fallback-string ordering, and `undefined` never
means equal.

```ts
compareVersions(
  { rawVersion: ' v1.2.3 ', scheme: 'semver' },
  { rawVersion: '1.3.0', scheme: 'semver' },
); // -1
compareVersions(
  {
    rawVersion: '2026-13-01',
    scheme: 'date',
    sourceOptions: { dateFormat: 'YYYY-DD-MM' },
  },
  {
    rawVersion: '2026-02-01',
    scheme: 'date',
    sourceOptions: { dateFormat: 'YYYY-MM-DD' },
  },
); // -1
compareVersions(
  { rawVersion: '2.1', scheme: 'semver-like' },
  { rawVersion: '2.2', scheme: 'semver-like' },
); // undefined
```

## Target metadata validation

`validateAIAssetMetadata(entity, options)` is an explicit opt-in for adopting
providers. Call it before emitting each AI asset. `validateAIAssetEntity` and
`AIAssetValidator` keep their legacy checks, so mixed catalogs of legacy and
target assets keep validating.

```ts
import { validateAIAssetMetadata } from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';

validateAIAssetMetadata(entity, {
  sourceOptions, // the same options passed to buildVersionAnnotations
  warn: message => logger.warn(message), // required
});
```

It throws `Error` when the options are invalid (including a missing `warn`
callback) or when any of these checks fails:

- The category must be supported and the version must be nonempty.
- `rhdh.io/ai-asset-source` must be the canonical full Location reference
  `location:<namespace>/<name>` of the asset's source Location. Legacy labels
  such as `oci/quay-prod` are rejected.
- The scheme annotation is required, and an original without a scheme is
  invalid.
- For known schemes, the version, scheme and original must equal the builder
  output for the same token and source options. `date` metadata requires
  `sourceOptions.dateFormat`.

An unfamiliar external scheme (for example `custom-v1`) is preserved and
reported through `warn`. Its version formation is not recomputed, and the
required annotations are still enforced. The function never logs to the
console or rewrites annotations. Diagnostics name the entity reference, kind
and `spec.type` where available. Version-formation errors and unfamiliar-scheme
warnings can display escaped version, original-version and scheme values.
Source-reference values, rejected category values and unrelated entity payloads
are not included. Kind-specific structural validation stays with the catalog's
kind processors.

## Passive source Locations

Each configured logical source is represented by a passive `Location` that
carries `rhdh.io/ai-source-ref` equal to its own canonical reference and has
`spec: {}`:

```yaml
apiVersion: backstage.io/v1alpha1
kind: Location
metadata:
  name: ai-source-oci-quay-prod
  namespace: default
  annotations:
    rhdh.io/ai-source-ref: location:default/ai-source-oci-quay-prod
spec: {}
```

TypeScript providers can import the public `AI_SOURCE_REF_ANNOTATION` constant
(`rhdh.io/ai-source-ref`) from the SDK to populate this correlation key.

`validateSourceLocation(entity)` validates it separately from AI assets. The
source ref must equal the canonical reference, `spec` must be an object, and
the active reader fields `type`, `target` and `targets` are rejected. No AI
asset annotation is required. `AIAssetValidator` routes Locations that carry
the marker to this validator. Ordinary Locations without the marker keep
standard catalog processing.

This routing is new processor behavior: a marked Location with invalid source
metadata is now rejected, whereas previous SDK versions ignored it. Adding
`rhdh.io/ai-source-ref` opts the Location into this contract. Existing legacy
AI asset annotation checks are unchanged. Processor unit tests and
`catalogValidation.integration.test.ts` cover this route in the SDK test host;
deployable production-host qualification remains with provider adoption.

## Native incremental ingestion

`AIAssetIncrementalEntityProvider<TCursor, TContext>` is a type-only alias of
Backstage's `IncrementalEntityProvider`, and `EntityIteratorResult` is
re-exported for its pages. Both come from
`@backstage/plugin-catalog-backend-module-incremental-ingestion` (^0.9.1).
Importing the SDK never loads, registers or starts that module, a scheduler or
a database.

The incremental module is a required package dependency because its declarations
are referenced by the SDK's published `index.d.ts`. Making it an optional peer
could leave consumers without declarations needed to resolve the SDK's public
entry point, including consumers that use only legacy exports. The install
therefore includes the upstream package and its transitive dependencies; this
does not register or start its runtime. A host using the native adapter must
separately install/register and qualify a compatible module version under its
adoption profile. The SDK dependency is not host wiring or a promise of
compatibility with other upstream minor versions.

The declared `^0.9.1` range admits compatible 0.9 patch releases and excludes
0.10.0. Moving to a different upstream minor requires an explicit dependency
and compatibility review; it cannot occur through that range alone.

```ts
import type {
  AIAssetIncrementalEntityProvider,
  EntityIteratorResult,
} from '@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk';

class MyProvider implements AIAssetIncrementalEntityProvider<Cursor, Context> {
  getProviderName() {
    return 'my-ai-provider';
  }
  async around(burst: (context: Context) => Promise<void>) {
    await burst(await createContext()); // rebuild context for every burst
  }
  async next(
    context: Context,
    cursor?: Cursor,
  ): Promise<EntityIteratorResult<Cursor>> {
    const page = await fetchPage(context, cursor); // throw on failed reads
    return page.next
      ? { done: false, entities: page.entities, cursor: page.next }
      : { done: true, entities: page.entities };
  }
}
```

### Registration and host prerequisites

Provider modules register with
`incrementalIngestionProvidersExtensionPoint.addProvider({ provider, options })`.
The host must install
`@backstage/plugin-catalog-backend-module-incremental-ingestion`, which brings
its own extension point, scheduler task and Knex migrations. Its dependency
ranges must be compatible with the host's Backstage release. Adding the SDK
does not install the module in a host. ai-integrations adoption is gated
separately and must qualify the module, host wiring and runtime in that
workspace.

| Responsibility                                                     | Owner                     |
| ------------------------------------------------------------------ | ------------------------- |
| Scheduling, distributed locking, burst/rest pacing and backoff     | Incremental module        |
| Pagination cursors, marks, page mutations and mark/sweep           | Incremental module        |
| Catalog processing and validation pipeline                         | Backstage catalog         |
| Source enumeration, entity construction, rate limits, failed reads | Source adapter (provider) |
| Scan completeness (`done: true` for the whole ownership scope)     | Source adapter (provider) |
| Additional verified change-token state (`SourceChangeStateStore`)  | Adopter that needs it     |
| Shared metadata/version/validation contracts and native types      | This SDK                  |

See the lifecycle
[Decision 3 ownership boundaries](../../openspec/changes/ai-catalog-incremental-ingestion/design.md#decision-3-ownership-boundaries).

### Provider identity, ownership scope and completion

- `getProviderName()` is the stable provider identity and the sweep boundary.
  One registered provider can own several configured sources.
- Each source has its own passive source Location. Assets reference it through
  `rhdh.io/ai-asset-source`. `locationKey` is a conflict-resolution key, not a
  provider identity or sweep partition.
- `backstage.io/managed-by-location` and `managed-by-origin-location` keep
  their processing/origin meanings. They are distinct from source refs. For
  native providers, the module owns catalog mutation of the provider's scope.
- Return `done: true` only when every configured source has been enumerated.
  Include every passive source Location in each completed scan, even for empty
  sources, so it is not swept. One finished source is not the whole provider.
- Throw failed or partial reads (including HTTP 429/5xx) back to the module.
  Do not return an empty completed page, retry, wait or start timers. The
  module schedules a later attempt. A valid empty collection is a legitimate
  completion, and complete enumeration may legitimately remove all assets.
- Changing aggregation or partitioning (merging or splitting providers or
  sources) changes the sweep boundary. It needs an explicit ownership
  migration in the adopter's profile. Concrete mappings belong to
  [Boost adoption](../../openspec/changes/ai-catalog-provider-adoption/tasks.md)
  and
  [ai-integrations adoption](../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md).

## Source change-token state

`SourceChangeStateStore` is a contract with `get`, `set` and `delete`. Its key is
`{ providerName, sourceRef }`, where `sourceRef` is the canonical source
Location reference. Its state is `{ token, lastSyncTimestamp }`, with an
ISO-8601 timestamp. Use it only for a verified server-side change feed. An ETag
alone is not one. Native pagination state and marks stay in the module and are
never copied here. The SDK ships no production implementation. An adopter
that needs this state owns its durable storage and migrations. The contract
has no acknowledgment, last-good-entity or pagination fields.

### Cursor and state taxonomy

| Concept              | Example                                  | Owner / API                                       |
| -------------------- | ---------------------------------------- | ------------------------------------------------- |
| Pagination cursor    | MCP `?cursor=`; native `next()` `cursor` | Incremental module (native); legacy `CursorStore` |
| Source change token  | Documented change-feed token             | `SourceChangeStateStore`, only when verified      |
| Artifact digest      | `sha256:<64 hex>` of OCI manifest bytes  | Provider; compared locally, may be the version    |
| Observation revision | Skills snapshot `observedAt`             | Source service bookkeeping                        |
| Mark/sweep state     | Module mark set                          | Incremental module                                |

Local artifact-digest comparison remains permitted to detect content changes.
It does not turn the digest into a change token. When a digest is selected as
the version, scheme `digest` keeps the full value as the original. See the
[five-concept taxonomy](../../openspec/changes/ai-catalog-incremental-ingestion/design.md#decision-1-five-concept-cursorstate-taxonomy).

## Legacy and native helper disposition

| API                                         | Status              | Use                                                                         |
| ------------------------------------------- | ------------------- | --------------------------------------------------------------------------- |
| `AIAssetEntityProvider`                     | Retained (legacy)   | Existing providers; `entities()`, `connect()`, optional `delta()` unchanged |
| `DeltaSyncManager`, `CursorStore`           | Retained (legacy)   | Explicit delta mutations; not a wrapper of the incremental module           |
| `InMemoryCursorStore`                       | Retained (dev/test) | Not durable                                                                 |
| `normalizeAIAssetVersion`                   | Retained (target)   | SDK 3.0 target table; same normalized value as `buildVersionAnnotations`    |
| `validateAIAssetEntity`, `AIAssetValidator` | Retained            | Legacy asset checks; processor also routes passive source Locations         |
| `AIAssetIncrementalEntityProvider`          | New (native)        | Native adapters registered with the incremental module                      |
| `SourceChangeStateStore`                    | New (contract)      | Additional verified change tokens only                                      |
| Version helpers, `validateAIAssetMetadata`  | New (target)        | Adopting providers                                                          |

`DeltaSyncManager` stays available. It applies the mutation before saving the
cursor, so a failed save is recovered by idempotent reprocessing on a later
scheduled run. `removed` deletes exactly the listed refs for its
`locationKey`, including all owned assets. `clearCursor()` starts no fetch,
retry, mutation or sweep. Not using `DeltaSyncManager` is not native
nonconformance. A native provider must not run it, or any other mutation loop,
for the same ownership scope. Legacy cursors are not moved into
`SourceChangeStateStore` until their real meaning is established.

## Adapter conformance guide

An adopting provider conforms when it can show each item below. The SDK tests
named in parentheses provide shared fixtures.

1. **Metadata and versions.** Build version annotations with
   `buildVersionAnnotations` and the source's `VersionSourceOptions`. Validate
   each asset with `validateAIAssetMetadata` using the same options and
   `warn: msg => logger.warn(msg)` (`versionScheme.test.ts`,
   `validateAIAssetMetadata.test.ts`).
2. **Per-kind schemas.** Emit `AiResource` (`agent`, `skill`, `rule`),
   `AiModelServerAPI` (`ai-model-server`) or `API` (`mcp-server`) and leave
   structural validation to the catalog's kind processors. Category values such
   as `ai-model` are not `spec.type` spellings. `AI_ASSET_SPEC_TYPES` is
   re-exported from `ai-catalog-common`.
3. **Passive source refs.** Emit one passive source Location per configured
   source. Point each asset's `rhdh.io/ai-asset-source` at it
   (`validateSourceLocation.test.ts`).
4. **Entity isolation.** Validate records one at a time. A rejected record is
   omitted, or rejected by the catalog for that entity only, while other
   records continue. This uses no batch processor and no last-good retention
   store (`validateAIAssetMetadata.test.ts`).
5. **Native synchronization.** Implement `AIAssetIncrementalEntityProvider`,
   return `done: true` only for the whole ownership scope, and throw failed
   reads to the module (`publicApi.test.ts`, `importSideEffects.test.ts`,
   `nativeIngestionConformance.test.ts`).
6. **Shared safety minimum.** Individual record errors follow normal catalog
   outcomes. Failed polls never complete a scan or authorize a sweep. Normal
   deletions come from complete enumeration or explicit source deletions.
   Supported recovery is a later scheduled attempt. Source-specific
   acknowledgment or replay protocols, and any extra removal guards, belong to
   the concrete adoption profile.

### Lifecycle phases and source-adapter decision tree

Phases: configure sources → `around` builds context → `next` enumerates pages →
the module submits page mutations and marks → a complete scan (`done: true`)
lets the module sweep unmarked entities → rest until the next scheduled scan.

- Can the source enumerate every current record in pages? Use the native
  provider.
- Does it also offer a verified change feed? Optionally keep its token in an
  adopter-owned `SourceChangeStateStore`, or use the module's event deltas.
  Full enumeration still drives completion.
- Are records content-addressed? Compare artifact digests locally. They are not
  change tokens.
- Is the provider still a legacy full-refresh provider? Keep it on the legacy
  interface until its adoption profile migrates it. A full-refresh exception
  needs the justification required by the lifecycle contract.

### Current versus target readiness

The December 9, 2026 readiness assessment compares the current
[OGX model provider](../ogx-entity-provider/src/providers/OgxModelEntityProvider.ts),
[agent provider](../ogx-entity-provider/src/providers/OgxAgentEntityProvider.ts)
and [catalog module](../ogx-entity-provider/src/module.ts) with the accepted
[OGX adoption profile](../../openspec/changes/ai-catalog-provider-adoption/specs/ogx-provider-adoption/spec.md).
It distinguishes SDK contract evidence from production-adopter qualification.

| Current OGX evidence                                                                                                     | Accepted target and SDK evidence                                                                                                                                                                                                   | Remaining adoption work                                                                                       |
| ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Both providers emit category/version/source; source is the legacy `ogx` label.                                           | The explicit target validator requires canonical source refs and the builder's version metadata; `validateAIAssetMetadata.test.ts` verifies both accepted target values and rejection of legacy-only metadata on this opt-in path. | RHIDP-19957 migrates provider emission; legacy asset checks still admit current entities.                     |
| No passive source Locations or version scheme/original annotations are emitted.                                          | `catalogValidation.integration.test.ts` exercises passive Locations and target/legacy assets against the catalog host; version helper tests verify actual absence, originals and declared source context.                          | RHIDP-19957 emits the model/agent source Locations and correlated asset metadata.                             |
| The providers implement ordinary `EntityProvider`, submit direct full mutations and use ordinary scheduler registration. | `nativeIngestionConformance.test.ts` verifies SDK test providers registered with the real incremental module; the module owns pages, pacing and complete-provider reconciliation.                                                  | RHIDP-19957 packages and qualifies the OGX native adapters and their deployment/cutover.                      |
| Provider names and entity mapping are established by the current source.                                                 | The accepted profile preserves those names and identity inputs; SDK helpers do not rename entities or derive identity from normalized versions.                                                                                    | Provider-specific identity, migration and rollback fixtures stay with RHIDP-19957.                            |
| No `DeltaSyncManager` is used by the current OGX providers.                                                              | The accepted native contract is the upstream incremental-provider interface, not mandatory use of that legacy helper; compile/import fixtures verify this boundary.                                                                | Lack of the legacy helper alone is not a native-conformance defect. Native registration still needs adoption. |

The SDK fixtures qualify shared behavior with test providers. They do not claim
that the unchanged OGX binary implements its target profile or that either
workspace's deployable host is qualified. Boost host qualification remains
adoption task 3.4, and ai-integrations host qualification remains its task 7.3.
Temporary readiness gaps stay out of canonical behavior specifications; this
assessment changes neither existing provider emission nor provider identity.

## Compatibility and release migration

| Change                                                               | Release treatment                                                                  |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| New independent helpers/types preserving existing inputs and outputs | Minor, with consumer fixtures (`legacyCompatibility.test.ts`, `publicApi.test.ts`) |
| Changed existing normalization or validation semantics               | Major, with before/after fixtures and migration                                    |
| Required implementer/store method, removed/renamed export, narrowing | Major, with explicit migration                                                     |
| Expanded `AIAssetVersionScheme` union                                | Assess exhaustive consumers; not automatically minor                               |
| Documentation or behavior-preserving fix                             | Patch                                                                              |

This release adds helpers/types and the marked-Location processor path described
above. Existing exports and legacy AI asset/provider/delta/store behavior are
unchanged; marked source Locations now receive dedicated validation and can be
rejected. SDK 3.0 is a **major** release because
`normalizeAIAssetVersion` now applies the target normalization table
([RHIDP-20014](https://redhat.atlassian.net/browse/RHIDP-20014), task 2.4).
Its signature is widened to accept `undefined` and `sourceOptions`, and its
outputs change as listed in
[Upgrading from SDK 2.x version normalization](#upgrading-from-sdk-2x-version-normalization),
with before/after data and the frozen SDK 2.x reference in
[`src/__testUtils__/normalizerMigrationFixtures.ts`](src/__testUtils__/normalizerMigrationFixtures.ts),
checked by `normalizeAIAssetVersion.test.ts`. The SDK now depends on
`ai-catalog-common` (taxonomy re-export) and on
the incremental ingestion module (type declarations only).

| Workspace       | Backstage | Native module         | Status                                                                                                                                                                |
| --------------- | --------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Boost           | 1.57.4    | ^0.9.1 (declarations) | Host/runtime qualification in [Boost adoption task 3.4](../../openspec/changes/ai-catalog-provider-adoption/tasks.md)                                                 |
| ai-integrations | 1.57.4    | Not yet installed     | Module, host wiring and runtime qualification in [ai-integrations adoption task 7.3](../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md) |

Matching Backstage versions and passing SDK test-host fixtures do not qualify
either workspace's deployable production host. See the lifecycle
[Decision 8 integration path](../../openspec/changes/ai-catalog-incremental-ingestion/design.md#decision-8-native-first-integration-with-per-workspace-compatibility-gates).

Catalog architect and maintainer approvals for the native adoption path remain
pending unless separate approval evidence is recorded. Companion
`annotation-specification.md` reconciliation happens later in
[ai-integrations adoption task 7.4](../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md).
This SDK documentation does not wait for it.
