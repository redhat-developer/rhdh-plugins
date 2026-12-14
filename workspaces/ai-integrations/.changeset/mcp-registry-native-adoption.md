---
'@red-hat-developer-hub/backstage-plugin-catalog-backend-module-mcp-registry-provider': major
---

Adopt Backstage native incremental ingestion and the published AI entity-provider
SDK. Each invocation reads one registry page; native cursors preserve traversal
identity across bursts and restarts. Assets receive SDK category/version/source
metadata and a passive source Location with catalog provenance relations.

BREAKING: the module requires the upstream incremental-ingestion module loaded
once in the host, and a single shared SDK source-relations processor registration.
The exported provider uses `around`/`next` instead of classic `connect`/`run` and
direct mutations. `pageLimit` and `maxEntries` no longer cap traversal; native
burst options replace provider pacing. Cached last-good replacements are removed.
Legacy duration frequency maps to rest length; cron/manual schedules require an
explicit native rest duration. See the package README for source-filter migration,
quiescent cutover and supported fresh-scan recovery limitations.
