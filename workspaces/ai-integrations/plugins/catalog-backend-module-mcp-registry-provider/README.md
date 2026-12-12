# MCP Registry Provider

Imports MCP registry records as existing `API` entities with `spec.type: mcp-server`.
The provider now uses Backstage native incremental ingestion exclusively.

## Installation and host prerequisites

Install this package, `@backstage/plugin-catalog-backend-module-ai-model`,
`@backstage/plugin-catalog-backend-module-incremental-ingestion` and the published
`@red-hat-developer-hub/backstage-plugin-ai-catalog-entity-provider-sdk` 3.1 or later.
The ai-model module accepts MCP APIs that have `spec.remotes` without `spec.definition`.

```ts
backend.add(import('@backstage/plugin-catalog-backend-module-ai-model'));
// Install the native engine once per catalog host.
backend.add(
  import('@backstage/plugin-catalog-backend-module-incremental-ingestion'),
);
backend.add(
  import(
    '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-mcp-registry-provider'
  ),
);
```

Register the shared SDK `AIAssetSourceRelationsProcessor` exactly once in the
catalog host. Provider modules do not each register a copy. An OGX-enabled host
already gets that registration from OGX; an ai-integrations-only host supplies
it at host level. Both `sourcedFrom` and inverse `sourceOf` must be enabled in
an existing catalog graph's allowed relations and relation pairs, or use the
shared AI Catalog source-relations card where installed. Annotations alone do
not create visible catalog connections.

The package-specific development backend loads the native engine; use the
workspace development backend for the shared source processor and navigation.

## Configuration

Only the reserved `catalog.providers.mcpRegistry.mcpRegistry` instance is supported.
Other instance IDs are ignored with a warning; this release does not add multiple registries.
All registry/ingestion options are backend-only.

```yaml
catalog:
  providers:
    mcpRegistry:
      mcpRegistry:
        # MCP source: required registry base endpoint.
        baseUrl: https://registry.example.com
        # MCP source: API endpoint version, default v1.
        apiVersion: v1
        # MCP mapping: default identity prefix mcp.registry.
        baseName: mcp.registry
        # MCP mapping: default owner unknown.
        defaultOwner: unknown
        # MCP mapping: default lifecycle production.
        defaultLifecycle: production
        # MCP source: optional request ?limit=; absent uses the registry default.
        # pageSize: 50
        # MCP source: default false; exclude package-only/placeholder records when true.
        remotesOnly: false
        # MCP source: default false; request ?version=latest when true.
        latestVersion: false
        # MCP source: optional hostname restriction; omitted permits all hosts with a warning.
        hostAllowList: [registry.example.com]
        ingestion:
          # Backstage ingestion: adapter default 5 seconds; upstream minimum 5 seconds.
          burstInterval: { seconds: 5 }
          # Backstage ingestion: adapter default 2 minutes; scheduler timeout adds 1 minute.
          burstLength: { minutes: 2 }
          # Backstage ingestion: adapter default 30 minutes after a completed scan.
          restLength: { minutes: 30 }
          # Backstage ingestion: upstream default when omitted.
          backoff:
            [{ minutes: 1 }, { minutes: 5 }, { minutes: 30 }, { hours: 3 }]
          # Backstage ingestion: default false; counts all entities including passive Locations.
          rejectEmptySourceCollections: false
          # Backstage ingestion: unset/0 disables; removed/enumerated percentage can exceed 100.
          rejectRemovalsAbovePercentage: 0
```

The six native fields are read at startup and forwarded to native registration.
Optional omitted fields preserve upstream defaults. Durations must be finite and
nonnegative, burstLength positive, backoff nonempty, rejection boolean a boolean
and removal threshold finite/nonnegative. Invalid settings fail startup before
provider registration. These are independent of page size, source filtering and
SDK metadata; there is no SDK-specific global timing or retry configuration.

### Migration from the classic provider

This is a breaking native-only adoption. Install the native module before
upgrading; a missing mandatory extension point fails backend dependency resolution.
Establish a successful final old-release reconciliation, stop all old replicas
and in-flight writes, then start native ingestion with the same provider name
and conflict key, `mcp-registry-provider`. Separate scheduler IDs do not establish
mutual exclusion. Do not run old and native owners simultaneously, and do not
assume pre-adoption binaries can resume native state after downgrade.

- `maxEntries` and the exact legacy `pageLimit` key are retired and ignored with
  migration warnings. There is no whole-scan cap, end-window or all-page buffer.
  Use native `burstLength`/`burstInterval` for time-based pacing; they do not promise
  an exact pages-per-burst count. `pageSize` remains the registry request size.
- Explicit `ingestion.restLength` wins. Otherwise a duration-based legacy
  `schedule.frequency` becomes restLength; absent frequency uses 30 minutes.
  Legacy `schedule` warns. Its timeout/initialDelay/scope are superseded, not a
  second scheduler. Cron/manual frequency requires explicit native restLength.
  Rest starts after scan completion, so native bursts/backoff also affect cadence.
- The old `lastGoodIndex` mapping-failure/outside-window fallback is removed.
  Failed collections do not complete or sweep. Successfully fetched malformed
  records are logged/skipped; complete omission can remove their old entities.
