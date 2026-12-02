## Canonical Touchpoints

Change type: **feature-spec**

- `openspec/specs/ogx-entity-provider/spec.md` — conformance gap assessment only; no behavioral changes
- `openspec/changes/ai-catalog-metadata-provenance/` — resolves deferred validation-routing and Location-integration decisions (Decision 3, tasks 5.2)
- `openspec/changes/ai-catalog-version-semantics/` — resolves deferred scheme-type, helper-export, fallback-format, and comparison-API decisions (Decisions 1-4, 7, tasks 1.1/1.3)
- `openspec/changes/ai-catalog-incremental-ingestion/` — resolves deferred DeltaSyncManager adaptations, cursor disambiguation, and state-contract decisions (Decisions 1, 2, 3, 5, 7, 8)

No PRD or ADR files exist under `specifications/`; none are created or modified.

## Context

The `ai-catalog-entity-provider-sdk` package (v2.0.1) was recovered under RHIDP-18762 as a baseline with annotation constants, a kind-agnostic provider interface, `DeltaSyncManager`, cursor persistence, validation, and version normalization. Four sibling changes specified the metadata, version, and lifecycle contracts and explicitly deferred SDK API-surface decisions to this story.

**Current SDK baseline** (from `ai-catalog-entity-provider-sdk` v2.0.1):

- 3 annotation constants (`category`, `version`, `source`)
- `AIAssetEntityProvider` interface (kind-agnostic, `connect`/`entities`/`getProviderName`/`getProviderId`, optional `delta`)
- `DeltaSyncManager` wrapping `applyMutation({ type: 'delta' })` with `CursorStore`
- `validateAIAssetEntity` + `AIAssetValidator` CatalogProcessor
- `normalizeAIAssetVersion` with semver/date/hash/fallback rules
- `InMemoryCursorStore` for testing; no durable implementation

**Key gaps identified by siblings:**

1. No shared vs per-kind contract boundary (entity-model Decision 2)
2. `CursorStore.cursor` conflates pagination and change-token (ingestion Decision 1)
3. No scan-lifecycle signals; no mark/sweep coordination (ingestion Decision 2, 5)
4. Version-scheme type not exported; fallback format diverges (version-semantics Decisions 1, 7)
5. Location validation not separated from AI asset validation (metadata-provenance Decision 3)
6. No conformance checklist for provider authors (entity-model, all siblings)

**Workspace versions:** Boost 1.57.4 (removes former native-ingestion blocker); ai-integrations 1.0.0 (separate compatibility gate, tracked by that workspace).

## Goals / Non-Goals

**Goals:**

- Settle every SDK contract decision deferred by RHIDP-18843/18844/18845/18846
- Define the public API surface with semver-safe export boundaries
- Produce individually verifiable implementation tasks (one future coding story per x.y task)
- Keep architect and maintainer approvals pending unless evidence closes them

**Non-Goals:**

- Implement any production code or tests (spec-only)
- Design failure-recovery, replay, or safe-deletion policy (→ RHIDP-18848)
- Create concrete adoption profiles for OGX or MCP connectors (→ RHIDP-18849/18850)
- Publish the SDK package or create coding Jira stories
- Gate on RHIDP-16557 upstream AiResource agent-kind RFC (coordinate, not block)

## Decisions

### Decision 1: Kind-agnostic shared contracts with kind-aware diagnostics

The SDK contracts are shared across all entity kinds (`AiResource`, `AiModelServerAPI`, `API`) and spec types (`agent`, `skill`, `rule`, `mcp-server`, `ai-model`, `model-server`). Validation logic does not branch on kind or type. Diagnostic messages include kind and type for debugging.

**Rationale:** The three annotation requirements, version normalization, and sync boundary are identical for all kinds. Per-kind branching would create maintenance burden without behavioral benefit. If upstream schema evolution (RHIDP-16557) introduces kind-specific requirements, they are added as optional extension validators — not embedded in the shared path.

**Alternatives considered:**

- Per-kind validator chains: rejected — no current kind-specific rules exist; premature abstraction
- Kind-specific annotation sets: rejected — the three-annotation contract is universal by design (RHIDP-18844 Decision 1)

### Decision 2: String union for version-scheme type

