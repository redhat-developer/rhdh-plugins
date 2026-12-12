# ogx-entity-provider Specification

> **Status: Runtime implemented; unreleased, normal release/deployment maintenance remains.**
> OGX entity provider source of truth. RHIDP-19957
> adopted native incremental ingestion, the target metadata/version/Location
> contract and failed-read safety from the
> [provider-adoption change](../../changes/ai-catalog-provider-adoption/specs/ogx-entity-provider/spec.md),
> with its runtime delta reconciled under the existing `ogx-entity-provider`
> capability. Repository integration is delivered in PR #5897. Publication and
> installed-plugin/dev-cluster validation use the existing maintenance pipeline
> outside RHIDP-19957; development-host fixtures do not claim deployment success.
>
> **Scope:** The independently deployable OGX model and agent entity
> providers, including their registration, configuration, annotations,
> version handling, source Locations, TLS connection settings, safety and
> cutover behavior.

## Purpose

This specification describes the OGX entity provider: native incremental
registration, configuration resolution,
model and agent entity mapping, annotation/version/source metadata, passive
source Locations, TLS connection configuration, and failed-read safety.

## Requirements

### Requirement: OGX native incremental registration

The package's default export SHALL register the OGX model and agent providers
only through `incrementalIngestionProvidersExtensionPoint.addProvider()` of
the upstream incremental-ingestion module, which the host installs once. The
providers SHALL keep the names `ogx-model-entity-provider` and
`ogx-agent-entity-provider`. The module SHALL NOT register an ordinary
entity provider, scheduler task or retry loop. The existing refresh keys
SHALL map to the native rest lengths: `modelRefreshIntervalSeconds` (default 60) and `agentRefreshIntervalSeconds` (default 300), with default burst interval of 5 seconds and default burst lengths of 2 minutes (model) and 4 minutes (agent).

At startup, the module SHALL read optional `modelIngestion` and `agentIngestion`
blocks under `ai-catalog.entityProviders.ogx` and pass their `burstInterval`,
`burstLength`, `backoff`, `rejectEmptySourceCollections` and
`rejectRemovalsAbovePercentage` to the respective native provider registration.
Duration values SHALL use Backstage HumanDuration objects. Omitted burst values
SHALL retain the defaults above; omitted backoff SHALL retain the upstream
1 minute, 5 minutes, 30 minutes, 3 hours sequence. Removal guards SHALL remain
disabled by default (empty-collection guard false, percentage unset or 0).
`restLength` SHALL remain controlled by the existing refresh keys. The module
SHALL reject negative/nonfinite durations, a zero burst length, empty backoff
sequences and negative/nonfinite percentage thresholds at startup. Changing these
settings requires backend restart; no hot-reload or provider retry is added.

Backstage enforces a 5-second minimum burst interval and derives its scheduler
timeout from burst length plus one minute. Its guards count all entities,
including passive Locations; valid empty OGX enumerations are not zero-entity
collections. Valid-empty/removal scenarios below assume default disabled guards
unless a scenario selects another native policy. Operator-selected native guards
may suppress removals without changing source completeness or metadata contracts.

The incremental module owns scheduling (task IDs equal to provider names),
its packaged migrations, backoff, marks, mutations and the completed-scan
sweep.

The refresh/rest seconds keys SHALL be finite and nonnegative; zero SHALL mean
no rest after a completed scan. Negative or nonfinite values SHALL fail startup.
When joining the OGX base URL and `/v1/models`, the model client SHALL remove
trailing base-URL slashes while preserving the configured path prefix.

#### Scenario: Register both OGX providers natively

- **GIVEN** the backend installs the incremental-ingestion module and the `ogx-entity-provider` module
- **WHEN** the module initializes
- **THEN** it adds one model provider and one agent provider through the incremental extension point
- **AND** their names are `ogx-model-entity-provider` and `ogx-agent-entity-provider`
- **AND** no ordinary entity provider or scheduler task is registered by the OGX module

#### Scenario: Map refresh intervals to native rest lengths

- **GIVEN** finite nonnegative model and agent refresh intervals, including zero, are configured under `ai-catalog.entityProviders.ogx`
- **WHEN** the module registers the providers
- **THEN** the model rest length equals the configured model interval
- **AND** the agent rest length equals the configured agent interval

#### Scenario: Require the incremental-ingestion module

