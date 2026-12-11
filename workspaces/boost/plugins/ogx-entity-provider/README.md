# OGX entity provider

`@red-hat-developer-hub/backstage-plugin-ogx-entity-provider` is an
independently deployable catalog backend module. It publishes the configured
OGX model server and OGX agents as Backstage catalog entities:

| Provider name               | Entities                                                                                                                              | Source                                                           |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `ogx-model-entity-provider` | One `AiModelServerAPI` named `ogx-model-server` (`spec.type: ai-model-server`) and the passive Location `ai-source-ogx-models`        | One nonpaged `GET <baseUrl>/v1/models`                           |
| `ogx-agent-entity-provider` | One `AiResource` per configured agent, named `ogx-agent-<sanitized id>` (`spec.type: agent`), and the Location `ai-source-ogx-agents` | Startup configuration at `ai-catalog.entityProviders.ogx.agents` |

All entities use the `default` namespace, and each provider's name is also
its `locationKey`.

## Installation

The default export registers both providers through Backstage
[native incremental ingestion](https://backstage.io/docs/features/software-catalog/external-integrations/incremental-entity-providers/).
Install the upstream incremental-ingestion module **exactly once** in the same
backend:

```ts
backend.add(
  import('@backstage/plugin-catalog-backend-module-incremental-ingestion'),
);
backend.add(
  import('@red-hat-developer-hub/backstage-plugin-ogx-entity-provider'),
);
```

The package depends on
`@backstage/plugin-catalog-backend-module-incremental-ingestion` `^0.9.1`.
Without the incremental module, the backend fails at startup because the
`catalog.incrementalIngestionProvider.providers` extension point is missing.

The incremental module (not this package) owns:

- scheduling, with one task per provider whose ID is the provider name;
- its packaged database migrations, which complete before the first
  scheduled invocation;
- burst pacing, failure backoff, pagination marks, page mutations and the
  completed-scan sweep;
- the provider status/admin routes under `/api/catalog/incremental`.

The module needs the catalog plugin's database, scheduler, events, metrics,
permissions, HTTP auth/router, configuration and logger services. This
package registers no scheduler task, retry loop, leader election or state
store of its own.

The Boost development backend (`packages/backend`) installs both modules.
In an RHDH dynamic-plugin deployment, the host must also provide the
incremental module once, for example through a dynamic-plugin export of the
upstream module. That export and its RHDH host qualification are not
verified by this package. **Do not install this major version into an RHDH
dynamic-plugin host until that export and host integration have been qualified
under task 3.4.** Installing the OGX plugin alone is insufficient.

## Configuration

```yaml
ai-catalog:
  entityProviders:
    ogx:
      baseUrl: http://localhost:8321
      apiKey: ${OGX_API_KEY} # optional
      serverVersion: 0.2.1 # optional, raw model-server version
      caData: ${OGX_CA_DATA} # optional PEM bundle
      skipTLSVerify: false # optional, development only
      modelRefreshIntervalSeconds: 60 # native rest length (default 60)
      agentRefreshIntervalSeconds: 300 # native rest length (default 300)
      agents:
        - id: router
          name: Router
          version: v1.0.0
          model: meta-llama/Llama-3.1-8B-Instruct
```

The native registration options are:

| Provider | `burstInterval` | `burstLength` | `restLength`                                  |
| -------- | --------------- | ------------- | --------------------------------------------- |
| Model    | 5 seconds       | 2 minutes     | `modelRefreshIntervalSeconds` (default 60 s)  |
| Agent    | 5 seconds       | 4 minutes     | `agentRefreshIntervalSeconds` (default 300 s) |

The module adds a one-minute margin to each burst length for its scheduler
timeout, which matches the former 3- and 5-minute task timeouts. No custom
backoff, `rejectEmptySourceCollections` or removal threshold is set, so the
module's defaults apply.

These refresh settings are rest periods after completed ingestion, not a
wall-clock polling frequency. Ingestion duration and platform backoff also
contribute to the effective cadence.

## Metadata, versions and source Locations

Every asset carries:

- `rhdh.io/ai-asset-category`: `model-server` or `agent`.
- `rhdh.io/ai-asset-source`: the canonical reference of its passive source
  Location, `location:default/ai-source-ogx-models` or
  `location:default/ai-source-ogx-agents`. Before this change the value was
  the bare label `ogx`.
- `rhdh.io/ai-asset-version`, `rhdh.io/ai-asset-version-scheme` and, when
  the cleaned token differs from the normalized one,
  `rhdh.io/ai-asset-version-original`. These are built together by the SDK's
  `buildVersionAnnotations` from the raw `serverVersion` (model) or
  `agent.version` (agent), or from `undefined` when absent or blank. Absence
  yields `0.0.0-unknown` with scheme `unknown` and no original. OGX declares
  no date format, so date-shaped values are classified `opaque`; no calendar
  format is guessed.

Each provider also emits one passive `kind: Location` with `spec: {}` (no
reader targets). Its `rhdh.io/ai-source-ref` is its own canonical
reference, equal to the source annotation of that provider's assets. The
Location descriptions are fixed texts with no URLs, credentials or
serialized configuration. The existing `backstage.io/managed-by-location`
and `backstage.io/managed-by-origin-location` values
(`<provider>:<entity name>`) are unchanged and remain separate from the
source reference.

Before submission, each page is validated: assets with
`validateAIAssetMetadata` (same empty source options as the builder, with
warnings sent to the provider logger) and Locations with
`validateSourceLocation`. A rejected record is logged with entity context
only and omitted, while its valid peers are submitted.

## Safety

- **Single page.** `around()` builds the provider's complete page, and
  `next()` returns it with `done: true` and no cursor. The model adapter
  covers deployments whose `/v1/models` returns one complete list. Paginated
  or truncated deployments are not supported.
- **Failed model reads.** Network errors, non-2xx responses (including 429
  and 5xx) and bodies that are neither a `data` array nor a direct array throw
  from `around()` before any page exists. The module records the failure and
  applies its backoff. No completed page, Location-only page or removal is
  produced, and the provider does not retry. Diagnostics name the endpoint
  and status only, never the API key or the response payload.
- **Valid empty models.** A valid empty list still yields the aggregate
  entity with an empty `spec.models.available`, plus its Location.
- **Malformed model entries.** Entries that are not objects with a nonempty
  string `id` are logged by index and skipped, and valid peers are emitted.
- **Valid empty agents.** Absent or empty `agents` configuration completes
  with only the agent Location. Prior agents are removed by the module's
  normal sweep, and the Location remains.
- **Agent name collisions.** `ogx-agent-<id>` is sanitized and truncated to
  63 characters, so distinct IDs (or duplicates) can produce the same name.
  All colliding agents are logged with their IDs and omitted; none is
  renamed or chosen by input order. Give each agent an ID with a distinct
  sanitized name. If an agent was previously emitted under a colliding name,
  a completed scan removes it by normal sweep.
- **Deconfiguration.** Empty agent configuration removes the agents through
  normal scan sweep and retains their Location. Unloading the OGX module removes
  both providers' assets and Locations through Backstage's default orphan-provider
  cleanup at startup; `catalog.orphanProviderStrategy: keep` retains them instead.
  Removing only the OGX configuration section does not disable the module:
  the model endpoint and refresh defaults still apply.
- No last-good store, empty-source veto, provider retry, leader election or
  replica transfer is implemented.

## Cutover and native restart

1. Keep the OGX configuration fixed and obtain a successful final legacy
   full reconciliation. Check that every expected asset is emitted, and
   resolve agent-name collisions or rejected records first. A failed model
   read aborts the cutover.
2. Before upgrading, resolve all agent IDs that sanitize to the same catalog
   name: the new implementation omits every colliding record rather than choosing
   a winner. Update policies and saved `provider=ogx` filters to the applicable
   model/agent Location reference; to select both, use both full values.
3. Stop every old backend replica and wait for in-flight writes to finish.
   Never overlap old-release and native OGX writers. Their task IDs
   differ (`<provider>:refresh` versus `<provider>`), so global scheduling
   does not exclude overlap.
4. Start the host with the incremental module and this package's default
   export. The first complete scan marks every current asset and both
   Locations under the same provider names. Do not seed native tables.

Normal restarts of native replicas use Backstage's checkpoint recovery and
scheduling; no provider reset or state transfer is needed.

Only native incremental providers are shipped. There is no classic-provider
fallback, alternate entry point or runtime mode switch. A downgrade to a
pre-adoption binary is not a qualified transition: catalog metadata and native
state have changed. Reverting package versions must not be presented as automatic
recovery. Failed reads and normal restarts use Backstage's native recovery path.
