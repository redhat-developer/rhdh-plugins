# Proposal: ai-integrations Provider Adoption

**Implementation:** RHIDP-19958 / PR #5918 implements this accepted plan.
Task 7.4 reconciliation drafts remain subject to capability-owner acceptance;
publication and deployed-cluster qualification remain outside this coding story.

## Why

[RHIDP-18850](https://redhat.atlassian.net/browse/RHIDP-18850), under
[RHIDP-18841](https://redhat.atlassian.net/browse/RHIDP-18841), specifies adoption
and migration for the model-catalog, MCP-registry and skills-catalog providers.
The profiles belong with the plugins in ai-integrations. Earlier drafting in
Boost is superseded by this workspace-local ownership; the existing review
corrections and source-specific safeguards are carried forward.

## What Changes

- Relocate the source-grounded adoption profiles and design D12–D17 into this
  change, then refine them through the maintainer grill-me decisions below.
- Specify model-catalog list/detail validation, native MCP pages/completion,
  skills native pages over bounded observations, and retained source safeguards.
- Specify metadata/version/Location correlation, identity, native registration,
  migration/native recovery and automated development-host integration tests for these plugins.
- Require a narrow KServe producer/consumer completeness gate, independent
  healthy-source skills updates while release is deferred, MCP cursor/config
  compatibility and native burst pacing without the legacy whole-scan cap.
- Own the 32 active implementation tasks 4.1–7.4 (retired 7.5 retains its ID) and separate planning checks.
  Section 6 adopts the shared SkillsCatalogProvider native lifecycle with NPX
  as the shipping qualification path and OCI as a nonshipping demo with
  working imports; section 7 is model-catalog, MCP and NPX skills
  shipping-cohort work. Runtime delivery is tracked in RHIDP-19958; no additional coding stories are created by this change.
- Apply the 2026-12-08 scope correction (issue #5868): validation order OGX
  model smoke → NPX skills → MCP-registry; NPX skills join the 2.2 shipping
  cohort; OCI-specific QoS obligations are explicitly deferred in D16 rather
  than required of NPX or the shared SDK.
- Specify startup-wired, backend-only native ingestion options for every
  provider instance, with explicit defaults, migration and independent overrides;
  require actual bidirectional source relations through the shared SDK processor,
  registered once per host ([D18](design.md#d18-startup-configuration-for-native-ingestion-and-catalog-source-relations),
  December 11 preparation for RHIDP-19958).
- Consume the accepted inventory/cohort and shared metadata/version/lifecycle/
  SDK/safety contracts from Boost through links, without duplicating ownership.

The December 10 maintainer correction removes the OpenSpec-added classic
rollback backup plan. All runtime adoption uses Backstage native incremental
ingestion. Normal native recovery and required NPX source persistence remain;
no duplicate classic providers, alternate entry points or runtime toggle are
required. The original decisions remain historical in the journal.

## Capabilities

### New Capabilities

- `ai-integrations-provider-adoption`: Workspace-local provider adoption and
  migration profiles, defined by the [behavioral spec](specs/ai-integrations-provider-adoption/spec.md)
  and explained by [design](design.md). This is a change-local migration profile,
  not a parallel permanent runtime capability. Task 7.4 consolidates shipped
  behavior into the applicable canonical capabilities after code delivery.

### Modified Capabilities

Implementation reconciles the existing model-catalog capability and prepares
the MCP canonical destination under task 7.4. Skills remains with its existing
`oci-npx-skills-registry-demo` owner; no parallel permanent adoption capability
is introduced. Owner acceptance of the reconciliation remains pending.

## Canonical Touchpoints

Change type: **implementation of the accepted adoption plan**. Task 7.4
prepares delivered-behavior reconciliation in
`openspec/specs/ai-model-server-entity-provider/spec.md` and
`openspec/specs/mcp-registry-provider/spec.md`, plus explicit handoffs in the
existing MCP and skills change areas. The cross-workspace annotation companion
is updated without transferring shared SDK or mapping ownership. Capability-owner
acceptance remains pending before canonical closeout; no archive occurs here.

## Implementation and deployment boundary

RHIDP-19958 owns provider code, dependency/configuration wiring, development-host
fixtures and code/migration documentation. Task 7.3 reuses the existing dynamic
plugin packaging and publication pipeline; it does not create a new export or
rollout workflow. Published-plugin installation, dev-cluster configuration and
rollout smoke tests are normal maintenance outside this coding story. They do
not require a separate implementation PR or keep the story open after its code,
tests and documentation are merged. Deployment findings become bugs or new
Jiras. This boundary preserves the runtime requirement to load the compatible
upstream incremental-ingestion module once and the agreed automated tests.

## Non-goals

No new publication/export pipeline, coding Jira creation, shared SDK
redefinition, classic fallback or provider-owned retry/replica engine. OCI-backed
skills are not added to RHDH 2.2 shipping scope; basic imports work through the
shared native lifecycle and full OCI QoS qualification is not claimed.
KServe/OCI/NPX connector backends remain source services. No release shipment,
installed-plugin validation or canonical-owner approval is claimed by tests.

## Impact

This workspace owns [tasks](tasks.md), [acceptance checks](acceptance-checklist.md)
and its journal. The [Boost inventory and OGX change](../../../../boost/openspec/changes/ai-catalog-provider-adoption/proposal.md) retains the
shared inventory/cohort, OGX profiles and its 19 active tasks; shared contracts remain
there. Relative links and future story mapping identify the owning workspace.