- **GIVEN** the backend does not install the incremental-ingestion module
- **WHEN** the backend starts with the `ogx-entity-provider` module
- **THEN** startup fails because the incremental extension point is unavailable

#### Scenario: Configure native options independently for models and agents

- **GIVEN** modelIngestion and agentIngestion specify different burst, backoff and removal settings
- **WHEN** the OGX module initializes
- **THEN** each native registration receives its own configured settings
- **AND** restLength still comes from the respective existing refresh key
- **AND** omitted options retain their existing defaults

#### Scenario: Reject invalid native ingestion settings at startup

- **GIVEN** a refresh/rest seconds key is negative or nonfinite, or a burst duration is negative, burst length is zero, backoff is empty or a percentage threshold is negative/nonfinite
- **WHEN** the OGX module reads configuration
- **THEN** startup fails with a configuration error

### Requirement: OGX single-page enumeration

Each native provider SHALL build its complete page in `around()`, and `next()`
SHALL return that page with `done: true` and no cursor. The model provider
SHALL issue one nonpaged GET to `<baseUrl>/v1/models` per burst. The agent
provider SHALL read the startup `agents` configuration and SHALL NOT call any
agent REST API.

The model adapter supports deployments whose endpoint returns one complete
list; paginated or truncated deployments are not supported.

#### Scenario: Complete a single model page

- **WHEN** the model provider's `around()` and `next()` execute
- **THEN** exactly one GET to `<baseUrl>/v1/models` is issued
- **AND** `next()` returns `done: true` with no cursor

#### Scenario: Complete a single agent page

- **WHEN** the agent provider's `around()` and `next()` execute
- **THEN** `next()` returns the configured agents and the agent source Location with `done: true`

### Requirement: OGX native-only deployment and recovery

The package SHALL expose only the native OGX module, with no classic-provider
fallback or classic/native runtime switch. Old-release writers SHALL stop
before activation. Normal restarts SHALL use Backstage's native checkpoint
recovery and scheduling. A failed read SHALL NOT trigger a switch to a classic
provider or an authoritative empty replacement. A downgrade to pre-adoption
binaries is not a qualified recovery path.

Cutover SHALL use fixed source/configuration, a successful final old-release
reconciliation, and quiescence of all old replicas and in-flight writes.
Preflight SHALL resolve rejected records and name collisions and establish
that the native mapping covers the expected legacy references. The first
complete scan SHALL mark all current assets and passive source Locations;
provider-name continuity alone does not discover unmarked legacy roots.
Old `<providerName>:refresh` and native `<providerName>` task IDs differ,
so global scheduling SHALL NOT be claimed to prevent their overlap. The
host SHALL load the compatible upstream incremental-ingestion module once.
Publication and installed-plugin/dev-cluster smoke tests use the existing
maintenance pipeline outside the coding story, with defects tracked separately;
they do not require another implementation PR or block coding-task completion.
No private mark-table seeding, reset API or provider-owned state transfer is
introduced.

#### Scenario: Quiescent cutover preserves existing identities

- **GIVEN** final old-release reconciliation succeeded against fixed configuration
- **WHEN** all old replicas and in-flight writes stop before native startup
- **THEN** only native OGX registration is active under the existing provider names
- **AND** the first complete native pages mark current assets and source Locations
- **AND** existing model and agent entity UIDs are preserved

#### Scenario: Native recovery after restart

- **GIVEN** a native provider has published the model server and its source Location
- **WHEN** its first read after restart fails and a later scheduled read succeeds
- **THEN** the failed read does not remove the last published assets
- **AND** the successful read updates the same model entity identity

### Requirement: OGX configuration resolution

The system SHALL resolve OGX configuration only from
`ai-catalog.entityProviders.ogx`, and SHALL use `http://localhost:8321` as the
base URL only when that entire configuration block is absent.

When the `ai-catalog.entityProviders.ogx` block is present, `baseUrl` SHALL be
required by both schema and startup reader. The localhost default applies only
when that entire block is absent; this clarification preserves existing runtime
behavior rather than making a configured endpoint silently optional.

#### Scenario: Read the AI Catalog entity-provider configuration

- **GIVEN** `ai-catalog.entityProviders.ogx` is present
- **WHEN** the OGX module reads configuration
- **THEN** it uses `ai-catalog.entityProviders.ogx`

#### Scenario: Ignore legacy Boost configuration

