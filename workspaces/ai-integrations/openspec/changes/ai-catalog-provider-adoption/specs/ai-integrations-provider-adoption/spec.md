# ai-integrations provider adoption profiles

RHIDP-18850 specifies `ModelCatalogResourceEntityProvider`,
`McpRegistryEntityProvider` and `SkillsCatalogProvider` adoption. It consumes
the accepted [metadata](https://redhat.atlassian.net/browse/RHIDP-18844),
[version](https://redhat.atlassian.net/browse/RHIDP-18845),
[native lifecycle](https://redhat.atlassian.net/browse/RHIDP-18846),
[SDK](https://redhat.atlassian.net/browse/RHIDP-18847), and
[minimum safety](https://redhat.atlassian.net/browse/RHIDP-18848) contracts. RHIDP-19958 / PR #5918 implements these profiles. Task checkmarks
record independently verified code, tests and documentation; canonical-owner
acceptance remains pending under task 7.4. No release publication, deployed-cluster
qualification, coding Jira creation or archive is claimed.

Model-catalog, MCP and NPX-backed skills are in the 2.2 shipping cohort. The
validation order is OGX model smoke → NPX skills qualification → MCP-registry
qualification. OCI-backed skills remain a nonshipping demo whose basic catalog
import continues through the same shared SkillsCatalogProvider lifecycle
(2026-12-08 correction, issue #5868). Eventually all providers in both
workspaces are covered. KServe, OCI skill-image and NPX backends remain source
services, not entity providers. See [design D1–D4](../../../../../../boost/openspec/changes/ai-catalog-provider-adoption/design.md#decisions).

Evidence: the [inventory](../../../../../../boost/openspec/changes/ai-catalog-provider-adoption/provider-inventory.md),
[model-catalog provider](../../../../../plugins/catalog-backend-module-model-catalog/src/providers/ModelCatalogResourceEntityProvider.ts),
[generator](../../../../../plugins/catalog-backend-module-model-catalog/src/clients/ModelCatalogGenerator.ts),
[bridge client](../../../../../plugins/catalog-backend-module-model-catalog/src/clients/BridgeResourceConnector.ts),
[KServe router](../../../../../plugins/kserve-kubeflow-connector-backend/src/router.ts),
[MCP provider](../../../../../plugins/catalog-backend-module-mcp-registry-provider/src/McpRegistryEntityProvider.ts),
[MCP config](../../../../../plugins/catalog-backend-module-mcp-registry-provider/src/config.ts),
[MCP client](../../../../../plugins/catalog-backend-module-mcp-registry-provider/src/client.ts),
[MCP mapping](../../../../../plugins/catalog-mcp-registry-server-mapping/src/mapServerToEntity.ts),
[skills provider](../../../../../plugins/catalog-backend-module-skills-catalog-provider/src/SkillsCatalogProvider.ts),
[skills module](../../../../../plugins/catalog-backend-module-skills-catalog-provider/src/module.ts),
[store](../../../../../plugins/catalog-backend-module-skills-catalog-provider/src/reconciliation-store.ts),
[planner](../../../../../plugins/catalog-backend-module-skills-catalog-provider/src/reconciliation-planner.ts),
[snapshot consumer](../../../../../plugins/catalog-backend-module-skills-catalog-provider/src/snapshot-consumer.ts),
and [workspace conventions](../../../../../AGENTS.md).
The public native type and v0.9.1 implementation boundary are recorded in
[SDK lifecycle](../../../../../../boost/openspec/changes/ai-catalog-provider-sdk-contracts/specs/sdk-delta-sync-contracts/spec.md)
and [recovery](../../../../../../boost/openspec/changes/ai-catalog-ingestion-safety/specs/crash-recovery-boundaries/spec.md).
Target dependency wiring and automated development-host fixtures are implemented
under RHIDP-19958; deployed-plugin validation uses the existing maintenance
pipeline outside that story.

Scenarios use WHEN/THEN directly where no separate precondition is needed;
GIVEN is used when state or prior observations matter. Each step is testable.

## ADDED Requirements

### Requirement: Native incremental registration for ai-integrations providers

The providers SHALL implement the SDK's type-only
`AIAssetIncrementalEntityProvider<TCursor, TContext>` alias and register using
`incrementalIngestionProvidersExtensionPoint.addProvider({ provider, options })`.
The host SHALL install the compatible native module and provide its required
`burstInterval`, `burstLength` and `restLength` options. Backstage owns scheduling,
backoff, cursor/mark persistence, page delta submission and provider-wide sweep.
No provider retry loop, second scheduler, private native-table access, leader
election or replica transfer SHALL be introduced.

`around(burst)` SHALL invoke `burst(context)` with reconstructible context;
`next(context, cursor?)` SHALL return actual deferred entities. The adapter
SHALL NOT submit direct catalog mutations as an additional ingestion path.
Failed reads SHALL throw/report failure through the supported native lifecycle,
not skip `burst`, return a successful empty final page or invent a completion API.

Provider names SHALL remain `ModelCatalogResourceEntityProvider:<config.id>`,
`mcp-registry-provider`, and `SkillsCatalogProvider:<config.id>`. Each configured
model-catalog/skills instance registers independently. Native registration alone
does not prove mutation delivery, migration safety or source conformance.

#### Scenario: Configured provider registration preserves names

- **WHEN** model-catalog instance `mc1`, MCP and skills instance `skills1` initialize
- **THEN** each registers through the native extension point with its existing provider name
- **AND** no ordinary scheduler or direct-mutation path owns the same scope

#### Scenario: Native module submits page entities

- **WHEN** `around` invokes `burst` and `next` returns deferred assets and Locations
- **THEN** Backstage submits the page mutation
- **AND** the provider does not call `connection.applyMutation` inside `around`

### Requirement: Configurable native ingestion options

Each provider instance SHALL expose backend-only `ingestion` configuration at
`catalog.providers.modelCatalog.<configId>`,
`catalog.providers.mcpRegistry.mcpRegistry`, and
`catalog.providers.skillsCatalogProvider.<configId>`. The block SHALL declare,
read at startup and forward `burstInterval`, `burstLength`, `restLength`,
`backoff`, `rejectEmptySourceCollections` and
`rejectRemovalsAbovePercentage` to the registered native provider. The exact
defaults, legacy `schedule` migration/precedence and validation are specified
in [D18](../../design.md#d18-startup-configuration-for-native-ingestion-and-catalog-source-relations).
Overrides SHALL remain isolated between instances/provider types. Omitted
optional fields SHALL preserve the resolved upstream defaults.

Package documentation and `app-config.yaml` examples SHALL expose every
field with its effective default and preceding ownership comments distinguishing
Backstage ingestion from provider/source settings and SDK metadata inputs.
Location-only pages count as nonempty for native entity-set guards; those guards
SHALL NOT be described as per-source asset-count checks or completeness evidence.
No extra provider scheduler/retry loop or new global SDK timing block is added.

#### Scenario: Default and legacy options reach native registration

- **WHEN** a configured provider starts without an ingestion override
- **THEN** native registration receives the D18 adapter timing defaults or its supported legacy frequency mapping
- **AND** omitted optional backoff and removal fields preserve upstream defaults
- **AND** legacy schedule use is diagnosed with migration guidance

#### Scenario: Per-instance native overrides are consumed

- **GIVEN** two provider instances with different ingestion overrides
- **WHEN** the host initializes them
- **THEN** each native registration receives its own configured values for all exposed fields
- **AND** provider/source settings retain their separate meaning and are not treated as native pacing or cluster entries

#### Scenario: Invalid or unmigratable configuration fails startup

- **WHEN** an instance has invalid native option values or an unsupported legacy cron/manual frequency without explicit native restLength
- **THEN** startup rejects it with migration or validation guidance before its provider/task registration
- **AND** no classic scheduler or silent invented frequency is substituted

### Requirement: Model-catalog bridge-backed enumeration

The model-catalog provider SHALL preserve the list/detail bridge protocol:
discovery/auth targeting the receiving `config.id` backend plugin, GET `/list`
with `{ uris: string[] }`, then GET `/models/<key>` for each key. Successfully
read records SHALL use the existing `GenerateCatalogEntities` projection into
`AiModelServerAPI`, `spec.type: ai-model-server`. Names remain whitespace-stripped,
namespace default, model/default/TechDocs/artifact mappings and spec overrides
unchanged. SDK annotations SHALL take precedence after source projection and
control-annotation removal.

Only successful complete reads SHALL yield a single `done: true` page with
mapped entities and the passive source Location. A valid explicit `uris: []`
completes with the Location only **after producer completeness is established**.
KServe SHALL return `/list` 503 during startup before complete enumeration and
after incomplete/failed collection observations; HTTP 200 retains the existing
`{ uris: string[] }` shape and certifies a trustworthy complete observation.
Caught initialization/list failures SHALL NOT become successful empty results.
Optional resource-kind absence must be established, not inferred from transient
errors. This gate concerns inventory enumeration, not each workload's `Ready`.
Producer/consumer compatibility SHALL be qualified before activation; legacy
shape-valid HTTP 200 alone is not completion evidence.

Null/missing/non-array lists, unreadable
JSON, HTTP/transport errors or a failed detail fetch SHALL leave enumeration
incomplete. `/list` 404 or 503 is not-ready/incomplete with diagnostic and no final page.
Do not infer version from the KServe route's `:version` key segment or invent
a version property in the consumed `ModelCatalog` type.

A successfully fetched malformed/unmappable record SHALL be logged/skipped
with healthy peers processed; absence of `modelServer` or `API.url` does not
abort a complete collection. A key whose fetch failed is not a rejected record.
No synthetic cached replacement or pagination API is required for this batch.

#### Scenario: Successful bridge batch completes

- **GIVEN** a valid list and successful detail reads
- **WHEN** model-catalog enumerates the bridge
- **THEN** it returns a final native page of mapped entities and its passive Location
- **AND** existing names, type, model mappings, links and control-annotation projection remain intact

#### Scenario: Empty differs from malformed list

- **WHEN** a completeness-qualified producer returns HTTP 200 with `uris: []` after successful enumeration
- **THEN** the Location-only final page may remove prior assets
- **AND** null, absent or non-array `uris` instead produces incomplete failure with no sweep

#### Scenario: Detail request failure is not a skipped record

- **GIVEN** a list of three keys and an HTTP/transport failure fetching the second
- **WHEN** the provider handles that batch
- **THEN** it logs/reports the failed detail read and does not complete the batch
- **AND** it does not sweep the second key's previously emitted entity

#### Scenario: Successfully read unmappable record is isolated

- **GIVEN** all detail reads succeeded but one record lacks a usable model server
- **WHEN** the provider maps the batch
- **THEN** it logs/skips that record and emits valid peers
- **AND** the otherwise complete page may finish normally

#### Scenario: Bridge not ready remains incomplete

- **WHEN** `/list` returns 404 or 503
- **THEN** not-ready is logged and no final page is returned
- **AND** subsequent attempts use Backstage scheduling/backoff without a provider retry loop

#### Scenario: Bridge startup and failed collections cannot masquerade as empty

- **GIVEN** the KServe bridge has not completed initial enumeration, or a later collection read fails
- **WHEN** model-catalog requests `/list`
- **THEN** the bridge returns 503 and the consumer reports incomplete without sweep
- **AND** a later successful complete enumeration with zero keys returns 200 and allows Location-only completion

#### Scenario: Workload readiness is separate from enumeration completeness

- **GIVEN** all configured resource collections were read successfully and a listed workload is not Kubernetes Ready
- **WHEN** the bridge publishes discovery keys
- **THEN** enumeration is complete regardless of that workload's Ready condition

### Requirement: MCP-registry multi-page cursor enumeration

Each MCP `next` SHALL fetch one source page and preserve existing API
kind/type, filters, allowlist and raw-version identity mapping. It SHALL return
`done: false` plus cursor while continuation remains, `done: true` only at
natural source exhaustion. The native cursor SHALL carry continuation, visited
cursor values and a nonsecret source/traversal configuration identity
needed across bursts/process restarts.
The provider SHALL NOT duplicate pagination in a separate source-token store.
Repeated/rejected source cursors and malformed collection envelopes SHALL fail
incomplete; supported recovery is qualified in the cutover/recovery task.

Before resuming, the adapter SHALL compare the saved configuration identity
with the active source/traversal configuration, including endpoint/API version,
selection/filter/mapping inputs and continuation-sensitive page size. A mismatch
SHALL fail incomplete pending a qualified Backstage-supported fresh scan.
Native pacing changes and equivalent secret rotation SHALL NOT invalidate the
identity. No private-table edit, extra checkpoint store or invented reset API
is permitted.

`maxEntries` SHALL be retired for native adoption with a migration warning,
not converted to a whole-scan failure threshold. The provider SHALL continue
past the legacy limit to natural exhaustion across native bursts without an
all-page buffer or operator limit increase. Entry count is not required cursor
state. Source errors still report incomplete; no truncated window is complete.

`pageSize` remains the source query size. The exact `pageLimit` count guarantee
SHALL be retired with migration warning/documentation; native time-based
burst options replace it. The adapter SHALL NOT add its own pause/retry loop
to simulate that count. Preserve `latestVersion`, `remotesOnly`, `hostAllowList`
and truthful `redhat.com/rhdh-mcp-registry-sync-status` on emitted records.

The in-memory `lastGoodIndex`/outside-window and mapping-failure fallback SHALL
be replaced by normal incomplete/complete behavior. Individual record rejection
logs/skips the record; completed omission may remove its old entity. Native
marks SHALL NOT be described as a last-good cache or guaranteed page delivery.

#### Scenario: Multiple pages reach natural completion

- **WHEN** a registry returns two continuation pages and a final page
- **THEN** the first two results have `done: false` and reconstructible native cursors
- **AND** only natural exhaustion returns `done: true`
- **AND** a new burst/process can reconstruct context without the old memory buffer

#### Scenario: Native enumeration exceeds the retired entry cap

- **GIVEN** the registry contains more than 5,000 records and legacy `maxEntries: 5000` remains configured
- **WHEN** MCP enumerates it using native bursts
- **THEN** it warns that the setting is retired and continues beyond 5,000 to natural exhaustion
- **AND** no all-scan cap failure, buffered full traversal or operator limit increase is needed

#### Scenario: Compatible native pacing change resumes the cursor

- **GIVEN** a saved cursor and unchanged source/traversal configuration
- **WHEN** the host changes only native burst/rest pacing and resumes
- **THEN** the cursor remains compatible and enumeration continues

#### Scenario: Incompatible source configuration cannot reuse continuation

- **GIVEN** a saved cursor for endpoint A and its selection/mapping configuration
- **WHEN** the endpoint or a traversal-affecting selection/mapping input changes
- **THEN** no page is fetched/emitted using that cursor with the changed configuration
- **AND** the invocation reports incomplete until a qualified supported fresh scan is started

#### Scenario: Record rejection differs from client failure

- **WHEN** an individually read server record cannot map
- **THEN** it is logged/skipped and healthy peers can be emitted
- **AND** completed omission may remove its prior entity
- **AND** a source/client/envelope failure instead leaves the scan incomplete, even if earlier pages were applied

#### Scenario: Cursor loop detection survives a burst boundary

- **GIVEN** a previous burst saved a visited source cursor in native pagination state
- **WHEN** a later burst sees the same cursor again
- **THEN** it fails incomplete with a diagnostic rather than cycling or declaring completion

### Requirement: SkillsCatalogProvider shared native lifecycle and safeguard disposition

SkillsCatalogProvider SHALL provide a functional native lifecycle for both
`npx` and `oci` source types as one catalog entity provider:
`getProviderName()` returns `SkillsCatalogProvider:<config.id>`,
`around(burst)` invokes `burst(context)` with reconstructible context, and
`next(context, cursor)` returns actual source-view entities and passive
Locations, registered through the incremental-ingestion extension point.
Backstage owns scheduling/backoff, cursor/mark persistence, page mutations and
mark-and-sweep; the provider SHALL NOT call `connection.applyMutation`, keep
the ordinary scheduler or introduce a second ingestion engine. NPX and OCI
connector backends remain source services.

NPX-backed skills are the 2.2 shipping path and the substantive qualification
path. OCI-backed skills are a nonshipping demo: OCI sources SHALL import through
the same lifecycle with a working base implementation. Neither path SHALL use
an unconditional "not supported" throw, skip `burst`, or substitute a
successful empty/`done: true` result for actual collection. Optional hooks may
be unused or no-op only where their stated contract permits.

A basic implementation MAY enumerate each source's complete bounded snapshot
(1,000 records / 5 MiB; truncation remains partial) through native pages. A
remote change feed is not required and the connector snapshot API SHALL NOT be
made paginated merely to provide native pages. Connector discovery paging
(NPX index, Quay) is not provider-native pagination. Provider-native page
size may be smaller than a snapshot so continuation, burst boundaries and
restart are exercised. This adaptation belongs to RHIDP-18850, not closed
RHIDP-18846.

The existing source store SHALL retain its Backstage database facilities and
committed/pending state, and persist scan source views so a later burst or
process reconstructs context from durable records. A native cursor identifies
the view and offset. Missing/mismatched state SHALL fail incomplete rather than
page a different view at the saved offset. Native marks alone do not prove
delivery. No private native persistence API is assumed.

| Existing safeguard                                 | Disposition                                 | Required native outcome                                                                                                 |
| -------------------------------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Source-scoped direct deltas                        | **Adapted**                                 | Native page submission only; same per-source identity/conflict keys, whole-provider sweep boundary                      |
| Conditional pending-delta replay                   | **Adapted**                                 | Durable source views reconstruct after restart; pending application is not established by a mark alone                  |
| Partial/ready/loading/failed safety                | **Retained with native completion barrier** | Healthy/partial upserts can progress; failed/loading/partial collection cannot authorize final sweep; absences retained |
| Durable reconciliation store                       | **Retained/adapted**                        | Existing source DB holds committed/pending/view data; native cursors remain module-owned                                |
| Duplicate retention owners across provider configs | **Retained**                                | Reject duplicate `(sourceType, sourceId)` assignments before registration; DB state remains provider-config scoped      |
| Cross-source collision detection                   | **Retained**                                | Existing full entity-reference/identity-tuple ownership checks isolate collisions                                       |
| NPX digest/integrity validation                    | **Retained**                                | Invalid `sourceUri#digest` references are rejected without mutations                                                    |
| Stale/repeated observation handling                | **Adapted**                                 | Do not accept newer work out of order; unchanged ready entities are still re-emitted for marking                        |
| Multi-source independence                          | **Adapted**                                 | Healthy NPX upserts progress despite peer failure; absence removals wait for whole-instance completeness                |
| OCI retention ACKs and processed visibility        | **Retained where compatible; QoS deferred** | Existing ACK may run outside the page path without blocking `burst`; accumulated-obligation redesign deferred (D16)     |

A failed, loading or partial source SHALL NOT authorize provider-wide
completion or absence removal; after emitting healthy sources' pages, the
scan reports the incomplete source to Backstage without `done: true`. A
source locationKey SHALL NOT be an independent sweep partition. Healthy NPX
sources SHALL keep ingesting newer observations on later invocations despite a
failed peer, including when resuming at a cursor positioned at that peer; new
views start at their own page boundary. In mixed NPX/OCI instances, deferred or
failed OCI acknowledgment SHALL NOT block NPX upserts or OCI import.

The OCI-specific obligations deferred by
[design D16](../../design.md#d16-skillscatalogprovider-native-pages-and-source-specific-safeguards)
— cross-view retained-digest accumulation, 409 obligation preservation and
the full OCI release/ACK qualification matrix — are not shared, SDK or NPX
shipping requirements. Deferring an OCI ACK SHALL NOT delete still-referenced
content; the existing connector cleans up only after an authorized reconcile
and treats capacity exhaustion as a source failure.
A later per-revision ACK is not qualified as covering all prior applied views;
cross-view retention completeness remains part of the deferred accumulation work.

#### Scenario: NPX skills exercise native continuation and restart

- **GIVEN** a ready NPX snapshot larger than the chosen native page size
- **WHEN** skills enumerates its source view
- **THEN** it returns multiple native pages with `done: false` and an opaque cursor across a burst boundary
- **AND** a supported restart reconstructs context from durable source records and resumes or re-enumerates the same view
- **AND** NPX index discovery pagination is not counted as provider-native pagination

#### Scenario: Complete NPX scan completes the provider natively

- **GIVEN** every registered source produced a trusted ready view
- **WHEN** the final page is returned
- **THEN** it has `done: true` and Backstage removes previously owned entities that were not emitted
- **AND** the provider issues no direct catalog mutation

#### Scenario: OCI demo skills import through the shared lifecycle

- **GIVEN** a ready OCI source configured on a SkillsCatalogProvider instance
- **WHEN** Backstage invokes `around` and `next`
- **THEN** OCI skills are emitted as `AiResource` entities with `spec.type: skill` and their OCI URI/digest/TechDocs references
- **AND** no `next` call throws an unconditional unsupported error or returns a successful empty page in place of the snapshot

#### Scenario: OCI collection failure is not fake completion

- **WHEN** an OCI connector request fails or returns loading
- **THEN** the scan reports the source as incomplete without `done: true`
- **AND** previously imported OCI skills are not swept

#### Scenario: Partial source cannot finish the provider

- **GIVEN** a source is partial, loading or failed and a peer is healthy
- **WHEN** skills prepares native pages
- **THEN** healthy and successful partial upserts may be emitted while prior source absences remain retained
- **AND** no `done: true` or absence sweep occurs until the entire registered scope is complete

#### Scenario: Repeated ready source still contributes marks

- **GIVEN** a ready source observation matches its committed target
- **WHEN** a new native scan enumerates the instance
- **THEN** unchanged owned entities and its Location are emitted for native marking
- **AND** the legacy no-op does not become an empty final replacement

#### Scenario: Healthy NPX source advances while its peer remains failed

- **GIVEN** NPX source A's v1 upserts are applied, source B remains failed, and the native cursor has reached B
- **WHEN** later scheduled invocations observe A's v2 and then v3
- **THEN** both updates are emitted without waiting for B or a final whole-provider sweep
- **AND** no provider-wide completion or absence sweep occurs while B remains incomplete

#### Scenario: OCI acknowledgment failure does not block ingestion

- **GIVEN** an instance with NPX source A and OCI source C whose reconcile ACK fails or returns 409
- **WHEN** Backstage next invokes the provider
- **THEN** `around` still invokes `burst` and A's and C's current entities are emitted
- **AND** C's retained OCI content is not deleted by the failed acknowledgment

### Requirement: Metadata, version, and source annotation compliance for ai-integrations

Each shipping-profile asset SHALL receive SDK category, source and version annotations, required
version-scheme and conditional version-original. Providers SHALL call
`buildVersionAnnotations(rawVersion, sourceOptions)` and validate using matching
`validateAIAssetMetadata(entity, { warn, sourceOptions })` with bound warnings.
Source options SHALL NOT guess dates. Adopted annotations take precedence over
copied source annotations. Passive Locations use separate validation.

| Provider      | Category       | Raw version input                                        | Preserved source identity                                                 |
| ------------- | -------------- | -------------------------------------------------------- | ------------------------------------------------------------------------- |
| Model-catalog | `model-server` | `undefined`: no declared version in consumed bridge type | Existing kind/name, model/spec mappings and annotation projection         |
| MCP           | `mcp-server`   | Raw `serverDoc.version`                                  | Raw MCP version annotation and raw-version-derived name                   |
| Skills        | `skill`        | Actual `record.version` or `undefined`                   | Tuple/hash name, verified full digest and OCI/NPX URI/TechDocs references |

These skills display and whole-instance removal timing choices apply to the
shared provider; they do not amend the shared semantic contract. They are
required for NPX skills; OCI demo imports use the same builder path or an
explicit compatibility default, with further OCI conformance deferred.

NPX-backed skills SHALL replace legacy `resolveVersion` display fallback with the accepted
builder output, never prefill a digest fallback as a declared version. An absent
version becomes unknown with no original; opaque supplied values retain their
meaningful original under the accepted builder rules. `record.digest` remains
artifact identity/retention context, not a missing-version substitute. Target
normalization/major SDK compatibility is settled by RHIDP-18847; adoption tests
document before/after consumer behavior without changing entity identities.

#### Scenario: Missing source version is unknown

- **WHEN** model-catalog or an NPX skill record has no declared version
- **THEN** builder input is `undefined`, output is `0.0.0-unknown` with scheme `unknown` and no original
- **AND** a skill's full artifact digest/URI remains unchanged

#### Scenario: Raw MCP and skills versions survive normalization

- **WHEN** a shipping-profile source supplies a meaningful decorated or opaque version
- **THEN** the builder derives the adopted version/scheme/conditional original together
- **AND** MCP raw-version identity/annotation and skills artifact/tuple identity remain unchanged

### Requirement: Source Location emission for ai-integrations

Each configured shipping-profile source SHALL have a deterministic catalog-valid passive
`Location` with `spec: {}`, no targets and no AI asset trio. Every corresponding
asset's `rhdh.io/ai-asset-source` SHALL exactly equal the Location's canonical
full entity ref and its `rhdh.io/ai-source-ref` self-reference. Use
`validateSourceLocation`, not the AI asset validator, for these entities.
Descriptions/names SHALL NOT expose credentials or serialized secrets.

The catalog host SHALL register the shared SDK
`AIAssetSourceRelationsProcessor` exactly once across supported single/multiple
provider compositions, including hosts with or without OGX. Processing an AI
asset's canonical source reference SHALL emit `sourcedFrom` to its Location and
`sourceOf` back to the asset, with both edges emitted from the asset's processing
result. Backstage SHALL replace stale source edges on reprocessing and remove
reverse edges on asset deletion, without removing the configured source.
Annotations, management provenance and mutation ownership remain distinct; these
relations add no discovery targets or parent/child deletion semantics.
The target host SHALL expose visible navigation using the shared AI Catalog
card where installed or its existing Backstage graph with both source relation
types/pair enabled under D18. Qualification SHALL verify that default graph
filters do not hide these connections, including the ai-integrations development
host. Documentation SHALL explain the chosen host prerequisites; no duplicate
frontend source-card implementation is required.

OCI demo imports use the shared recipe where compatible, with deferred
metadata/Location conformance explicitly documented under D16/tasks 6.3–6.4.
Any emitted OCI source Location or adopted SDK metadata SHALL pass its
applicable validator; these exceptions SHALL NOT weaken NPX's shipping contract
or permit invalid catalog entities.

The Location name recipe is `ai-source-` plus the first 40 lowercase
SHA-256 hex characters of UTF-8 `JSON.stringify(tuple)` with no extra whitespace.
Tuples are `["model-catalog", configId]`, `["mcp-registry", "mcpRegistry"]` for
the one supported reserved registry instance, and
`["skills", configId, sourceType, sourceId]`. Skills uses its configured namespace;
the other profiles use `default`. This separates configs without embedding
URLs/credentials and remains stable across native restarts.
The implementation SHALL preserve this recipe across native restarts; existing asset
identities do not change.

Locations SHALL be included in every completed native scan, including valid
empty ready sources. A Location's provenance does not confer a sweep partition.

#### Scenario: Source equality and passive validation

- **WHEN** any profile emits an asset and its source Location
- **THEN** the asset source equals the Location full ref and its self-reference
- **AND** separate Location validation accepts `spec: {}` without requiring asset metadata

#### Scenario: Stored assets and sources are connected in both directions

- **WHEN** model-catalog, MCP and NPX skills assets and their source Locations are processed
- **THEN** each asset has `sourcedFrom` to its annotated source Location
- **AND** each Location has `sourceOf` to its imported assets
- **AND** the configured development host exposes visible source connections through the shared card or its configured existing Backstage graph

#### Scenario: Source connections follow updates and removals

- **GIVEN** an imported asset has source relations
- **WHEN** its source annotation changes and it is reprocessed
- **THEN** both old relation directions are removed and both new directions are stored
- **AND** later asset deletion removes its reverse relation while keeping configured Locations

#### Scenario: Shared source processor is registered once

- **WHEN** supported hosts load one or multiple adopting plugins, with or without OGX
- **THEN** exactly one shared source-relation processor handles the host's assets
- **AND** legacy connector labels and ordinary entities gain no fabricated source edges

#### Scenario: Skills configurations cannot collide on source Location

- **GIVEN** the Location-name helper is tested with two distinct config-ID tuples for the same source type/ID
- **WHEN** their passive Location names are derived independently
- **THEN** the complete config/type/source tuple yields distinct stable catalog-valid refs
- **AND** neither source IDs containing punctuation nor long IDs create invalid/truncated duplicate names

#### Scenario: Duplicate retention owners are rejected before registration

- **GIVEN** two configured skills instances assign the same source type and source ID
- **WHEN** the module validates retention owners before provider registration
- **THEN** configuration is rejected with a duplicate-owner diagnostic
- **AND** distinct possible Location names do not allow both providers to run

### Requirement: Identity and ownership preservation for ai-integrations

Each adopted provider SHALL preserve the asset identities and conflict keys
below while retaining its existing catalog provider name.

| Provider      | Preserved asset identity                                                                                                        | Preserved conflict key                                       |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Model-catalog | `AiModelServerAPI`, whitespace-stripped model-server name, default namespace                                                    | `ModelCatalogResourceEntityProvider:<config.id>`             |
| MCP           | `API`, existing prefix/raw-name/raw-version mapping and shortening hash, default namespace                                      | `mcp-registry-provider`                                      |
| Skills        | `AiResource` type `skill`, `skill-` + first 56 SHA-256 hex of JSON `[source.type, source.id, record.key]`, configured namespace | `skills-catalog-provider:<configId>:<sourceType>:<sourceId>` |

Skills SHALL retain cross-config duplicate retention-owner validation and
provider-config-scoped store isolation. Location name derivation alone grants
no permission to register duplicate owners.

Provider identity owns the native set; locationKey resolves conflicts and SHALL
NOT be used as an independent sweep partition. Retain skills cross-source full
ref/tuple collision checks. Existing model-catalog cross-instance name collisions
remain an explicit limitation; this story does not silently rename assets.

#### Scenario: Version metadata does not rename entities

- **WHEN** adopted version/source annotations differ from legacy output
- **THEN** each profile retains its existing asset kind/namespace/name recipe and conflict key
- **AND** full raw MCP version and skills source tuple remain identity inputs

#### Scenario: One source cannot finish a shared native scope

- **GIVEN** skills source A is ready while source B remains incomplete
- **WHEN** A emits its target view
- **THEN** the provider does not declare completion or sweep on A's locationKey alone

### Requirement: Cutover and native recovery for ai-integrations providers

Shipping model-catalog, MCP and NPX-backed skills providers SHALL adopt native
ingestion without maintaining classic-provider fallback artifacts or runtime
mode toggles. Task 7.5 is retired. OCI demo sources SHALL retain functional
imports under task 6.10; deferred OCI-only QoS remains deferred.

Per provider: fix configuration, establish a successful final old-release
reconciliation baseline, stop all old replicas/in-flight writes, then start
native ownership with the same provider name and locationKeys. The first native
scan only marks its observed set and cannot discover unmarked legacy roots.
MCP SHALL start a fresh complete traversal without migrating its old in-memory
cache or retaining the old whole-scan cap. Skills SHALL preserve the required
durable committed/pending/source-view records and compatible existing OCI state.
Different legacy/native task IDs SHALL NOT be treated as a mutual exclusion guard.

The implementation SHALL wire compatible resolved dependencies, upstream
services/migration assets, options/schedule mapping, passive Locations and the
native module into the existing packages and development backend on the
ai-integrations Backstage 1.57.4 baseline. Automated host fixtures SHALL verify
that wiring, migrations before the first invocation and no duplicate ingestion
loop. Boost fixtures alone SHALL NOT substitute for these workspace tests.

Published-plugin installation and dev-cluster rollout validation use the existing
release/export and cluster-maintenance process outside RHIDP-19958. They are not
a separate implementation PR or coding-story completion gate; defects found
there are tracked as bugs or new Jiras. The deployed host still needs the
compatible upstream incremental-ingestion module installed once, and the cutover
and recovery guidance below remains applicable.

Normal native restarts SHALL use supported Backstage recovery without private
native-table edits, state transfer or provider retry engines. Interrupted
page/mark-before-delivery fixtures SHALL establish supported recovery or
re-enumeration that does not silently lose changes. Unsupported recovery SHALL
remain incomplete with an operator procedure, not fabricated completion.
The adoption SHALL NOT promise qualified downgrades to pre-adoption binaries.

#### Scenario: Quiescent ownership cutover

- **GIVEN** a successful final old-release baseline and a host with the compatible native module installed
- **WHEN** all old writes stop before native registration starts
- **THEN** identities/config remain fixed and only one registration owns each scope
- **AND** skills pending recovery precedes newer observation and MCP starts fresh traversal

#### Scenario: Native skills restart retains its source protocol

- **GIVEN** NPX skills have durable committed/pending/source-view state
- **WHEN** the native provider restarts
- **THEN** compatible pending work is recovered before newer observation
- **AND** normal native recovery does not activate a classic provider

#### Scenario: Saved mark is not proof of delivered page

- **GIVEN** native state advances before its page mutation is applied
- **WHEN** the qualification recovery fixture runs
- **THEN** supported recovery/re-enumeration repairs the missed page before readiness is claimed
- **AND** no provider-owned scheduler, private native-table edit or exactly-once claim is introduced

### Requirement: Failed-read and valid-empty safety for ai-integrations

Each profile SHALL consume the
[minimum completion contract](../../../../../../boost/openspec/changes/ai-catalog-ingestion-safety/specs/authoritative-completion/spec.md).
Failed/incomplete collection reads SHALL NOT authorize sweep. Earlier healthy
native pages may already be applied; failure does not mean zero mutations in
the whole scan. Successfully fetched invalid records are logged/skipped without
aborting healthy peers, and ordinary complete omission may remove old invalid
entities. No universal last-good store, empty-source veto or ACK queue is added.
Existing conditional skills source recovery remains; existing OCI release
safeguards remain where compatible, with higher-level OCI QoS deferred (D16).

A complete valid empty source SHALL permit normal asset removal while retaining
its passive Location, provided every source in the registered scope is complete.
For skills this requires a trusted ready empty observation, not partial/loading/
failed or unknown initial state. Failed peers delay provider-wide removal while
healthy peer upserts progress. Next Backstage poll is the normal retry path.

#### Scenario: Complete empty differs from failure

- **WHEN** a bridge, registry or skills ready observation is valid and authoritatively empty for its entire scope
- **THEN** native completion may remove all owned assets while retaining configured Locations
- **AND** collection errors and partial observations do not produce that result

#### Scenario: Healthy pages survive later collection failure

- **GIVEN** native pages were applied before a later fetch fails
- **WHEN** the provider reports the failure
- **THEN** those healthy upserts remain valid and no successful final page is returned
- **AND** remaining unenumerated assets are not swept from the incomplete observation
