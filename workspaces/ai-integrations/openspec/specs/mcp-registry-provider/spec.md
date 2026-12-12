# MCP registry provider

> **Reconciliation draft:** Explicit capability-owner acceptance remains pending
> under RHIDP-19958 task 7.4 in PR #5918. This document describes tested code
> in the branch; it does not claim completed canonical closeout or shipment.

## Purpose

Records the native MCP provider behavior implemented by RHIDP-19958. It consumes
the existing mapping capability without redefining `server.json` projection.
The earlier scheduled-provider change remains historical lineage; native
adoption supersedes its buffer, cap, cache and direct-full-mutation mechanisms.

## Requirements

### Requirement: One configured native registry provider

The module SHALL read only the reserved instance
`catalog.providers.mcpRegistry.mcpRegistry` and register the stable provider and
conflict key `mcp-registry-provider` through Backstage incremental ingestion.
Absent configuration SHALL be inert. It SHALL NOT add multiple registries,
a classic scheduler/fallback or a direct mutation path. The host SHALL load the
compatible upstream module once and the shared SDK source processor once.

#### Scenario: Configured and unconfigured startup

- **WHEN** the reserved registry instance is configured
- **THEN** one native provider registers with its original identity
- **AND** an unconfigured instance registers no provider

### Requirement: Native pages reach natural source exhaustion

Each `next` SHALL fetch one list page from `<baseUrl>/<apiVersion>/servers`,
preserving source `pageSize`, `latestVersion`, `remotesOnly`, host allowlist and
mapping defaults. It SHALL emit a reconstructible native cursor while source
continuation remains and complete only at natural exhaustion. The cursor SHALL
carry opaque continuation, visited values and a nonsecret configuration
fingerprint covering endpoint/version and traversal/filter/mapping inputs.
Equivalent credential rotation and native pacing SHALL NOT invalidate it.
Incompatible configuration, malformed envelopes, repeated/rejected cursors and
HTTP/transport/parse failure SHALL fail incomplete without provider retries.

`pageLimit` and `maxEntries` SHALL warn as retired settings and SHALL NOT cap,
buffer or falsely complete a traversal. Backstage owns bursts, rest, backoff,
persistence, page submission and sweep. Source errors may occur after earlier
healthy pages have been delivered; they do not imply zero mutations.

#### Scenario: Large registry crosses burst and process boundaries

- **WHEN** more than 5,000 source records span continuation pages
- **THEN** serialized cursors resume the source across bursts/processes and enumerate beyond the retired cap
- **AND** only natural exhaustion completes the provider

#### Scenario: Cursor compatibility is source-specific

- **WHEN** a saved cursor resumes after pacing-only changes
- **THEN** it remains compatible
- **AND** changing a traversal/filter/mapping input fails before another page is fetched with that cursor

#### Scenario: Failed page cannot authorize removal

- **WHEN** a page is malformed, unavailable, rate-limited or has repeated continuation
- **THEN** the invocation fails incomplete without a final page or provider retry loop
- **AND** previously delivered healthy pages remain valid

### Requirement: Preserve mapping identity and emit SDK metadata

The provider SHALL use the existing mapping transform, raw MCP annotations,
raw-version-derived names, API kind/type and source filters. SDK category
`mcp-server`, canonical source and `buildVersionAnnotations(serverDoc.version)`
output SHALL be applied last and validated with matching source options and a
bound warning callback. Copied stale conditional-original metadata SHALL not
override the builder. Raw version and normalized display version remain distinct.

Unmappable records SHALL be logged/skipped without fabricating a cached entity.
Successfully emitted current mappings have truthful sync status `ok`; removing
the last-good cache SHALL NOT be described as platform last-good retention.
Completed omission may remove a previously emitted invalid record. Diagnostics
SHALL not expose raw response bodies, credentials or continuation tokens.

#### Scenario: Mapping rejection is distinct from collection failure

- **WHEN** one successfully fetched record cannot map and peers are valid
- **THEN** healthy mappings are emitted and the rejected record is skipped
- **AND** source failure instead leaves enumeration incomplete

### Requirement: Passive source and visible catalog provenance

Every scan, including valid empty completion, SHALL emit the source Location
in namespace `default`, with `spec: {}` and name `ai-source-` plus the first
40 lowercase SHA-256 hex characters of UTF-8
`JSON.stringify(["mcp-registry", "mcpRegistry"])`.
Its own `rhdh.io/ai-source-ref` SHALL equal its canonical full ref and each
asset's `rhdh.io/ai-asset-source`. It SHALL pass separate Location validation,
without AI asset metadata or active reader targets.

The host's shared processor SHALL persist `sourcedFrom` and inverse `sourceOf`
relations; reprocessing/deletion SHALL replace/remove old edges while keeping
independently configured sources. Existing graph/card configuration SHALL make
both directions visible. Deconfiguring the provider SHALL remove its roots under
the normal catalog orphan-provider policy.

#### Scenario: Empty scan keeps configured provenance

- **WHEN** a successful complete registry enumeration contains no assets
- **THEN** the Location remains while normal native sweep removes absent marked assets
- **AND** removing the provider configuration later removes its roots under the host policy

### Requirement: Native startup options and recovery boundary

The backend-only `ingestion` schema, startup reader and actual `addProvider`
registration SHALL carry burstInterval, burstLength, restLength, backoff and
both rejection guards. Adapter defaults are five seconds, two minutes and
thirty minutes for interval/burst/rest. Omitted optional values preserve the
upstream defaults. Explicit rest overrides legacy duration frequency;
unmigratable cron/manual or invalid values SHALL fail before registration.

Cutover SHALL stop legacy writes first, keep identities and start a fresh full
traversal. Saved native marks are not delivery proof. Supported recovery uses
normal native resume or the public fresh-cycle operation, never private table
edits or a second store. Fresh enumeration repairs source-present upserts;
canceling a failed scan does not guarantee discovery/removal of every older
unmarked root. No universal cleanup, downgrade or exactly-once claim is made.

#### Scenario: Configuration reaches the real registration

- **WHEN** the module initializes with independent native overrides
- **THEN** its registration receives all six settings with no extra scheduler
- **AND** invalid startup settings prevent provider registration

#### Scenario: Recovery re-emits a missed source page

- **WHEN** marking succeeds but page delivery fails and a supported fresh traversal is started
- **THEN** source-present records are re-emitted through the native engine
- **AND** no cursor alone is treated as proof of their earlier delivery