- **GIVEN** only `boost.entityProviders.ogx` or `boost.providers.ogx` is present
- **WHEN** the OGX module reads configuration
- **THEN** it ignores the legacy configuration
- **AND** it uses `http://localhost:8321`

#### Scenario: Use the local default endpoint

- **GIVEN** the entire `ai-catalog.entityProviders.ogx` block is absent
- **WHEN** the OGX module reads configuration
- **THEN** it uses `http://localhost:8321`

#### Scenario: Read TLS settings from the AI Catalog configuration

- **GIVEN** `caData` or `skipTLSVerify` is set under the OGX configuration in use
- **WHEN** the OGX module reads configuration
- **THEN** both settings are read from that path
- **AND** each is left unset when the configuration does not provide it

### Requirement: OGX configuration schema

The plugin SHALL declare its configuration schema so that Backstage validates
the OGX configuration keys and enforces their visibility when the module is
loaded independently of `boost-backend`.

#### Scenario: Declare the OGX configuration contract

- **GIVEN** the `ogx-entity-provider` package is installed
- **WHEN** Backstage loads the configuration schema
- **THEN** the package contributes a schema covering
  `ai-catalog.entityProviders.ogx`
- **AND** it declares backend-only modelIngestion and agentIngestion duration, backoff and removal options
- **AND** `apiKey` is marked with `@visibility secret`
- **AND** `caData` is marked with `@visibility backend`
- **AND** `baseUrl`, `serverVersion` and `skipTLSVerify` are marked `@configScope yaml-only`
- **AND** model and agent refresh intervals are declared on the
  `ai-catalog.entityProviders.ogx` configuration path
- **AND** configured static agents support `id`, `name`, `version`,
  `description`, `instructions`, `model`, `tools`, handoffs, RAG, owner, and
  lifecycle fields

### Requirement: TLS connection configuration

The model provider SHALL apply the configured TLS settings when requesting the
OGX model endpoint. `skipTLSVerify` SHALL take precedence over `caData`. The
dispatcher SHALL be created once and reused across refresh cycles.

#### Scenario: Use default TLS behavior when nothing is configured

- **GIVEN** neither `caData` nor `skipTLSVerify` is set
- **WHEN** the model provider fetches the OGX model endpoint
- **THEN** it issues the request without a custom dispatcher
- **AND** the runtime default certificate verification applies

#### Scenario: Verify against a custom CA

- **GIVEN** `caData` contains a PEM-encoded certificate or bundle
- **AND** `skipTLSVerify` is not set
- **WHEN** the model provider fetches the OGX model endpoint
- **THEN** it issues the request with a dispatcher carrying that CA
- **AND** certificate verification remains enabled

#### Scenario: Disable certificate verification

- **GIVEN** `skipTLSVerify` is true
- **WHEN** the model provider fetches the OGX model endpoint
- **THEN** it issues the request with certificate verification disabled
- **AND** it logs a warning that this is intended for development environments only

#### Scenario: Prefer skipTLSVerify over caData

- **GIVEN** both `caData` and `skipTLSVerify` are set
- **WHEN** the model provider fetches the OGX model endpoint
- **THEN** certificate verification is disabled
- **AND** the configured `caData` is not applied

#### Scenario: Report malformed CA data and use runtime-default TLS

- **GIVEN** `caData` does not contain matching PEM certificate markers
- **WHEN** the model provider fetches the OGX model endpoint
- **THEN** it logs an error naming the expected PEM markers
- **AND** it issues the request without a custom dispatcher, using runtime-default TLS
- **AND** later reads do not repeat the malformed-PEM diagnostic

#### Scenario: Reuse the dispatcher and warn only once

- **GIVEN** a TLS setting is configured
- **WHEN** the model provider refreshes repeatedly
- **THEN** the dispatcher is created on the first refresh and reused afterwards
- **AND** the `skipTLSVerify` warning is logged only once

#### Scenario: Preserve existing request behavior under TLS settings

- **GIVEN** a TLS setting is configured
- **AND** an API key is configured
- **WHEN** the model provider fetches the OGX model endpoint
- **THEN** the Bearer authorization header is still sent
- **AND** a non-2xx response is still treated as a failed fetch
- **AND** the base URL and `/v1/models` are joined with exactly one boundary slash, preserving any base path

### Requirement: Model-server entity emission

