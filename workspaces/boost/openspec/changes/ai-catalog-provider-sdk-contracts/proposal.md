## Why

The sibling entity-model, metadata-provenance, version-semantics, and incremental-ingestion changes (RHIDP-18843/18844/18845/18846) each defer SDK contract decisions to this story. The recovered `ai-catalog-entity-provider-sdk` package provides a kind-agnostic baseline, but the public API surface, shared vs per-kind validation routing, version helper exports, DeltaSyncManager adaptations for native incremental ingestion, and adapter conformance requirements remain unspecified. Connector developers cannot adopt the SDK until these boundaries are settled.

## What Changes

- Define which SDK contracts are shared across all entity kinds/types and which vary per kind (`AiResource`, `AiModelServerAPI`, `API`) or per `spec.type`
- Settle the public export surface, package boundaries, and dependency direction between `ai-catalog-entity-provider-sdk`, `boost-common`, and `boost-node`
- Export the version-scheme type and `normalizeAIAssetVersion` helper; select a unified fallback format; specify comparison-within-scheme APIs
- Resolve DeltaSyncManager adaptations: cursor-purpose disambiguation, scan-lifecycle integration, mark/sweep support, burst pacing, and durable `CursorStore` contract
- Specify validation routing: metadata annotation validation, Location entity validation (separated), and per-entity error isolation
- Define adapter conformance requirements: metadata, version/provenance, source identity, synchronization boundary, and migration readiness
- Establish semver policy and breaking-change criteria for the SDK package
- Coordinate upstream schema mappings with RHIDP-16557 (AiResource agent-kind RFC); keep pending where not evidenced

## Non-goals

- Production code, tests, or package publication (spec-only)
- Detailed failure-recovery, replay, or safe-deletion policy (→ RHIDP-18848)
- Concrete OGX or MCP adoption profiles (→ RHIDP-18849/18850)
- Creating coding Jira stories or invoking apply/archive
- Template, configuration, or build scaffolding changes

## Capabilities

### New Capabilities

- `sdk-public-api`: Package boundary, public exports, dependency direction, semver policy, and breaking-change criteria for `ai-catalog-entity-provider-sdk`
- `sdk-validation-contracts`: Shared and per-kind validation routing, Location entity validation separation, per-entity error isolation, and annotation completeness rules
- `sdk-version-integration`: Version-scheme type export, helper API surface, comparison-within-scheme contract, and unified fallback format selection
- `sdk-delta-sync-contracts`: DeltaSyncManager adaptations — cursor-purpose disambiguation, scan-lifecycle signals, mark/sweep integration, burst-pacing hooks, and durable CursorStore interface
- `sdk-adapter-conformance`: Provider conformance checklist covering metadata, version/provenance, source identity, synchronization boundary, and migration-readiness assessment

### Modified Capabilities

- `ogx-entity-provider`: Conformance assessment against the new SDK contracts (non-behavioral; documents current gaps for RHIDP-18849)

## Canonical Touchpoints

Change type: **feature-spec**

- `openspec/specs/ogx-entity-provider/spec.md` — conformance gap assessment only; no behavioral changes to the existing spec
- `openspec/changes/ai-catalog-metadata-provenance/` — resolves deferred validation-routing and Location-integration decisions
- `openspec/changes/ai-catalog-version-semantics/` — resolves deferred scheme-type, helper-export, and fallback-format decisions
- `openspec/changes/ai-catalog-incremental-ingestion/` — resolves deferred DeltaSyncManager adaptation and state-contract decisions

No PRD or ADR files are affected (none exist under `specifications/`).

## Impact

- **Package:** `@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk` (v2.0.1) — public API additions and adaptations
- **Downstream packages:** `ogx-entity-provider` and future connector modules consume SDK contracts
- **Dependencies:** Extends `@backstage/catalog-model` and `@backstage/plugin-catalog-node`; coordinates with `boost-common` for taxonomy types
- **Upstream coordination:** RHIDP-16557 AiResource agent-kind RFC — SDK must accommodate upstream schema evolution without breaking existing contracts
