# Proposal: AI Catalog Provider Adoption

## Why

[RHIDP-18843](https://redhat.atlassian.net/browse/RHIDP-18843), under
[RHIDP-18841](https://redhat.atlassian.net/browse/RHIDP-18841), needs a verified
inventory, adoption cohorts, and pilot for RHDHPLAN-1507.
Current providers differ in source protocols, entity identity, catalog mutation
mode, and recovery state; backend source services must not be mistaken for
catalog entity providers.

[RHIDP-18849](https://redhat.atlassian.net/browse/RHIDP-18849), under the same
RHIDP-18841, defines the concrete OGX model and agent provider adoption profiles
that consume the accepted inventory and the merged RHIDP-18844 through RHIDP-18848
metadata/version/lifecycle/SDK/minimum-safety contracts.

[RHIDP-18850](https://redhat.atlassian.net/browse/RHIDP-18850), under the same
RHIDP-18841, defines the concrete ai-integrations provider adoption profiles for
ModelCatalogResourceEntityProvider, McpRegistryEntityProvider, and
SkillsCatalogProvider. These profiles consume the same merged contracts and the
accepted inventory, grounded in the actual ai-integrations implementations.

## What Changes

- Record current provider registration, configuration, identity, metadata,
  source capabilities, mutations, persistence, and ownership with implementation
  evidence in [provider-inventory.md](provider-inventory.md).
- Separate observed client behavior from source capabilities that still require
  upstream contract verification or deployment evidence. Q3 accepts the stated
  inventory limits; later profiles must verify relied-on guarantees or define
  accepted safe limitations before acceptance.
- Record the maintainer-selected adoption cohort: OGX model/agent, model-catalog,
  and MCP-registry, with skills outside the initial 2.2 shipping cohort and
  KServe retained as a supporting source service. The selected validation order is **OGX model smoke → OCI skills pilot →
  MCP-registry validation later**. OCI remains outside the 2.2 shipping cohort.
  Final designs depend on the shared contracts; this inventory does not deliver
  provider migration.
- Establish **eventual adoption and conformance coverage for every catalog entity
  provider across Boost and ai-integrations**, including the skills provider.
  The pilot sequence is the starting order, not a permanent subset; coverage and
  product shipping commitments are separate decisions.
- Feed the accepted inventory into RHIDP-18849 and RHIDP-18850. Those stories
  specify concrete adoption after the metadata/SDK and incremental-ingestion
  contracts from RHIDP-18839 and RHIDP-18840 are accepted.
- Define the OGX model provider adoption profile (RHIDP-18849): nonpaged
  `/v1/models` to one aggregate `AiModelServerAPI` via native
  `next()`/`around()` registration, with metadata/version/source annotations,
  passive Location emission, `serverVersion` config gap resolution, and
  failed-read safety.
- Define the OGX agent provider adoption profile (RHIDP-18849): startup config
  to `AiResource` entities via native registration, with the same annotation
  and Location compliance, valid-empty handling, and name-collision isolation.
- Specify initialization, cutover with provider-name continuity, no concurrent
  owners, identity preservation, and rollback for both OGX providers.
- Deliberately include future ordinary-provider rollback safety (task 1.9) and
  deployable native host wiring/packaging (task 3.4) as adoption prerequisites.
  These implement the story's rollback and configuration/dynamic-plugin wiring
  acceptance criteria; they are not production changes in this planning PR.
- Qualify a specific ordinary rollback build before native adoption, retaining
  adopted annotations and passive source Locations for both providers. Keep
  stop/start cutover and separately qualified native re-adoption distinct from
  normal Backstage-owned native restart recovery. Exact rollback version and
  packaging remain implementation choices; no new runtime mode is introduced.
- Record individually verifiable implementation tasks for future code, tests,
  and code documentation mapped 1:1 to RHIDP-18842 stories.
- Define the model-catalog provider adoption profile (RHIDP-18850): bridge-backed
  single-page enumeration to `AiModelServerAPI` via native `next()`/`around()`
  registration, with metadata/version/source annotations, passive Location
  emission, incomplete-read safety versus record isolation, and bridge response verification against
  the consumed `@redhat-ai-dev/model-catalog-types` contract.
- Define the MCP-registry provider adoption profile (RHIDP-18850): multi-page
  cursor enumeration to `API` entities with `spec.type: mcp-server` via native
  registration, with AI asset annotations alongside existing MCP-namespace
  annotations, passive Location emission, and safeguard disposition replacing
  in-memory state with native module durability.
- Define the SkillsCatalogProvider adoption profile (RHIDP-18850): source-specific reconciliation adapted to native page emission, with every existing safeguard
  explicitly dispositioned as retained, replaced, or adapted. Preserves
  conditional pending-delta replay, partial/ready snapshot safety, processed
  catalog visibility checks, OCI retention acknowledgments, and multi-source
  ownership. The source API remains a bounded snapshot; the OCI pilot emits multiple native
  pages over a stable durable observation.

This change spans the accepted RHIDP-18843 inventory, RHIDP-18849 OGX
profiles, and RHIDP-18850 ai-integrations profiles. The
[design](design.md) records the accepted cohort and pilot selection;
the [behavioral specification](specs/ai-catalog-provider-adoption/spec.md)
defines planning acceptance, the
[OGX profile specification](specs/ogx-provider-adoption/spec.md)
defines OGX adoption, and the
[ai-integrations profile specification](specs/ai-integrations-provider-adoption/spec.md)
defines ai-integrations adoption. The [acceptance checklist](acceptance-checklist.md)
tracks planning verification and handoff. RHIDP-18849 defines the OGX
future code/test/code-documentation tasks in [tasks](tasks.md); RHIDP-18850
defines the ai-integrations tasks. No coding stories are created,
and file presence does not establish runtime implementation readiness.

## Capabilities

### New Capabilities

- `ai-catalog-provider-adoption`: An evidence-backed provider inventory, explicit
  cohort/pilot decisions, and inputs to later provider adoption specifications.
  The initial stage defines planning acceptance, not new runtime behavior.
- `ogx-provider-adoption`: Concrete adoption profiles for OGX model and agent
  providers. Specifies native incremental registration, metadata/version/source
  compliance, source Location emission, identity preservation, cutover, and
  safety behavior grounded in the
  [canonical 2.1 OGX specification](../../specs/ogx-entity-provider/spec.md)
  and actual provider implementations.

`ogx-provider-adoption` is a change-local adoption/migration profile, not a second
permanent runtime capability. After runtime delivery, task 3.3 incorporates its
durable behavior into the existing canonical `ogx-entity-provider` specification
and reconciles the profile delta before sync/archive. Do not create a parallel
canonical `ogx-provider-adoption` specification. No canonical sync occurs here.

- `ai-integrations-provider-adoption`: Concrete adoption profiles for
  model-catalog, MCP-registry, and SkillsCatalogProvider. Specifies native
  incremental registration, metadata/version/source compliance, source Location
  emission, identity preservation, cutover, safeguard disposition, and safety
  behavior grounded in the ai-integrations implementations. The skills provider
  profile dispositions every existing safeguard under the native lifecycle.

`ai-integrations-provider-adoption` is a change-local adoption/migration
profile, not a permanent runtime capability. After runtime delivery,
implementation tasks specify updates to relevant canonical specifications.
No canonical sync occurs here.

### Modified Capabilities

None under `openspec/specs/` is modified here. The OGX profile plans future
changes to the implemented OGX provider capability, whose canonical specification
remains the 2.1 behavior reference until code delivery and the corresponding
documentation update. This planning PR does not promote future behavior.

## Canonical Touchpoints

Change type: **docs-only** planning.

- Product PRDs under `specifications/prd/`: **None** modified. The current
  [RHDHPLAN-1507](https://redhat.atlassian.net/browse/RHDHPLAN-1507) issue and
  RHIDP-18843/RHIDP-18849/RHIDP-18850 define this story's scope.
- ADRs under `specifications/adr/`: **None** modified. No shared-SDK or ingestion
  architecture decision is made here; cohort/pilot planning is change-local.
- Long-lived specifications under `openspec/specs/`: **None** modified in this
  spec-only change. The
  [implemented OGX specification](../../specs/ogx-entity-provider/spec.md) remains
  the Boost release behavior reference. Implementation task 3.3 specifies a
  future update to that specification after code delivery; it is not performed
  here.

## Non-goals

No production code, runtime migration, SDK API design, incremental-ingestion
engine, package publication, or coding Jira stories. No TS/runtime/config/
package/changeset changes, canonical specification promotion, generated
schema/config templates, or Neo4j/bundle/stretch scope. Experimental OCI/NPX
skills work is an input, not an automatic RHDH 2.2 commitment. No registry
product selection, Neo4j/SkillBundle contract, or abandoned provider
restoration is introduced.

## Impact

Planning references cover Boost OGX providers and ai-integrations model-catalog,
MCP-registry, and skills-catalog providers, together with their source-service
boundaries. Runtime packages, dependencies, dynamic-plugin wiring, and existing
entity identities remain unchanged. This work does not expand the RHDH 2.1
release boundary or duplicate the completed RHIDP-18759 baseline reconciliation.