`AIAssetVersionScheme` is a TypeScript string union (`'semver' | 'semver-like' | 'commit' | 'digest' | 'date' | 'opaque' | 'unknown'`), not a TypeScript `enum` or Zod enum. This matches the existing pattern of keeping Zod internal and exporting plain TS types.

**Rationale:** A string union allows adding new scheme values as minor bumps. A TS enum would be a breaking change to extend (new enum member changes the type's domain). The Zod schema for internal validation continues to exist but is not exported, consistent with the existing `AIAssetCategorySchema` pattern.

**Short hex reclassification (from version-semantics Open Q 2):** Hex strings 7-12 chars are classified as `'commit'`. Strings 13-63 chars are classified as `'opaque'` (too long for a short hash, too short for SHA-256). Strings of exactly 64 hex chars are `'digest'`. This resolves the ambiguity without special-casing.

### Decision 3: Unified fallback format `0.0.0-unknown`

The normalization fallback is `0.0.0-unknown` for all cases where a version is absent or unclassifiable. The existing divergence (commit hashes using `0.0.0+<hash>` build metadata in some paths) is resolved: commit hashes use `0.0.0-<hash>` (pre-release segment). Pre-release is chosen over build metadata because semver sort treats build metadata as equal, making sorted lists unstable.

Digest-scheme versions use `0.0.0-digest.<first12>` to stay within semver constraints while preserving identification.

**Rationale:** A single fallback eliminates comparison anomalies and simplifies display logic. Using pre-release for all non-semver sources ensures consistent sort behavior.

**Alternatives considered:**

- Keep divergent formats: rejected — creates comparison edge cases the siblings identified
- Use build metadata for all: rejected — build metadata is ignored in semver precedence, breaking sorted views

### Decision 4: Cursor-purpose disambiguation via typed keys

The `CursorStore` interface gains a `purpose` discriminator (`'pagination' | 'change-token'`). Storage keys become `(locationKey, purpose)` pairs. The existing single-cursor API remains backward-compatible: omitting `purpose` defaults to `'change-token'`.

**Rationale:** The ingestion lifecycle (RHIDP-18846 Decision 1) identified five cursor/state concepts. Two — pagination and change-token — are provider-owned and stored through the SDK. The remaining three (artifact digest, observation revision, mark/sweep state) are either entity-level annotations or Backstage-owned. Separating pagination from change-token is the minimum needed to support multi-page incremental sources.

**Alternatives considered:**

- Free-form purpose strings: rejected — unbounded key space complicates cleanup
- Separate stores per purpose: rejected — a single store with compound keys is simpler for durable implementations

### Decision 5: Native mark/sweep via `completeScan`

The SDK does not implement mark/sweep reconciliation. After a provider completes enumeration of its full ownership scope (including Locations for empty sources), it calls `DeltaSyncManager.completeScan(allEntities)`, which performs a Backstage `applyMutation({ type: 'full' })`. Backstage's native reconciliation removes orphaned entities.

This extends the existing DeltaSyncManager without replacing its delta path. Between full scans, providers continue to use `applyDelta` for incremental changes.

**Rationale:** Implementing custom mark/sweep duplicates Backstage's built-in reconciliation (RHIDP-18846 Decision 3, ownership table). The `completeScan` method is a thin wrapper that makes the full-mutation semantics explicit in the provider's lifecycle.

**Alternatives considered:**

- SDK-managed mark/sweep with timestamps: rejected — duplicates Backstage's entity reconciliation loop
- Require all providers to use only full mutations: rejected — loses incremental efficiency

### Decision 6: Durable CursorStore is an adoption responsibility

The SDK defines the `CursorStore` interface and ships `InMemoryCursorStore` for tests. Durable implementations (using Backstage `DatabaseService` or `coreServices.cache`) are created by adoption profiles (RHIDP-18849/18850), not by the SDK package. This keeps the SDK free of database or cache service dependencies.

**Rationale:** Different providers may need different durability guarantees. The OGX provider currently uses full mutations and has no cursor state. Prescribing a specific backend in the SDK would force unnecessary dependencies.

### Decision 7: DeltaSyncManager retained with five adaptations

The existing `DeltaSyncManager` class is retained and adapted, not replaced:

1. **Cursor disambiguation** — `set`/`get` accept optional `purpose` (Decision 4)
2. **Scan lifecycle** — new `completeScan(entities)` method for full reconciliation (Decision 5)
3. **Mark/sweep** — delegated to native `completeScan`, no SDK-side state (Decision 5)
4. **Burst pacing** — optional `PacingPolicy` interface in constructor options
5. **Durable CursorStore** — interface-only; implementations external (Decision 6)

No existing `DeltaSyncManager` consumers exist in-repo (the OGX provider uses direct full mutations). Adaptations 1-4 are additive and backward-compatible. The class remains a thin orchestration layer over Backstage's `EntityProviderConnection`.

### Decision 8: Provider interface evolution — `refresh()` replaces `entities()`

The `AIAssetEntityProvider` interface adds a `refresh(): Promise<void>` method and deprecates `entities()`. The `refresh` method operates through `DeltaSyncManager` internally, using the connected `EntityProviderConnection`. This aligns with the ownership table from RHIDP-18846: the provider owns enumeration and entity construction; the SDK manages mutation routing and cursor state.

The `entities()` return type (direct array) cannot express lifecycle signals or delta semantics. `refresh()` as void delegates mutation details to the DeltaSyncManager.

### Decision 9: Source/provider partitioning — one provider per logical source

Each `AIAssetEntityProvider` instance owns one logical source (one `locationKey`). Multi-source connectors create multiple provider instances, each with its own cursor state, scan lifecycle, and Location entity. This aligns with RHIDP-18844's one-Location-per-source rule and simplifies scan-completion semantics (a provider's `scan-complete` covers exactly its own scope).

