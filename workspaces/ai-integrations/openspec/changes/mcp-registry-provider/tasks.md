# Tasks: MCP Registry Provider

> **RHIDP-19958 native-adoption reconciliation:** This document records the
> original scheduled-provider baseline. Its classic scheduling/direct full
> mutation, traversal-cap and last-good-cache clauses have proposed native
> replacements pending task 7.4 owner acceptance in PR #5918, recorded in the
> [native MCP provider contract](../../specs/mcp-registry-provider/spec.md) and the package migration guide.
> Existing mapping/identity ownership is unchanged. Historical task checkmarks
> are not reopened or used as the native implementation checklist; that work
> belongs to `ai-catalog-provider-adoption` tasks 5.1–5.9 and 7.1–7.4.

<!-- After each completed task, commit the changes. -->
<!-- Group 1 scaffolds the plugin; Group 2 (config) and Group 3 (registry client) can
     proceed in parallel once scaffolding lands; Group 4 (provider wiring) depends on
     2+3; Group 5 (mapping integration) depends on 4 and on the sibling
     mcp-registry-server-mapping change's transform being available; Group 6 verifies. -->

## 1. Plugin Scaffolding & Packaging

- [x] 1.1 Create the backend `catalog-backend-module` plugin package (Backstage catalog-backend-module naming convention) with `package.json`, `tsconfig`, and lint config matching the workspace's plugin conventions
- [x] 1.2 Add the `createBackendModule` skeleton that registers against `catalogProcessingExtensionPoint`, depending on `coreServices` (`rootConfig`, `logger`, `scheduler`)
- [x] 1.3 Document installation in the plugin `README.md` (add via `backend.add(...)`, minimal app-config example)

## 2. Configuration

- [x] 2.1 Author `config.d.ts` declaring `catalog.providers.mcpRegistry` as a single object with `baseUrl` (required), `baseName?` (optional mapping-prefix override), `apiVersion?` (default `v1`), `schedule?` (`SchedulerServiceTaskScheduleDefinitionConfig` in config.d.ts; runtime scheduling uses `SchedulerServiceTaskScheduleDefinition` per design D3), `pageLimit?` (max pages per sync, default `10`), `pageSize?` (registry `?limit=` when set), and `defaultOwner?`; require `@visibility backend` annotations for backend-only fields such as `baseUrl`
- [x] 2.2 Implement config reading: parse `catalog.providers.mcpRegistry` as a single object; register nothing (no error) when the key is absent
- [x] 2.3 Implement validation with actionable errors (fail fast when `baseUrl` is missing; fail fast with a multiple-registries-out-of-scope message when the value is a keyed map of instance objects); apply the `apiVersion` default (`v1`), the default schedule when `schedule` is omitted (`frequency: { minutes: 30 }`, `timeout: { minutes: 3 }`, no `initialDelay` — same as spec requirement “Sync on the configured schedule”), and the `pageLimit` default (`10` pages per sync) when omitted
- [x] 2.4 Add unit tests for config parsing/validation: single object with `baseUrl`, optional `baseName`, keyed-map rejection, missing `baseUrl`, absent-config no-op, omitted `pageLimit` → `10`, explicit `pageLimit` override, omitted `pageSize` (no invented default), and explicit `pageSize`

## 3. Registry Client & Pagination

- [x] 3.1 Define the registry API response types (`servers[]`, `metadata.count`, `metadata.nextCursor`) and the `server.json` extraction from each `servers[]` entry (`.server`)
- [x] 3.2 Implement servers-endpoint URL construction `<baseUrl>/<apiVersion>/servers` with slash normalization (works with and without a trailing slash on `baseUrl`)
- [x] 3.3 Implement cursor pagination: loop passing prior `metadata.nextCursor` as the `cursor` query param until it is absent, null, or empty, accumulating all `servers[]`; treat cursors as opaque; when `pageSize` is set send it as `?limit=` on every list request; when `pageSize` is omitted leave `?limit=` unset
- [ ] 3.4 Implement the pagination loop safeguard: cap fetches at configured `pageLimit` pages per sync (`10` when omitted); do not send `pageLimit` as the registry `?limit=` query param; detect a repeated cursor; exceeding the page cap or a repeated cursor fails the run rather than looping forever
- [x] 3.5 Implement registry-error handling (unreachable host, non-2xx status, unparseable body, pagination-safeguard trip) raising a typed error that aborts the run
- [ ] 3.6 Add unit tests for the client using mocked HTTP: single page, multi-page traversal, empty/absent/null cursor termination, opaque-cursor passthrough, omitted `pageSize` (no `limit` query), configured `pageSize` as `limit` on every page request, default `pageLimit` `10` tripping on an 11th page, configured `pageLimit` tripping, and error/safeguard cases