The model provider SHALL emit one `AiModelServerAPI` entity named
`ogx-model-server` in the `default` namespace, with type `ai-model-server`,
server type `openai-v1`, and the model IDs returned by OGX. It SHALL accept a
`data` array or a direct array response. A valid empty list SHALL still emit
the entity with an empty `spec.models.available`.

#### Scenario: Emit the OGX model server

- **GIVEN** the OGX model endpoint returns a valid model list
- **WHEN** the model provider builds its page
- **THEN** it emits one model-server entity named `ogx-model-server` with `locationKey` `ogx-model-entity-provider`
- **AND** the entity contains the returned available models
- **AND** its category is `model-server`
- **AND** its source is `location:default/ai-source-ogx-models`

#### Scenario: Emit the model server for a valid empty list

- **GIVEN** the OGX model endpoint returns a valid empty model list
- **WHEN** the model provider builds its page
- **THEN** it emits the model-server entity with an empty `spec.models.available`
- **AND** it emits the model source Location

### Requirement: Agent entity emission

The agent provider SHALL emit configured OGX agents as `AiResource` entities
with type `agent`, named `ogx-agent-<agent.id>` after sanitization, in the
`default` namespace. Absent or empty agent configuration SHALL be a valid
empty enumeration that emits only the agent source Location.

Distinct configured IDs that sanitize to the same entity name SHALL all be
logged and omitted, without renaming and independent of input order, while
valid peers are emitted.

#### Scenario: Emit configured agents

- **GIVEN** one or more OGX agents with distinct sanitized names are configured
- **WHEN** the agent provider builds its page
- **THEN** it emits one agent entity for each configured agent with `locationKey` `ogx-agent-entity-provider`
- **AND** each entity maps the configured lifecycle, owner, instructions, handoffs,
  handoff description, RAG setting, model, and tools
- **AND** each entity has category `agent` and source `location:default/ai-source-ogx-agents`

#### Scenario: Valid empty agent configuration

- **GIVEN** the configuration has no agents or an empty agents array
- **WHEN** the agent provider builds its page
- **THEN** the page contains only the agent source Location

#### Scenario: Omit colliding agent names

- **GIVEN** two configured agent IDs sanitize to the same entity name
- **AND** a third agent has a distinct sanitized name
- **WHEN** the agent provider builds its page
- **THEN** it logs both colliding IDs and emits neither colliding agent
- **AND** it emits the third agent and the agent source Location
- **AND** the result is the same for any input order

### Requirement: OGX version metadata

Both providers SHALL build `rhdh.io/ai-asset-version`,
`rhdh.io/ai-asset-version-scheme` and the conditional
`rhdh.io/ai-asset-version-original` together with the SDK's
`buildVersionAnnotations`. The input SHALL be the raw configured
`ai-catalog.entityProviders.ogx.serverVersion` (model) or `agent.version`
(agent), or `undefined` when absent or blank. No synthetic fallback token
SHALL be supplied. OGX declares no date format, so date-shaped values are
classified `opaque`.

#### Scenario: Declared serverVersion

- **GIVEN** `serverVersion` is `v0.2.1`
- **WHEN** the model provider builds its entity
- **THEN** the version is `0.2.1`, the scheme is `semver` and the original is `v0.2.1`

#### Scenario: Absent serverVersion

- **GIVEN** `serverVersion` is absent
- **WHEN** the model provider builds its entity
- **THEN** the version is `0.0.0-unknown`, the scheme is `unknown` and no original is present

### Requirement: OGX passive source Locations

Each provider SHALL emit one passive `kind: Location` in its page:
`location:default/ai-source-ogx-models` for the model collection and
`location:default/ai-source-ogx-agents` for the configured agents. Each
Location SHALL have `spec: {}` and an `rhdh.io/ai-source-ref` annotation
equal to its own canonical reference and to the source annotation of that
provider's assets. Location descriptions SHALL NOT contain URLs, credentials
or serialized configuration.

The OGX catalog module SHALL register the shared SDK
`AIAssetSourceRelationsProcessor` once. Catalog processing SHALL emit
`sourcedFrom` from each agent/model-server asset to the Location named in its
source annotation, and `sourceOf` from that Location back to the asset. Both
relations SHALL originate in the asset's processing result so Backstage replaces
stale edges on source changes and removes them on asset deletion. They SHALL NOT
change mutation ownership, reader targets, or provider scheduling. The AI Catalog
source-relations card provides links in both directions on entity pages.

