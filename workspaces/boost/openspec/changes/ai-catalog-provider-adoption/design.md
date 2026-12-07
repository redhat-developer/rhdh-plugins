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
[canonical 2.1 OGX specification](../../specs/ogx-entity-provider/spec.md) and
the actual provider implementations, their tests, and configuration. The
[OGX profile specification](specs/ogx-provider-adoption/spec.md) defines the
behavioral contract; implementation tasks are individually verifiable and
reserved for later 1:1 RHIDP-18842 story mapping.

[RHIDP-18850](https://redhat.atlassian.net/browse/RHIDP-18850) extends this
change with the concrete ai-integrations provider profiles for model-catalog,
MCP-registry, and SkillsCatalogProvider. These profiles are grounded in the
actual ai-integrations implementations, their tests, configuration, and
[ai-integrations conventions](../../../../ai-integrations/AGENTS.md). The
[ai-integrations profile specification](specs/ai-integrations-provider-adoption/spec.md)
defines the behavioral contract; implementation tasks are individually
verifiable and reserved for later 1:1 RHIDP-18842 story mapping.

The inventory distinguishes five catalog EntityProvider classes from three
backend source services. Four providers currently submit full mutations; the
skills provider instead has durable source-scoped delta reconciliation and OCI
retention acknowledgments. These mechanisms are not evidence that any provider
has adopted Backstage incremental ingestion or the complete future 1507 SDK.

The maintainer accepted the adoption cohort in grill-me Q1 and selected OGX model
smoke followed by an OCI skills validation pilot in Q2. OCI remains outside the
2.2 shipping cohort. The story must not be described as complete while required
source-capability evidence or its explicit limitation/ownership disposition
remains unresolved.

## Canonical Touchpoints

Change type: **docs-only** planning. No canonical document updates in this
spec-only change.

- Product PRDs under `specifications/prd/`: **None** modified. The current
  [RHDHPLAN-1507](https://redhat.atlassian.net/browse/RHDHPLAN-1507) issue and
  RHIDP-18843/RHIDP-18849/RHIDP-18850 provide the scope.
- ADRs under `specifications/adr/`: **None** modified. This change does not decide
  the shared SDK or ingestion architecture.
- Long-lived specifications under `openspec/specs/`: **None** modified in this
  spec-only change. The
  [implemented OGX specification](../../specs/ogx-entity-provider/spec.md) remains
  the Boost release behavior reference. Implementation task 3.3 specifies a
  future update after code delivery; it is not performed here.

## Goals / Non-Goals

**Goals:**

- Make current provider/source boundaries and source capabilities reviewable
  through a single evidence inventory.
- Record the initial shipping cohort and eventual adoption/conformance coverage
  for **all catalog entity providers across Boost and ai-integrations**, without
  promoting experimental skills work into RHDH 2.2 product scope.
- Select a pilot and proposed progression based on demonstrated source behavior,
  identity/ownership constraints, and recovery complexity.
- Identify evidence gaps and later contract owners before provider-specific
  adoption specifications are written.

**Non-Goals:**

- Production code, configuration rollout, catalog mutation, or package release.
- New metadata/Location/version schemas, public SDK APIs, or an ingestion engine.
- Fixing every reliability limitation discovered while inventorying providers.
- Changing source-service plugins into catalog entity providers.
- Selecting an OCI product, shipping reference-only OCI/NPX work, or reviving
  historical graph/bundle/provider contracts.
- Creating coding Jira stories or claiming runtime qualification or external
  architect/frontend approval.

## Decisions

### D1: Preserve the maintainer-selected provider/source boundary

**Status: Accepted in grill-me Q1, 2026-11-12.**

The RHDH 2.2 adoption planning cohort is:

1. Boost `OgxModelEntityProvider`.
2. Boost `OgxAgentEntityProvider`.
3. ai-integrations `ModelCatalogResourceEntityProvider`.
4. ai-integrations `McpRegistryEntityProvider`.

KServe/Kubeflow remains a supporting source service. Consider source-protocol
changes only when its catalog consumer requires them under the accepted shared
contracts. SkillsCatalogProvider, OCI/NPX source services, and skills helper
contracts remain outside the 2.2 shipping cohort. The OCI skills path is selected
as the validation pilot in D4; NPX remains reference-only. This selection does
not convert either source service into a catalog provider.

**Eventual coverage is all catalog entity providers across both workspaces**,
not only the initial cohort or selected pilot. This includes all five currently
inventoried classes, including SkillsCatalogProvider. Recheck the inventory as
providers are added or changed so none is silently omitted. Supporting source
services remain distinct from providers. Eventual adoption/conformance coverage
does not imply that every experimental source ships in RHDH 2.2.

**Rationale:** Catalog ownership belongs to the actual registered providers.
Source acquisition, normalization, and retained content can have separate owners
and lifecycles. Their existence does not create additional catalog providers.

**Alternatives considered:** Treat every backend plugin as an adopter, which
would blur these ownership boundaries; or include all skills implementations in
2.2, which would expand the agreed release scope. Neither is the selected plan.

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

RHIDP-18850 now verifies the model-catalog bridge response/type in D12 and
specifies adaptation in D13/D17. The original inventory did not select a
replacement bridge API or preempt the shared metadata/version contracts.
That inventory-stage boundary remains historical; the concrete profiles consume
the merged RHIDP-18844/RHIDP-18845 decisions.

**Alternative considered:** Specify SDK APIs and conversion steps immediately in 18843. That would preempt the metadata and ingestion stories on which the
provider adoption profiles depend.

### D4: Validate OGX first, OCI skills second, and MCP later

**Status: Accepted in grill-me Q2 and clarified by the maintainer, 2026-11-12.**

The selected order is:

1. **OGX model smoke** — a simple first adoption path.
2. **OCI skills pilot** — the representative pilot, selected because the
   maintainer knows this implementation and it offers pagination/recovery cases.
3. **MCP-registry validation later** — a follow-on exercise after OCI, not the
   pilot immediately after OGX.
4. **Complete coverage of every remaining entity provider across Boost and
   ai-integrations.** The sequence above is the starting order, not the total
   scope. This includes OGX agents and model-catalog/KServe consumer profiles;
   SkillsCatalogProvider is exercised through the OCI pilot and remains part
   of eventual shared-contract adoption/conformance coverage.

All stages depend on accepted shared contracts and the relevant provider
profiles; no implementation starts in this story. The OCI pilot does not add
OCI or NPX sources to RHDH 2.2 product delivery.

| Selected stage              | Purpose                                                                                                                                            | Limitation / exit evidence to define later                                                                                                                                             |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. OGX model smoke          | Check basic SDK metadata/adapter wiring with one aggregate model-server entity                                                                     | Preserve identity/ownership or require an explicit migration plan. This path cannot qualify multi-page or interrupted-scan safety.                                                     |
| 2. OCI skills pilot         | Exercise SkillsCatalogProvider plus the skill-image connector, native discovery paging, partial snapshots, durable recovery, and content retention | Define where pagination exercises the approved shared ingestion lifecycle. Preserve existing identity, replay, catalog visibility, and retention safeguards.                           |
| 3. MCP-registry later       | Exercise its distinct cursor paging, versioned identities, scan limits, and source-failure cases after OCI                                         | Validate MCP-specific behavior rather than treating the OCI pilot as proof that all source protocols are equivalent.                                                                   |
| 4. Every remaining provider | Complete adoption/conformance coverage for OGX agents and model-catalog, and reconcile any additional providers discovered in either workspace     | Maintain a provider-by-provider coverage record. Profiles define detailed upgrade/rollback and source-service coordination; no provider is excluded just because it was not the pilot. |

The OCI path has two separate enumeration boundaries today: the connector pages
Quay discovery, while SkillsCatalogProvider makes one bounded snapshot request.
Native discovery paging alone does not establish that catalog-provider paging,
bursts, or checkpoints have been exercised. D16 under RHIDP-18850 now specifies
the pilot's source-service/catalog-provider adaptation and verification boundary,
consuming the merged RHIDP-18846 contract without reopening that story.
Do not invent a new page API, expose source cursors as SDK cursors,
or relabel the current snapshot consumer as already incremental.

The pilot must account for the snapshot's partial/ready distinction and size
bounds, durable pending deltas, processed-catalog visibility, and OCI content
acknowledgments described in the inventory. Deletion/recovery outcomes remain
owned by RHIDP-18848. No new claim of live-source verification is made here.

**Rationale:** OGX offers a small smoke path; the familiar OCI implementation
provides the selected pilot's pagination and recovery cases; MCP then checks a
different source protocol. Completing the remaining profiles prevents those
examples from becoming a permanent limit on coverage. Product shipping and
experimental validation remain separate dimensions.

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
the same contracts. These tasks have not yet been mapped to coding stories.

Create coding Jira stories only after the corresponding final provider and
shared-contract specifications are accepted. Each coding story maps to one
specific change-local `x.y` implementation task and accepted revision, and every
in-scope task maps to one story. Those implementation tasks remain unchecked
through planning merges and are completed only after their implementation and
required verification. No coding stories are created here.

**Alternative considered:** Generate coding stories from the inventory now.
That would freeze work before the shared contracts and source limitations have
been resolved.

### D6: OGX model native registration — the smoke adoption path

**Status: Draft profile consuming merged shared contracts.**

The [OGX behavioral spec](specs/ogx-provider-adoption/spec.md) is the normative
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
use a 5-second native burst interval, model burst length 2 minutes and agent
burst length 4 minutes, with rest lengths from the existing refresh keys above.
The wrapper adds a one-minute scheduler timeout margin, matching the legacy
3/5-minute task timeouts. These are platform burst/task settings, not a source
request timeout or a requirement to pause between pages. Omit custom backoff and
removal guards unless later deployment policy selects existing native options.
Preserve published legacy class/API exports or apply RHIDP-18847's explicit
breaking-change/migration policy; unchanged entity refs do not prove API
compatibility.

**Rationale:** OGX model is the smallest adoption case — one entity, one source
request, no pagination — making it the natural first validation of native
incremental wiring.

**Alternatives considered:** Start with a provider that exercises pagination.
That would delay validation of the base wiring with unnecessary complexity.

### D7: OGX agent config-backed enumeration

**Status: Draft profile consuming merged shared contracts.**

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

**Status: Draft profile consuming merged shared contracts.**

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

**Status: Draft profile consuming merged shared contracts.**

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
inventing target lists or point-to-point Location relationships.

### D10: OGX cutover, identity preservation, and rollback

**Status: Draft profile consuming merged shared contracts.**

The native wrapper preserves `getProviderName()`, so use the existing provider
IDs, entity names/default namespace and per-entity `locationKey` values.
Catalog provider identity scopes its mutation-owned set; `locationKey` resolves
entity conflicts and is not a separate sweep partition. Provenance annotations
do not transfer ownership. No provider rename or implicit transfer is needed.

**Platform evidence:** In published native module v0.9.1,
`dist/module/WrapperProviders.cjs.js` preserves the provider name and schedules
task ID `getProviderName()`. Legacy OGX schedules `${getProviderName()}:refresh`.
Global scope does not serialize these different task IDs across old/new replicas.
The native database tracks only entities it has marked; its first scan cannot
discover stale legacy-owned roots merely from catalog ownership continuity.

Use a deliberate stop/start upgrade, not an overlapping rolling conversion:

**Cutover prerequisite:** First qualify the failed-read-safe ordinary artifact
from task 1.9 and the packaged host integration from task 3.4 before operational
cutover or migration qualification (task 3.2). Task 3.1 wires registration after
1.9; task 3.4 packages that wiring before 3.2. These are future implementation
prerequisites, not artifacts delivered by this story.

Task 1.9 identifies and qualifies a specific, separately deployable ordinary
build/version as the rollback target. Choose its exact version and packaging
during implementation; this adoption adds no runtime legacy/native switch. That
artifact must retain the adopted metadata and passive Locations for both OGX
providers, so qualification follows the corresponding metadata-mapping work.

1. Keep the current configuration fixed and obtain a successful final legacy
   full reconciliation against valid inputs. This establishes the initial
   catalog set; failed/ambiguous collection reads abort cutover. The model still
   emits its aggregate for a valid zero-model list.
   Preflight must establish that target mapping/validation emits every legacy
   asset reference in that baseline; resolve collisions or rejected target
   records before proceeding. This is a migration gate, not a general runtime
   completion veto for rejected records after adoption.
2. Stop every old backend replica and wait for its tasks/in-flight writes to
   finish before enabling native registration. Never register old and native
   providers together or rely on the differing task IDs to exclude each other.
3. Start the supported host with the native module and exclusive native OGX
   registration. First enumeration includes every current asset and passive
   Location, establishing native marks. If source/configuration changed since
   the final legacy reconciliation or extra legacy roots remain, reconcile
   through the legacy supported path first; do not seed private native tables.

**Rollback:** Quiesce all native replicas/writes before restoring the same
provider identities through a qualified ordinary-provider artifact. Rollback
must first validate inputs and preserve existing assets on a failed collection
read. The unmodified 2.1 model provider's known startup-failure empty-full-set
behavior is not a safe rollback target; task 1.9 covers the compatible guard
needed before that artifact can be selected. Do not claim to repair shipped 2.1
behavior in this OpenSpec PR. For both providers, the qualified ordinary build
retains the adopted asset/version/source annotations and passive Locations,
including source-to-Location equality. Reverting to bare `ogx` source values or
removing the Locations is not part of supported rollback. Qualification covers
successful reconciliation as well as failed/malformed reads after restart.

Native ingestion records/marks now exist even though the original OGX providers
had no cursor store. Preserve platform-owned state while ordinary providers run;
never copy/edit native tables or transfer replica state. Automatic native
re-entry after ordinary providers have run is outside this supported transition:
saved marks must not be blindly resumed. A later re-adoption requires a qualified
platform reset/restart procedure and a fresh baseline; block that operation until
qualified rather than promise stateless reversal or invent an SDK reset API.
This boundary applies to switching implementations after ordinary-provider
operation. Normal native-provider restarts remain on Backstage's supported
checkpoint recovery and scheduling path; they do not require this re-adoption
procedure or provider-owned reset/state-transfer machinery.

**Rationale:** Preserve catalog identity while documenting the real scheduler
and mark-history boundaries using existing platform and operational facilities.

**Alternative considered:** Use a different provider name and migrate
ownership. That would require catalog migration coordination and could orphan
entities during transition.

### D11: OGX safety profile

**Status: Draft profile consuming merged shared contracts.**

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

### D12: Model-catalog bridge response verification

**Status: Draft profile consuming merged shared contracts; maintainer review pending.**

The [ai-integrations profile](specs/ai-integrations-provider-adoption/spec.md)
is the normative contract; D12–D17 explain its source evidence and choices.
Profiles remain planning inputs until maintainer acceptance.

The bridge client consumes `@redhat-ai-dev/model-catalog-types` `ModelCatalog`
and a local `ModelCatalogKeys` envelope `{ uris: string[] }`. The inspected
installed type has `models: Model[]` and optional `modelServer: ModelServer`;
neither `ModelServer` nor `Model` declares a version. The
[KServe route](../../../../ai-integrations/plugins/kserve-kubeflow-connector-backend/src/router.ts)
returns discovery keys and model-catalog objects; `/models/:model/:version`
reconstructs a lookup key. That route parameter is not evidence of a declared
model-server version. The adoption selects `undefined` for the version helper
until a separately verified source contract supplies one; it does not invent
a field or require bridge evolution in this story.

Preserve `GenerateCatalogEntities`: `AiModelServerAPI`, whitespace-stripped
name, default namespace, `spec.type: ai-model-server`, available/default
models, TechDocs/artifact links, and annotation-driven overrides. Source
annotations are copied, control annotations projected/removed, then adopted
SDK annotations take precedence so source metadata cannot overwrite them.

Validate the list envelope at runtime. Only a valid `uris: []` is authoritative
empty. Null, missing/non-array `uris`, unreadable JSON, transport errors and
failed detail reads are incomplete collection reads. A successfully fetched
individual record that cannot map is logged/skipped; this differs from a key
whose fetch failed. The existing client does not enforce this distinction.

**Rationale:** The consumed type/route does not establish a declared version;
absence is safer than inventing a field.

### D13: Model-catalog native registration

**Status: Draft profile consuming merged shared contracts; maintainer review pending.**

Register each configured instance independently with the existing name and
locationKey `ModelCatalogResourceEntityProvider:<config.id>`. Preserve discovery
and auth using `config.id` as the receiving backend plugin ID, not a service
reference ID. `around(burst)` supplies the client/context and invokes `burst`;
`next` owns enumeration. Successful list/detail reads yield one final page of
mapped assets plus the passive Location. A collection/detail failure throws
to Backstage without `done: true`; do not return an empty final page or omit
the `burst` invocation. `/list` 404 is a logged not-ready failure with the same
non-completion outcome. Successfully read but unmappable records may be omitted
from an otherwise complete page. No last-good cache or retry loop is added.

The legacy single batch is retained rather than inventing bridge pagination.
This does not qualify the representative multi-page pilot.

**Rationale:** The existing bridge is a batch protocol. Failed detail reads
cannot safely be treated as rejected fetched records.

### D14: MCP-registry native multi-page registration

**Status: Draft profile consuming merged shared contracts; maintainer review pending.**

Each `next` fetches one registry page and returns mapped `API` entities plus
an opaque continuation cursor, or `done: true` only at natural source exhaustion.
The cursor carries source continuation, accepted entry count and visited cursor
values needed for loop detection across bursts/restarts. These are pagination
state in the native cursor, never a source change-token store. Invalid/expired
or repeated source cursors fail the invocation; later scheduled recovery uses
only a qualified supported platform reset/re-enumeration procedure.

`maxEntries` becomes an incomplete-scan safety bound, replacing the legacy
soft-stop full publication and cached outside-window retention. Do not truncate
a source page and call it complete. If accepting a page would exceed the bound,
or the bound is reached with a continuation outstanding, fail without completing
that page; previously accepted pages stay platform-owned and no sweep is
authorized. Raising the bound allows a later scheduled invocation to resume
the saved cursor. A full enumeration ending exactly at the bound may complete.
This changed limit behavior must be explicit in migration/configuration docs.

The native API has time-based bursts, not an exact pages-per-burst option.
`pageSize` remains the registry request size. Retire `pageLimit` as a native
page-count guarantee with a migration warning; document its replacement by
`burstLength`/`burstInterval`, rather than promising an equivalent count or
adding provider pacing. Existing schedule frequency maps to native rest length;
host packaging qualifies the full options and timeout relationship.

Keep `remotesOnly`, `latestVersion`, `hostAllowList`, raw MCP annotations and
version-derived names. Validate the list envelope; individual mapping rejection
is logged/skipped. Completion can remove a previously emitted rejected record;
the platform does not synthesize the removed `lastGoodIndex` fallback.

**Rationale:** Natural source exhaustion qualifies completion; the rejected
alternative was capped completion with assumed native last-good retention.

### D15: MCP-registry safeguard disposition

**Status: Draft profile consuming merged shared contracts; maintainer review pending.**

| Safeguard                                           | Disposition                                          | Rationale                                                                                            |
| --------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `resumeCursor`/`pendingEntries`                     | **Replaced** by native pages/cursor                  | No all-page in-memory buffer; no duplicate provider checkpoint store                                 |
| `endCursor`/`endCursorMaxEntries` soft-stop         | **Adapted** to incomplete limit failure              | A capped observation cannot authorize sweep; raise limit before progress resumes                     |
| `seenCursors`                                       | **Adapted** into serializable native cursor          | Detection survives a new burst/process without a second database                                     |
| `pageLimit` pacing                                  | **Replaced** by native time budgets                  | Warn/document changed configuration semantics; no exact count promise                                |
| `lastGoodIndex` and mapping-failure cached fallback | **Replaced** by normal complete/incomplete semantics | Incomplete scans do not sweep; completed omission may remove an invalid record                       |
| Per-record mapping isolation                        | **Retained**                                         | Healthy records continue, invalid records get diagnostics                                            |
| `syncStatus` annotation                             | **Adapted**                                          | Preserve key and truthful `ok`/`degraded` semantics for emitted records; no fabricated cached entity |
| Client-error safety                                 | **Retained**                                         | Current failed page is not completed; earlier native pages may already be applied                    |

Native cursor durability is not guaranteed delivery: v0.9.1 writes marks before
catalog mutation. Qualification must demonstrate a supported subsequent full
enumeration/recovery repairs a missed page; no direct native-table edits, hidden
SDK replay queue, or exactly-once claim is permitted.

**Rationale:** Native lifecycle replaces pagination buffers, while source
filters and diagnostics remain provider responsibilities.

### D16: SkillsCatalogProvider native pages and source-specific safeguards

**Status: Draft profile consuming merged shared contracts; maintainer review pending.**

Today's OCI/NPX API returns one bounded observation (1,000 records / 5 MiB).
Quay/NPX discovery pagination inside a connector is not catalog-provider paging.
RHIDP-18850 owns the provider adaptation: use the existing source-specific
reconciliation data as a stable observation for **multiple native pages**.
The source API is not silently changed to a paginated endpoint. The nonshipping
OCI pilot must exercise a continuation across bursts and a supported restart,
after OGX smoke and before MCP qualification.

This is a proposed **nonshipping validation design**, not a new 2.2 delivery
commitment. Its changed display fallback and whole-instance removal timing are
explicitly pending maintainer review. Section 7 tasks apply to model-catalog/MCP;
skills task 6.10 supplies isolated pilot hosting/recovery fixtures only. No skills
production rollout, release publication or canonical promotion is authorized.

Preserve module initialization's `validateNoDuplicateRetentionOwners`: duplicate
`(sourceType, sourceId)` assignments across configured provider instances fail
before registration. Config-specific Location derivation does not permit two
active retention owners. The existing store is scoped by provider config ID.

The existing store already holds full owned entities, pending upserts/removals,
intended next state and OCI acknowledgment context. Retain its Backstage
database service/schema; do not store these in native private tables. Adapt
pending plans to replayable source target views before emitting native pages.
Page deterministically over those views plus every configured passive Location.
The opaque native cursor identifies the stable view/revision and offset;
reconstruct it from durable source records on a new burst. Do not replace an
in-flight view with a newer observation or use an in-memory array as restart
evidence. Missing/incompatible view state fails incomplete for supported
recovery, never successful empty completion.

`next` returns entities; Backstage submits deltas and performs provider-wide
sweep. Do not call `connection.applyMutation` inside `around` or retain the
ordinary scheduler. Source locationKeys remain conflict keys, not sweep
partitions. Healthy source upserts can progress when a peer fails, but a failed,
loading or partial source cannot authorize provider-wide completion or absence
removal. Source removals therefore wait for a complete qualified scan of the
whole instance. This is an explicit adaptation of independent legacy deltas.

Preserve partial upserts and prior absences in the source target view; preserve
committed failed/loading source data. Repeated ready observations still emit
their owned entities for marking; legacy no-op does not mean an empty native
page. Only a trusted ready/recovered complete source view participates in final
completion. Unknown initial state is not a ready empty baseline.

Pending recovery precedes newer work for that source. Keep replayable plans
until application is established, using normal idempotent pages and processed
catalog visibility. Native marks alone do not prove delivery. `around` always
invokes `burst`. Partial upsert-only work can finalize after its pages' successful
application/visibility without claiming provider completion; that source may
then read a newer observation on a later scheduled invocation. Do not deadlock
a partial view waiting for a final sweep it cannot authorize. Removal/ready-OCI
finalization additionally waits for a successful final scan mutation and
existing visibility/removal checks before release. Failed finalization remains
durable for a later Backstage poll. A replacement source view starts at its own
page boundary, not at an old view's offset; native marks from an earlier partial
view may defer absence cleanup until a subsequent complete scan.
No busy retry or new coordinator is introduced. The implementation fixtures
must cover interrupted page application and uncertain cursor delivery using
the supported platform recovery path before this pilot is qualified.

Retain the OCI acknowledgment/reconcile protocol: expected TechDocs URLs,
expected removals, retained full digests, connector plugin ID and revision are
durable before emission; no release on partial data or mere page return.
Unresolved ACK blocks only newer source observation. ACK 409 supersession
discards that ACK and permits later polling. Healthy peers may still upsert.
For isolated pilot validation, package compatible ordinary/native test artifacts
that understand the retained source records before replacing an existing lab
provider. This is not shipping rollout, publication or product qualification. No automatic migration of private native state is implied.

**Rationale:** The selected nonshipping pilot must exercise native paging while
preserving its existing conditional retention/recovery protocol. A direct-
mutation wrapper would bypass the accepted lifecycle.

### D17: ai-integrations metadata, version, and source compliance

**Status: Draft profile consuming merged shared contracts; maintainer review pending.**

Use `buildVersionAnnotations(rawVersion, sourceOptions)` and matching
`validateAIAssetMetadata(entity, { warn, sourceOptions })`; bind warn to the
provider logger. Do not pre-normalize or synthesize a source token. Model-catalog
supplies `undefined`; MCP supplies raw `serverDoc.version`, preserving the raw
MCP annotation and raw-version-derived identity. Skills supplies the actual
`record.version` or `undefined`. The verified `record.digest` remains artifact
identity/retention context and is not substituted for a missing version.

Skills adoption deliberately replaces legacy `resolveVersion` display fallback
with the accepted SDK builder output: e.g. missing version becomes unknown,
not a fabricated digest-based declared version. Preserve OCI/NPX URI/digest,
TechDocs URLs, identity tuples and names. The shared major-release compatibility
boundary is already defined by RHIDP-18847; this profile supplies consumer
migration evidence rather than deferring a decision to that closed story.

Category values are `model-server`, `mcp-server`, and `skill`. Preserve existing
kind/type and unrelated source annotations, with SDK metadata written last.
Every asset source annotation equals its passive Location's canonical full ref
and that Location's `rhdh.io/ai-source-ref`; validate Locations separately with
`validateSourceLocation`. All have `spec: {}` and no AI asset trio or targets.

The Location name recipe is `ai-source-` plus the first 40 lowercase
SHA-256 hex characters of UTF-8 `JSON.stringify(tuple)` with no extra whitespace.
Tuples are `["model-catalog", configId]`, `["mcp-registry", "mcpRegistry"]` for
the one supported reserved registry instance, and
`["skills", configId, sourceType, sourceId]`. Skills uses its configured namespace;
the other profiles use `default`. This separates configs without embedding
URLs/credentials and remains stable through rollback.
Location names do not rename existing assets.

**Rationale:** Use the accepted shared builder and preserve raw identity inputs
instead of maintaining a divergent provider display fallback.

## Risks / Trade-offs

- **Inspection drift:** provider code changes after the recorded revision →
  refresh affected evidence before accepting a profile; preserve the revision
  and distinguish later verification from the original observation.
- **Scope promotion:** rich experimental skills behavior looks ready to reuse →
  retain D1's reference-only boundary and require explicit release approval for
  any change to that cohort.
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

- **Risk:** capped MCP reads or failed bridge details look complete → fail
  incomplete, document changed cap semantics, and qualify no-sweep fixtures.
- **Risk:** source-specific skills deltas are confused with native per-provider
  sweep → native pages only; healthy upserts progress but removals wait for
  whole-instance completion. Preserve durable source recovery/OCI visibility.
- **Risk:** saved native marks precede mutation delivery → qualify supported
  recovery before adoption; never infer delivery from cursor presence.
- **Risk:** independently versioned dynamic plugins use an incompatible host →
  verify ai-integrations dependencies, native options, passive Locations and
  rollback packaging against its target Backstage level before activation.

## Migration Plan

This story has no runtime migration, deployment, rollback operation, or package
publication. It prepares their inputs.

The planning progression is: accept the cohort and pilot decision; close or
explicitly accept the necessary source-evidence limitations; agree the shared
metadata/SDK and lifecycle/safety contracts; complete RHIDP-18849/18850 adoption
profiles; then create implementation stories from accepted numbered tasks.
Documentation correction is the recovery action if new evidence invalidates a
claim; it is not permission to alter live catalog entities.

## Open Questions

1. **OCI pilot pagination boundary — specified:** D16 requires multiple native
   pages over a durable bounded observation. Connector discovery paging alone
   does not qualify the pilot. Implementation proves stable-view recovery and
   conditional OCI visibility/retention safeguards; RHIDP-18846 is not reopened.
2. **Source-capability follow-up:** RHIDP-18849 defines the OGX profiles with
   accepted limitations (D6/D7/D11). RHIDP-18850 defines the ai-integrations
   profiles with accepted safe limitations (D12–D17). The model-catalog bridge
   version gap is an accepted limitation in D12. MCP and skills source
   guarantees are accepted at the inventory evidence level with later
   deployment qualification gates.
3. **Detailed rollout and qualification:** D6–D11 define the OGX profiles;
   D12–D17 define the ai-integrations profiles. Concrete deployment
   environments and runtime qualification remain implementation work.
4. **ai-integrations Backstage version gate:** ai-integrations declares
   Backstage 1.54.6 while Boost is at 1.57.4. The native incremental module
   version available to ai-integrations must be verified during implementation;
   a prerequisite upgrade may be required. This is an implementation
   prerequisite, not a specification decision.
