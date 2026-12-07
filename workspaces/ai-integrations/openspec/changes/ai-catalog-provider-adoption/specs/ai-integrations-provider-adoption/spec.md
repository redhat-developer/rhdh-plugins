# ai-integrations provider adoption profiles

RHIDP-18850 specifies `ModelCatalogResourceEntityProvider`,
`McpRegistryEntityProvider` and `SkillsCatalogProvider` adoption. It consumes
the accepted [metadata](https://redhat.atlassian.net/browse/RHIDP-18844),
[version](https://redhat.atlassian.net/browse/RHIDP-18845),
[native lifecycle](https://redhat.atlassian.net/browse/RHIDP-18846),
[SDK](https://redhat.atlassian.net/browse/RHIDP-18847), and
[minimum safety](https://redhat.atlassian.net/browse/RHIDP-18848) contracts. This is planning only:
no TypeScript, runtime migration, package publication, coding Jira creation,
or canonical-spec promotion is delivered here. Future tasks remain unchecked.

Model-catalog and MCP are the initial 2.2 adoption cohort; skills/OCI/NPX are
reference-only, with the nonshipping OCI representative pilot following OGX
smoke and preceding MCP qualification. Eventually all providers in both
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
Target ai-integrations dependency/host qualification remains implementation work.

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
cursor information and a nonsecret source/traversal configuration identity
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

### Requirement: SkillsCatalogProvider safeguard disposition

Skills SHALL emit multiple native pages over durable stable source target
views derived from the existing bounded observation API. Connector discovery
paging alone SHALL NOT qualify the OCI pilot. The source-service API remains
one observation capped at 1,000 records / 5 MiB; truncation remains partial.
Provider-native page size may be smaller so the pilot exercises continuation,
burst boundaries and supported restart. This adaptation belongs to RHIDP-18850,
not a new assignment to closed RHIDP-18846.

The source-specific store SHALL retain its Backstage database facilities,
committed owned entities, pending plans/intended state, revisions and OCI ACK
context. Adapt those pending plans into replayable target views, stable while
their native enumeration is in flight. A native cursor identifies the view
and offset; a later burst reconstructs context from durable source state.
Missing/mismatched state SHALL fail incomplete rather than page a different
observation at the saved offset. No private native persistence API is assumed.

| Existing safeguard                                 | Disposition                                   | Required native outcome                                                                                                             |
| -------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Source-scoped direct deltas                        | **Adapted**                                   | Native page submission only; same per-source identity/conflict keys, whole-provider sweep boundary                                  |
| Conditional pending-delta replay                   | **Adapted**                                   | Durable target-view replay before newer source work; pending application is not established by a mark alone                         |
| Partial/ready/loading/failed safety                | **Retained with native completion barrier**   | Healthy/partial upserts can progress; failed/loading/partial collection cannot authorize final sweep; prior absences retained       |
| Durable reconciliation store                       | **Retained/adapted**                          | Existing source DB holds compatible committed/pending/ACK/view data; native cursors remain module-owned                             |
| OCI retention ACKs                                 | **Adapted ordering; release safety retained** | Deferred release obligations survive newer applied views; current revision/retained digests and expected URLs/removals gate release |
| Duplicate retention owners across provider configs | **Retained**                                  | Reject duplicate `(sourceType, sourceId)` assignments before registration; DB state remains provider-config scoped                  |
| Cross-source collision detection                   | **Retained**                                  | Existing full entity-reference/identity-tuple ownership checks isolate collisions                                                   |
| Processed catalog visibility                       | **Retained**                                  | Actual expected URLs/removals verified before OCI release; emitted page is insufficient                                             |
| Stale/repeated observation handling                | **Adapted**                                   | Do not accept newer work out of order; unchanged ready entities are still re-emitted for marking                                    |
| Multi-source independence                          | **Adapted**                                   | Healthy upserts progress despite peer failure; absence removals wait for whole-instance completeness                                |
| Source-blocked recovery ordering                   | **Adapted**                                   | Recover undelivered application first; deferred ACK/removal alone does not block newer healthy-source ingestion; no busy retry loop |

`around` SHALL invoke `burst`; `next` SHALL return actual source-view entities
and passive Locations, without direct `connection.applyMutation`. Undelivered
application SHALL recover before replacing that source's in-flight view. Once
successful page application and processed visibility establish upserts, both
ready and partial sources SHALL be able to ingest newer observations on later
Backstage invocations despite peer failure or deferred removal/ACK. Native
cursor position at an incomplete peer SHALL NOT pin a healthy source to an old
view. New views restart at their own page boundary; an old offset never indexes
a different view. No provider-wide completion is claimed by this progress.

Deferred removals and release obligations SHALL remain durable in the existing
source-specific store, including full digests and entities/TechDocs references
still potentially visible from **all prior applied views**. Coalesce into the
latest eligible reconciliation rather than introduce a FIFO ACK queue. Do not
release content to unblock ingestion or forget an earlier applied view when a
new target replaces it. Existing connector retention capacity limits remain;
capacity exhaustion is a source failure, not deletion authority.

Release requires a successful complete provider scan plus processed expected
URLs/removals covering accumulated obligations. POST only the current eligible
ready revision and complete retained-digest set; never differing sets for an
already-ACKed revision. ACK 409 discards an obsolete request but SHALL NOT erase
unfulfilled retention obligations. Failed ACKs/deferred cleanup alone SHALL NOT
block newer healthy-source upserts. Earlier native marks may defer cleanup to
a subsequent full scan. Successful page delivery alone is not processed
visibility or release authority. No new connector protocol or generic SDK
ACK/replay engine is introduced. Failures use later Backstage polls. Native mark-before-mutation
failure windows require the supported recovery qualification below, not an
exactly-once or automatic replay promise.

#### Scenario: OCI pilot exercises native continuation

- **GIVEN** a bounded ready OCI observation larger than the chosen native page size
- **WHEN** skills enumerates its stable source target view
- **THEN** it returns multiple native pages across a burst boundary
- **AND** a supported restart resumes/re-enumerates the same durable view without treating connector discovery as provider paging

#### Scenario: Pending application recovery precedes newer observation

- **GIVEN** a source has durable undelivered application after interruption
- **WHEN** Backstage next invokes the provider
- **THEN** that source recovers/re-emits the retained target before accepting newer observation
- **AND** deferred cleanup/ACK alone does not count as undelivered application or block newer observations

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

#### Scenario: OCI release waits for actual visibility

- **GIVEN** ready target pages were applied and final native mutation returned
- **WHEN** the provider considers the persisted OCI ACK
- **THEN** expected TechDocs URLs and expected removals must be visible in the processed catalog before reconcile POST
- **AND** retained full digests/revision/connector ID are preserved across restart
- **AND** ACK 409 supersession discards that request without dropping outstanding retention obligations

#### Scenario: Healthy ready source advances while its peer remains failed

- **GIVEN** A's v1 upserts are applied/visible, B remains failed, and the native cursor has reached B
- **WHEN** later scheduled invocations observe A's v2 and then v3
- **THEN** both updates are emitted/applied without waiting for B or a final whole-provider sweep
- **AND** content still referenced from earlier applied views remains retained without an early release ACK
- **AND** no provider-wide completion or absence sweep occurs while B remains incomplete

#### Scenario: Deferred release survives multiple updates and restart

- **GIVEN** A's v1 and v2 introduced distinct content, v3 omits it, and B has prevented sweep throughout
- **WHEN** the provider restarts and later completes a trusted scan after B recovers
- **THEN** durable obligations from all applied views remain until actual catalog visibility/removal checks pass
- **AND** only the latest eligible current-ready revision is acknowledged with the complete retain set

#### Scenario: Failed ACK does not freeze healthy ingestion

- **GIVEN** A's upserts are applied/visible but its release ACK fails or is superseded with 409
- **WHEN** a newer A observation arrives on a later Backstage invocation
- **THEN** its upserts can progress while unresolved release obligations remain durable

### Requirement: Metadata, version, and source annotation compliance for ai-integrations

Each asset SHALL receive SDK category, source and version annotations, required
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

This skills display change and the whole-instance removal timing adaptation
remain draft adoption choices pending maintainer review; they do not amend the
nonshipping cohort decision or shared semantic contract.

Skills SHALL replace legacy `resolveVersion` display fallback with the accepted
builder output, never prefill a digest fallback as a declared version. An absent
version becomes unknown with no original; opaque supplied values retain their
meaningful original under the accepted builder rules. `record.digest` remains
artifact identity/retention context, not a missing-version substitute. Target
normalization/major SDK compatibility is settled by RHIDP-18847; adoption tests
document before/after consumer behavior without changing entity identities.

#### Scenario: Missing source version is unknown

- **WHEN** model-catalog or a skill record has no declared version
- **THEN** builder input is `undefined`, output is `0.0.0-unknown` with scheme `unknown` and no original
- **AND** a skill's full artifact digest/URI remains unchanged

#### Scenario: Raw MCP and skills versions survive normalization

- **WHEN** a source supplies a meaningful decorated or opaque version
- **THEN** the builder derives the adopted version/scheme/conditional original together
- **AND** MCP raw-version identity/annotation and skills artifact/tuple identity remain unchanged

### Requirement: Source Location emission for ai-integrations

Each configured source SHALL have a deterministic catalog-valid passive
`Location` with `spec: {}`, no targets and no AI asset trio. Every corresponding
asset's `rhdh.io/ai-asset-source` SHALL exactly equal the Location's canonical
full entity ref and its `rhdh.io/ai-source-ref` self-reference. Use
`validateSourceLocation`, not the AI asset validator, for these entities.
Descriptions/names SHALL NOT expose credentials or serialized secrets.

The Location name recipe is `ai-source-` plus the first 40 lowercase
SHA-256 hex characters of UTF-8 `JSON.stringify(tuple)` with no extra whitespace.
Tuples are `["model-catalog", configId]`, `["mcp-registry", "mcpRegistry"]` for
the one supported reserved registry instance, and
`["skills", configId, sourceType, sourceId]`. Skills uses its configured namespace;
the other profiles use `default`. This separates configs without embedding
URLs/credentials and remains stable through rollback.
The implementation SHALL preserve this recipe through rollback; existing asset
identities do not change.

Locations SHALL be included in every completed native scan, including valid
empty ready sources. A Location's provenance does not confer a sweep partition.

#### Scenario: Source equality and passive validation

- **WHEN** any profile emits an asset and its source Location
- **THEN** the asset source equals the Location full ref and its self-reference
- **AND** separate Location validation accepts `spec: {}` without requiring asset metadata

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

### Requirement: Cutover and rollback for ai-integrations providers

Before native activation, shipping model-catalog/MCP providers SHALL qualify
separately deployable ordinary rollback artifacts retaining adopted metadata/
Locations and safe failed reads. Skills uses isolated pilot host/recovery
artifacts under task 6.10, not shipping rollout tasks 7.1–7.5. Its pilot artifacts
SHALL understand compatible committed/pending/view/ACK store records. Qualification is a coding prerequisite, not an operation
performed by this planning PR. No runtime legacy/native toggle is required.

Per provider: fix configuration, complete a successful ordinary reconciliation
baseline, quiesce all old replicas/in-flight writes, then start native ownership
with the same provider name and locationKeys. A first native scan only marks
its own observed set; it does not sweep legacy roots never marked by native
ingestion. MCP starts a fresh traversal without migrating its in-memory cache;
skills preserves durable recovery/ACK state. Legacy task suffixes and native
provider-name task IDs differ, so scheduling alone does not exclude overlap.

The independent dynamic-plugin host integration SHALL qualify dependencies,
services/migrations, option/schedule mapping, passive Location processing and
the target ai-integrations Backstage level (currently 1.54.6, unlike Boost
1.57.4). No compatibility with a native module version is assumed merely
because another workspace qualifies it. Any necessary upgrade precedes activation.

Rollback SHALL quiesce native execution and restore only qualified ordinary
artifacts, retaining adopted annotations/Location refs and compatible skills
state. Native marks remain platform-owned. Normal native restart SHALL use
supported Backstage recovery. Native → ordinary → native re-adoption needs
separate supported-platform qualification; no automatic state transfer or
private reset API is promised. Interrupted page/mark-before-delivery fixtures
SHALL establish a supported recovery/re-enumeration path that does not silently
lose changes. An unsupported/uncertain path fails closed with a documented
operator procedure rather than fabricated completion or a provider retry engine.

MCP ordinary rollback SHALL enumerate the complete owned source scope or withhold
its full replacement when incomplete. Reinstating the old capped replacement
must not prune entries ingested beyond that cap by native adoption, including
after cold restart without the old in-memory outside-window cache.

#### Scenario: Quiescent ownership cutover

- **GIVEN** a qualified rollback artifact and successful final ordinary baseline
- **WHEN** all old writes stop before native registration starts
- **THEN** identities/config remain fixed and only one registration owns each scope
- **AND** skills pending recovery precedes newer observation and MCP starts fresh traversal

#### Scenario: Rollback retains metadata and source protocol

- **WHEN** quiescent native execution is replaced by a qualified ordinary artifact
- **THEN** adopted metadata and matching passive Locations remain
- **AND** compatible skills pending/view/ACK state is preserved and recovered before newer work
- **AND** automatic later native re-adoption is not inferred from ordinary success

#### Scenario: Saved mark is not proof of delivered page

- **GIVEN** native state advances before its page mutation is applied
- **WHEN** the qualification recovery fixture runs
- **THEN** the supported recovery/re-enumeration path repairs the missed page before readiness is claimed
- **AND** no provider-owned scheduler, private native-table edit or exactly-once claim is introduced

#### Scenario: MCP rollback cannot prune the native tail

- **GIVEN** native ingestion emitted more records than the former `maxEntries` limit and ordinary rollback starts cold
- **WHEN** the rollback artifact enumerates the source
- **THEN** it publishes a complete replacement or withholds an incomplete one
- **AND** no beyond-cap assets are removed merely because the old in-memory cache is absent

### Requirement: Failed-read and valid-empty safety for ai-integrations

Each profile SHALL consume the
[minimum completion contract](../../../../../../boost/openspec/changes/ai-catalog-ingestion-safety/specs/authoritative-completion/spec.md).
Failed/incomplete collection reads SHALL NOT authorize sweep. Earlier healthy
native pages may already be applied; failure does not mean zero mutations in
the whole scan. Successfully fetched invalid records are logged/skipped without
aborting healthy peers, and ordinary complete omission may remove old invalid
entities. No universal last-good store, empty-source veto or ACK queue is added.
Existing conditional skills source recovery and OCI release safeguards remain.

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