## 4. Entity Provider & Scheduling

- [x] 4.1 Implement the `EntityProvider` class: `getProviderName()` = `mcp-registry-provider`, `connect()` storing the connection, and a `run()` performing one sync; at the start of each `run()`, load provider-managed entities (`locationKey` `mcp-registry-provider`) into a last-good index keyed by `modelcontextprotocol.io/name` and `modelcontextprotocol.io/version` before mapping (design D6)
- [x] 4.2 Wire scheduling via `SchedulerService.createScheduledTaskRunner(schedule)` only (no synchronous `run()` from `connect()`); register the single provider when config is present
- [x] 4.3 Implement the full-mutation commit: on successful sync call `connection.applyMutation({ type: 'full', entities })`; on a failed run emit no mutation (preserve prior catalog state)
- [x] 4.4 Attach provider attribution and sync status to each entity: set mutation `locationKey` `mcp-registry-provider`, `backstage.io/managed-by-location` to `url:` + normalized `baseUrl` (trailing `/` stripped), and `redhat.com/rhdh-mcp-registry-sync-status` to `ok` or `degraded` per D8
- [x] 4.5 Add unit tests: full mutation contents (`locationKey`, `backstage.io/managed-by-location: url:<normalizedBaseUrl>`, `redhat.com/rhdh-mcp-registry-sync-status` `ok`/`degraded` per scenario), pruning across syncs, updated server reflected, last-good retention with `degraded` when mapping fails, and no-mutation-on-failed-run

## 5. Mapping Integration

- [x] 5.1 Depend on the sibling `mcp-registry-server-mapping` transform and invoke it per accumulated server, passing `defaultOwner` as the caller-override owner default and, when configured, `baseName` as the caller-override identity prefix (never reimplement the mapping)
- [x] 5.2 Implement per-entry failure isolation: on mapping rejection, log an actionable message; when `server.json` has `name` and `version`, include the last-good provider-managed entity (indexed at sync start) with mapping-owned fields unchanged and `redhat.com/rhdh-mcp-registry-sync-status: degraded`; on success set `ok`; otherwise omit the entry; continue the run
- [x] 5.3 Add integration tests over sample `server.json` inputs → produced `mcp-server` `API` entities, asserting `spec.owner` reflects `defaultOwner` (and the mapping default `unknown` when omitted), `metadata.name` uses `baseName` as prefix when configured (and mapping default `mcp.registry` when omitted), that one bad entry does not abort the batch, that a mapping failure on a previously synced server retains the last-good entity with `redhat.com/rhdh-mcp-registry-sync-status: degraded`, and that successful mappings set `ok`

## 6. End-to-End Verification & Docs

- [ ] 6.1 Add an end-to-end test wiring config → mocked paginated registry → mapping → full mutation, asserting the mutation converges to the registry's current server set
- [x] 6.2 Verify produced entities pass the upstream `mcp-server` `API` entity schema (`McpServerApiEntity`) — reusing the mapping change's conformance expectations
- [x] 6.3 Verify the apiVersion discrepancy handling: default `v1` requests `<baseUrl>/v1/servers` and an override (`v0`) is honored, with a documented note for operators
- [x] 6.4 Finalize `README.md` / config docs: full `catalog.providers.mcpRegistry` example (`baseUrl`, optional `baseName`, `apiVersion`, optional `schedule` — default `frequency: { minutes: 30 }`, `timeout: { minutes: 3 }`, no `initialDelay`; first sync after one `frequency` unless `initialDelay` is set), `pageLimit` default `10` pages per sync, optional `pageSize` as `?limit=`, `defaultOwner`), note that multiple registries are out of scope, pagination behavior, and error-handling semantics
- [ ] 6.5 Run the workspace lint, typecheck, and test suite; ensure the new package builds and passes CI conventions