- Published-plugin installation and dev-cluster rollout use the existing release
  and maintenance pipeline outside RHIDP-19958. Problems found there become bugs
  or new Jiras; no separate deployment qualification coding PR is required.

## Native pages, cursors and recovery

Each `next` reads exactly one registry page. Backstage submits its entities,
records its opaque cursor and schedules subsequent bursts. Only natural source
exhaustion completes the scan and authorizes native mark-and-sweep. Sources
larger than the former 5,000-record cap are enumerated across normal bursts.
HTTP 429/5xx, transport/JSON errors, malformed envelopes and invalid/repeated
cursors fail incomplete; there is no provider retry loop or false empty result.
Earlier healthy pages may already have been applied when a later page fails.

The serialized cursor carries registry continuation, visited cursor values and
an opaque source/traversal configuration fingerprint. Endpoint/API version,
page size, filters/allowlist and mapping inputs must match on resume. Native
pacing and retired limit changes do not invalidate it; equivalent URL credential
rotation does not change source scope. Invalid/incompatible cursors require a
fresh scan rather than silently continuing against another source.

For an incompatible/expired cursor or missed page, use the native module's
supported authenticated `POST /api/catalog/incremental/providers/mcp-registry-provider/start`
endpoint to request a fresh cycle, then let the normal scheduler run. It cancels
an active ingestion or completes a resting record; the next cycle starts at the
source beginning. Do not edit private native tables or invent another checkpoint
store. Upstream marks are persisted before catalog mutation: a stored cursor is
not proof of page delivery. A subsequent complete fresh enumeration re-emits source-present upserts missed
by earlier delivery; there is no exactly-once guarantee or provider replay queue.

### Upstream cancellation and removal limitation

Normal failed-read recovery should resume the current ingestion on Backstage's
next scheduled attempt; it retains the existing sweep baseline. Use `start` when
a genuinely fresh traversal is needed, for example an incompatible source cursor.
The resolved upstream 0.9.1 engine computes removals against one prior closed
ingestion. Canceling a failed scan that has no marks can leave older catalog
roots outside that baseline: a fresh empty scan is **not guaranteed to remove**
those older roots. Fresh enumeration repairs upserts for records still present
at the source, but it cannot discover an unmarked root that is now absent.
This is an upstream recovery boundary, also relevant to pre-native roots; no
private-table editing, provider-owned replay engine or deletion guarantee is
introduced. Investigate unexpected retained roots through normal catalog
operations and track defects separately rather than silently fabricating a
successful cleanup. No pre-adoption binary downgrade is qualified.

## Mapping, metadata and source Locations

The existing mapping library still controls kinds, names (including raw source
version), owner/lifecycle defaults, remote placeholders and projected raw MCP
annotations. `remotesOnly` filtering and redirect/response hostname checks remain.
Each successfully mapped current record has
`redhat.com/rhdh-mcp-registry-sync-status: ok`; no fabricated cached entity is
emitted as `degraded`. Mapping failures are isolated and diagnosed without raw
source payloads, response bodies, credentials or cursor values.

The provider applies SDK annotations last: category `mcp-server`, canonical
`rhdh.io/ai-asset-source`, and `buildVersionAnnotations(serverDoc.version)` with
matching metadata validation. It does not pre-normalize raw versions or guess
dates. For example `v2.1.3` remains raw in MCP annotations/identity but displays
`2.1.3` with scheme `semver` and original `v2.1.3`. Missing version is not fabricated
from another field. Source identity and displayed normalized version are distinct.

One passive `Location` is emitted on every page, including genuine empty final
pages. Its name is `ai-source-` plus the first 40 lowercase SHA-256 hex characters
of UTF-8 `JSON.stringify(["mcp-registry", "mcpRegistry"])`. Its namespace is default,
`spec: {}` has no discovery target, and `rhdh.io/ai-source-ref` equals its full
entity reference and the assets' source annotation. Locations are validated
separately, have no AI asset trio and remain independent provider-owned roots.
The shared host processor persists bidirectional source relations without
changing mutation ownership or adding cascading deletion semantics. Removing the
provider configuration removes its source under the host's normal orphan-provider
policy; a provider rename does not transfer ownership.

## Non-Remote MCP Servers

MCP servers without a remote deployment (package(s) only or [custom installation](https://github.com/modelcontextprotocol/registry/blob/main/docs/reference/server-json/generic-server-json.md#server-with-custom-installation-path)) can be queried via: `GET /api/catalog/entities?filter=kind=API,spec.type=mcp-server,spec.remotes.type=undefined`

These MCP server entries have a single remote _placeholder_ field which should **not** be parsed by a client always expecting a remote MCP Server. To avoid ingesting them at all, set `remotesOnly: true` on the provider. To keep them in the catalog but filter them out at query time, use `POST /api/catalog/entities/by-query` with the following JSON body:

```json
{
  "query": {
    "$all": [
      { "kind": "API" },
      { "spec.type": "mcp-server" },
      { "$not": { "spec.remotes.type": "undefined" } }
    ]
  }
}
```

## MCP Registry

### Official Live Deployments

To ingest MCP servers from the official MCP Registry into the catalog, see
[Using Official MCP Registries](../../docs/using-official-mcp-registries.md).

### Deploy Locally

To run a local MCP Registry for provider development, see
[Deploy MCP Registry Locally](../../docs/deploy-mcp-registry-locally.md).