**Rationale:** A one-provider-per-source model gives clean ownership boundaries. Aggregation across sources is a catalog-level concern, not a provider-level one.

### Decision 10: Delta-helper API disposition

| API                                | Status         | Notes                                                               |
| ---------------------------------- | -------------- | ------------------------------------------------------------------- |
| `DeltaSyncManager.applyDelta`      | **Retained**   | Backward-compatible; cursor purpose additive                        |
| `DeltaSyncManager.getCursor`       | **Adapted**    | Accepts optional `purpose` parameter                                |
| `DeltaSyncManager.clearCursor`     | **Adapted**    | Renames to `clear(locationKey)` on CursorStore; clears all purposes |
| `DeltaSyncManager.completeScan`    | **New**        | Full-mutation wrapper for scan completion                           |
| `InMemoryCursorStore`              | **Retained**   | Updated for `purpose` discriminator                                 |
| `AIAssetEntityProvider.entities()` | **Deprecated** | Replaced by `refresh()`                                             |
| `AIAssetEntityProvider.delta()`    | **Deprecated** | Subsumed by `DeltaSyncManager.applyDelta`                           |

Deprecated APIs are retained for one major version with `@deprecated` JSDoc tags and console warnings on first call.

## Risks / Trade-offs

- **[Upstream schema evolution]** → RHIDP-16557 may add kind-specific fields that need SDK validation support. Mitigation: the kind-agnostic design has an extension point for optional per-kind validators. SDK contracts do not block on the upstream RFC.
- **[No durable CursorStore in SDK]** → Adoption profiles must implement their own. Mitigation: the interface contract is small (3 methods + `clear`); `InMemoryCursorStore` serves as a reference implementation.
- **[Catalog architect approval pending]** → Some entity-model decisions (annotation scheme, entity lifecycle) have not received explicit architect sign-off. Mitigation: migration-readiness tables mark these items as Pending, not Conformant. No implementation proceeds without approval.
- **[DeltaSyncManager has no current consumers]** → Adaptations are designed against the interface contract, not battle-tested. Mitigation: conformance scenarios are testable at implementation time; adoption stories (RHIDP-18849/18850) will exercise the adapted API.

## Open Questions

1. **Date format validation depth** — should `classifyVersionScheme` validate that YYYYMMDD represents a real calendar date (e.g., reject 20261332)? Current proposal: no, pattern match only. Calendar validation is connector-specific.
2. **Semver-like normalization rules** — how should `v1.2.3` be normalized? Current proposal: strip leading `v` and re-validate as semver. Detailed rules deferred to implementation tasks.
