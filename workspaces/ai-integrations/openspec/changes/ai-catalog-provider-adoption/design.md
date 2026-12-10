# Design: ai-integrations Provider Adoption

## Canonical Touchpoints

Change type: **docs-only** planning for RHIDP-18850. Runtime behavior, package
configuration, shared SDK contracts and canonical `openspec/specs/` are unchanged.
Task 7.4 names future ai-integrations canonical destinations, subject to its
maintainer's confirmation after code delivery. No promotion occurs here.

## Context

RHIDP-18850 owns model-catalog, MCP-registry and SkillsCatalogProvider profiles
in this workspace. The source-grounded D12–D17 profiles and tasks 4.1–7.5
were relocated from Boost after maintainer review. These identifiers remain
stable; they do not imply local D1–D11 or tasks 1–3. One coding story under
RHIDP-18842 covers this workspace-qualified execution change. It records the
accepted revision and coverage of all in-scope x.y tasks, which remain checklist
items within that story.

The [shared inventory](../../../../boost/openspec/changes/ai-catalog-provider-adoption/provider-inventory.md) and
[cohort/pilot decisions D1–D4](../../../../boost/openspec/changes/ai-catalog-provider-adoption/design.md#decisions) remain in Boost.
As corrected on 2026-12-08 (issue #5868), they select OGX model smoke → NPX
skills qualification → MCP-registry qualification, with eventual coverage of
every provider in both workspaces. Model-catalog, MCP and NPX-backed skills
are in the 2.2 shipping cohort; OCI-backed skills remain a nonshipping demo
whose basic catalog import continues to work. KServe/OCI/NPX backends remain
source services.

Both workspaces declare Backstage **1.57.4** in `backstage.json`. The
ai-integrations lockfile resolves `catalog-node` 3.0.0, `backend-plugin-api`
1.12.0, `backend-defaults` 0.19.1 and `catalog-backend` 4.0.6, within the
declared ranges of the incremental-ingestion candidate recorded in the
[native lifecycle design](../../../../boost/openspec/changes/ai-catalog-incremental-ingestion/design.md).
Neither workspace yet depends on the incremental-ingestion module, so native
host/module qualification remains implementation work (task 7.3).

Consume the merged planning contracts in Boost without copying their definitions:

- [Metadata/provenance](../../../../boost/openspec/changes/ai-catalog-metadata-provenance/design.md).
- [Version semantics](../../../../boost/openspec/changes/ai-catalog-version-semantics/design.md).
- [Native lifecycle](../../../../boost/openspec/changes/ai-catalog-incremental-ingestion/design.md).
- [SDK contracts](../../../../boost/openspec/changes/ai-catalog-provider-sdk-contracts/design.md).
- [Minimum safety](../../../../boost/openspec/changes/ai-catalog-ingestion-safety/design.md).

## Goals / Non-Goals

Specify source capabilities, native pages, metadata/Locations, source-specific
safeguard disposition, identity, migration and qualification for this workspace's
providers. Preserve upstream naming/API parity and local AGENTS.md/CLAUDE.md.
Implementation tasks cover future code, its tests and code documentation only.

No TypeScript, runtime migration, release publication, coding Jira creation,
new generic retry/replay engine, connector-to-provider conversion, canonical
promotion or OCI skills shipping commitment is included. Full OCI QoS
qualification is not claimed; deferred OCI obligations are explicit in D16.

## Decisions

### D12: Model-catalog bridge response verification

**Status: Draft profile consuming merged shared contracts; maintainer review pending.**

The [ai-integrations profile](specs/ai-integrations-provider-adoption/spec.md)
is the normative contract; D12–D17 explain its source evidence and choices.
Profiles remain planning inputs until maintainer acceptance.

The bridge client consumes `@redhat-ai-dev/model-catalog-types` `ModelCatalog`
and a local `ModelCatalogKeys` envelope `{ uris: string[] }`. The inspected
installed type has `models: Model[]` and optional `modelServer: ModelServer`;
neither `ModelServer` nor `Model` declares a version. The
[KServe route](../../../plugins/kserve-kubeflow-connector-backend/src/router.ts)
returns discovery keys and model-catalog objects; `/models/:model/:version`
reconstructs a lookup key. That route parameter is not evidence of a declared
model-server version. The adoption selects `undefined` for the version helper
until a separately verified source contract supplies one; it does not invent
a version field. The narrow bridge completeness adaptation below is required.

Preserve `GenerateCatalogEntities`: `AiModelServerAPI`, whitespace-stripped
name, default namespace, `spec.type: ai-model-server`, available/default
models, TechDocs/artifact links, and annotation-driven overrides. Source
annotations are copied, control annotations projected/removed, then adopted
SDK annotations take precedence so source metadata cannot overwrite them.

Validate the list envelope at runtime, but do not mistake its shape for source
completeness. Today's KServe source starts asynchronously with an empty map,
and failed collection reads can also become empty arrays and clear that map.
Adapt the KServe source service to return `/list` HTTP 503 until initial
enumeration is complete and whenever a collection observation is incomplete
or failed. Return HTTP 200 `{ uris: string[] }` only for a trustworthy complete
observation; its `uris: []` then means genuine complete empty. Initialization
must not mark a caught failure as success. Optional absent resource kinds may
be complete only when their absence is established, not on transient errors.
This is inventory completeness, not individual workloads' Kubernetes `Ready`.
The catalog consumer must honor 503 as incomplete; producer/consumer deployment
compatibility is a prerequisite to native activation. A legacy producer's
shape-valid 200 is not sufficient proof. Preserve the successful wire shape;
KServe remains a source service, not an EntityProvider.

Null, missing/non-array `uris`, unreadable JSON, transport errors and
failed detail reads are incomplete collection reads. A successfully fetched
individual record that cannot map is logged/skipped; this differs from a key
whose fetch failed. The existing client does not enforce this distinction.

**Rationale:** The consumed type/route does not establish a declared version
or distinguish startup/failure from empty. Preserve version absence and make
source completeness explicit before allowing catalog deletion.

### D13: Model-catalog native registration

**Status: Draft profile consuming merged shared contracts; maintainer review pending.**

Register each configured instance independently with the existing name and
locationKey `ModelCatalogResourceEntityProvider:<config.id>`. Preserve discovery
and auth using `config.id` as the receiving backend plugin ID, not a service
reference ID. `around(burst)` supplies the client/context and invokes `burst`;
`next` owns enumeration. Successful list/detail reads yield one final page of
mapped assets plus the passive Location. A collection/detail failure throws
to Backstage without `done: true`; do not return an empty final page or omit
the `burst` invocation. `/list` 404 or 503 is a logged not-ready/incomplete failure with the same
non-completion outcome. Successfully read but unmappable records may be omitted
from an otherwise complete page. No last-good cache or retry loop is added.

The legacy single batch is retained rather than inventing bridge pagination.
This does not qualify the representative multi-page NPX skills path (D16).

**Rationale:** The existing bridge is a batch protocol. Failed detail reads
cannot safely be treated as rejected fetched records.

### D14: MCP-registry native multi-page registration

**Status: Draft profile consuming merged shared contracts; maintainer review pending.**

The active `mcp-registry-provider` change owns the existing scheduled MCP
provider capability and its D1–D8 decisions. D14/D15 specify its future native
adaptation; task 7.4 requires that capability owner's acceptance before
canonical reconciliation. This profile does not replace that owner or promote
its planned canonical destination during this correction.

Each `next` fetches one registry page and returns mapped `API` entities plus
an opaque continuation cursor, or `done: true` only at natural source exhaustion.
The cursor carries source continuation, visited cursor values for loop detection,
and a nonsecret source/traversal configuration identity across bursts/restarts.
These are pagination
state in the native cursor, never a source change-token store. Invalid/expired
or repeated source cursors fail the invocation; later scheduled recovery uses
only a qualified supported platform reset/re-enumeration procedure.

Bind a saved cursor to the source and traversal that produced it before emitting
a resumed page: endpoint/API version, selection/filter and entity-mapping
configuration, including source page size where it affects continuation.
Use a deterministic nonsecret configuration projection/fingerprint; exclude
native pacing options and credentials rotated without changing source scope.
An incompatible configuration fails incomplete and requires a qualified
Backstage-supported fresh scan. Do not reuse a cursor against another source,
invent a reset API or edit private tables.

Retire `maxEntries` in native adoption with a migration warning. Its old purpose
was bounding an all-page buffer which native paging removes. Do not replace it
with a new whole-scan failure threshold or require an operator to raise a limit
for normal progress. Enumerate to natural exhaustion across native bursts,
including sources larger than the former default of 5,000 entries. An accepted
entry count is not required cursor state. Source errors still fail incomplete.

The native API has time-based bursts, not an exact pages-per-burst option.
`pageSize` remains the registry request size. Retire `pageLimit` as a native
page-count guarantee with a migration warning; document its replacement by
`burstLength`/`burstInterval`, rather than promising an equivalent count or
adding provider pacing. Existing schedule frequency maps to native rest length;
host packaging qualifies the full options and timeout relationship.

Keep `remotesOnly`, `latestVersion`, `hostAllowList`, raw MCP annotations and
version-derived names. Validate the list envelope; individual mapping rejection
is logged/skipped. Completion can remove a previously emitted rejected record;
the platform does not synthesize the removed `lastGoodIndex` fallback.

**Rationale:** Natural source exhaustion qualifies completion; the rejected
alternative was capped completion with assumed native last-good retention.

### D15: MCP-registry safeguard disposition

**Status: Draft profile consuming merged shared contracts; maintainer review pending.**

| Safeguard                                             | Disposition                                          | Rationale                                                                                            |
| ----------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `resumeCursor`/`pendingEntries`                       | **Replaced** by native pages/cursor                  | No all-page in-memory buffer; no duplicate provider checkpoint store                                 |
| `maxEntries`/`endCursor`/`endCursorMaxEntries`        | **Retired** in native adoption                       | Warn on legacy configuration; enumerate to natural end without an all-scan cap                       |
| `seenCursors`                                         | **Adapted** into serializable native cursor          | Detection survives a new burst/process without a second database                                     |
| Cursor/configuration compatibility                    | **Adapted** into native cursor identity              | An incompatible source/traversal requires supported fresh enumeration, never stale-cursor reuse      |
| `pageLimit` pacing                                    | **Replaced** by native time budgets                  | Warn/document changed configuration semantics; no exact count promise                                |
| `lastGoodIndex` and mapping-failure cached fallback   | **Replaced** by normal complete/incomplete semantics | Incomplete scans do not sweep; completed omission may remove an invalid record                       |
| Per-record mapping isolation                          | **Retained**                                         | Healthy records continue, invalid records get diagnostics                                            |
| `redhat.com/rhdh-mcp-registry-sync-status` annotation | **Adapted**                                          | Preserve key and truthful `ok`/`degraded` semantics for emitted records; no fabricated cached entity |
| Client-error safety                                   | **Retained**                                         | Current failed page is not completed; earlier native pages may already be applied                    |

Native cursor durability is not guaranteed delivery: v0.9.1 writes marks before
catalog mutation. Qualification must demonstrate a supported subsequent full
enumeration/recovery repairs a missed page; no direct native-table edits, hidden
SDK replay queue, or exactly-once claim is permitted.

**Rationale:** Native lifecycle replaces pagination buffers, while source
filters and diagnostics remain provider responsibilities.

### D16: SkillsCatalogProvider native pages and source-specific safeguards

**Status: Draft profile consuming merged shared contracts; maintainer review pending.**

**Scope correction (2026-12-08, issue #5868):** this decision supersedes the
earlier "nonshipping OCI pilot" framing after RHIDP-18850 / PR #5827 merged.
NPX-backed skills ship in RHDH 2.2 and are the representative skills
qualification path, after OGX smoke and before MCP qualification. OCI-backed
skills remain a nonshipping demo whose basic catalog import must keep working.
The earlier pilot text remains in the journal and Git history.

**One shared provider, two source types.** SkillsCatalogProvider is a single
catalog entity provider whose configured sources are `npx` or `oci`
([config](../../../plugins/catalog-backend-module-skills-catalog-provider/src/config.ts)).
Both connector backends expose the same authenticated `GET /skills/:sourceId`
snapshot contract; OCI additionally exposes `POST /skilldocs/:sourceId/reconcile`
and an `X-Skilldocs-Revision` header for content release. The connectors
remain source services, not entity providers. Because the provider is shared,
the common Backstage-native lifecycle applies to **both** source types; OCI's
demo status does not justify leaving that provider outside it.

**Required native lifecycle.** The provider implements the
[upstream incremental entity provider](https://backstage.io/docs/features/software-catalog/external-integrations/incremental-entity-providers/)
interface and registers through the incremental-ingestion module's extension
point, replacing today's `taskRunner.run` registration and direct
`connection.applyMutation` delta calls:

- `getProviderName()` returns the existing `SkillsCatalogProvider:<config.id>`.
- `around(burst)` prepares reconstructible context (discovery, service-token
  auth, the existing source store) and always invokes `burst(context)`.
- `next(context, cursor)` returns real entities from source views plus passive
  Locations, `done: false` with an opaque cursor while views remain, and
  `done: true` only when every registered source contributed a trusted
  complete view.

Backstage owns scheduling/backoff, cursor/mark persistence, page mutation
submission and mark-and-sweep. The provider and SDK SHALL NOT add a second
ingestion engine, scheduler, retry loop or private native-table access.

Each method does useful work for both source types. A basic implementation may
poll each configured source's complete bounded snapshot (1,000 records /
5 MiB) at the start of a native scan and page deterministically over the
resulting source views plus Locations. A remote change feed or changed-only
source API is not a prerequisite, and the connector snapshot API is not made
paginated to provide native pages. NPX index pagination and Quay discovery
pagination inside the connectors are source discovery, not provider-native
pagination. The provider-native page size may be smaller than a snapshot so
NPX qualification exercises continuation across a burst boundary and restart.

The OCI import path uses this same base implementation. It SHALL NOT throw an
unconditional "not supported" error, skip `burst`, or return a successful
empty/`done: true` result in place of actual collection. Collection failures
are reported as failures. Optional SDK hooks may be unused or no-op only where
their stated contract permits it.

**Views, cursor and restart.** Retain the existing reconciliation store and its
Backstage database service ([store](../../../plugins/catalog-backend-module-skills-catalog-provider/src/reconciliation-store.ts)),
which already holds committed owned entities, pending upserts/removals and
intended next state per provider config. Persist each scan's source views
there; the native cursor identifies the view and offset, and a new burst or
process reconstructs context from durable records. Do not replace an
in-flight view at the old offset or use an in-memory array as restart
evidence. Missing or incompatible view state fails incomplete, never as
successful empty completion. Native marks alone do not prove delivery;
committed state advances only once page application is established. This is
scoped to evidenced NPX/shared needs, not a universal SDK requirement.

**Completion and multi-source progress.** Source locationKeys remain conflict
keys, not sweep partitions; provider identity owns the native set. A failed,
loading or partial source cannot authorize provider-wide completion or absence
removal: after emitting healthy sources' pages, the scan reports the
incomplete source to Backstage without `done: true`. Healthy NPX sources keep
progressing despite a failed peer: a later invocation, including one resuming
at a cursor positioned at that peer, may re-poll healthy sources and emit
their newer views at their own page boundary. Partial views keep prior
absences; failed/loading sources keep committed data. Repeated ready
observations still emit owned entities for marking, so a legacy no-op never
becomes an empty final page. Unknown initial state is not a ready empty
baseline. Removals wait for a complete scan of the whole instance.

**Retained NPX/shared safeguards.** Keep module initialization's
`validateNoDuplicateRetentionOwners` (duplicate `(sourceType, sourceId)`
across provider configs fails before registration), cross-source
full-ref/identity-tuple collision checks, NPX `sourceUri#digest` integrity
validation, owner/lifecycle defaulting, and failed/loading/partial
preservation. Config-specific Location names do not permit duplicate owners.

**OCI demo compatibility and explicit exceptions.** OCI sources import through
the same views, pages and completion rules, preserving identity and OCI
URI/digest/TechDocs references. The existing OCI acknowledgment mechanism may
remain where compatible: for example, a later `around` invocation may verify
processed visibility of a persisted ready revision and POST the existing
reconcile request before invoking `burst`. An ACK failure or 409 is logged and
never prevents `burst`, NPX upserts or OCI import. Deferring an ACK does not
delete content: the OCI connector only cleans up after an authorized
reconcile, and its storage pressure rejects new admissions, which surfaces as
a reported source failure.

This does not qualify a later per-revision ACK as complete across all earlier
applied views. That known limitation belongs to the deferred accumulation work
below; no new cross-view retention guarantee is implied.

The following OCI-specific obligations from the earlier pilot profile are
**deferred**, not dropped. They are not shared/SDK or NPX shipping
requirements, and full OCI qualification is not claimed:

| Deferred OCI obligation                                                                   | Disposition for 2.2                                                                     | Replacement ownership                                                          |
| ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Accumulating retained digests/expected URLs across all prior applied views and coalescing | Deferred; existing per-revision ACK context may be kept where compatible                | Future OCI change if OCI is promoted from demo; `oci-npx-skills-registry-demo` |
| ACK 409 preserving unfulfilled retention obligations                                      | Deferred; existing 409 discard-and-repoll behavior is retained as is                    | Same future OCI change                                                         |
| Visibility-gated release after native completion as a release prerequisite                | Retained only where compatible (existing visibility check); not a shipping gate         | Task 6.5 (compatibility); future OCI change for full QoS                       |
| OCI v1→v2→v3 retention, restart retention and failed-ACK qualification matrix             | Deferred; replaced by a basic OCI catalog-import regression                             | Task 6.8 (basic regression); future OCI change for the full matrix             |
| OCI metadata/Location conformance beyond compatible demo imports                          | Deferred; same builder/recipe used where compatible, explicit exception otherwise       | Tasks 6.3/6.4 (compatibility); future OCI change                               |
| OCI-lab-only hosting and rollback fixtures                                                | Replaced by NPX shipping deployment/recovery qualification plus OCI demo-import fixture | Tasks 6.10 and 7.1–7.5                                                         |

**Rationale:** The provider is shared, so the platform-owned native lifecycle
must work for every source type it consumes. NPX has no content-release
protocol and is the shipping path, so it carries the substantive
qualification. OCI keeps working imports through the same base path while its
higher-level QoS enhancements are explicitly deferred.

### D17: ai-integrations metadata, version, and source compliance

**Status: Draft profile consuming merged shared contracts; maintainer review pending.**

Use `buildVersionAnnotations(rawVersion, sourceOptions)` and matching
`validateAIAssetMetadata(entity, { warn, sourceOptions })`; bind warn to the
provider logger. Do not pre-normalize or synthesize a source token. Model-catalog
supplies `undefined`; MCP supplies raw `serverDoc.version`, preserving the raw
MCP annotation and raw-version-derived identity. Skills supplies the actual
`record.version` or `undefined`. The verified `record.digest` remains artifact
identity/retention context and is not substituted for a missing version.

Skills adoption deliberately replaces legacy `resolveVersion` display fallback
with the accepted SDK builder output: e.g. missing version becomes unknown,
not a fabricated digest-based declared version. Preserve OCI/NPX URI/digest,
TechDocs URLs, identity tuples and names. This is required for NPX; OCI demo
imports use the same builder path or an explicit compatibility default, with
further OCI conformance deferred per D16. The shared major-release compatibility
boundary is already defined by RHIDP-18847; this profile supplies consumer
migration evidence rather than deferring a decision to that closed story.

Category values are `model-server`, `mcp-server`, and `skill`. Preserve existing
kind/type and unrelated source annotations, with SDK metadata written last.
For the shipping profiles, every asset's `rhdh.io/ai-asset-source` equals its passive Location's canonical full ref
and that Location's `rhdh.io/ai-source-ref`; validate Locations separately with
`validateSourceLocation`. All have `spec: {}` and no AI asset trio or targets.
OCI uses the shared recipe where compatible, with any deferred conformance
explicitly documented under D16/tasks 6.3–6.4. OCI exceptions do not relax NPX's
contract or permit invalid catalog entities; any emitted source Location and
adopted SDK metadata must pass their applicable validators.

The Location name recipe is `ai-source-` plus the first 40 lowercase
SHA-256 hex characters of UTF-8 `JSON.stringify(tuple)` with no extra whitespace.
Tuples are `["model-catalog", configId]`, `["mcp-registry", "mcpRegistry"]` for
the one supported reserved registry instance, and
`["skills", configId, sourceType, sourceId]`. Skills uses its configured namespace;
the other profiles use `default`. This separates configs without embedding
URLs/credentials and remains stable across native restarts.
Location names do not rename existing assets.

**Rationale:** Use the accepted shared builder and preserve raw identity inputs
instead of maintaining a divergent provider display fallback.

## Risks / Trade-offs

- **Risk:** legacy bridge startup/errors look empty → gate producer HTTP 200
  on trustworthy completeness and qualify its consumer before activation.
- **Risk:** MCP resumes an incompatible cursor or stops at a legacy cap → bind
  source/traversal identity and retire whole-scan caps in favor of native pacing.
- **Risk:** source-specific skills deltas are confused with native per-provider
  sweep → native pages only; healthy upserts progress but removals wait for
  whole-instance completion. NPX carries the shipping qualification.
- **Risk:** OCI demo status is used to leave the shared provider outside the
  native lifecycle or to stub its import path → OCI imports through the same
  base lifecycle with a basic regression test; only higher-level OCI QoS is
  deferred, explicitly, in D16.
- **Risk:** saved native marks precede mutation delivery → qualify supported
  recovery before adoption; never infer delivery from cursor presence.
- **Risk:** independently versioned dynamic plugins use an incompatible host →
  verify ai-integrations resolved dependencies, the native module, options,
  passive Locations and native deployment packaging on its 1.57.4 baseline before
  activation; matching version strings alone are not qualification.

## Native-only scope correction — December 10

The separately deployable classic fallback was an OpenSpec backup plan, not a
feature requirement. It is withdrawn with task 7.5; task order is metadata/
adapters → 7.1 → 7.3 → 7.2 → 7.4. No classic implementation, alternate artifact
or mode toggle is carried. Preserve the final old-release baseline, quiescent
cutover, stable identities, producer completeness, required NPX source state,
MCP complete traversal and supported native restart/recovery. Do not promise
that pre-adoption binaries can safely resume native state after downgrade.

## Migration Plan

This PR changes planning ownership and adoption profiles only. No live catalog/store/config
migration occurs. [Tasks](tasks.md) specify later runtime qualification and
native recovery work; [acceptance checks](acceptance-checklist.md) verify planning.
The previous review history remains append-only in the Boost journal, with
provenance recorded in this change's own journal. The relocation preserved prior
profiles; subsequent maintainer grill-me refined completeness, healthy-source
progress, cursor compatibility and native pacing. These are future code
requirements, not runtime changes delivered by this PR.

The 2026-12-08 correction (issue #5868) moves NPX-backed skills into the 2.2
shipping cohort, keeps OCI as a nonshipping demo with working imports through
the shared native lifecycle, and records deferred OCI obligations in D16. Task
IDs 6.1–6.10 and 7.1–7.5 are preserved with revised intent; the task count is
unchanged.

## Open Questions

1. **Skills pagination boundary — specified:** D16 requires multiple native
   pages over bounded source snapshots for the shared provider. Connector
   discovery paging alone does not qualify it. NPX implementation proves
   continuation, restart and whole-provider completion; OCI proves basic
   imports. RHIDP-18846 is not reopened. Whether a future change promotes OCI
   and restores its deferred QoS obligations is outside this change.
2. **Source-capability follow-up:** RHIDP-18849 defines the OGX profiles with
   accepted limitations (D6/D7/D11). RHIDP-18850 defines the ai-integrations
   profiles with accepted safe limitations (D12–D17). The model-catalog bridge
   version gap is an accepted limitation in D12. MCP and skills source
   guarantees are accepted at the inventory evidence level with later
   deployment qualification gates.
3. **Detailed rollout and qualification:** D6–D11 define the OGX profiles;
   D12–D17 define the ai-integrations profiles. Concrete deployment
   environments and runtime qualification remain implementation work.
4. **ai-integrations native-module qualification:** both workspaces now
   declare Backstage 1.57.4, so the earlier prerequisite upgrade is complete.
   The resolved ai-integrations dependencies match the candidate module's
   declared ranges (see Context), but neither workspace depends on the module
   yet. Host/module runtime qualification remains implementation work under
   task 7.3, not a specification decision.
