# Tasks: AI Catalog Version Semantics

> **Provisional future implementation tasks.** These unchecked tasks describe
> future code, its conformance tests, and its documentation. This planning PR
> executes none of them, creates no coding stories, and completes none on merge.
> Planning evidence and verification belong in
> [acceptance-checklist.md](acceptance-checklist.md).
>
> RHIDP-18847 first settles shared/per-kind SDK APIs for sections 1–2 and the
> SDK portions of sections 5–6. RHIDP-18849 now owns OGX adoption through the
> concrete task mappings recorded in superseded section 3 below;
> RHIDP-18850 now owns ai-integrations adoption through the concrete task
> mappings recorded in superseded section 4 below. Their accepted
> profiles and RHIDP-18846/18848 lifecycle/safety contracts constrain applicable
> conformance work. Those are specification prerequisites, not coding stories
> implementing these tasks. Later coding stories will map to the final numbered
> tasks after all dependent contracts are accepted; function signatures, export
> names and provider behavior remain for those designs; the annotation names
> and semantic rules below reflect the maintainer-agreed contract.
>
> **SDK-owner handoff — December 8 (issue #5874).** Seven duplicate entries
> (1.1–1.3, 2.3–2.4, 5.1 and 5.4) are superseded by their existing owners in
> [ai-catalog-provider-sdk-contracts/tasks.md](../ai-catalog-provider-sdk-contracts/tasks.md).
> Those SDK tasks are the single execution owners for the transferred outputs;
> the version specification and design remain the source of the accepted
> semantic rules and example matrices. **8 active unchecked tasks remain:**
> 2.1, 2.2, 5.2, 5.3 and 6.1–6.4. The earlier 22, 19 and 15 counts recorded in
> [acceptance-checklist.md](acceptance-checklist.md) and [audit.md](audit.md)
> are historical checkpoints of their own revisions.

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

- [ ] 2.1 Add `rhdh.io/ai-asset-version-original` annotation constant to `ai-catalog-entity-provider-sdk` annotation constants
- [ ] 2.2 Add `rhdh.io/ai-asset-version-scheme` annotation constant to `ai-catalog-entity-provider-sdk` annotation constants
- ~~2.3 Update SDK normalizer or provider-level helpers to populate original-value and scheme annotations according to the conditional rules (original omitted when it equals normalized; absent for missing, empty, or whitespace-only versions; documented whitespace cleanup precedes preservation)~~ **SUPERSEDED** by SDK-contracts task **2.6** (shared `buildVersionAnnotations`, consuming the task **2.4** normalization policy) in [ai-catalog-provider-sdk-contracts/tasks.md](../ai-catalog-provider-sdk-contracts/tasks.md#2-version-scheme-type-and-classification). No independent provider helper or silent legacy-normalizer change is retained.
- ~~2.4 Add unit tests for original-value preservation, covering pass-through omission, lossy-transform inclusion, documented whitespace cleanup, and missing/empty/whitespace-only handling~~ **SUPERSEDED** by SDK-contracts task **2.6** in [ai-catalog-provider-sdk-contracts/tasks.md](../ai-catalog-provider-sdk-contracts/tasks.md#2-version-scheme-type-and-classification).

## 3. ~~Provider Adoption — OGX~~ SUPERSEDED

RHIDP-18849 defines these OGX implementation boundaries in
[ai-catalog-provider-adoption/tasks.md](../ai-catalog-provider-adoption/tasks.md).
The IDs below remain as history, not active implementation tasks. Do not create
additional coding stories from them. With the section 4 handoff below, this
left 15 active unchecked tasks in this version-semantics change; the December 8
SDK-owner handoff above now leaves 8. Shared semantic contracts are unchanged.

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

- ~~5.1 Add conformance test: every scheme value in the taxonomy has at least one test case in the classifier~~ **SUPERSEDED** by SDK-contracts task **2.3** (same classifier suite) in [ai-catalog-provider-sdk-contracts/tasks.md](../ai-catalog-provider-sdk-contracts/tasks.md#2-version-scheme-type-and-classification).
- [ ] 5.2 Add conformance test: normalization collision cases from Decision 3 — verify helper-specific collisions and preservation of supplied originals; verify absent originals and digest-prefix collisions are not claimed to establish revision identity
- [ ] 5.3 Add conformance test: declared version, verified OCI/NPX artifact digest, derived fallback, and observation revision retain their distinct meanings; OCI URI/record digests agree and no normalized-record fingerprint is invented
- ~~5.4 Add conformance test: missing, empty, or whitespace-only source version results in absent original annotation and `unknown` scheme, not empty string or placeholder~~ **SUPERSEDED** by SDK-contracts tasks **2.3** and **2.6** in [ai-catalog-provider-sdk-contracts/tasks.md](../ai-catalog-provider-sdk-contracts/tasks.md#2-version-scheme-type-and-classification).

## 6. Code Documentation

- [ ] 6.1 Update `ai-catalog-entity-provider-sdk` package README with version semantics annotation documentation
- [ ] 6.2 Document version scheme taxonomy and comparison constraints in SDK JSDoc
- [ ] 6.3 Update relevant `app-config.*.yaml` examples if version-related configuration changes
- [ ] 6.4 After SDK design and applicable provider adoption, reconcile `specifications/annotation-specification.md` with the final accepted contract and migration guidance as part of implementation documentation; distinguish proposed behavior from implemented/released behavior
