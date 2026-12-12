# RHDH AI Asset Annotation Specification

> **Status: RHDH 2.2 implementation companion; upstream migration remains planning** | **Last updated: 2026-12-11**
>
> **Epic:** RHIDP-15334 (Upstream Schema Alignment Readiness)
> **Story:** RHIDP-15346 (Annotation specification document)

> **Workspace scope:** This document retains historical schema-alignment
> planning and records the RHDH 2.2 SDK/OGX and ai-integrations adoption contract
> implemented under RHIDP-19956, RHIDP-20014, RHIDP-19957 and RHIDP-19958.
> Implementation in a release branch does not assert publication or deployment.
> OCI skills remain a nonshipping demo; its further QoS qualification is deferred.

> **RHIDP-19958 reconciliation draft:** The cross-workspace additions remain
> pending capability/Boost-owner acceptance under task 7.4 in PR #5918. The
> tested implementation is described here without claiming that final closeout.

## Overview

This document is the formal specification of all RHDH AI Asset annotations,
entity kind/`spec.type` pairings, and upstream Backstage entity kind mappings.
It covers five minimum feature categories plus existing `rule` compatibility per
[ai-catalog-entity-model/design.md Decision 1](../openspec/changes/ai-catalog-entity-model/design.md#decision-1-annotation-independence-from-entity-kinds)
(the authoritative source of truth for current RHDH AI Asset entity mappings,
after RHIDP-18761 reconciliation removed `skill-bundle`).

MCP servers are kind-aligned with upstream (`McpServerApiEntity`,
[backstage#34016](https://github.com/backstage/backstage/pull/34016));
remaining categories have varying upstream readiness. Actual migration is
explicitly framed as future work.

---

## 1. Annotations

### 1.1 `rhdh.io/ai-asset-category`

**Purpose:** Classifies a Backstage catalog entity as an AI asset and assigns
it to one of six documented values: five minimum categories plus existing `rule` compatibility. The annotation is independent of the
entity's `kind` — the category is the semantic classification, while `kind` is
the structural Backstage type.

**Reconciled values (five minimum categories plus `rule` compatibility):**

| Value          | Description                                      |
| -------------- | ------------------------------------------------ |
| `agent`        | An AI agent capable of autonomous task execution |
| `skill`        | A reusable AI skill invokable by agents          |
| `rule`         | Existing AI decision-rule compatibility only     |
| `mcp-server`   | A Model Context Protocol server                  |
| `ai-model`     | An AI/ML model                                   |
| `model-server` | An inference endpoint serving one or more models |

**Format:** Lowercase kebab-case string, must be one of the six values above.

The five minimum feature categories are `agent`, `skill`, `mcp-server`,
`ai-model`, and `model-server`. Retaining `rule` does not add discovery,
provider, or frontend obligations for rules. RHIDP-18762 reconciles the SDK's
`AIAssetCategory` union, validation schema, category list, README, and API
report to these six values. `skill-bundle` is excluded from the active SDK
vocabulary. Further metadata and provider-adoption design remains separate.

**Example:**

```yaml
metadata:
  annotations:
    rhdh.io/ai-asset-category: skill
```

> **Out of scope:** `vector-store`, `ai-tool`, and `skill-bundle` are not
> part of the minimum baseline annotation scheme. `vector-store` and `ai-tool`
> were also retired from the `AI_ASSET_SPEC_TYPES` taxonomy for catalog
> browsing. `skill-bundle` was removed from the
> minimum scope by RHIDP-18761.

### 1.2 `rhdh.io/ai-asset-version`

**Purpose:** A normalized display value derived from the actual source version.
It is not an entity identity, unique revision, artifact digest or change token.
Equal normalized values do not imply equal inputs. Sorting is defined only for
compatible `semver` or explicitly interpreted `date` operands through the SDK's
`compareVersions`; no cross-scheme or fallback-string ordering is implied.

Adopted providers call `buildVersionAnnotations(rawVersion, sourceOptions)` and
`validateAIAssetMetadata` with the same options and a provider-bound warning
callback. They do not prefill missing versions with artifact digests. The
SDK 3 contract, including `normalizeAIAssetVersion`, is:

| Classified scheme | Display version                                                     | Original annotation                        |
| ----------------- | ------------------------------------------------------------------- | ------------------------------------------ |
| `semver`          | Valid SemVer unchanged, except one leading lowercase `v` removed    | Only when the cleaned source token differs |
| `semver-like`     | Two canonical numeric segments gain `.0`; otherwise `0.0.0-unknown` | When the cleaned source token differs      |
| `date`            | `0.0.0-YYYYMMDD` for a real date in the explicitly declared format  | Cleaned source token                       |
| `commit`          | `0.0.0-` plus the full 40-character lowercase hash                  | Cleaned source token                       |
| `digest`          | `0.0.0-digest.` plus the first 12 lowercase hex characters          | Full algorithm-qualified source digest     |
| `opaque`          | `0.0.0-unknown`                                                     | Meaningful cleaned source token            |
| `unknown`         | `0.0.0-unknown`                                                     | Absent                                     |

Surrounding whitespace is cleaned before classification. Dates are never
guessed: `sourceOptions.dateFormat` must declare `YYYYMMDD`, `YYYY-MM-DD` or
`YYYY-DD-MM`; malformed dates, short hashes and bare digests are opaque. The
full rules and SDK 2→3 compatibility boundary are in the
[SDK version contract](../plugins/ai-catalog-entity-provider-sdk/README.md#version-annotations-target-contract)
and [migration guide](../plugins/ai-catalog-entity-provider-sdk/README.md#upgrading-from-sdk-2x-version-normalization).

| Provider        | Builder input                                             | Identity kept separate                                           |
| --------------- | --------------------------------------------------------- | ---------------------------------------------------------------- |
| OGX model/agent | Raw optional `serverVersion` / configured agent `version` | Existing catalog names and provider keys                         |
| Model-catalog   | `undefined` (bridge type declares no version)             | Existing `AiModelServerAPI` name and model projection            |
| MCP registry    | Raw `serverDoc.version`                                   | Raw MCP version annotation and raw-version-derived entity name   |
| NPX skills      | Actual `record.version` or `undefined`                    | Source tuple, verified `record.digest`, NPX URI and TechDocs URL |
| OCI demo skills | Same base builder path                                    | OCI URI, manifest digest, source tuple and TechDocs URL          |

The former skills `resolveVersion` display fallback (`0.0.0+<digest prefix>`)
is replaced on adopted entity emission. The helper may remain for compatibility
elsewhere; it is not the adopted provider's metadata contract. Artifact digest,
observation revision and declared source version remain distinct.

### 1.3 `rhdh.io/ai-asset-source`

**Purpose:** The canonical full reference of the asset's passive source Location.
Each asset source equals both `stringifyEntityRef(location)` and that Location's
`rhdh.io/ai-source-ref`. The Location has `spec: {}` without reader targets or
AI asset category/version annotations, and is validated separately with
`validateSourceLocation`.

| Source               | Location name / tuple                                              |
| -------------------- | ------------------------------------------------------------------ |
| OGX models           | `ai-source-ogx-models`, namespace `default`                        |
| OGX agents           | `ai-source-ogx-agents`, namespace `default`                        |
| Model-catalog bridge | `["model-catalog", configId]`, namespace `default`                 |
| MCP registry         | `["mcp-registry", "mcpRegistry"]`, namespace `default`             |
| Skills source        | `["skills", configId, sourceType, sourceId]`, configured namespace |

For tuple-based sources, the name is `ai-source-` plus the first 40 lowercase
SHA-256 hex characters of UTF-8 `JSON.stringify(tuple)` with no extra whitespace.
This preserves source identity across native restarts without exposing credentials
or changing asset identities. Successful empty scans retain configured Locations.
Locations and assets are independent provider-owned roots; `locationKey` conflict
ownership, management annotations and these source relations have distinct roles.

The catalog host registers the shared SDK `AIAssetSourceRelationsProcessor`
exactly once. It emits persisted `sourcedFrom` (asset→Location) and `sourceOf`
(Location→asset) from the asset processing result; source changes replace both
old edges, and asset deletion removes the reverse edge without deleting the
configured source. Matching annotations alone do not produce visible connections.
The AI Catalog source-relations card or an existing catalog graph configured for
both relation types/pair supplies navigation. OGX already registers the processor;
an ai-integrations-only host supplies it once at host level, omitting that extra
registration when OGX is installed. See the
[ai-integrations host guide](../../ai-integrations/packages/backend/README.md).

**Policy/filter migration:** Replace legacy labels such as `ogx` or connector
provenance strings with the applicable canonical Location refs. To select both
OGX sources, match both values. Old labels are not aliases. OCI remains a
nonshipping demo; basic metadata/Location emission does not assert its deferred
retention/release or product-shipping QoS.

### 1.4 Version scheme and conditional original

`rhdh.io/ai-asset-version-scheme` accompanies every adopted asset version.
`rhdh.io/ai-asset-version-original` exists only when a meaningful cleaned source
token differs from the display value. Missing input emits scheme `unknown` and
no original. Providers replace the adopted metadata together and remove a stale
original rather than allowing copied source annotations to override the builder.
These annotations never rename entities or replace full artifact references.

### 1.5 `rhdh.io/ai-source-ref`

This marker belongs to passive source Locations and equals their own canonical
full entity reference. A Location does not carry the AI asset annotation trio.
It represents the provider's source, not an instruction to fetch catalog YAML,
a parent/child deletion relationship or an independently swept source partition.

---

## 2. Entity Kind and `spec.type` Mapping

Each AI asset category maps to a Backstage entity kind and `spec.type` value.
The table below reflects the **actual entity model as implemented** by
connectors. It is based on
[ai-catalog-entity-model/design.md Decision 1](../openspec/changes/ai-catalog-entity-model/design.md#decision-1-annotation-independence-from-entity-kinds)
and matches the current connector-emitted kind for
`model-server` after Decision 1's reconciliation.

| Category       | Backstage Kind   | `spec.type`       | Notes                                                                                                                    |
| -------------- | ---------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `agent`        | AiResource       | `agent`           | Settled RHDH mapping, matching Decision 1; future upstream agent-schema alignment remains under RHDHPLAN-1113            |
| `skill`        | AiResource       | `skill`           | AiResource per RHDHPLAN-1113                                                                                             |
| `rule`         | AiResource       | `rule`            | AiResource per RHDHPLAN-1113                                                                                             |
| `mcp-server`   | API              | `mcp-server`      | Tracked by broader RHDHPLAN-1510 work; not a current Boost release deliverable                                           |
| `ai-model`     | Resource         | `ai-model`        | Pending RHDHPLAN-404 (upstream entity schema)                                                                            |
| `model-server` | AiModelServerAPI | `ai-model-server` | Current dedicated kind, matching Decision 1 and connector emission. Future upstream alignment remains under RHDHPLAN-404 |

> The annotation (`rhdh.io/ai-asset-category`) is the source of truth for
> classification, not the entity kind. Agent providers use `AiResource` /
> `agent`; other category mappings MAY differ based on connector domain.
> See Decision 1 in the design document for rationale.
> Decision 1's table is a reference mapping — this table documents the
> current reality.

---

## 3. Upstream Mapping Scenarios

### 3.1 MCP Server — Confidence: High

| Field       | Current      | Target (upstream)                   |
| ----------- | ------------ | ----------------------------------- |
| `kind`      | `API`        | `API` (no change)                   |
| `spec.type` | `mcp-server` | `mcp-server` (`McpServerApiEntity`) |

**Status:** Kind already aligned. Upstream shipped `McpServerApiEntity` via
[backstage#34016](https://github.com/backstage/backstage/pull/34016)
(RFC [#32062](https://github.com/backstage/backstage/issues/32062) Option 3).
**No kind rename required.**

**Remaining work:**

- Adopt `spec.remotes` instead of `spec.definition` for server endpoint
  configuration
- Opt in to `@backstage/plugin-catalog-backend-module-ai-model` module
- Flag fallback `Resource` entities (legacy) that need migration to `API` kind

**Confidence rationale:** Upstream kind shipped and stable; RHDH already uses
the same kind/type pairing.

### 3.2 Skills and Rules — Confidence: Medium–High

The casing transformation below applies to historical `AIResource` inputs.
Current providers use `AiResource`; this table does not claim a pending
kind change for those entities. Field-level alignment remains separate.

| Field       | Current          | Target (upstream)            |
| ----------- | ---------------- | ---------------------------- |
| `kind`      | `AIResource`     | `AiResource`                 |
| `spec.type` | `skill` / `rule` | `skill` / `rule` (unchanged) |

**Status:** Upstream shipped `AiResource` kind
(see [#33575](https://github.com/backstage/backstage/issues/33575) lineage).

**Transformations required:**

- Kind/name casing alignment: `AIResource` → `AiResource`
- Field alignment per upstream `AiResource` schema

**Confidence rationale:** Kind shipped upstream; field-level alignment work
remains but the structural mapping is stable.

### 3.3 Model Server — Confidence: Medium/Low

| Field       | Current            | Target (candidate)            |
| ----------- | ------------------ | ----------------------------- |
| `kind`      | `AiModelServerAPI` | `API` (candidate)             |
| `spec.type` | `ai-model-server`  | `ai-model-server` (unchanged) |

**Status:** Open upstream PR
[backstage#34476](https://github.com/backstage/backstage/pull/34476) proposes
`kind: API`, `spec.type: ai-model-server`. **Not** a new kind named
`ai-model-server`.

**Transformations required:**

- `AiModelServerAPI` → `API` kind change
- Field mapping for API-specific fields
- Related: [#4211](https://github.com/redhat-developer/rhdh-plugins/pull/4211)
  (model-server API spec type)

**Confidence rationale:** Open PR, hedge accordingly. The target may change
before upstream merges.

### 3.4 AI Model — Confidence: Low

| Field       | Current    | Target                     |
| ----------- | ---------- | -------------------------- |
| `kind`      | `Resource` | No solid upstream kind yet |
| `spec.type` | `ai-model` | TBD                        |

**Status:** No solid upstream kind exists for AI models.

**Recommendation:** Continue using current mapping (`kind: Resource`,
`spec.type: ai-model`) until upstream stabilizes.

**Confidence rationale:** No upstream kind proposed; mapping is speculative.

### 3.5 Agent — Confidence: Low

| Field       | Current      | Target                          |
| ----------- | ------------ | ------------------------------- |
| `kind`      | `AiResource` | No upstream kind via RFC #32062 |
| `spec.type` | `agent`      | TBD                             |

**Status:** No upstream kind via RFC
[#32062](https://github.com/backstage/backstage/issues/32062) (that RFC is
MCP-only). Agent entity kind ownership tracked under RHDHPLAN-1113.

**Recommendation:** Continue using current mapping; track agent-kind ownership.

**Related:** [#4164](https://github.com/redhat-developer/rhdh-plugins/pull/4164)
(agent typed schema), RHIDP-15865.

**Confidence rationale:** No upstream kind proposed; agent-kind definition
depends on RHDHPLAN-1113.

---

## 4. Confidence Level Summary

| Confidence      | Categories          | Meaning                                            |
| --------------- | ------------------- | -------------------------------------------------- |
| **High**        | `mcp-server`        | Upstream kind shipped and stable, kind aligned     |
| **Medium–High** | `skill`, `rule`     | Upstream kind shipped, field/name alignment needed |
| **Medium/Low**  | `model-server`      | Upstream target proposed in open PR, hedge         |
| **Low**         | `ai-model`, `agent` | No solid upstream kind, mapping speculative        |

---

## 5. Fields Requiring Transformation

The following fields require transformation per entity type when migrating
to upstream kinds. These are documented for readiness assessment only —
actual migration is future work.

### MCP Server (High confidence)

- `spec.definition` → `spec.remotes` (endpoint configuration format change)
- Module opt-in: `@backstage/plugin-catalog-backend-module-ai-model`
- Legacy `Resource` kind entities → `API` kind

### Skills / Rules (Medium–High confidence)

The casing example below describes historical inputs; current `AiResource`
entities need no casing migration.

- `kind`: `AIResource` → `AiResource` (casing alignment)
- Field alignment per upstream `AiResource` schema (field names, required vs
  optional)

### Model Server (Medium/Low confidence)

- `kind`: `AiModelServerAPI` → `API` (if upstream PR merges as proposed)
- API-specific field additions (`spec.lifecycle`, API definition fields)

### AI Model / Agent (Low confidence)

- No field transformations identified — upstream kinds not yet defined.
  Continue using current field structure.

---

## 6. Future Work

> **Important:** Actual entity migration is future work. This specification
> documents the mapping and readiness assessment only.

- **Actual catalog entity migration** — depends on upstream RFC finalization.
  No production catalog changes are part of this specification. Migration
  design and RHDH sign-off are tracked under RHIDP-15302
  ([#4042](https://github.com/redhat-developer/rhdh-plugins/issues/4042)).
- **Migration processor** — a catalog processor to perform automated
  transformations will be designed after upstream kinds stabilize.
- **Mapping updates** — this document will be updated as upstream RFCs evolve
  and confidence levels change.
- **Version fallback migration delivered in the coding changes.** SDK 3 and
  adopted providers use the common display/scheme/conditional-original contract
  above. Missing versions are unknown, not digest-derived declared versions.
  Existing full artifact digest and URI references are preserved. Future source
  changes require explicit version evidence; a normalized display value is never
  evidence of source equality or ordering.

---

## Cross-References

- **Source of truth (current entity mappings):**
  [ai-catalog-entity-model/design.md Decision 1](../openspec/changes/ai-catalog-entity-model/design.md#decision-1-annotation-independence-from-entity-kinds)
- **Supplementary (catalog entity taxonomy):**
  `ai-catalog-common/src/aiAssetTaxonomy.ts` (`AI_ASSET_SPEC_TYPES`)
- **Annotation constants (SDK):**
  `ai-catalog-entity-provider-sdk/src/annotations.ts`
- **Upstream RFCs:**
  - MCP: [backstage#34016](https://github.com/backstage/backstage/pull/34016)
    / RFC [#32062](https://github.com/backstage/backstage/issues/32062)
  - AiResource: [#33575](https://github.com/backstage/backstage/issues/33575)
  - Model server: [backstage#34476](https://github.com/backstage/backstage/pull/34476)
    / RFC [#33060](https://github.com/backstage/backstage/issues/33060)
- **Related stories:**
  - RHDHPLAN-1507 / RHIDP-15302 — migration design + RHDH sign-off
    ([#4042](https://github.com/redhat-developer/rhdh-plugins/issues/4042))
  - RHDHPLAN-1513 / RHIDP-15347 — migration-readiness CLI
