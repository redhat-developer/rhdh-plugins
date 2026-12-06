# ai-integrations provider adoption profiles

RHIDP-18850 defines the adoption profiles for the three ai-integrations catalog
entity providers: `ModelCatalogResourceEntityProvider`, `McpRegistryEntityProvider`,
and `SkillsCatalogProvider`. These profiles consume the merged planning
metadata ([RHIDP-18844](https://redhat.atlassian.net/browse/RHIDP-18844)),
version ([RHIDP-18845](https://redhat.atlassian.net/browse/RHIDP-18845)),
incremental-ingestion
([RHIDP-18846](https://redhat.atlassian.net/browse/RHIDP-18846)), SDK
([RHIDP-18847](https://redhat.atlassian.net/browse/RHIDP-18847)), and
minimum-safety
([RHIDP-18848](https://redhat.atlassian.net/browse/RHIDP-18848)) contracts.
No runtime implementation is delivered by this specification.

Each profile specifies how the provider registers through the native incremental
module, enumerates its source, emits metadata/version/source annotations and
passive Location entities, preserves entity identity and mutation ownership, and
handles initialization, cutover, failure, and empty results. For
SkillsCatalogProvider, the profile additionally dispositions every existing
safeguard as retained, replaced, or adapted under the native lifecycle.

The model-catalog and MCP-registry providers are in the initial RHDH 2.2
adoption cohort ([design D1](../../design.md#d1-preserve-the-maintainer-selected-providersource-boundary)).
SkillsCatalogProvider is the selected OCI validation pilot outside the initial
2.2 shipping cohort ([design D4](../../design.md#d4-validate-ogx-first-oci-skills-second-and-mcp-later)).
KServe/Kubeflow, OCI skill-image, and NPX connectors remain source services;
this profile does not convert them into entity providers.

The profiles are grounded in the actual provider implementations:
[model-catalog provider](../../../../../../ai-integrations/plugins/catalog-backend-module-model-catalog/src/providers/ModelCatalogResourceEntityProvider.ts),
[model-catalog generator](../../../../../../ai-integrations/plugins/catalog-backend-module-model-catalog/src/clients/ModelCatalogGenerator.ts),
[bridge connector](../../../../../../ai-integrations/plugins/catalog-backend-module-model-catalog/src/clients/BridgeResourceConnector.ts),
[MCP provider](../../../../../../ai-integrations/plugins/catalog-backend-module-mcp-registry-provider/src/McpRegistryEntityProvider.ts),
[MCP client](../../../../../../ai-integrations/plugins/catalog-backend-module-mcp-registry-provider/src/client.ts),
[MCP mapping](../../../../../../ai-integrations/plugins/catalog-mcp-registry-server-mapping/src/mapServerToEntity.ts),
[skills provider](../../../../../../ai-integrations/plugins/catalog-backend-module-skills-catalog-provider/src/SkillsCatalogProvider.ts),
[reconciliation planner](../../../../../../ai-integrations/plugins/catalog-backend-module-skills-catalog-provider/src/reconciliation-planner.ts),
[reconciliation store](../../../../../../ai-integrations/plugins/catalog-backend-module-skills-catalog-provider/src/reconciliation-store.ts),
[snapshot consumer](../../../../../../ai-integrations/plugins/catalog-backend-module-skills-catalog-provider/src/snapshot-consumer.ts),
and their tests, configuration, and
[ai-integrations conventions](../../../../../../ai-integrations/AGENTS.md). The
[provider inventory](../../provider-inventory.md) records the inspected
baseline.

## ADDED Requirements

### Requirement: Native incremental registration for ai-integrations providers

All three ai-integrations providers SHALL register through the Backstage native
incremental entity provider module instead of direct catalog mutation.
Registration SHALL use the `next()`/`around()` lifecycle defined by
[RHIDP-18846](https://redhat.atlassian.net/browse/RHIDP-18846) and the
`AIAssetIncrementalEntityProvider` adapter from
[RHIDP-18847](https://redhat.atlassian.net/browse/RHIDP-18847), registered via
`incrementalIngestionProvidersExtensionPoint.addProvider()`.

Each provider's `getProviderName()` SHALL return its current provider ID
to preserve mutation ownership continuity. No second scheduler, provider
retry loop, leader election, or replica transfer mechanism SHALL be
introduced. Backstage owns scheduling, backoff, burst pacing, and replica
coordination.

The model-catalog provider supports multiple configured instances (keyed
`catalog.providers.modelCatalog` entries). Each instance SHALL register
independently with its own provider name `ModelCatalogResourceEntityProvider:<config.id>`.

#### Scenario: Model-catalog registers through native incremental module

- **GIVEN** the catalog backend loads the `catalog-backend-module-model-catalog` module
- **WHEN** a model-catalog provider instance initializes with config ID `mc1`
- **THEN** it registers via `incrementalIngestionProvidersExtensionPoint.addProvider()`
- **AND** `getProviderName()` returns `ModelCatalogResourceEntityProvider:mc1`
- **AND** no second scheduler or provider-level retry loop is registered

#### Scenario: MCP-registry registers through native incremental module

- **GIVEN** the catalog backend loads the `catalog-backend-module-mcp-registry-provider` module
- **WHEN** the MCP-registry provider initializes
- **THEN** it registers via `incrementalIngestionProvidersExtensionPoint.addProvider()`
- **AND** `getProviderName()` returns `mcp-registry-provider`
- **AND** no second scheduler or provider-level retry loop is registered

#### Scenario: SkillsCatalogProvider registers through native incremental module

- **GIVEN** the catalog backend loads the `catalog-backend-module-skills-catalog-provider` module
- **WHEN** a skills provider instance initializes with config ID `skills1`
- **THEN** it registers via `incrementalIngestionProvidersExtensionPoint.addProvider()`
- **AND** `getProviderName()` returns `SkillsCatalogProvider:skills1`
- **AND** no second scheduler or provider-level retry loop is registered

### Requirement: Model-catalog bridge-backed enumeration

The model-catalog provider SHALL enumerate its source as a single-page
`next()`/`around()` cycle. `around()` SHALL resolve the bridge URL through
Backstage service discovery for the configured `config.id` plugin, authenticate
with a service token targeted to that plugin ID, fetch `/list` to obtain model
catalog keys, and for each key fetch `/models/<key>` to obtain the
`ModelCatalog` response. It SHALL construct one `AiModelServerAPI` entity per
model-catalog entry via the existing `GenerateCatalogEntities` mapping.
`next()` SHALL signal `done: true` immediately — single-page completion with
no continuation cursor.

The bridge response SHALL be validated against the consumed
`@redhat-ai-dev/model-catalog-types` `ModelCatalog` contract. Entries where
`modelServer` is absent or `modelServer.API.url` is missing SHALL be skipped
with a logged warning, not treated as a provider-level failure. The existing
entity mapping (name from `sanitizeMetadataName(modelServer.name)`, spec fields
from modelServer/models data, annotation projection with control-annotation
removal) SHALL be preserved.

A null or undefined `/list` response SHALL be treated as an empty key list. An
empty key list SHALL produce an empty entity set (plus the passive source
Location), not a provider error. A 404 from the bridge on `/list` SHALL be
treated as a connector-not-ready condition: the provider SHALL log a debug
message and return without submitting a completed page, allowing Backstage to
schedule the next poll normally.

No pagination cursor, change feed, or source watermark SHALL be introduced for
this bridge-backed source. The existing two-step protocol (list keys, then
fetch each key) is not pagination in the cursor sense; it is batch enumeration
within a single page.

#### Scenario: Model-catalog completes a single-page bridge enumeration

- **WHEN** the model-catalog provider's `around()` executes
- **THEN** it resolves the bridge URL via service discovery for the configured plugin ID
- **AND** it fetches `/list` to obtain model catalog keys
- **AND** it fetches `/models/<key>` for each key
- **AND** `next()` returns `done: true` with no continuation cursor

#### Scenario: Valid bridge response with model servers

- **GIVEN** the bridge returns keys and each key resolves to a valid `ModelCatalog` with `modelServer`
- **WHEN** the model-catalog provider processes the response
- **THEN** it emits one `AiModelServerAPI` entity per model-catalog entry
- **AND** each entity name is `sanitizeMetadataName(modelServer.name)` (whitespace removed)
- **AND** `spec.type` is `ai-model-server`

#### Scenario: Empty key list produces only the source Location

- **GIVEN** the bridge `/list` returns a null, undefined, or empty key list
- **WHEN** the model-catalog provider processes the response
- **THEN** it emits only the passive source Location entity
- **AND** `next()` returns `done: true`

#### Scenario: Bridge not ready (404)

- **GIVEN** the bridge `/list` request returns 404
- **WHEN** the model-catalog provider processes the response
- **THEN** it logs a debug message about connector not ready
- **AND** it returns without submitting a completed page
- **AND** Backstage schedules the next poll normally

#### Scenario: Unmappable model-catalog entry is isolated

- **GIVEN** a `ModelCatalog` entry has no `modelServer` or no `modelServer.API.url`
- **WHEN** the model-catalog provider processes that entry
- **THEN** it logs a warning and skips that entry
- **AND** valid peer entries are emitted normally
- **AND** the page completes without aborting

### Requirement: MCP-registry multi-page cursor enumeration

The MCP-registry provider SHALL enumerate its source using the native
multi-page `next()`/`around()` lifecycle with cursor pagination.
`around()` SHALL establish the registry connection. Each `next()` call
SHALL fetch one page from the registry using the cursor from the previous
page response (or no cursor for the first page), map the returned server
entries to `API` entities with `spec.type: mcp-server`, and return
`done: false` with the continuation cursor, or `done: true` when the
registry returns no `nextCursor`.

The existing `pageLimit` (maximum pages per scheduler tick) and
`maxEntries` (soft-stop entry cap) behaviors SHALL be preserved through
native burst/rest scheduling rather than provider-level pagination state.
Under native scheduling, each `next()` call returns one page; the
platform manages burst intervals and rest periods. The in-memory
`resumeCursor`, `pendingEntries`, and `endCursor` state from the
current provider is replaced by the native module's cursor persistence.

The `maxEntries` soft-stop SHALL be preserved as a configuration guard:
when the total entry count across pages reaches `maxEntries`, the provider
SHALL signal completion for that enumeration cycle and begin a fresh
traversal on the next cycle. Previously known entries that fall outside
the soft-stop window SHALL be retained through the platform's entity
management rather than a provider-level `lastGoodIndex`.

Per-entry mapping failure isolation SHALL be preserved: a malformed
server entry SHALL be logged and skipped without aborting the page.
The existing mapping-failure last-good fallback is a provider
implementation detail, not a universal SDK requirement. Under native
ingestion, the platform's processed entity state may serve this role;
the profile does not mandate a provider-level last-good store.

The `remotesOnly` filter and `hostAllowList` SHALL continue to apply
during mapping.

#### Scenario: MCP-registry completes a multi-page enumeration

- **WHEN** the MCP-registry provider begins enumeration
- **THEN** `around()` establishes the registry connection
- **AND** each `next()` call fetches one page using the cursor from the previous response
- **AND** `next()` returns `done: false` with the continuation cursor when more pages remain
- **AND** `next()` returns `done: true` when the registry returns no `nextCursor`

#### Scenario: maxEntries soft-stop signals completion

- **GIVEN** the total entry count across pages reaches the configured `maxEntries`
- **WHEN** the provider processes that page
- **THEN** it signals completion for the current enumeration cycle
- **AND** a fresh traversal begins on the next scheduled cycle
- **AND** previously known entries outside the soft-stop window are retained by the platform

#### Scenario: Per-entry mapping failure in MCP enumeration

- **GIVEN** a server entry cannot be mapped to a valid catalog entity
- **WHEN** the provider processes that entry
- **THEN** it logs the mapping failure and skips the entry
- **AND** valid peer entries on the same page are emitted normally
- **AND** the page does not abort

### Requirement: SkillsCatalogProvider safeguard disposition

The SkillsCatalogProvider adoption profile SHALL disposition every existing
safeguard from the current implementation as retained, replaced, or adapted
under the native incremental lifecycle. The following dispositions apply:

| Safeguard | Disposition | Rationale |
| --- | --- | --- |
| Source-scoped delta mutations | **Retained** | Each source has independent location keys; delta mutations are core to multi-source ownership |
| Conditional pending-delta replay | **Retained** | Crash-safe persistence and replay before consuming newer snapshots is essential for data integrity |
| Partial/ready snapshot safety | **Retained** | Ready snapshots permit source-owned removal; partial snapshots upsert successes and preserve absences; loading/failed preserve existing |
| Durable reconciliation store | **Adapted** | Store interface retained; storage backend may integrate with native module's persistence |
| OCI retention acknowledgments | **Retained** | Catalog visibility verification and reconcile POST lifecycle cannot be replaced by generic ingestion |
| Cross-source collision detection | **Retained** | Multi-source per instance requires collision detection across source boundaries |
| Processed catalog visibility checks | **Retained** | Acknowledgment delivery waits for catalog processing to confirm entity URLs and removals |
| Stale/repeated observation detection | **Retained** | Prevents redundant mutations when connector snapshot has not changed |
| Multi-source independence | **Retained** | Each source polls, fails, and recovers independently; one source failure does not block others |
| Source-blocked recovery ordering | **Retained** | Pending delta replay and acknowledgment retry complete before consuming newer snapshots for a blocked source |

No existing safeguard SHALL be silently removed. The SkillsCatalogProvider's
delta reconciliation model is not replaced by standard full-mutation
incremental ingestion. The `around()`/`next()` lifecycle wraps the existing
source-by-source reconciliation: `around()` replays pending deltas and
retries pending acknowledgments, then processes each source; `next()` returns
`done: true` after reconciliation completes.

The bounded snapshot consumed from each connector source is not paginated
from the provider's perspective. The connector (OCI or NPX) performs its
own discovery paging internally and serves a single bounded snapshot
(1,000 records / 5 MiB). The provider does not page this snapshot. For
the OCI validation pilot, the catalog-provider paging boundary remains
at the snapshot level; native discovery paging within the connector does
not constitute catalog-provider or SDK paging.

#### Scenario: Pending-delta replay precedes snapshot consumption

- **GIVEN** the skills provider has pending deltas from a previous interrupted run
- **WHEN** the provider's `around()` executes
- **THEN** it replays all pending deltas and retries pending acknowledgments
- **AND** sources with unresolved pending work are blocked from consuming newer snapshots
- **AND** unblocked sources are polled normally

#### Scenario: Ready snapshot permits removal

- **GIVEN** a connector returns a ready snapshot with fewer records than previously committed
- **WHEN** the reconciliation plan is computed
- **THEN** absent records are planned for removal through delta mutation
- **AND** present records are upserted normally

#### Scenario: Partial snapshot preserves absences

- **GIVEN** a connector returns a partial snapshot (truncated by size or count bounds)
- **WHEN** the reconciliation plan is computed
- **THEN** present records are upserted
- **AND** absent records are preserved (not removed)
- **AND** the snapshot status is logged

#### Scenario: OCI acknowledgment waits for catalog visibility

- **GIVEN** a ready OCI snapshot has been reconciled and entities committed
- **WHEN** the provider attempts acknowledgment delivery
- **THEN** it verifies that committed entities have the expected TechDocs URLs in the catalog
- **AND** it verifies that removed entities are absent from the catalog
- **AND** only after visibility passes does it send the reconcile POST to the connector
- **AND** a 409 (superseded revision) discards the acknowledgment and unblocks polling

#### Scenario: Cross-source collision is logged and isolated

- **GIVEN** two sources produce entities with the same catalog name
- **WHEN** the reconciliation plan detects the collision
- **THEN** it logs the collision with both source tuples
- **AND** external-owned collisions are skipped for the incoming source
- **AND** the remaining entities from both sources are processed normally

#### Scenario: Bounded snapshot is not catalog-provider paging

- **WHEN** the SkillsCatalogProvider consumes a connector snapshot
- **THEN** it receives one complete-or-partial snapshot per source per cycle
- **AND** it does not use a cursor to page through the snapshot
- **AND** native discovery paging within the connector is not visible to the provider

### Requirement: Metadata, version, and source annotation compliance for ai-integrations

All three ai-integrations providers SHALL emit the required `rhdh.io/ai-asset-*`
annotations (category, version, source), required version-scheme annotation,
and conditional version-original annotation defined by
[RHIDP-18844](https://redhat.atlassian.net/browse/RHIDP-18844) and
[RHIDP-18845](https://redhat.atlassian.net/browse/RHIDP-18845).

The source annotation SHALL be a canonical Location entity reference of the
form `location:<namespace>/<location-name>`, matching the
`rhdh.io/ai-source-ref` annotation on the corresponding emitted Location entity.

Version inputs differ by provider:
- **Model-catalog:** The `ModelCatalog` bridge response does not include an
  explicit model-server version field. The version input SHALL be derived from
  the bridge-supplied data where available, or `undefined` when no version
  source exists. Absent/blank input yields `0.0.0-unknown`, scheme `unknown`,
  and no original. The bridge response shape and field semantics SHALL be
  verified against the consumed `@redhat-ai-dev/model-catalog-types` contract
  before specifying the version source; evidence gaps SHALL define an accepted
  safe limitation rather than inventing a version field.
- **MCP-registry:** The raw server version from the registry entry
  (`serverDoc.version`) SHALL be used as the version input. Version
  participates in MCP entity identity (the entity name includes the version).
  Existing `modelcontextprotocol.io/*` annotations SHALL be preserved alongside
  the new AI asset annotations.
- **SkillsCatalogProvider:** Already emits all three AI asset annotations
  with valid declared SemVer (one leading `v` removed) or
  `0.0.0+<12 digest hex>`. Source annotation uses
  `<sourceType>/<sourceId>`. The source annotation SHALL migrate from that
  format to the canonical Location entity reference.

The SDK's `validateAIAssetMetadata(entity, { warn, sourceOptions })` SHALL
validate AI assets before submission. Passive Locations SHALL instead use
`validateSourceLocation`.

#### Scenario: Model-catalog entity metadata compliance

- **WHEN** the model-catalog provider emits an entity
- **THEN** `rhdh.io/ai-asset-category` is `model-server`
- **AND** `rhdh.io/ai-asset-source` is a Location entity reference
- **AND** `rhdh.io/ai-asset-version` is the normalized version or `0.0.0-unknown`
- **AND** `rhdh.io/ai-asset-version-scheme` classifies the version source
- **AND** existing source annotation projection (control annotations removed) is preserved

#### Scenario: MCP-registry entity metadata compliance

- **WHEN** the MCP-registry provider emits an entity
- **THEN** `rhdh.io/ai-asset-category` is `mcp-server`
- **AND** `rhdh.io/ai-asset-source` is a Location entity reference
- **AND** `rhdh.io/ai-asset-version` is the normalized raw server version
- **AND** `rhdh.io/ai-asset-version-scheme` classifies the server version
- **AND** existing `modelcontextprotocol.io/*` annotations are preserved

#### Scenario: Skills entity source annotation migration

- **GIVEN** the skills provider currently sets `rhdh.io/ai-asset-source` to `<sourceType>/<sourceId>`
- **WHEN** the adopted provider emits an entity
- **THEN** `rhdh.io/ai-asset-source` is a Location entity reference
- **AND** the Location reference matches `rhdh.io/ai-source-ref` on the corresponding Location entity
- **AND** existing version and category annotations are preserved

### Requirement: Source Location emission for ai-integrations

All three ai-integrations providers SHALL emit passive `kind: Location`
entities with `spec: {}` (no targets) and the `rhdh.io/ai-source-ref`
self-reference annotation. The Location entity reference SHALL match the
`rhdh.io/ai-asset-source` annotation on all asset entities from that source.

Location identities per provider:
- **Model-catalog:** One Location per configured instance:
  `location:default/ai-source-model-catalog-<config.id>`, representing the
  bridge-backed model catalog service for that configuration.
- **MCP-registry:** One Location:
  `location:default/ai-source-mcp-registry`, representing the configured
  MCP registry endpoint.
- **SkillsCatalogProvider:** One Location per configured source:
  `location:default/ai-source-skills-<sourceType>-<sourceId>`, representing
  each connector source independently. Location descriptions SHALL not
  expose credentials or serialized configuration.

Passive Locations with `spec: {}` remain even when a valid empty enumeration
removes all asset entities. They are part of the complete enumeration defined
by the RHIDP-18848 safety contract. Locations are submitted as part of the
same entity set within the `next()`/`around()` cycle.

#### Scenario: Model-catalog emits a passive source Location

- **WHEN** the model-catalog provider constructs its entity set for config ID `mc1`
- **THEN** the set includes one `kind: Location` entity named `ai-source-model-catalog-mc1`
- **AND** the Location has `spec: {}` with no targets
- **AND** `rhdh.io/ai-source-ref` on the Location matches the source annotation on model entities

#### Scenario: MCP-registry emits a passive source Location

- **WHEN** the MCP-registry provider constructs its entity set
- **THEN** the set includes one `kind: Location` entity named `ai-source-mcp-registry`
- **AND** the Location has `spec: {}` with no targets
- **AND** `rhdh.io/ai-source-ref` on the Location matches the source annotation on API entities

#### Scenario: Skills provider emits per-source passive Locations

- **GIVEN** the skills provider has two sources: `oci/quay-prod` and `npx/npm-prod`
- **WHEN** the skills provider constructs its entity set
- **THEN** the set includes `location:default/ai-source-skills-oci-quay-prod`
- **AND** the set includes `location:default/ai-source-skills-npx-npm-prod`
- **AND** each Location has `spec: {}` and matching `rhdh.io/ai-source-ref`

#### Scenario: Skills Location persists through valid empty ready snapshot

- **GIVEN** a source returns a ready snapshot with zero records
- **WHEN** the skills provider reconciles that source
- **THEN** the passive Location for that source is retained
- **AND** previously committed skill entities from that source are removed through delta mutation

### Requirement: Identity and ownership preservation for ai-integrations

All three ai-integrations providers SHALL preserve their entity identity
and catalog provider ownership through native registration.

**Model-catalog:** Entity names from `sanitizeMetadataName(modelServer.name)`
(whitespace removal), default namespace, provider name and locationKey
`ModelCatalogResourceEntityProvider:<config.id>`. Cross-instance name
collisions (two configured instances emitting the same whitespace-stripped
name) are an existing limitation carried forward; this profile does not add
collision detection for model-catalog. The existing annotation projection
(copy source annotations, remove control annotations `rhdh.io/system`,
`rhdh.io/serverType`, `rhdh.io/default`, `rhdh.io/owner`,
`rhdh.io/lifecycle`, `rhdh.io/api-entity-ref`) SHALL be preserved.

**MCP-registry:** Entity names constructed by the mapping library using
prefix + raw server name + raw version, sanitized and shortened with a hash
when needed. Fixed locationKey `mcp-registry-provider`. Versioned identity
(name + version participates in entity identity). Existing management
annotations use `url:<registryBaseUrl>`. Sync status annotation
`redhat.com/rhdh-mcp-registry-sync-status` SHALL be preserved.

**SkillsCatalogProvider:** Entity names from `skill-` + first 56 SHA-256 hex
characters of JSON `[source.type, source.id, record.key]`. Namespace from
config. Source-scoped locationKey
`skills-catalog-provider:<configId>:<sourceType>:<sourceId>`. Provider name
`SkillsCatalogProvider:<config.id>`. Multi-source ownership through
independent location keys per source. Cross-source collision detection through
the existing external-ownership mechanism.

Mutation ownership SHALL continue through the existing catalog provider names.
Ownership and provenance SHALL remain distinct: provider identity scopes the
mutation-owned set; `locationKey` is a conflict-resolution key, not a separate
sweep partition.

#### Scenario: Model-catalog entity identity preserved

- **WHEN** the model-catalog provider registers through native incremental module
- **THEN** each entity name remains `sanitizeMetadataName(modelServer.name)`
- **AND** the namespace remains `default`
- **AND** `locationKey` remains `ModelCatalogResourceEntityProvider:<config.id>`

#### Scenario: MCP-registry entity identity preserved

- **WHEN** the MCP-registry provider registers through native incremental module
- **THEN** each entity name uses the existing prefix/name/version mapping
- **AND** the namespace remains `default`
- **AND** `locationKey` remains `mcp-registry-provider`

#### Scenario: Skills entity identity and multi-source ownership preserved

- **WHEN** the skills provider registers through native incremental module
- **THEN** each entity name remains `skill-<56-char-sha256>`
- **AND** the namespace remains the configured value
- **AND** each source retains its independent `locationKey`
- **AND** cross-source collision detection is preserved

### Requirement: Cutover and rollback for ai-integrations providers

Each ai-integrations provider SHALL use a stop/start cutover sequence
analogous to the OGX cutover in [design D10](../../design.md#d10-ogx-cutover-identity-preservation-and-rollback).
Configuration SHALL remain fixed during transition. All old replicas and
in-flight writes SHALL stop before native registration starts. No old and
native providers SHALL run concurrently for the same provider identity.

**Model-catalog cutover:** Each configured instance transitions independently.
The bridge URL and authentication target remain the same; only the provider
registration path changes. The first native enumeration establishes native
marks from the current bridge contents. If the bridge is not ready (404),
the provider waits for the next scheduled poll without submitting a completed
page.

**MCP-registry cutover:** The fixed provider name `mcp-registry-provider` and
locationKey are preserved. Legacy task ID `mcp-registry-provider:refresh` and
native task ID `mcp-registry-provider` differ; global scheduling alone does
not exclude their overlap. The in-memory pagination and last-good state from
the legacy provider does not transfer to the native module; the first native
enumeration performs a fresh traversal.

**SkillsCatalogProvider cutover:** The durable reconciliation store persists
across the transition. Pending deltas and acknowledgments from the legacy
provider SHALL be replayed by the native provider before consuming newer
snapshots. The store's committed state provides the baseline for the first
native reconciliation cycle. Source-scoped location keys are unchanged.

**Rollback:** Each provider's rollback follows the same pattern as OGX
([design D10](../../design.md#d10-ogx-cutover-identity-preservation-and-rollback)):
quiesce native execution, then restore a qualified ordinary-provider artifact
with the original identities and safe failed-read handling. The qualified
ordinary artifact SHALL retain adopted metadata/version/source annotations
and passive source Locations. Source annotations SHALL continue to equal the
corresponding Location self-reference. Rollback SHALL NOT revert source
annotations or remove source Locations.

For SkillsCatalogProvider, the durable reconciliation store survives rollback.
Pending deltas and acknowledgments SHALL be preserved and replayed by the
restored ordinary provider. Native ingestion marks remain platform-owned.

Normal native-provider restarts without intervening ordinary-provider operation
SHALL use Backstage's supported recovery and scheduling path. They are not a
native re-adoption and require no provider-owned reset or state transfer.

#### Scenario: Model-catalog cutover without concurrent owners

- **GIVEN** legacy full reconciliation succeeded for config ID `mc1`
- **WHEN** all old replicas and in-flight writes have stopped before native startup
- **THEN** only native model-catalog registration is active under `ModelCatalogResourceEntityProvider:mc1`
- **AND** its first complete page marks the current model-server entities and source Location

#### Scenario: MCP-registry cutover without concurrent owners

- **GIVEN** legacy MCP-registry full enumeration completed
- **WHEN** all old replicas and in-flight writes have stopped before native startup
- **THEN** only native MCP-registry registration is active under `mcp-registry-provider`
- **AND** its first complete traversal establishes native marks
- **AND** no old `mcp-registry-provider:refresh` task can submit a competing mutation

#### Scenario: Skills cutover preserves durable state

- **GIVEN** the skills provider's reconciliation store has committed state and no pending deltas
- **WHEN** the native skills provider starts
- **THEN** it loads committed state from the durable store
- **AND** pending deltas (if any) are replayed before consuming newer snapshots
- **AND** source-scoped location keys are unchanged

#### Scenario: Rollback retains adopted metadata and source Locations

- **GIVEN** native providers emitted assets and passive source Locations
- **AND** native execution is quiescent and qualified ordinary builds use the same configuration
- **WHEN** the ordinary providers reconcile successfully
- **THEN** adopted asset/version/source annotations are preserved
- **AND** passive source Locations remain with matching self-reference annotations
- **AND** source annotations are not replaced with pre-adoption values

### Requirement: Failed-read and valid-empty safety for ai-integrations

Each ai-integrations provider SHALL implement the
[RHIDP-18848 minimum](../../design.md#d11-ogx-safety-profile) safety contract.

**Model-catalog:** A failed bridge request (network error, HTTP error other
than 404, malformed response) SHALL NOT authorize removal of previously known
entities. The provider SHALL report the failure and return control to Backstage
for the next scheduled poll. A 404 from the bridge is connector-not-ready, not
a failed read. Per-key fetch failure SHALL be isolated: a single key's failure
SHALL be logged and skipped without aborting the entire enumeration; valid peer
keys SHALL be processed normally.

**MCP-registry:** A `McpRegistryClientError` SHALL result in no mutation
being emitted and entries being preserved. Per-entry mapping failures SHALL
be logged and skipped. The existing behavior where client errors abort the
tick without mutation is preserved. No SDK last-good store or mandatory
empty-source veto is introduced.

**SkillsCatalogProvider:** The existing snapshot status semantics are
preserved: `ready` permits removal, `partial` upserts only, `loading` and
`failed` preserve existing ownership. Failed connector requests preserve
previously committed entities for the affected source without blocking other
sources. The pending-delta replay and acknowledgment retry mechanisms provide
crash-safe recovery. No new last-good store or empty-source veto is added.

No provider retry loops, leader election, or replica transfer SHALL be
introduced. Backstage platform retry and scheduling policies apply.

#### Scenario: Failed model-catalog bridge request does not sweep

- **GIVEN** the model-catalog provider has previously emitted entities
- **WHEN** the bridge request fails with a network or HTTP error (not 404)
- **THEN** the provider reports the failure
- **AND** it reports no completed page
- **AND** Backstage schedules the next poll normally

#### Scenario: Per-key bridge failure isolation

- **GIVEN** the bridge returns three keys and the second key's `/models/<key>` fetch fails
- **WHEN** the model-catalog provider processes the bridge response
- **THEN** the first and third keys' entities are emitted normally
- **AND** the second key's failure is logged and skipped

#### Scenario: MCP client error preserves entries

- **GIVEN** the MCP-registry provider has previously emitted entities
- **WHEN** a `McpRegistryClientError` occurs during registry fetch
- **THEN** no mutation is emitted
- **AND** previously committed entities are preserved by the platform
- **AND** Backstage schedules the next poll normally

#### Scenario: Skills failed source preserves other sources

- **GIVEN** the skills provider has two sources and the first source fails
- **WHEN** the provider's refresh executes
- **THEN** the first source's failure is logged and its committed entities are preserved
- **AND** the second source is polled and reconciled normally
- **AND** each source's mutation is independently scoped
