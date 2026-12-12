# Tasks: AI Catalog Version Semantics

> **Handoff record — no active local implementation tasks.** Every entry
> below is struck through and delegated to a workspace-qualified execution
> owner. Delegated means "owned elsewhere", never implemented, dev complete or
> eligible for automatic archive. This planning PR executes none of them and
> creates no coding stories. Planning evidence and verification belong in
> [acceptance-checklist.md](acceptance-checklist.md).
>
> RHIDP-18847 defines the accepted shared/per-kind SDK APIs and owns the
> superseded SDK work through the task links below. RHIDP-18849 owns OGX
> adoption through the concrete task mappings recorded in superseded section 3
> below;
> RHIDP-18850 now owns ai-integrations adoption through the concrete task
> mappings recorded in superseded section 4 below. Their accepted
> profiles and RHIDP-18846/18848 lifecycle/safety contracts constrain applicable
> conformance work. Those are specification prerequisites, not coding stories
> implementing these tasks. The annotation names and semantic rules below
> reflect the maintainer-agreed contract.
>
> **SDK-owner handoff — December 8 (issue #5874).** Seven duplicate entries
> (1.1–1.3, 2.3–2.4, 5.1 and 5.4) are superseded by their existing owners in
> [SDK task list](../ai-catalog-provider-sdk-contracts/tasks.md).
> Those SDK tasks are the single execution owners for the transferred outputs;
> the version specification and design remain the source of the accepted
> semantic rules and example matrices. That handoff left 8 active unchecked
> tasks: 2.1, 2.2, 5.2, 5.3 and 6.1–6.4. The earlier 22, 19 and 15 counts
> recorded in [acceptance-checklist.md](acceptance-checklist.md) and
> [audit.md](audit.md) are historical checkpoints of their own revisions.
>
> **Remaining handoffs — December 9 (issue #5875).** The remaining eight
> entries are superseded in place below; each superseded entry is the primary
> ownership-map row for its ID. Destinations use workspace-qualified owners:
> **SDK** = [SDK-contracts tasks](../ai-catalog-provider-sdk-contracts/tasks.md),
> **B** = [Boost adoption tasks](../ai-catalog-provider-adoption/tasks.md),
> **A** = [ai-integrations adoption tasks](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md).
> Identical x.y IDs in different owners are not interchangeable. Each owner is
> one future coding story with its x.y tasks as checklist items, per the
> [coding-story model and dependency gates](../ai-catalog-provider-sdk-contracts/tasks.md#coding-story-model-and-dependency-gates).
> **0 active local implementation tasks remain.** This design and
> specification, including the version example matrix and boundary examples,
> remain the semantic source; only coding execution is delegated.

## 1. ~~SDK Version Scheme Classification~~ SUPERSEDED

RHIDP-18847 already owns the classifier type, implementation, tests and public
export in
[ai-catalog-provider-sdk-contracts/tasks.md](../ai-catalog-provider-sdk-contracts/tasks.md).
The IDs below remain as history, not active implementation tasks, and were not
implemented by this handoff. Do not create additional coding stories from them.

- ~~1.1 Implement the accepted version scheme classification contract, after RHIDP-18847 settles its API, in `ai-catalog-entity-provider-sdk` that maps an original version string to one of the seven scheme values (`semver`, `semver-like`, `commit`, `digest`, `date`, `opaque`, `unknown`), including documented source date formats and supported digest validation~~ **SUPERSEDED** by SDK-contracts tasks **2.1–2.2** in [ai-catalog-provider-sdk-contracts/tasks.md](../ai-catalog-provider-sdk-contracts/tasks.md#2-version-scheme-type-and-classification).
- ~~1.2 Add unit tests for scheme classification covering every row of the [version example matrix](design.md#version-example-matrix) and the [classification boundaries](design.md#classification-boundary-examples)~~ **SUPERSEDED** by SDK-contracts task **2.3** in [ai-catalog-provider-sdk-contracts/tasks.md](../ai-catalog-provider-sdk-contracts/tasks.md#2-version-scheme-type-and-classification), which carries both references forward.
- ~~1.3 Export the accepted helper and scheme type from the SDK package entry point once RHIDP-18847 settles the public surface~~ **SUPERSEDED** by SDK-contracts task **1.1** in [ai-catalog-provider-sdk-contracts/tasks.md](../ai-catalog-provider-sdk-contracts/tasks.md#1-sdk-public-api-surface-and-package-boundaries).

## 2. Original-Value Preservation

All entries in this section are superseded; the two annotation keys and their
conditional rules remain defined by Decision 2 and the specification.

- ~~2.1 Add `rhdh.io/ai-asset-version-original` annotation constant to `ai-catalog-entity-provider-sdk` annotation constants~~ **SUPERSEDED** (issue #5875) by SDK **1.1**, which now explicitly creates and exports this constant, with the export check in SDK **1.5**; SDK **2.6** consumes it. Retained deliverable: the constant itself, its public export and its export test.
- ~~2.2 Add `rhdh.io/ai-asset-version-scheme` annotation constant to `ai-catalog-entity-provider-sdk` annotation constants~~ **SUPERSEDED** (issue #5875) by SDK **1.1** (create and export) and SDK **1.5** (export check); SDK **2.6** consumes it. Retained deliverable: the constant itself, its public export and its export test.
- ~~2.3 Update SDK normalizer or provider-level helpers to populate original-value and scheme annotations according to the conditional rules (original omitted when it equals normalized; absent for missing, empty, or whitespace-only versions; documented whitespace cleanup precedes preservation)~~ **SUPERSEDED** by SDK-contracts task **2.6** (shared `buildVersionAnnotations`, consuming the task **2.4** normalization policy) in [ai-catalog-provider-sdk-contracts/tasks.md](../ai-catalog-provider-sdk-contracts/tasks.md#2-version-scheme-type-and-classification). No independent provider helper or silent legacy-normalizer change is retained.
- ~~2.4 Add unit tests for original-value preservation, covering pass-through omission, lossy-transform inclusion, documented whitespace cleanup, and missing/empty/whitespace-only handling~~ **SUPERSEDED** by SDK-contracts task **2.6** in [ai-catalog-provider-sdk-contracts/tasks.md](../ai-catalog-provider-sdk-contracts/tasks.md#2-version-scheme-type-and-classification).

## 3. ~~Provider Adoption — OGX~~ SUPERSEDED

RHIDP-18849 defines these OGX implementation boundaries in
[ai-catalog-provider-adoption/tasks.md](../ai-catalog-provider-adoption/tasks.md).
The IDs below remain as history, not active implementation tasks. Do not create
additional coding stories from them. With the section 4 handoff below, this
left 15 active unchecked tasks in this version-semantics change; the December 8
SDK-owner handoff above left 8 and the December 9 handoff leaves 0. Shared
semantic contracts are unchanged.

- ~~3.1 Update `OgxModelEntityProvider` to populate `rhdh.io/ai-asset-version-scheme` and conditional `rhdh.io/ai-asset-version-original` alongside existing `rhdh.io/ai-asset-version`~~ **SUPERSEDED** by provider-adoption task **1.3**.
- ~~3.2 Update `OgxAgentEntityProvider` to populate scheme and original annotations~~ **SUPERSEDED** by provider-adoption task **2.2**.
- ~~3.3 Add or update integration tests for OGX providers verifying version metadata completeness~~ **SUPERSEDED** by provider-adoption tasks **1.7** and **2.6**.

## 4. ~~Provider Adoption — ai-integrations~~ SUPERSEDED

RHIDP-18850 owns the proposed implementation in the ai-integrations workspace
`workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/`, linked from
[provider-adoption tasks](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md).
Preserve these IDs as history, not additional coding-story inputs. The handoff
records the proposed owner; coding still requires acceptance of the adoption
profile/task revision, including D16/D17 and the corrected section 6 NPX shipping /
OCI demo scope (issue #5868), through ordinary specification acceptance. It does
not approve replacing `resolveVersion` today. Conditional legacy-helper examples
remain compatibility evidence; adoption task 6.7 owns before/after fixtures.

- ~~4.1 Coordinate `SkillsCatalogProvider` version metadata population with the existing `resolveVersion` output and verified artifact-digest context; preserve declared source tokens before lossy normalization~~ **SUPERSEDED** by provider-adoption **6.7** and its compatibility fixtures.
- ~~4.2 Coordinate `McpRegistryEntityProvider` version metadata population, preserving native `modelcontextprotocol.io/version` alongside the new annotations and preserving existing version-derived names/recovery inputs~~ **SUPERSEDED** by provider-adoption **5.4** and **5.8**.
- ~~4.3 Coordinate `ModelCatalogResourceEntityProvider` version metadata population with its source annotation handling~~ **SUPERSEDED** by provider-adoption **4.3–4.4**.
- ~~4.4 Add or update integration tests for ai-integrations providers verifying version metadata completeness~~ **SUPERSEDED** by provider-adoption **4.8**, **5.8** and **6.8**.

## 5. Conformance Tests

All entries in this section are superseded. Decisions 3, 5 and 6 remain the
semantic source for the cases carried below.

- ~~5.1 Add conformance test: every scheme value in the taxonomy has at least one test case in the classifier~~ **SUPERSEDED** by SDK-contracts task **2.3** (same classifier suite) in [ai-catalog-provider-sdk-contracts/tasks.md](../ai-catalog-provider-sdk-contracts/tasks.md#2-version-scheme-type-and-classification).
- ~~5.2 Add conformance test: normalization collision cases from Decision 3 — verify helper-specific collisions and preservation of supplied originals; verify absent originals and digest-prefix collisions are not claimed to establish revision identity~~ **SUPERSEDED** (issue #5875) by SDK **2.5** (helper-specific normalization-collision cases against the version matrix/boundary references) and SDK **2.6** (supplied-original preservation; absent originals, normalized equality and digest-prefix matches establish no revision identity). No semantic change.
- ~~5.3 Add conformance test: declared version, verified OCI/NPX artifact digest, derived fallback, and observation revision retain their distinct meanings; OCI URI/record digests agree and no normalized-record fingerprint is invented~~ **SUPERSEDED** (issue #5875), split by responsibility: SDK **2.5–2.6** cover normalization of declared/digest tokens without invented identity guarantees or a normalized-record fingerprint; adopter fixtures cover actual source fields — A **6.5** (digest/integrity validation and existing OCI URI/record digest agreement), A **6.7** (declared version versus verified artifact digest, digest-derived fallback and observation revision kept distinct; full digest/URI references) and A **6.8** (NPX qualification and basic OCI import regression), with B **1.7** covering OGX declared versus absent `serverVersion` without a synthetic fallback. Existing OCI import integrity is preserved; deferred OCI QoS is not a shipping gate and no OCI protocol handling is added to the SDK.
- ~~5.4 Add conformance test: missing, empty, or whitespace-only source version results in absent original annotation and `unknown` scheme, not empty string or placeholder~~ **SUPERSEDED** by SDK-contracts tasks **2.3** and **2.6** in [ai-catalog-provider-sdk-contracts/tasks.md](../ai-catalog-provider-sdk-contracts/tasks.md#2-version-scheme-type-and-classification).

## 6. Code Documentation

All entries in this section are superseded. Each output has one owner.

- ~~6.1 Update `ai-catalog-entity-provider-sdk` package README with version semantics annotation documentation~~ **SUPERSEDED** (issue #5875) by SDK **6.1**, which owns the README/guide version-annotation section (constants, seven-value taxonomy, original/scheme rules), finalized against implemented APIs by SDK **8.5**.
- ~~6.2 Document version scheme taxonomy and comparison constraints in SDK JSDoc~~ **SUPERSEDED** (issue #5875) by SDK **8.5**, which owns JSDoc for the version taxonomy and comparison constraints (no cross-scheme or fallback-string ordering) on the new public APIs; legacy-surface JSDoc remains SDK **1.3**.
- ~~6.3 Update relevant `app-config.*.yaml` examples if version-related configuration changes~~ **SUPERSEDED** (issue #5875) by the affected adoption documentation, only where actual provider configuration changes: B **1.8** documents the new OGX `ai-catalog.entityProviders.ogx.serverVersion` example (B **1.2**). Conditional: no current A profile changes version-related configuration; if an implementation does, the owning documentation task A **4.9**, **5.9** or **6.9** updates its example. No generic version configuration feature is created.
- ~~6.4 After SDK design and applicable provider adoption, reconcile `specifications/annotation-specification.md` with the final accepted contract and migration guidance as part of implementation documentation; distinguish proposed behavior from implemented/released behavior~~ **SUPERSEDED** (issue #5875) by A **7.4**, which performs the end-to-end `workspaces/boost/specifications/annotation-specification.md` closeout after the applicable SDK and both workspaces' adoption implementations are available, retaining the existing capability/Boost-owner review boundary. SDK **8.5** references that later closeout and completes with SDK delivery; it does not wait for consumers.
