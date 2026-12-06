# OGX provider adoption profiles

> **Status: Planning** — RHIDP-18849 defines the OGX model and agent provider
> adoption profiles under RHDHPLAN-1507. These profiles consume the accepted
> metadata ([RHIDP-18844](https://redhat.atlassian.net/browse/RHIDP-18844)),
> version ([RHIDP-18845](https://redhat.atlassian.net/browse/RHIDP-18845)),
> incremental-ingestion
> ([RHIDP-18846](https://redhat.atlassian.net/browse/RHIDP-18846)), SDK
> ([RHIDP-18847](https://redhat.atlassian.net/browse/RHIDP-18847)), and
> minimum-safety
> ([RHIDP-18848](https://redhat.atlassian.net/browse/RHIDP-18848)) contracts.
> No runtime implementation is delivered by this specification.

## Purpose

This specification defines the concrete adoption profiles for the two Boost OGX
entity providers: `OgxModelEntityProvider` and `OgxAgentEntityProvider`. Each
profile specifies how the provider registers through the native incremental
module, enumerates its single-page source, emits metadata/version/source
annotations and passive Location entities, preserves entity identity and
mutation ownership, and handles initialization, cutover, failure, and empty
results.

Both profiles are grounded in the
[canonical 2.1 OGX specification](../../../../specs/ogx-entity-provider/spec.md),
the actual provider implementations
([model](../../../../../plugins/ogx-entity-provider/src/providers/OgxModelEntityProvider.ts),
[agent](../../../../../plugins/ogx-entity-provider/src/providers/OgxAgentEntityProvider.ts),
[helpers](../../../../../plugins/ogx-entity-provider/src/providers/entityHelpers.ts)),
the existing [test suite](../../../../../plugins/ogx-entity-provider/src/providers/),
and the [config schema](../../../../../plugins/ogx-entity-provider/config.d.ts).
That release boundary is preserved.

The OGX model profile is the smoke adoption path
([design D4](../../design.md#d4-validate-ogx-first-oci-skills-second-and-mcp-later)
stage 1). The OGX agent profile follows the same registration and metadata
pattern. Neither profile invents new REST APIs, change feeds, or provider
retry mechanisms.

RHIDP-18850 owns the ai-integrations provider profiles (model-catalog,
MCP-registry, SkillsCatalogProvider). Those profiles are not defined here.

## ADDED Requirements

### Requirement: Native incremental registration for OGX providers

Both OGX providers SHALL register through the Backstage native incremental
entity provider module instead of direct catalog mutation. Registration SHALL
use the `next()`/`around()` lifecycle defined by
[RHIDP-18846](https://redhat.atlassian.net/browse/RHIDP-18846) and the
`AIAssetIncrementalEntityProvider` adapter from
[RHIDP-18847](https://redhat.atlassian.net/browse/RHIDP-18847), registered via
`incrementalIngestionProvidersExtensionPoint.addProvider()`.

Each provider's `getProviderName()` SHALL return its current provider ID
to preserve mutation ownership continuity. No second scheduler, provider retry
loop, leader election, or replica transfer mechanism SHALL be introduced.
Backstage owns scheduling, backoff, burst pacing, and replica coordination.

#### Scenario: OGX model registers through native incremental module

- **GIVEN** the catalog backend loads the `ogx-entity-provider` module
- **WHEN** the OGX model provider initializes
- **THEN** it registers via `incrementalIngestionProvidersExtensionPoint.addProvider()`
- **AND** `getProviderName()` returns `ogx-model-entity-provider`
- **AND** no second scheduler or provider-level retry loop is registered

#### Scenario: OGX agent registers through native incremental module

- **GIVEN** the catalog backend loads the `ogx-entity-provider` module
- **WHEN** the OGX agent provider initializes
- **THEN** it registers via `incrementalIngestionProvidersExtensionPoint.addProvider()`
- **AND** `getProviderName()` returns `ogx-agent-entity-provider`
- **AND** no second scheduler or provider-level retry loop is registered

### Requirement: OGX model single-page enumeration

The OGX model provider SHALL enumerate its source as a single-page
`next()`/`around()` cycle. `around()` SHALL issue one nonpaged GET to
`<baseUrl>/v1/models`, accept a direct array or `data` array response, and
construct one aggregate `AiModelServerAPI` entity with `spec.type:
ai-model-server`. `next()` SHALL signal `done: true` immediately —
single-page completion with no continuation cursor.

Zero models in a valid response SHALL produce one `AiModelServerAPI` entity
with an empty `spec.models.available` array, not an empty entity set. The
fixed entity name `ogx-model-server` and the provider identity
`ogx-model-entity-provider` SHALL be preserved.

No pagination cursor, change feed, source watermark, or conditional fetch
SHALL be introduced for this nonpaged source.

#### Scenario: Model provider completes a single-page enumeration

- **WHEN** the OGX model provider's `around()` executes
- **THEN** it issues one GET to `<baseUrl>/v1/models`
- **AND** `next()` returns `done: true` with no continuation cursor

#### Scenario: Valid response with available models

- **GIVEN** the `/v1/models` response contains a `data` array with model entries
- **WHEN** the model provider processes the response
- **THEN** it emits one `AiModelServerAPI` entity named `ogx-model-server`
- **AND** `spec.type` is `ai-model-server`
- **AND** `spec.models.available` contains the returned model IDs

#### Scenario: Valid response with zero models

- **GIVEN** the `/v1/models` response contains a valid but empty model list
- **WHEN** the model provider processes the response
- **THEN** it emits one `AiModelServerAPI` entity named `ogx-model-server`
- **AND** `spec.models.available` is an empty array
- **AND** the entity set is not empty

### Requirement: OGX agent config-backed enumeration

The OGX agent provider SHALL enumerate agents from the startup configuration's
`agents` array, not from a remote REST API or change feed. `around()` SHALL
read the configured agents and construct one `AiResource` entity per agent with
`spec.type: agent`. `next()` SHALL signal `done: true` immediately.

No remote agent REST API, change feed, or admin-config reload mechanism SHALL
be invented for this config-backed source. The provider identity
`ogx-agent-entity-provider` SHALL be preserved. Agent entity names SHALL
continue to use the sanitized `ogx-agent-<agent.id>` pattern.

#### Scenario: Agent provider completes a single-page config enumeration

- **WHEN** the OGX agent provider's `around()` executes
- **THEN** it reads the configured `agents` array
- **AND** `next()` returns `done: true` with no continuation cursor

#### Scenario: Valid configuration with agents

- **GIVEN** the startup configuration includes one or more agent entries
- **WHEN** the agent provider processes the configuration
- **THEN** it emits one `AiResource` entity per configured agent
- **AND** each entity name follows the `ogx-agent-<agent.id>` sanitization pattern
- **AND** `spec.type` is `agent` for each entity

#### Scenario: Valid empty agent configuration

- **GIVEN** the startup configuration has no agents or an empty agents array
- **WHEN** the agent provider processes the configuration
- **THEN** it emits an empty entity set
- **AND** prior agent entities are removed through normal catalog reconciliation

### Requirement: Metadata, version, and source annotation compliance

Both OGX providers SHALL emit the three required `rhdh.io/ai-asset-*`
annotations (category, version, source) and the two version annotations
(`rhdh.io/ai-asset-version-scheme`, `rhdh.io/ai-asset-version-original`)
defined by [RHIDP-18844](https://redhat.atlassian.net/browse/RHIDP-18844) and
[RHIDP-18845](https://redhat.atlassian.net/browse/RHIDP-18845).

The source annotation SHALL be a canonical Location entity reference of the
form `location:<namespace>/<location-name>`, matching the
`rhdh.io/ai-source-ref` annotation on the corresponding emitted Location
entity. This migrates the current bare `ogx` source string to the Location
reference format accepted by RHIDP-18844.

The model provider SHALL address the unread `serverVersion` configuration gap:
the config reader SHALL read `serverVersion` from
`ai-catalog.entityProviders.ogx.serverVersion` when present. The version
scheme SHALL be classified using the SDK's `classifyVersionScheme()`. When
`serverVersion` is absent, the version SHALL remain `0.0.0-unknown` with
scheme `unknown`.

The existing `config.d.ts` declares no `serverVersion` field; that declaration
is an implementation task, not an inventory observation.

The SDK's `validateAIAssetMetadata()` SHALL validate annotations on every
emitted entity before submission.

#### Scenario: Model entity metadata compliance

- **WHEN** the model provider emits an entity
- **THEN** `rhdh.io/ai-asset-category` is `model-server`
- **AND** `rhdh.io/ai-asset-source` is a Location entity reference
- **AND** `rhdh.io/ai-asset-version` is the normalized version
- **AND** `rhdh.io/ai-asset-version-scheme` classifies the version source
- **AND** `rhdh.io/ai-asset-version-original` is set when the original differs
  from the normalized value

#### Scenario: Agent entity metadata compliance

- **WHEN** the agent provider emits an entity
- **THEN** `rhdh.io/ai-asset-category` is `agent`
- **AND** `rhdh.io/ai-asset-source` is a Location entity reference
- **AND** `rhdh.io/ai-asset-version` is the normalized version from
  `agent.version`
- **AND** `rhdh.io/ai-asset-version-scheme` classifies the agent version
- **AND** `rhdh.io/ai-asset-version-original` is set when the original differs
  from the normalized value

#### Scenario: serverVersion config gap resolved

- **GIVEN** `ai-catalog.entityProviders.ogx.serverVersion` is configured
- **WHEN** the model provider reads configuration
- **THEN** it uses the configured `serverVersion` for the model entity version
- **AND** the version scheme is classified from the configured value

#### Scenario: serverVersion absent

- **GIVEN** `ai-catalog.entityProviders.ogx` does not include `serverVersion`
- **WHEN** the model provider reads configuration
- **THEN** the model entity version is `0.0.0-unknown`
- **AND** the version scheme is `unknown`

### Requirement: Source Location emission for OGX

Both OGX providers SHALL emit one passive `kind: Location` entity per
configured logical source, with `spec: {}` (no targets) and the
`rhdh.io/ai-source-ref` self-reference annotation. The Location entity
reference SHALL match the `rhdh.io/ai-asset-source` annotation on all asset
entities from that source.

The model provider's Location SHALL represent the OGX `/v1/models` endpoint.
The agent provider's Location SHALL represent the OGX startup configuration
source. Each Location is submitted as part of its provider's entity set within
the same `next()`/`around()` cycle.

Passive Locations with `spec: {}` remain even when a valid empty enumeration
removes all asset entities. They are part of the complete enumeration defined
by the RHIDP-18848 safety contract.

#### Scenario: Model provider emits a passive source Location

- **WHEN** the model provider constructs its entity set
- **THEN** the set includes one `kind: Location` entity for the OGX model source
- **AND** the Location has `spec: {}` with no targets
- **AND** `rhdh.io/ai-source-ref` on the Location matches the source annotation
  on the model entity

#### Scenario: Agent provider emits a passive source Location

- **WHEN** the agent provider constructs its entity set
- **THEN** the set includes one `kind: Location` entity for the OGX agent
  configuration source
- **AND** the Location has `spec: {}` with no targets
- **AND** `rhdh.io/ai-source-ref` on the Location matches the source annotation
  on agent entities

#### Scenario: Passive Location persists through valid empty enumeration

- **GIVEN** the agent provider's configuration has an empty agents array
- **WHEN** the agent provider constructs its entity set
- **THEN** the set includes the passive Location entity
- **AND** no agent entities are emitted
- **AND** the Location remains in the catalog after reconciliation

### Requirement: Identity and ownership preservation

Entity identity inputs — the fixed model name `ogx-model-server`, the
sanitized agent names `ogx-agent-<agent.id>`, the default namespace, the
provider IDs `ogx-model-entity-provider` and `ogx-agent-entity-provider`, and
their respective `locationKey` values — SHALL be preserved through native
registration. Changes to any identity input that affects entity references or
persisted catalog state SHALL require an explicit migration plan in this
profile before implementation.

Mutation ownership SHALL continue through the existing `locationKey` values.
Ownership and provenance SHALL remain distinct: `locationKey` determines
catalog mutation partitioning; `ANNOTATION_LOCATION`,
`ANNOTATION_ORIGIN_LOCATION`, and the `rhdh.io/ai-asset-source` Location
reference determine provenance attribution.

The existing agent name sanitization/truncation collision risk (distinct
`agent.id` values can produce the same 63-character entity name) SHALL be
documented as an accepted limitation with a follow-up task, not silently
ignored.

#### Scenario: Model entity identity preserved

- **WHEN** the model provider registers through native incremental module
- **THEN** the model entity name remains `ogx-model-server`
- **AND** the namespace remains `default`
- **AND** `locationKey` remains `ogx-model-entity-provider`

#### Scenario: Agent entity identity preserved

- **WHEN** the agent provider registers through native incremental module
- **THEN** each agent entity name remains `ogx-agent-<sanitized-agent.id>`
- **AND** the namespace remains `default`
- **AND** `locationKey` remains `ogx-agent-entity-provider`

#### Scenario: Agent name collision documented

- **GIVEN** two configured agents whose IDs sanitize to the same 63-character
  entity name
- **WHEN** the adoption profile is reviewed
- **THEN** the collision risk is documented as an accepted limitation
- **AND** a follow-up detection/mitigation task is recorded

### Requirement: Initialization, cutover, and rollback

Cutover from direct catalog mutation to native incremental registration SHALL
ensure no concurrent ownership of the same entities. The old provider's
`locationKey` and the new native registration's provider name SHALL match so
that entity ownership transfers implicitly. No period of dual registration for
the same entity set SHALL occur.

Initialization SHALL follow the native module lifecycle: register, then wait
for Backstage-scheduled first poll. Rollback SHALL reverse the module
registration — no durable state needs to be migrated since neither OGX provider
has persistent cursor or checkpoint state today.

#### Scenario: Cutover without concurrent owners

- **WHEN** the OGX model provider cuts over to native registration
- **THEN** the old direct-mutation provider is removed in the same module change
- **AND** the native provider's `getProviderName()` returns the same
  `ogx-model-entity-provider` to inherit ownership
- **AND** no period of dual entity ownership exists

#### Scenario: Rollback reverses native registration

- **WHEN** a rollback from native to direct mutation is needed
- **THEN** the native module registration is removed
- **AND** the direct-mutation provider is restored with its original
  `locationKey`
- **AND** no durable cursor or checkpoint state needs migration

### Requirement: Failed-read and valid-empty safety

The model provider SHALL distinguish a failed `/v1/models` fetch from a valid
empty model response, following the
[RHIDP-18848 minimum](../../design.md#d11-ogx-safety-profile). A failed fetch
(network error, HTTP error, malformed response) SHALL NOT authorize removal of
previously known entities; the provider SHALL report the failure and return
control to Backstage for the next scheduled poll. A valid response with zero
models SHALL produce one entity (the aggregate model-server) with an empty
available-models list.

The agent provider SHALL treat an absent or empty `agents` configuration as
valid empty enumeration that removes prior agent entities through normal
catalog reconciliation. Configuration absence is not a failed read.

Per-record isolation: a malformed record in a multi-entry response SHALL be
logged and skipped without aborting the entire enumeration. Valid peer records
SHALL be emitted normally.

No SDK last-good store, mandatory empty-source veto, or provider retry loop
SHALL be introduced. Backstage platform retry and scheduling policies apply.

#### Scenario: Failed model fetch does not sweep

- **GIVEN** the model provider has previously emitted entities
- **WHEN** the `/v1/models` fetch fails with a network or HTTP error
- **THEN** the provider reports the failure
- **AND** it does not submit an empty entity set
- **AND** Backstage schedules the next poll normally

#### Scenario: Malformed model response does not sweep

- **GIVEN** the `/v1/models` response body cannot be parsed or has an unexpected
  shape
- **WHEN** the model provider processes the response
- **THEN** the provider treats it as a failed read
- **AND** it does not submit an empty entity set

#### Scenario: Valid empty agents configuration removes prior entities

- **GIVEN** the startup configuration has an empty agents array
- **WHEN** the agent provider processes the configuration
- **THEN** it submits an empty entity set through normal reconciliation
- **AND** previously emitted agent entities are removed by catalog sweep
- **AND** the passive source Location entity is retained

#### Scenario: Per-record isolation in model response

- **GIVEN** the `/v1/models` response contains some malformed model entries
  alongside valid ones
- **WHEN** the model provider processes the response
- **THEN** malformed entries are logged and skipped
- **AND** valid model IDs are included in `spec.models.available`
- **AND** the aggregate entity is emitted normally
