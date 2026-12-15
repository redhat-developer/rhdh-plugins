# Tasks: AI Catalog Metadata and Provenance

> [RHIDP-18844](https://redhat.atlassian.net/browse/RHIDP-18844) specifies the
> metadata and provenance contract. This change remains the normative
> requirement/example owner and has **zero standalone implementation tasks**.
> That means its requirements are **delegated** to the execution owners below,
> not implemented, dev complete or eligible for automatic archive. Merging this
> planning change does not complete any implementation task.
>
> Planning acceptance checks are in
> [acceptance-checklist.md](acceptance-checklist.md), not here.
>
> **Deferrals:**
> Version scheme normalization → RHIDP-18845.
> Shared/per-kind SDK contracts → RHIDP-18847.
> Incremental ingestion lifecycle → RHIDP-18846.
> Recovery and safe-removal behavior → RHIDP-18848.
> Provider adoption profiles → RHIDP-18849 / RHIDP-18850.

## Canonical Touchpoints

Change type: **docs-only** planning. No implementation tasks.

- Product PRDs under `specifications/prd/`: **None** modified.
- ADRs under `specifications/adr/`: **None** modified.
- Long-lived specifications under `openspec/specs/`: **None** modified.

## Requirement-to-owner handoff

December 9 (issue #5875). Every requirement in the
[metadata/provenance specification](specs/ai-catalog-metadata-provenance/spec.md)
has an execution owner below. Owners are workspace-qualified:
**SDK** = [SDK-contracts tasks](../ai-catalog-provider-sdk-contracts/tasks.md),
**B** = [Boost adoption tasks](../ai-catalog-provider-adoption/tasks.md),
**A** = [ai-integrations adoption tasks](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/tasks.md);
identical x.y IDs in different owners are not interchangeable. Each owner is one
future coding story with its x.y tasks as checklist items, per the
[coding-story model and dependency gates](../ai-catalog-provider-sdk-contracts/tasks.md#coding-story-model-and-dependency-gates).
The exact existing annotation/Location contract is unchanged, including
separate passive Location validation, the accepted source-reference equality,
NPX shipping guarantees and the explicit OCI compatibility exceptions.

| Requirement                                               | Execution owner(s)                                                                                                                                                                                                                                                                                                                            |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rhdh.io/ai-asset-category` annotation semantics          | SDK **1.2/3.1** (taxonomy re-export, target validation); population/validation in B **1.3/1.6/2.2/2.5** and A **4.4/4.7/5.4/5.7/6.3/6.7**; tests B **1.7/2.6**, A **4.8/5.8/6.8**                                                                                                                                                             |
| `rhdh.io/ai-asset-version` annotation semantics           | SDK version helpers/validator **2.1–2.7/3.1**; raw-version integration B **1.2–1.3/2.2** and A **4.3–4.4/5.4/6.7**. The [version-semantics change](../ai-catalog-version-semantics/tasks.md) remains the semantic/example source                                                                                                              |
| `rhdh.io/ai-asset-source` annotation semantics            | SDK **3.2–3.3** (validation/processing support); concrete emission B **1.3–1.4/2.2–2.3** and A **4.4–4.7/5.4–5.7/6.3–6.7**                                                                                                                                                                                                                    |
| Kind/spec.type to category mapping                        | SDK **1.2/3.1**, with upstream `kind` validation preserved at SDK **3.4**; actual mappings B **1.3/2.2** and A **4.4/5.4/6.3**. Upstream kind/schema responsibilities are unchanged                                                                                                                                                           |
| Source identity and Location correlation                  | SDK **3.2–3.3**; concrete correlation B **1.3–1.4/2.2–2.3** and A **4.4–4.7/5.4–5.7/6.3–6.7**                                                                                                                                                                                                                                                 |
| Navigable source provenance                               | SDK **1.2/3.3/8.4** owns exports, shared processor and lifecycle conformance; B **3.1** and A **7.3** own once-per-host registration; B **1.7/2.6** and A **4.8/5.8/6.8** prove stored relations. The shared frontend source card is delivered under the December 11 RHIDP-19957 scope addition, not another standalone metadata coding task. |
| Source metadata safe exposure                             | SDK diagnostics **3.4**; provider-specific validation/emission tests B **1.7/2.6** and A **4.8/5.8/6.8**, carrying [safety](../ai-catalog-ingestion-safety/tasks.md) F 2.1/2.4                                                                                                                                                                |
| Management annotation consistency                         | SDK **5.3** documentation; B/A identity/registration behavior and tests B **3.1/3.2/3.4** and A **7.1/7.2/7.3**                                                                                                                                                                                                                               |
| Mutation ownership is distinct from source correlation    | SDK **5.3** documentation; registration with existing provider names/locationKeys and tests B **3.1/3.2** and A **6.1/7.1/7.2**                                                                                                                                                                                                               |
| Provider-owned targetless source Locations                | SDK **3.2–3.3** (separate passive validation); emission B **1.4/2.3** and A **4.5/5.5/6.4**                                                                                                                                                                                                                                                   |
| Deterministic identity and duplicate ingestion prevention | Concrete identity/mapping/host tasks B **1.1/2.1/2.4/3.1/3.2** and A **4.1/5.1/5.4/6.1/6.4/7.1/7.2**, preserving accepted limits; no generic identity registry                                                                                                                                                                                |
| Semantic metadata preserves native representation         | B **1.3/2.2** and A **4.4** (kinds, names, spec overrides, links), **5.4** (raw MCP annotations) and **6.3** (skill identity and references)                                                                                                                                                                                                  |
| Missing required metadata remains invalid                 | SDK target validator **3.1** with shared conformance **8.4**; integration B **1.6/2.5** and A **4.7/5.7/6.7**; real-adopter tests B **1.7/2.6** and A **4.8/5.8/6.8**                                                                                                                                                                         |

Shared SDK API/README/JSDoc/migration documentation belongs to SDK (**1.3**,
**1.4**, **5.3**, **6.1**, **6.3**, **7.1**, **8.5**); provider
configuration/operations/migration documentation belongs to B **1.8/2.7** and
A **4.9/5.9/6.9**. The end-to-end `workspaces/boost/specifications/annotation-specification.md`
closeout is assigned to A **7.4**, after the applicable implementation in both
workspaces, with the existing capability/Boost-owner review boundary retained.
SDK **8.5** references that later closeout and can complete with SDK delivery.
This supersedes the earlier SDK-owned post-adoption closeout mapping and avoids a
circular dependency between the three coding stories.
