> **RHIDP-19958 native-adoption reconciliation:** This document records the
> original scheduled-provider baseline. Its classic scheduling/direct full
> mutation, traversal-cap and last-good-cache clauses have proposed native
> replacements pending task 7.4 owner acceptance in PR #5918, recorded in the
> [native MCP provider contract](../../../../specs/mcp-registry-provider/spec.md) and the package migration guide.
> Existing mapping/identity ownership is unchanged. Historical task checkmarks
> are not reopened or used as the native implementation checklist; that work
> belongs to `ai-catalog-provider-adoption` tasks 5.1–5.9 and 7.1–7.4.

## MCP Registry Provider

This capability defines a Backstage catalog **entity provider** that ingests MCP servers from one configured [MCP Registry](https://github.com/modelcontextprotocol/registry) into the RHDH catalog as `mcp-server` `API` entities. Multiple registries are out of scope for this implementation.

On a configured schedule, the provider lists the registry's servers (`GET <baseUrl>/<apiVersion>/servers`), traverses all pages via cursor pagination, transforms each `server.json` document into an `mcp-server` `API` entity using the [`mcp-registry-server-mapping`](../../../mcp-registry-server-mapping/specs/mcp-registry-server-mapping/spec.md) contract (supplying the configured `defaultOwner` as the caller-override owner and, when present, `baseName` as the caller-override identity prefix), retains last-good entities when mapping fails (D6), stamps each emitted entity with `redhat.com/rhdh-mcp-registry-sync-status` (`ok` or `degraded`), and commits a full mutation of every entity produced or last-good-retained for that sync so that servers removed from the registry are pruned.

This spec covers configuration, scheduling, registry API interaction (pagination and API-version slug construction), delegation to the mapping transform, catalog mutation semantics, and error handling. It does **not** redefine the `server.json` → entity transform, which is owned by `mcp-registry-server-mapping`.

---

## ADDED Requirements

### Requirement: Configure a single MCP registry provider

The provider SHALL read its configuration from `catalog.providers.mcpRegistry` as a **single object** (not a keyed map of instances). The provider SHALL read `baseUrl` (**required**), `baseName` (optional), `apiVersion` (optional, defaulting to the constant `v1`), `schedule` (optional, a standard `SchedulerServiceTaskScheduleDefinition`), `pageLimit` (optional, the max number of pages fetched per sync, defaulting to the constant `10`), `pageSize` (optional, the registry page size sent as the `limit` query parameter; when omitted the provider SHALL leave `?limit=` unset), and `defaultOwner` (optional, a Backstage entity reference). When `baseName` is present, the provider SHALL pass it to `mcp-registry-server-mapping` as the caller-override identity prefix; when it is omitted, the provider SHALL NOT pass a prefix override, so the mapping's default prefix (`mcp.registry`) applies. The provider SHALL register at most one `EntityProvider` whose `getProviderName()` is the constant `mcp-registry-provider`, which SHALL also be the mutation `locationKey` used for full-mutation pruning. When `catalog.providers.mcpRegistry` is absent, the provider SHALL register nothing and SHALL NOT error (the module is inert unless configured). Multiple registries are out of scope: a keyed map of instance objects SHALL fail startup with an actionable error.

#### Scenario: Single registry configured

- **WHEN** `catalog.providers.mcpRegistry` is configured with a `baseUrl` and a `schedule`
- **THEN** exactly one provider is registered using the configured `baseUrl` and `schedule`, `apiVersion` defaulting to `v1`, no prefix override beyond the mapping's default, and no owner override beyond the mapping's own default

#### Scenario: baseUrl only uses default schedule

- **WHEN** `catalog.providers.mcpRegistry` is configured with `baseUrl` only (no `schedule`)
- **THEN** exactly one provider is registered, `apiVersion` defaulting to `v1`, and the default schedule (`frequency: { minutes: 30 }`, `timeout: { minutes: 3 }`, no `initialDelay`) applies per the sync schedule requirement

#### Scenario: baseName is accepted alongside baseUrl

- **WHEN** `catalog.providers.mcpRegistry` is configured with `baseUrl` and `baseName: com.example.registry`
- **THEN** the provider is registered, and on sync it passes `com.example.registry` as the mapping's prefix override

#### Scenario: Keyed multi-registry config is rejected

- **WHEN** `catalog.providers.mcpRegistry` is a keyed map of instance objects (e.g. keys `internal` and `public`, each with its own `baseUrl`)
- **THEN** provider startup fails with an actionable error that multiple registries are out of scope

#### Scenario: Missing required baseUrl fails fast

- **WHEN** `catalog.providers.mcpRegistry` is present but omits `baseUrl`
- **THEN** provider startup fails with an actionable error that names the missing `baseUrl` key

#### Scenario: No configuration present

- **WHEN** `catalog.providers.mcpRegistry` is not present in app-config
- **THEN** the module registers no provider and startup succeeds without error

#### Scenario: Omitted pageLimit defaults to 10 pages per sync

- **WHEN** `catalog.providers.mcpRegistry` is configured with a `baseUrl` and no `pageLimit`
- **THEN** the provider's max pages per sync is `10`

#### Scenario: Configured pageLimit is the max pages per sync

- **WHEN** `catalog.providers.mcpRegistry` is configured with `pageLimit: 3`
- **THEN** the provider's max pages per sync is `3`

#### Scenario: Omitted pageSize leaves the registry page-size query unset

- **WHEN** `catalog.providers.mcpRegistry` is configured with a `baseUrl` and no `pageSize`
- **THEN** list requests omit the `limit` query parameter and the MCP Registry default page size applies

#### Scenario: Configured pageSize is sent as the limit query parameter

- **WHEN** `catalog.providers.mcpRegistry` is configured with `pageSize: 50`
- **THEN** each servers list request includes `limit=50`

### Requirement: Sync on the configured schedule

The provider SHALL run ingestion sync only via `SchedulerService.createScheduledTaskRunner` on the configured `schedule` — it SHALL NOT invoke `run()` synchronously from `connect()`. When `schedule` is omitted, the provider SHALL apply the default `SchedulerServiceTaskScheduleDefinition`: `frequency: { minutes: 30 }`, `timeout: { minutes: 3 }`, with `initialDelay` omitted. The first sync SHALL occur on the scheduler's first tick: after `initialDelay` when that field is set, otherwise after one `frequency` interval following registration.

#### Scenario: Scheduled sync runs at the configured frequency

- **WHEN** the provider is configured with a `schedule` of `frequency: { minutes: 30 }`
- **THEN** the provider runs a full ingestion sync approximately every 30 minutes via the scheduler

#### Scenario: Schedule omitted uses the default

- **WHEN** the provider is configured without a `schedule`
- **THEN** the provider applies the default schedule (`frequency: { minutes: 30 }`, `timeout: { minutes: 3 }`, no `initialDelay`) and syncs on that cadence without error

#### Scenario: First sync is scheduler-driven, not immediate on connect

- **WHEN** the provider registers and the effective schedule omits `initialDelay`
- **THEN** the provider does not run ingestion synchronously in `connect()`, and the first full ingestion sync runs on the scheduler's first tick after approximately one `frequency` interval

#### Scenario: initialDelay defers the first sync

- **WHEN** the provider is configured with `schedule.initialDelay: { seconds: 60 }` and `frequency: { minutes: 30 }`
- **THEN** the first full ingestion sync runs after about 60 seconds, and subsequent syncs run approximately every 30 minutes

### Requirement: List registry servers with cursor pagination

During a sync, the provider SHALL request the registry's servers from `<baseUrl>/<apiVersion>/servers` and SHALL traverse pages using the registry's cursor pagination: it SHALL read `metadata.nextCursor` from each response and, when that value is present and non-empty, issue the next request with that value as the `cursor` query parameter, repeating until `metadata.nextCursor` is absent, null, or empty. Cursors SHALL be treated as opaque strings (never constructed or modified). All `servers[]` entries across fetched pages SHALL be accumulated for the sync. When `pageSize` is set, the provider SHALL send it as the `limit` query parameter on every list request in the sync. When `pageSize` is omitted, the provider SHALL omit `?limit=` so the MCP Registry default page size applies. The provider SHALL NOT send `pageLimit` as the registry `?limit=` query parameter; `pageLimit` is a local max-pages bound only. The provider SHALL fail the run with no mutation when it would fetch more pages than `pageLimit` (default `10`) while `metadata.nextCursor` is still present and non-empty, or when a repeated cursor is detected.

#### Scenario: Multi-page traversal

- **WHEN** the registry returns a first page with `metadata.nextCursor` set and a second page with no `nextCursor`
- **THEN** the provider fetches both pages, passing the first page's `nextCursor` as the `cursor` parameter on the second request, and accumulates the servers from both pages

#### Scenario: Single-page result

- **WHEN** the registry returns a page whose `metadata.nextCursor` is absent, null, or empty
- **THEN** the provider stops after that single request and processes only the accumulated servers

#### Scenario: Opaque cursor is passed unchanged

- **WHEN** a response's `metadata.nextCursor` is an opaque token
- **THEN** the provider passes that token verbatim as the `cursor` query parameter without parsing or altering it

#### Scenario: Omitted pageSize does not send limit on list requests

- **WHEN** `pageSize` is omitted
- **THEN** each servers list request has no `limit` query parameter

#### Scenario: Configured pageSize is present on every page request

- **WHEN** the provider is configured with `pageSize: 50` and the registry returns a first page with `metadata.nextCursor` set
- **THEN** both the first request and the follow-up request include `limit=50`

#### Scenario: Default pageLimit trips when an 11th page is required

- **WHEN** `pageLimit` is omitted (default `10`) and the 10th page still has a non-empty `metadata.nextCursor`
- **THEN** the provider does not fetch an 11th page, logs the pagination-safeguard trip, and does not commit a mutation for this run

#### Scenario: Configured pageLimit trips before the cursor ends

- **WHEN** the provider is configured with `pageLimit: 2` and the 2nd page still has a non-empty `metadata.nextCursor`
- **THEN** the provider does not fetch a 3rd page, logs the pagination-safeguard trip, and does not commit a mutation for this run

#### Scenario: Repeated cursor trips the pagination safeguard

- **WHEN** a follow-up list request would reuse a `cursor` value already seen in the same sync run
- **THEN** the provider does not issue that request, logs the repeated-cursor safeguard trip, and does not commit a mutation for this run

### Requirement: Construct the servers endpoint from apiVersion

The provider SHALL construct the servers endpoint as `<baseUrl>/<apiVersion>/servers`, where `apiVersion` is the configured value or the `v1` default. The provider SHALL join `baseUrl` and the version segment without duplicating or dropping path separators, regardless of whether `baseUrl` has a trailing slash.

#### Scenario: Default apiVersion

- **WHEN** the provider is configured with `baseUrl: https://registry.example.com` and no `apiVersion`
- **THEN** the provider requests `https://registry.example.com/v1/servers`

#### Scenario: Overridden apiVersion

- **WHEN** the provider is configured with `baseUrl: https://registry.example.com/` (trailing slash) and `apiVersion: v0`
- **THEN** the provider requests `https://registry.example.com/v0/servers` with exactly one separator between segments

### Requirement: Map each registry server to an mcp-server API entity

For every accumulated server entry, the provider SHALL extract the `server.json` document from the list entry's `.server` object and apply the `mcp-registry-server-mapping` transform, supplying the configured `defaultOwner` as the caller-override owner default and, when `baseName` is present, supplying `baseName` as the caller-override identity prefix. When mapping succeeds, the result is included in the full mutation; when mapping fails, resilient error handling (last-good retention or omission) applies instead of emitting a new mapped entity. The provider SHALL NOT reimplement or alter the field mapping, annotation projection, or identity rules defined by `mcp-registry-server-mapping`. Each produced entity SHALL be emitted with mutation `locationKey` `mcp-registry-provider` **and** SHALL carry `backstage.io/managed-by-location` whose value is `url:` concatenated with the normalized configured `baseUrl` (trailing `/` removed), so the catalog attributes the entity to this provider's registry source.

#### Scenario: Server mapped with configured default owner

- **WHEN** a sync retrieves a `server.json` and the provider is configured with `defaultOwner: group:default/mcp-admins`
- **THEN** the produced `mcp-server` `API` entity has `spec.owner: group:default/mcp-admins` (the caller override), with all other fields set by the `mcp-registry-server-mapping` transform

#### Scenario: Default owner omitted falls back to the mapping default

- **WHEN** a sync retrieves a `server.json` and the provider is configured with no `defaultOwner`
- **THEN** the produced entity's `spec.owner` is the `mcp-registry-server-mapping` default (`unknown`)

#### Scenario: baseName overrides the mapping identity prefix

- **WHEN** a sync retrieves a `server.json` with `name: io.github.user/weather` and `version: 1.0.2`, and the provider is configured with `baseName: com.example.registry`
- **THEN** the mapping is invoked with prefix override `com.example.registry` and the produced entity's `metadata.name` is the sanitized stem `com.example.registry__io.github.user-weather__1.0.2` plus a stable hash suffix (sanitization changed the identity)

#### Scenario: baseName omitted uses the mapping default prefix

- **WHEN** a sync retrieves a `server.json` with `name: io.github.user/weather` and `version: 1.0.2`, and the provider is configured with no `baseName`
- **THEN** the mapping is invoked with no prefix override and the produced entity's `metadata.name` uses the mapping default prefix stem (`mcp.registry__io.github.user-weather__1.0.2`) plus a stable hash suffix (sanitization changed the identity)

#### Scenario: Provider attribution annotations present

- **WHEN** the provider is configured with `baseUrl: https://registry.example.com/` and produces an entity
- **THEN** the entity's mutation `locationKey` is `mcp-registry-provider`, `metadata.annotations['backstage.io/managed-by-location']` is `url:https://registry.example.com`, and `metadata.annotations['redhat.com/rhdh-mcp-registry-sync-status']` is `ok` when mapping succeeded for that entry in the current sync

### Requirement: Emit per-entity MCP registry sync status

For every entity included in a successful sync's full mutation, the provider SHALL set `metadata.annotations['redhat.com/rhdh-mcp-registry-sync-status']` to exactly `ok` or `degraded`. The value SHALL be `ok` when the mapping transform succeeds for that accumulated registry entry in the current sync. The value SHALL be `degraded` when mapping fails for that entry but a last-good entity is retained per resilient error handling (mapping-owned fields unchanged; only provider-owned annotations including this one may differ from the prior commit). The provider SHALL NOT emit other values. When a sync run fails before commit (registry transport/protocol error), the provider SHALL NOT update this annotation on any entity.

#### Scenario: Successful mapping marks sync status ok

- **WHEN** an accumulated server entry maps successfully in the current sync
- **THEN** the emitted entity has `metadata.annotations['redhat.com/rhdh-mcp-registry-sync-status']: ok`

#### Scenario: Mapping failure with last-good retention marks sync status degraded

- **WHEN** an accumulated server entry fails mapping in the current sync but a last-good entity is retained for that `name` and `version`
- **THEN** the emitted entity retains the last-good mapping-owned fields and has `metadata.annotations['redhat.com/rhdh-mcp-registry-sync-status']: degraded`

### Requirement: Commit ingested entities as a full mutation

At the end of each successful sync, the provider SHALL commit to the catalog as a single **full** mutation (not incremental) the complete set of entities for that sync: one entity per accumulated registry server entry **only when** mapping succeeds for that entry or last-good retention applies (see error handling); otherwise that entry contributes no entity. When mapping succeeds, include the newly mapped entity; when mapping fails but last-good retention applies, include the **last-good** entity from a prior successful sync. Accumulated entries that fail mapping with no last-good entity contribute **no** entity to the mutation. Servers no longer present in the accumulated set are omitted from the mutation and pruned. The provider SHALL NOT emit a mutation for a sync run that failed to complete (registry transport/protocol errors), leaving the prior catalog state intact.

#### Scenario: Removed server is pruned

- **WHEN** a server present in a prior sync is absent from the current sync's accumulated servers
- **THEN** the current sync's full mutation omits that server's entity, and the catalog removes it

#### Scenario: Updated server reflects latest state

- **WHEN** a server's `server.json` changes between syncs (e.g. a new description)
- **THEN** the produced entity in the current full mutation reflects the latest `server.json`

### Requirement: Resilient, agent-native error handling

At the start of each sync run, before mapping accumulated servers, the provider SHALL load all provider-managed catalog entities (mutation `locationKey` `mcp-registry-provider`) into a last-good index keyed by `metadata.annotations['modelcontextprotocol.io/name']` and `metadata.annotations['modelcontextprotocol.io/version']`.

A single accumulated server entry that cannot be mapped (e.g. it omits a `server.json`-required field and the mapping rejects it) SHALL be logged with an actionable message identifying the entry and SHALL NOT abort the sync. When that entry's `server.json` includes both `name` and `version`, the provider SHALL look up a last-good entity in that index keyed by that `name` and `version` and SHALL include it unchanged in the full mutation when found. When `name` or `version` is absent, or no last-good entity exists, the entry contributes no entity to the mutation. A registry transport or protocol error (unreachable host, non-2xx HTTP status, unparseable response body, or pagination-safeguard trip) SHALL fail the current sync run: the provider SHALL NOT commit a mutation, SHALL log the error, and SHALL retry on the next scheduled tick, leaving the prior catalog state intact.

#### Scenario: One malformed server does not abort the sync

- **WHEN** one accumulated server entry fails mapping while the others succeed
- **THEN** the provider logs the failing entry, commits a full mutation containing the successfully mapped entities, and retains any last-good entity for the failed entry per the rules above

#### Scenario: Mapping failure retains last-good entity for a still-listed server

- **WHEN** an accumulated server entry was successfully mapped on a prior sync, the registry still lists that server, and a later sync's `server.json` fails mapping (e.g. required field removed) while `name` and `version` are still present
- **THEN** the provider logs the mapping failure, includes the prior last-good mapping-owned fields in the full mutation, sets `redhat.com/rhdh-mcp-registry-sync-status` to `degraded`, and the catalog entry is not pruned

#### Scenario: First-time mapping failure omits the entity

- **WHEN** an accumulated server entry fails mapping and no prior last-good entity exists for its `name` and `version`
- **THEN** the provider logs the failure and the full mutation omits an entity for that entry

#### Scenario: Registry fetch error aborts the run without a mutation

- **WHEN** a page request returns a non-2xx HTTP status or the response body cannot be parsed
- **THEN** the provider logs the error, does not commit any mutation for this run, leaves the previously committed catalog entities intact, and retries on the next scheduled tick
