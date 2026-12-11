# Design: AI Catalog Provider Adoption

## Context

[RHIDP-18843](https://redhat.atlassian.net/browse/RHIDP-18843) establishes the
inventory, adoption cohort, and pilot inputs for RHIDP-18841. The
[proposal](proposal.md) defines this planning scope; the
[provider inventory](provider-inventory.md) records the inspected implementation
and its evidence limits.

[RHIDP-18849](https://redhat.atlassian.net/browse/RHIDP-18849) extends this
change with the concrete OGX model and agent provider adoption profiles. These
profiles consume the merged contracts from RHIDP-18844 (metadata/provenance),
RHIDP-18845 (version semantics), RHIDP-18846 (incremental ingestion),
RHIDP-18847 (SDK contracts), and RHIDP-18848 (ingestion safety), and the
restored RHIDP-15258/RHIDP-18759 baseline. Both profiles are grounded in the
[canonical OGX specification](../../specs/ogx-entity-provider/spec.md) and
the actual provider implementations, their tests, and configuration. The
[OGX profile specification](specs/ogx-entity-provider/spec.md) defines the
behavioral contract; implementation tasks are individually verifiable checklist
items within one coding story for this workspace-qualified change under
RHIDP-18842, tied to its accepted revision.

[RHIDP-18850](https://redhat.atlassian.net/browse/RHIDP-18850) owns the
[ai-integrations workspace change](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/design.md). Its D12–D17 profiles and tasks
4.1–7.5 consume this shared inventory/cohort and the Boost contracts. Local
Boost design D1–D11 continues to own inventory decisions and OGX adoption.

The inventory distinguishes five catalog EntityProvider classes from three
backend source services. Four providers currently submit full mutations; the
skills provider instead has durable source-scoped delta reconciliation and OCI
retention acknowledgments. These mechanisms are not evidence that any provider
has adopted Backstage incremental ingestion or the complete future 1507 SDK.

The maintainer accepted the adoption cohort in grill-me Q1 and selected OGX model
smoke followed by an OCI skills validation pilot in Q2. On 2026-12-08 (issue
#5868, after RHIDP-18850 / PR #5827 merged) the maintainer superseded that
skills choice: NPX-backed skills join the 2.2 shipping cohort and are the
representative skills qualification path; OCI-backed skills remain a
nonshipping demo with working catalog imports. The story must not be described as complete while required
source-capability evidence or its explicit limitation/ownership disposition
remains unresolved.

## Canonical Touchpoints

Change type: the original stories were **docs-only planning**. RHIDP-19957
now implements the Boost OGX adoption, associated tests and documentation;
task 3.3's canonical reconciliation is described in D18.

- Product PRDs under `specifications/prd/`: **None** modified. The current
  [RHDHPLAN-1507](https://redhat.atlassian.net/browse/RHDHPLAN-1507) issue and
  RHIDP-18843/RHIDP-18849/RHIDP-18850 provide the scope.
- ADRs under `specifications/adr/`: **None** modified. This change does not decide
  the shared SDK or ingestion architecture.
- Long-lived specifications under `openspec/specs/`: the existing
  [OGX specification](../../specs/ogx-entity-provider/spec.md) now describes the
  delivered native behavior. Its change-local MODIFIED delta uses the same
  capability and requirement names. Source/tests/docs are complete pending PR
  merge; deployed-plugin validation uses the existing maintenance pipeline
  outside RHIDP-19957. No release archival occurs here.

## Goals / Non-Goals

**Goals:**

- Make current provider/source boundaries and source capabilities reviewable
  through a single evidence inventory.
- Record the initial shipping cohort and eventual adoption/conformance coverage
  for **all catalog entity providers across Boost and ai-integrations**, without
  promoting OCI demo skills work into RHDH 2.2 product scope.
- Select a pilot and proposed progression based on demonstrated source behavior,
  identity/ownership constraints, and recovery complexity.
- Identify evidence gaps and later contract owners before provider-specific
  adoption specifications are written.

**Historical planning non-goals:**

These limits applied to the completed specification-authoring stories.
RHIDP-19957 now owns the OGX code/tests/docs, including the December 11
source-navigation additions described above; ai-integrations implementation
remains RHIDP-19958. Publication/dev-cluster maintenance follows the boundary
recorded in D18 rather than becoming additional coding work.

- Production code, configuration rollout, catalog mutation, or package release.
- New metadata/Location/version schemas, public SDK APIs, or an ingestion engine.
- Fixing every reliability limitation discovered while inventorying providers.
- Changing source-service plugins into catalog entity providers.
- Selecting an OCI product, shipping OCI demo skills work, or reviving
  historical graph/bundle/provider contracts.
- Creating coding Jira stories or claiming runtime qualification or external
  architect/frontend approval.

## Decisions

### D1: Preserve the maintainer-selected provider/source boundary

**Status: Accepted in grill-me Q1, 2026-11-12; skills disposition superseded by
the maintainer on 2026-12-08 (issue #5868).**

The RHDH 2.2 adoption planning cohort is:

1. Boost `OgxModelEntityProvider`.
2. Boost `OgxAgentEntityProvider`.
3. ai-integrations `ModelCatalogResourceEntityProvider`.
4. ai-integrations `McpRegistryEntityProvider`.
5. ai-integrations `SkillsCatalogProvider` for **NPX-backed** skills sources.

KServe/Kubeflow remains a supporting source service. Consider source-protocol
changes only when its catalog consumer requires them under the accepted shared
contracts. NPX-backed skills ship in 2.2 and are the representative skills
validation path in D4. OCI-backed skills remain a nonshipping demo: OCI sources
continue to import through the same SkillsCatalogProvider native lifecycle,
while higher-level OCI-specific QoS is explicitly deferred by the
[ai-integrations profile D16](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/design.md#d16-skillscatalogprovider-native-pages-and-source-specific-safeguards).
The 2026-11-12 selection kept all skills work outside 2.2 with NPX as a
reference input; that history remains in the journal. Neither selection
converts the NPX or OCI source services into catalog providers.

**Eventual coverage is all catalog entity providers across both workspaces**,
not only the initial cohort or selected pilot. This includes all five currently
inventoried classes, including SkillsCatalogProvider. Recheck the inventory as
providers are added or changed so none is silently omitted. Supporting source
services remain distinct from providers. Eventual adoption/conformance coverage
does not imply that every source, including the OCI demo, ships in RHDH 2.2.

**Rationale:** Catalog ownership belongs to the actual registered providers.
Source acquisition, normalization, and retained content can have separate owners
and lifecycles. Their existence does not create additional catalog providers.

**Alternatives considered:** Treat every backend plugin as an adopter, which
would blur these ownership boundaries; or include OCI skills in 2.2 shipping
scope, which would expand the agreed release scope. Neither is the selected plan.

### D2: Keep evidence and capability claims separate

**Status: Evidence limits accepted for inventory purposes in grill-me Q3,
2026-11-13.**

The inventory is the current-behavior evidence record. Each provider profile
identifies registration/configuration, entity identity, mutation ownership,
metadata/version handling, consumed source protocol, mutation mode, state and
restart behavior, and upstream ownership constraints. Backend source services
are described separately.

Distinguish local client behavior from externally verified source guarantees.
For example, MCP's consumed page cursor is observed; a deployed registry's
change-feed guarantees need separate evidence. A source's lack of a consumed
cursor is not evidence that the source cannot paginate.

Record external verification gaps with the evidence needed to close them and
the affected adoption decision. Before declaring this story complete, resolve
the selected cohort/pilot's required source-capability claims with versioned
contract or deployment evidence, or document a maintainer-accepted limitation
and owning follow-up. Do not silently turn an unknown into a supported feature.

The maintainer accepted the specific OGX, KServe/bridge, MCP, and OCI limits in
the inventory's [source-evidence disposition record](provider-inventory.md#source-evidence-dispositions).
RHIDP-18849 owns OGX follow-up and RHIDP-18850 owns ai-integrations follow-up,
coordinating lifecycle and safety decisions with RHIDP-18846/RHIDP-18848.
Before accepting a later adoption profile, obtain evidence for each guarantee
it relies on or define an accepted safe limitation. This inventory acceptance
does not approve current failure/deletion behavior, prove source completeness,
or qualify a provider for migration.

**Rationale:** A source inventory should constrain later architecture without
pretending to have verified every upstream API or runtime deployment.

**Alternative considered:** A single supported/unsupported flag per source.
That would conflate client omissions, upstream capability, and product support.

### D3: Reuse the inventory as input to later contracts and profiles

**Status: Authoring boundary for this draft.**

Keep the inspected facts in `provider-inventory.md`; later profiles refer to
them and state any verified changes rather than copying conflicting snapshots.
Evidence is pinned to the inspected revision. Refresh affected rows when source
changes invalidate a claim before specification acceptance.

| Owning story              | Input from this inventory                                                                         | Decision left to that story                                         |
| ------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| RHIDP-18844               | Current identity, provenance, missing/generated annotations, absence of emitted Location entities | Metadata and Location correlation/lifecycle contract                |
| RHIDP-18845               | Source/native version fields, hash/digest fallbacks, versioned versus unversioned identities      | Version scheme, original value, normalization, comparison contract  |
| RHIDP-18846               | Full/delta modes, source paging/watch protocols, in-memory versus durable state                   | Backstage incremental lifecycle and responsibility split            |
| RHIDP-18847               | Actual SDK imports and provider-specific responsibilities                                         | Shared/per-kind API, validation, packaging, conformance             |
| RHIDP-18848               | Empty/partial responses, restart, replay, deletion and ownership hazards                          | Minimum failed-read, normal-removal and supported recovery outcomes |
| RHIDP-18849 / RHIDP-18850 | Cohort, source capabilities, identity/state boundaries, pilot decision                            | Concrete provider adoption and upgrade/rollback profiles            |

The skills retention protocol is a reference case the shared design must account
for, not an automatic requirement to add OCI acknowledgment APIs to every SDK.
Existing in-memory last-good/paging and restart-empty observations are inputs
to the RHIDP-18849/RHIDP-18850 adoption profiles, assessed against the
[RHIDP-18848 minimum](../ai-catalog-ingestion-safety/design.md). Failed collection
reads must not become authoritative empty results; complete valid empty
enumeration may remove all assets, and individually omitted records follow
normal catalog outcomes. No SDK last-good store, mandatory empty-source veto,
provider retry loop, or replica-transfer mechanism is implied. Each profile
selects its supported recovery path through existing facilities, rather than
promoting every current provider safeguard into a shared requirement.

RHIDP-18850 now verifies the model-catalog bridge response/type in its [workspace-local profiles](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/design.md). The original inventory did not select a
replacement bridge API or preempt the shared metadata/version contracts.
That inventory-stage boundary remains historical; the concrete profiles consume
the merged RHIDP-18844/RHIDP-18845 decisions.

**Alternative considered:** Specify SDK APIs and conversion steps immediately in 18843. That would preempt the metadata and ingestion stories on which the
provider adoption profiles depend.

### D4: Validate OGX first, NPX skills second, and MCP later

**Status: Accepted in grill-me Q2, 2026-11-12, with OCI skills second;
superseded by the maintainer on 2026-12-08 (issue #5868) to select NPX skills.**

The selected order is:

1. **OGX model smoke** — a simple first adoption path.
2. **NPX skills qualification** — the representative skills path through
   SkillsCatalogProvider, shipping in 2.2. It exercises provider-native
   continuation, burst/restart, partial/failed sources and native deletion.
3. **MCP-registry qualification** — a follow-on exercise after NPX skills, not
   the path immediately after OGX.
4. **Complete coverage of every remaining entity provider across Boost and
   ai-integrations.** The sequence above is the starting order, not the total
   scope. This includes OGX agents and model-catalog/KServe consumer profiles.

All stages depend on accepted shared contracts and the relevant provider
profiles; no implementation starts in this story. OCI-backed skills remain a
nonshipping demo: they import through the same shared SkillsCatalogProvider
native lifecycle, and a basic OCI import regression is retained, but OCI is
not the representative qualification path and full OCI QoS is not claimed.

| Selected stage              | Purpose                                                                                                                                                        | Limitation / exit evidence to define later                                                                                                                                             |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. OGX model smoke          | Check basic SDK metadata/adapter wiring with one aggregate model-server entity                                                                                 | Preserve identity/ownership or require an explicit migration plan. This path cannot qualify multi-page or interrupted-scan safety.                                                     |
| 2. NPX skills qualification | Exercise SkillsCatalogProvider plus the NPX connector: provider-native pages over bounded snapshots, partial/failed sources, durable recovery and native sweep | Keep NPX index discovery paging distinct from provider-native pagination. Preserve identity, integrity, collision and partial/failed safeguards. OCI keeps a basic import regression.  |
| 3. MCP-registry later       | Exercise its distinct cursor paging, versioned identities, scan limits, and source-failure cases after NPX skills                                              | Validate MCP-specific behavior rather than treating the skills path as proof that all source protocols are equivalent.                                                                 |
| 4. Every remaining provider | Complete adoption/conformance coverage for OGX agents and model-catalog, and reconcile any additional providers discovered in either workspace                 | Maintain a provider-by-provider coverage record. Profiles define detailed upgrade/rollback and source-service coordination; no provider is excluded just because it was not the pilot. |

The skills path has two separate enumeration boundaries today: each connector
pages its own source discovery (NPX index, Quay), while SkillsCatalogProvider
makes one bounded snapshot request per source. Discovery paging alone does not
establish that catalog-provider paging, bursts, or checkpoints have been
exercised. [ai-integrations design D16](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/design.md#d16-skillscatalogprovider-native-pages-and-source-specific-safeguards) under RHIDP-18850 specifies
the shared provider's native lifecycle for both source types, the NPX
qualification boundary and the deferred OCI obligations, consuming the merged
RHIDP-18846 contract without reopening that story. Do not invent a new page
API, expose source cursors as SDK cursors, or relabel the current snapshot
consumer as already incremental.

The NPX path must account for the snapshot's partial/ready distinction and size
bounds, durable pending deltas and multi-source independence described in the
inventory. OCI content acknowledgments remain where compatible with the native
lifecycle but are not a shipping gate. Deletion/recovery outcomes remain owned
by RHIDP-18848. No new claim of live-source verification is made here.

**Rationale:** OGX offers a small smoke path; NPX skills ship in 2.2 and
provide multi-source paging and recovery cases without OCI's content-release
protocol; MCP then checks a different source protocol. Completing the
remaining profiles prevents those examples from becoming a permanent limit on
coverage. The 2026-11-12 OCI-pilot selection is preserved in the journal.

### D5: Distinguish planning acceptance from implementation acceptance

**Status: Authoring boundary for this draft.**

The [behavioral specification](specs/ai-catalog-provider-adoption/spec.md)
defines acceptance for the inventory, cohort, pilot decision, evidence limits,
and downstream handoff. It must not claim that providers have migrated or that
future runtime scenarios already pass.

The [acceptance checklist](acceptance-checklist.md) tracks this story's planning
evidence, verification, and maintainer acceptance. Mark those checks complete
when their work is verified; their IDs are not coding-story inputs.

[tasks.md](tasks.md) is reserved for code that delivers this change's
RHDHPLAN-1507 functionality, associated automated tests, and documentation for
that code. RHIDP-18843's inventory stage introduced no numbered implementation
tasks. The shared-contract stories are now merged; RHIDP-18849 adds the OGX
tasks using their contracts; RHIDP-18850 adds the ai-integrations tasks using
the same contracts. Each workspace-qualified execution change has one coding
story under RHIDP-18842, with its x.y tasks as the implementation checklist.

Coding Jira stories require the corresponding final provider and shared-contract
specifications to be accepted. Each story records the full execution-change
path, accepted revision and coverage of its in-scope x.y tasks. Those tasks
remain unchecked through planning merges and are completed only after their
implementation and required verification. The [shared story model and dependency
gates](../ai-catalog-provider-sdk-contracts/tasks.md#coding-story-model-and-dependency-gates)
apply. No coding stories are created by this planning change.

**Alternative considered:** Generate coding stories from the inventory now.
That would freeze work before the shared contracts and source limitations have
been resolved.

### D6: OGX model native registration — the smoke adoption path

**Status: Runtime contract and repository integration implemented under
RHIDP-19957; PR merge and normal release/deployment maintenance remain.**

The [OGX behavioral spec](specs/ogx-entity-provider/spec.md) is the normative
acceptance contract. D6–D11 explain its mapping choices, platform evidence and
operational procedure; they do not define a second independent contract. Keep
these explanations consistent when that specification changes.

The OGX model provider adopts native incremental registration as the
RHDHPLAN-1507 smoke path (D4 stage 1). The provider implements
`AIAssetIncrementalEntityProvider` from
[RHIDP-18847](https://redhat.atlassian.net/browse/RHIDP-18847), registered via
`incrementalIngestionProvidersExtensionPoint.addProvider({ provider, options })`.

Enumeration is a single nonpaged GET to `<baseUrl>/v1/models`. `around()`
issues the request and constructs one aggregate `AiModelServerAPI` entity with
`spec.type: ai-model-server`. `next()` returns `done: true` immediately —
single-page completion with no continuation cursor. This is the simplest
possible source enumeration, suitable for validating the native module wiring
before attempting providers with pagination or change feeds.

Zero models in a valid response produces one entity with an empty
`spec.models.available` array, not an empty entity set. The existing fixed
entity name `ogx-model-server` is preserved.

The provider addresses the unread `serverVersion` configuration gap: the
config reader is extended to read `serverVersion` from
`ai-catalog.entityProviders.ogx.serverVersion`. The existing
`OgxEntityProviderConfig` type carries the field but
`readOgxEntityProviderConfig` never reads it, so the version always falls
back to `0.0.0-unknown`. When absent, that fallback is preserved with scheme
`unknown`.

No pagination cursor, change feed, source watermark, conditional fetch,
provider retry loop, leader election, replica transfer, or SDK last-good store
is introduced. Backstage owns scheduling, backoff, burst pacing, and replica
coordination; the next scheduled poll is the normal recovery action.

**Source-evidence boundary:** This profile supports the configured OGX
deployment's complete, nonpaged `/v1/models` representation, not discovery of
every remote hidden behind OGX. The client implementation proves its request
and accepted envelope shapes, not a server-side completeness guarantee.
Deployment qualification must establish that this endpoint returns one complete
list; a paginated/truncated deployment is outside this profile until separately
adapted. No page cursor or completeness guarantee is inferred from a plain GET.

Retain `modelRefreshIntervalSeconds` (default 60) and
`agentRefreshIntervalSeconds` (default 300) as the native per-provider rest
intervals. Use platform burst scheduling/options; do not keep the legacy
scheduled task alongside native scheduling. Installing/exporting the native
module once, its host services and packaged migrations is a prerequisite;
matching package versions alone does not qualify dynamic-plugin deployment.

The v0.9.1 registration requires `burstInterval`, `burstLength` and `restLength`:
default to a 5-second native burst interval, model burst length 2 minutes and agent
burst length 4 minutes, with rest lengths from the existing refresh keys above.
The wrapper adds a one-minute scheduler timeout margin, matching the legacy
3/5-minute task timeouts. These are platform burst/task settings, not a source
request timeout or a requirement to pause between pages. The maintainer's
December 11 testing clarification exposes optional per-provider `modelIngestion`
and `agentIngestion` YAML blocks for burst timings, Backstage-owned backoff and
native removal guards. Existing refresh keys remain the sole restLength inputs.
Omission preserves the current burst values, upstream backoff 1m/5m/30m/3h and
disabled guards; operator overrides are not a new mandatory safety policy.
Validate values at startup and declare them in the standalone package schema.
Backstage still owns pacing, backoff and removal decisions. Its guard counts
include passive Locations, so an empty OGX model/agent source is not itself a
zero-entity collection. Restart the backend to apply configuration changes.
Preserve published legacy class/API exports or apply RHIDP-18847's explicit
breaking-change/migration policy; unchanged entity refs do not prove API
compatibility.

**Rationale:** OGX model is the smallest adoption case — one entity, one source
request, no pagination — making it the natural first validation of native
incremental wiring.

**Alternatives considered:** Start with a provider that exercises pagination.
That would delay validation of the base wiring with unnecessary complexity.

### D7: OGX agent config-backed enumeration

**Status: Runtime contract and repository integration implemented under
RHIDP-19957; PR merge and normal release/deployment maintenance remain.**

The OGX agent provider adopts the same native incremental registration.
`around()` reads the startup configuration's `agents` array and constructs one
`AiResource` entity per agent with `spec.type: agent`. `next()` returns
`done: true` immediately.

No remote agent REST API, change feed, or admin-config reload mechanism is
invented for this config-backed source. Configuration absence or an empty
agents array is valid empty enumeration that removes prior entities through
normal catalog reconciliation.

Agent entity names continue to use the sanitized `ogx-agent-<agent.id>`
pattern. The existing truncation/collision risk (distinct `agent.id` values can
produce the same 63-character entity name after `sanitizeEntityName`) is
handled by detecting colliding normalized names before emission, logging the
conflicting source IDs, and omitting those colliding records while processing
valid peers. Do not silently rename entities or let input order choose a winner.
Normal completed-scan omission outcomes still apply; no last-good store is added.

**Rationale:** Config-backed agents have no remote source to paginate or poll
for changes. Inventing an agent REST API or change feed would expand scope
beyond the actual OGX source behavior.

**Alternative considered:** Introduce a remote agent management API. That would
be a new capability, not adoption of the existing provider.

### D8: OGX metadata, version, and source compliance

**Status: Runtime contract and repository integration implemented under
RHIDP-19957; PR merge and normal release/deployment maintenance remain.**

Consumes
[RHIDP-18844](https://redhat.atlassian.net/browse/RHIDP-18844) and
[RHIDP-18845](https://redhat.atlassian.net/browse/RHIDP-18845).

Both OGX providers adopt the annotation requirements from RHIDP-18844 and
RHIDP-18845. Pass the actual source version or `undefined` to
`buildVersionAnnotations`; never prefill its input with `0.0.0-unknown`.
The builder's fallback is output metadata, not an invented source version:

| Annotation                          | Model value                                          | Agent value                                          |
| ----------------------------------- | ---------------------------------------------------- | ---------------------------------------------------- |
| `rhdh.io/ai-asset-category`         | `model-server` (unchanged)                           | `agent` (unchanged)                                  |
| `rhdh.io/ai-asset-version`          | Normalized `serverVersion` or `0.0.0-unknown`        | Normalized `agent.version` or `0.0.0-unknown`        |
| `rhdh.io/ai-asset-source`           | Location entity reference (migrated from bare `ogx`) | Location entity reference (migrated from bare `ogx`) |
| `rhdh.io/ai-asset-version-scheme`   | Classified from `serverVersion`                      | Classified from `agent.version`                      |
| `rhdh.io/ai-asset-version-original` | Set when original differs from normalized            | Set when original differs from normalized            |

The source annotation migrates from the current bare `ogx` string to a
canonical Location entity reference (`location:<namespace>/<location-name>`).
The Location reference matches the `rhdh.io/ai-source-ref` self-reference on
the corresponding passive Location entity (see D9).

The builder constructs version, scheme and conditional original together.
Original is omitted for absent/blank or unchanged versions. OGX declares no
date-format override here, so date-shaped input without context follows the
SDK's opaque classification rather than a guessed calendar format.
`validateAIAssetMetadata(entity, { warn, sourceOptions })` validates AI assets
with the same source options and a warning callback bound to the provider logger.
Passive Locations use `validateSourceLocation`, not the AI-asset validator.

**Rationale:** Directly consumes the accepted metadata and version contracts
without redesigning them.

### D9: OGX source Location emission

**Status: Runtime contract and repository integration implemented under
RHIDP-19957; PR merge and normal release/deployment maintenance remain.**

Consumes [RHIDP-18844](https://redhat.atlassian.net/browse/RHIDP-18844) D3/D4.

Both OGX providers emit one passive `kind: Location` entity per configured
logical source. Each Location has `spec: {}` (no targets) and carries
`rhdh.io/ai-source-ref` matching the source annotation on its asset entities.

The model provider's Location is `location:default/ai-source-ogx-models` and
represents the configured OGX `/v1/models` collection. The agent source is
`location:default/ai-source-ogx-agents`, representing
`ai-catalog.entityProviders.ogx.agents` startup configuration, not an OGX agent
REST endpoint or remotes inferred from agent runtime use. These names are stable
for the existing singleton OGX configuration; adding instances needs a separate
identity/migration design. Use safe source descriptions without credentials or
serialized configuration. Keep existing managed-by/origin annotation values
separate from these new source references.
Locations are submitted as part of the same entity set in each
`next()`/`around()` cycle.

Passive Locations with `spec: {}` remain even when a valid empty enumeration
removes all asset entities. They are part of the complete enumeration defined
by the RHIDP-18848 safety contract.

**Rationale:** Passive Locations satisfy the RHIDP-18844 D4 requirement without
inventing target lists or parent/child processing relationships. The December 11
maintainer correction adds explicit `sourcedFrom` / `sourceOf` provenance
relations through the shared SDK processor registered by the OGX module. Both
edges are emitted from each asset, so normal catalog processing removes stale
relations on source changes or asset deletion. The AI Catalog source-relations
card renders the asset-to-Location and Location-to-assets links. This processor
registration uses the catalog processing extension point solely for relations;
all entity providers remain exclusively native incremental providers.

### D10: OGX cutover, identity preservation, and native recovery

**December 10 scope correction (RHIDP-19957):** Ship only the native incremental
providers. The earlier separately deployable classic fallback requirement was
an OpenSpec backup-plan decision, not a RHDHPLAN-1507 product requirement. It is
withdrawn, including task 1.9. No alternate package/entry point or runtime mode
switch is delivered. The append-only journal retains the original decisions.

Preserve provider IDs, entity names/default namespace and per-entity
`locationKey` values. Catalog provider identity scopes mutation ownership;
`locationKey` resolves conflicts, and source annotations do not transfer ownership.

Published native module v0.9.1 schedules task ID `getProviderName()`. Old OGX
releases scheduled `${getProviderName()}:refresh`, so distributed scheduling does
not exclude old/new overlap. Use a deliberate stop/start upgrade:

1. Fix source/configuration and obtain a successful final reconciliation from
   the deployed old release. Preflight verifies that target mapping emits every
   expected legacy asset reference; resolve rejected records/name collisions
   before cutover. This is an upgrade gate, not a runtime veto for bad records.
2. Stop all old replicas and await in-flight writes. Do not overlap old-release
   and native writers. No classic implementation is carried forward for this step.
3. With the compatible upstream native module installed once, activate registration under
   the existing identities. The complete first enumeration includes current
   assets and passive Locations. Native marks cannot discover legacy roots that
   native ingestion has never observed; resolve any stale baseline first. Do not
   seed or edit private native tables.

After adapters, implementation order is 3.1 → 3.4 → 3.2 → 3.3. Normal native
restarts and failed reads use Backstage's supported checkpoint recovery,
scheduling and backoff. Providers add no retry/reset/state-transfer machinery.
Reverting to pre-adoption binaries is not a qualified recovery path; this story
does not promise downgrades or native → classic → native transitions. A future
need for classic deployment would require a separate scope decision.

**Rationale:** Keep one maintained implementation while preserving safe upgrade,
identity continuity and platform-owned recovery.

### D11: OGX safety profile

**Status: Runtime contract and repository integration implemented under
RHIDP-19957; PR merge and normal release/deployment maintenance remain.**

Consumes [RHIDP-18848](https://redhat.atlassian.net/browse/RHIDP-18848).

Both OGX providers adopt the RHIDP-18848 minimum safety contract:

- **Failed model fetch:** Network error, HTTP error, or malformed `/v1/models`
  response does not authorize removal of previously known entities. The
  provider reports the failure and returns control to Backstage for the next
  scheduled poll.
- **Valid empty models:** A valid response with zero models produces one
  aggregate entity with an empty available-models list. This is not an empty
  entity set.
- **Valid empty agents:** Absent or empty `agents` configuration is valid empty
  enumeration. Prior agent entities are removed through normal catalog
  reconciliation.
- **Per-record isolation:** A malformed model entry is logged and skipped;
  valid peer entries are emitted normally. The agent provider processes each
  configured agent independently.
- **No SDK last-good store or mandatory empty-source veto.** Backstage platform
  may retain prior processed output; no provider-level last-good cache is
  required.
- **No provider retry loops, leader election, or replica transfer.** Backstage
  owns all scheduling, backoff, and replica coordination. Next poll is normal
  recovery.

**Rationale:** Directly consumes the minimum safety contract without adding
provider-level guards beyond the specified behavior.

## Risks / Trade-offs

- **Inspection drift:** provider code changes after the recorded revision →
  refresh affected evidence before accepting a profile; preserve the revision
  and distinguish later verification from the original observation.
- **Scope promotion:** OCI demo skills behavior looks ready to ship alongside
  NPX → retain D1's OCI demo boundary and require explicit release approval
  for any change to that cohort.
- **Incomplete source evidence:** client behavior is mistaken for upstream
  capability → use D2's evidence levels and explicit closure records.
- **False pilot confidence:** one-entity success is treated as incremental
  ingestion qualification → keep the smoke path and representative pilot's
  goals distinct, with the approved safety contract defining verification.
- **Premature architecture:** the inventory dictates an adapter API or deletion
  policy → assign those decisions to D3's owning stories.
- **Hidden identity migration:** source, provider, namespace, or version changes
  are treated as cosmetic → carry the inventory's identity and persisted-state
  constraints into each provider's reviewed migration profile.
- **Agent name collision:** sanitization/truncation can produce identical names
  from distinct IDs → task 2.4 detects/logs collisions without silent renaming;
  valid peers continue and ordinary omission outcomes remain explicit.
- **serverVersion config gap regression:** the unread `serverVersion` field may
  be exercised before the config reader is extended → implementation task 1.2
  resolves this before the model entity emits version metadata.
- **Sibling contract drift:** shared contracts are merged planning baselines,
  not runtime APIs already delivered → verify consumer compatibility when those
  APIs are implemented; final OGX-profile/architect acceptance is not implied.

The [ai-integrations profiles](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/design.md#risks--trade-offs) own their bridge/MCP/skills risks and
host qualification. Shared evidence limits above remain inventory inputs.

## Migration Plan

This story has no runtime migration, deployment, rollback operation, or package
publication. It prepares their inputs.

The planning progression is: accept the cohort and pilot decision; close or
explicitly accept the necessary source-evidence limitations; agree the shared
metadata/SDK and lifecycle/safety contracts; complete RHIDP-18849/18850 adoption
profiles; then create implementation stories from accepted numbered tasks.
Documentation correction is the recovery action if new evidence invalidates a
claim; it is not permission to alter live catalog entities.

## Cross-workspace follow-up

The [ai-integrations profiles](../../../../ai-integrations/openspec/changes/ai-catalog-provider-adoption/design.md) own D12–D17, the shared skills native-lifecycle adaptation,
source-capability limitations and target-workspace Backstage qualification.
Their maintainer acceptance and runtime qualification remain pending; relocating
them does not reopen RHIDP-18846 or amend the shared cohort decision.
OGX D6–D11 and tasks 1–3 remain local. The shared inventory retains its recorded
evidence limitations, not a claim of deployed source guarantees.

## D18: RHIDP-19957 canonical reconciliation

Task 3.3 consolidates the eight original profile requirement groups into the
existing `ogx-entity-provider` capability. The delta at
[specs/ogx-entity-provider/spec.md](specs/ogx-entity-provider/spec.md) now uses
MODIFIED requirements with the same names and complete bodies as the
[canonical OGX spec](../../specs/ogx-entity-provider/spec.md). A later sync is
idempotent; it must not create a permanent `ogx-provider-adoption` capability.
The original profile and planning evidence remain available in git history and
append-only journals. This is reconciliation, not release archival.

| Original profile requirement                        | Canonical requirement(s)                                                                     |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Native incremental registration for OGX providers   | OGX native incremental registration                                                          |
| OGX model single-page enumeration                   | OGX single-page enumeration; Model-server entity emission                                    |
| OGX agent config-backed enumeration                 | OGX single-page enumeration; Agent entity emission                                           |
| Metadata, version, and source annotation compliance | OGX configuration schema; OGX version metadata; OGX passive source Locations                 |
| Source Location emission for OGX                    | OGX passive source Locations                                                                 |
| Identity and ownership preservation                 | OGX identity and mutation ownership; Model-server entity emission; Agent entity emission     |
| Initialization, cutover, and native recovery        | OGX native-only deployment and recovery; OGX native incremental registration                 |
| Failed-read and valid-empty safety                  | Failed-read and malformed-record safety; Model-server entity emission; Agent entity emission |

The existing configuration and TLS requirements remain in the same capability.
Malformed-PEM documentation is corrected to the implemented behavior: one
error, cached no-custom-dispatcher result, runtime-default TLS. This changes no
TLS code. The new SQLite cases verify whole-module deconfiguration under
Backstage's default orphan-provider cleanup, accepted OGX delta replay at the
catalog connection, and renamed ownership conflicts with old roots retained
under `catalog.orphanProviderStrategy: keep`. They do not implement a replay
engine, automatic ownership migration, alternate deployment path or custom
orphan cleanup.

The remaining task 3.2 repository fixtures, task 3.3 artifact reconciliation and
task 3.4 source/development-host integration are complete in PR #5897. The
December 11 maintainer correction places publication/export, dev-cluster config
updates and installed-plugin smoke tests in the existing maintenance pipeline
outside RHIDP-19957. They do not require a separate coding PR or keep the story
open after its code/tests/docs merge; defects become bugs or new Jiras. Runtime
module prerequisites and cutover/recovery guidance remain unchanged. Repository
fixtures do not claim an actual deployment outcome or release archival.