Before submission, assets SHALL be validated with `validateAIAssetMetadata`
(warnings sent to the provider logger) and Locations with
`validateSourceLocation`. A rejected record SHALL be logged and omitted
while its valid peers are submitted.

#### Scenario: Emit matching passive Locations

- **WHEN** either provider builds its page
- **THEN** the page includes its Location with `spec: {}`
- **AND** the Location's `rhdh.io/ai-source-ref` equals the source annotation of the page's assets
- **AND** catalog processing exposes `sourcedFrom` to the Location and `sourceOf` to each asset
- **AND** the AI Catalog source-relations card links to the related catalog entities

#### Scenario: Isolate a rejected record

- **GIVEN** a page contains one asset that fails metadata validation
- **WHEN** the page is validated
- **THEN** the rejected asset is logged and omitted
- **AND** the valid peers and the Location are submitted

Whole-provider deconfiguration is distinct from a completed empty page.
Unloading the OGX module leaves neither provider registered. Backstage's
default orphan-provider cleanup removes their assets and Locations on catalog
startup; `catalog.orphanProviderStrategy: keep` instead retains those roots.
Removing the `agents` array while the module remains installed is valid empty
agent enumeration and SHALL retain the agent Location. Removing the OGX
configuration section alone SHALL NOT be described as disabling the module:
configuration defaults still apply.

#### Scenario: Unload the OGX module with default orphan-provider cleanup

- **GIVEN** both native OGX providers have published their assets and source Locations
- **AND** `catalog.orphanProviderStrategy` uses its default delete behavior
- **WHEN** the catalog restarts without the OGX module
- **THEN** Backstage removes the OGX model-server, agents and both source Locations
- **AND** neither OGX ingestion task is registered

### Requirement: OGX identity and mutation ownership

Providers SHALL preserve the default namespace, existing entity names,
provider names and their respective `locationKey` values. Provider connection
identity scopes the owned set; `locationKey` resolves conflicts, while managed-by
and AI source annotations describe provenance. A deliberate change to ownership
identity requires an explicit migration plan, not an assumption that the new
provider inherits the old ownership or ingestion state.

Catalog upsert/removal semantics SHALL tolerate replay of the same accepted
owned mutation without duplicate entities or pruning unrelated surviving
entities. This is not an exactly-once, source-ordering or crash-window guarantee;
OGX adds no replay engine. Invalid individual records remain subject to normal
completed-scan omission, without last-good retention.

#### Scenario: Replay owned OGX mutations at the catalog connection

- **GIVEN** the native providers have emitted model, agent and Location entities
- **WHEN** an accepted model page is upserted twice and an owned agent removal is applied twice
- **THEN** the model payload is updated without duplicating its entity
- **AND** the removed agent remains absent
- **AND** surviving entities retain their UIDs and source Locations

#### Scenario: Renamed ownership identity cannot take over retained roots

- **GIVEN** original OGX roots remain under `catalog.orphanProviderStrategy: keep`
- **WHEN** a native provider with a different provider name and `locationKey` attempts the same entity references
- **THEN** the original roots retain their payload, UIDs and provider ownership
- **AND** the conflicting upserts do not become owned by the renamed provider

### Requirement: Failed-read and malformed-record safety

A failed `/v1/models` read SHALL throw from `around()` before any page is
produced, so the incremental module records the failure and applies its own
backoff without a completed page. Failed reads include network errors,
non-2xx responses such as 429 or 5xx, and bodies that are neither a `data`
array nor a direct array. The provider SHALL NOT retry. Diagnostics SHALL NOT
include the API key or the response payload. Individual model entries that
are not objects with a nonempty string `id` SHALL be logged by index and
skipped, while valid peers are emitted.

No last-good store, empty-source veto, provider retry, leader election or
replica transfer is implemented.

#### Scenario: Failed model read completes no page

- **GIVEN** the `/v1/models` request fails with a network error, HTTP 429 or HTTP 5xx, or returns an unexpected body
- **WHEN** the model provider's `around()` executes
- **THEN** it throws without invoking the burst callback
- **AND** exactly one request was issued

#### Scenario: Skip malformed model entries

- **GIVEN** the model list contains malformed entries alongside valid ones
- **WHEN** the model provider builds its page
- **THEN** the malformed entries are logged by index and skipped
- **AND** the valid model IDs are included in `spec.models.available`
