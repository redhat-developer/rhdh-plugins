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

[RHIDP-18850](https://redhat.atlassian.net/browse/RHIDP-18850) owns the
[workspace-local ai-integrations adoption change](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/proposal.md). This Boost change
supplies its shared inventory/cohort and contract references, while its
provider-specific design, tasks and acceptance checks live with those plugins.

## What Changes

- Record current provider registration, configuration, identity, metadata,
  source capabilities, mutations, persistence, and ownership with implementation
  evidence in [provider-inventory.md](provider-inventory.md).
- Separate observed client behavior from source capabilities that still require
  upstream contract verification or deployment evidence. Q3 accepts the stated
  inventory limits; later profiles must verify relied-on guarantees or define
  accepted safe limitations before acceptance.
- Record the maintainer-selected adoption cohort: OGX model/agent, model-catalog,
  MCP-registry and NPX-backed skills through SkillsCatalogProvider, with
  KServe retained as a supporting source service. As corrected on 2026-12-08
  (issue #5868), the validation order is **OGX model smoke → NPX skills
  qualification → MCP-registry qualification**. OCI-backed skills remain a
  nonshipping demo whose basic catalog import continues to work.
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
- Expose the native ingestion options through startup config/schema wiring and
  materialize source annotations as shared SDK `sourcedFrom` / `sourceOf` catalog
  relations, with AI Catalog entity-page navigation (December 11 maintainer addition).
- Specify initialization, provider-name continuity, identity preservation,
  quiescent stop/start cutover and Backstage-owned native restart recovery.
- Wire/test native package and development-host integration under task 3.4 before cutover fixtures; published-plugin rollout validation uses the existing maintenance pipeline outside RHIDP-19957.
  Per the December 10 maintainer scope correction, ship only native incremental
  providers. Retire the separately maintained classic rollback artifact (1.9);
  no alternate entry point or classic/native mode is part of RHDHPLAN-1507.
- Record individually verifiable implementation tasks for future code, tests,
  and code documentation as the checklist within one Boost adoption coding
  story under RHIDP-18842, qualified by this change path and accepted revision.
- Link the [ai-integrations adoption profiles](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/specs/ai-integrations-provider-adoption/spec.md), whose provider-specific
  material and 32 active tasks are owned in that workspace under RHIDP-18850.

This change owns the RHIDP-18843 inventory, RHIDP-18849 OGX profiles and 19 active OGX
tasks (retired ID 1.9 is retained for traceability). [Design](design.md), [planning spec](specs/ai-catalog-provider-adoption/spec.md),
[OGX spec](specs/ogx-entity-provider/spec.md), [tasks](tasks.md) and
[acceptance checks](acceptance-checklist.md) retain those responsibilities.
RHIDP-18850 consumes the shared inputs from its own workspace change. No coding
stories are created and planning merge establishes no runtime readiness.

## Capabilities

### New Capabilities

- `ai-catalog-provider-adoption`: An evidence-backed provider inventory, explicit
  cohort/pilot decisions, and inputs to later provider adoption specifications.
  The initial stage defines planning acceptance, not new runtime behavior.
  The former change-local `ogx-provider-adoption` profile is consolidated by
  RHIDP-19957 into the existing `ogx-entity-provider` capability. Task 3.3's
  [coverage map](design.md#d18-rhidp-19957-canonical-reconciliation) preserves all
  eight profile requirement groups. The runtime delta uses the canonical path
  and requirement names, so later sync/archive does not create a second permanent
  OGX capability. Release archival remains separate; task 3.4 covers delivered development-host integration, not a new deployment qualification project.

The `ai-integrations-provider-adoption` capability is owned by the linked
ai-integrations change. It is not a Boost capability or duplicate spec here.

### Modified Capabilities

- `ogx-entity-provider`: native model/agent registration, SDK metadata/version
  annotations, startup-configured ingestion options, passive Locations and
  bidirectional source relations, failed-read/valid-empty safety, identity and
  ownership, cutover/recovery and deconfiguration semantics. The canonical spec
  describes implemented behavior; the aligned MODIFIED delta retains the same
  requirement names. Task 3.4 covers repository integration; installed-plugin validation belongs to the existing maintenance pipeline.

- `ai-catalog-entity-extensions`: source-relations card on asset and Location
  entity pages, with routed links in both directions. Its ADDED requirement
  delta matches the canonical source-navigation addition.

## Canonical Touchpoints

Change type: the original stories were **docs-only planning**. RHIDP-19957
implements the Boost OGX adoption, associated tests and documentation.

- Product PRDs under `specifications/prd/`: **None** modified. The current
  [RHDHPLAN-1507](https://redhat.atlassian.net/browse/RHDHPLAN-1507) issue and
  RHIDP-18843/RHIDP-18849/RHIDP-18850 define this story's scope.
- ADRs under `specifications/adr/`: **None** modified. No shared-SDK or ingestion
  architecture decision is made here; cohort/pilot planning is change-local.
- Long-lived specifications under `openspec/specs/`: the existing
  [OGX specification](../../specs/ogx-entity-provider/spec.md) now describes the
  delivered native behavior. Its change-local delta is reconciled under the
  same capability; no parallel OGX capability is introduced. The existing
  [entity-page extensions specification](../../specs/ai-catalog-entity-extensions/spec.md)
  also includes the maintainer-requested source navigation, with an aligned
  ADDED requirement delta.

## Historical planning non-goals

The following boundary applied to the completed specification-authoring stories.
RHIDP-19957 now owns the OGX code/tests/docs described above, including the
December 11 additive shared source processor/constants and AI Catalog source
navigation. Earlier SDK delivery retains its own owner; ai-integrations runtime
implementation remains RHIDP-19958.

No production code, runtime migration, SDK API design, incremental-ingestion
engine, package publication, or coding Jira stories. No TS/runtime/config/
package/changeset changes, canonical specification promotion, generated
schema/config templates, or Neo4j/bundle/stretch scope. OCI skills remain a
nonshipping demo, not an RHDH 2.2 commitment; NPX skills shipping scope is
specified by the ai-integrations adoption change. No registry
product selection, Neo4j/SkillBundle contract, or abandoned provider
restoration is introduced.

## Historical planning impact

The following describes the original planning merge. RHIDP-19957 changes the
OGX runtime/host dependencies and metadata contract with a major changeset;
existing entity identities are preserved. Publication/dev-cluster validation is operational maintenance outside this coding story.

Planning references cover Boost OGX providers and ai-integrations model-catalog,
MCP-registry, and skills-catalog providers, together with their source-service
boundaries. Runtime packages, dependencies, dynamic-plugin wiring, and existing
entity identities remain unchanged. This work does not expand the RHDH 2.1
release boundary or duplicate the completed RHIDP-18759 baseline reconciliation.
