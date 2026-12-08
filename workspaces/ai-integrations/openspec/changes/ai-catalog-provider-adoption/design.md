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
stable; they do not imply local D1–D11 or tasks 1–3. Every future coding story
identifies this full workspace change path, task ID and accepted revision.

The [shared inventory](../../../../boost/openspec/changes/ai-catalog-provider-adoption/provider-inventory.md) and
[cohort/pilot decisions D1–D4](../../../../boost/openspec/changes/ai-catalog-provider-adoption/design.md#decisions) remain in Boost.
They select OGX smoke → nonshipping OCI pilot → MCP qualification, with
eventual coverage of every provider in both workspaces. Model-catalog/MCP are
in the initial 2.2 cohort; skills/OCI/NPX remain outside that shipping commitment.
KServe/OCI/NPX backends remain source services.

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
promotion or skills shipping commitment is included. Pilot tasks remain gated
on maintainer acceptance of D16/D17 and the task group.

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
This does not qualify the representative multi-page pilot.

**Rationale:** The existing bridge is a batch protocol. Failed detail reads
cannot safely be treated as rejected fetched records.

### D14: MCP-registry native multi-page registration

**Status: Draft profile consuming merged shared contracts; maintainer review pending.**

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

Today's OCI/NPX API returns one bounded observation (1,000 records / 5 MiB).
Quay/NPX discovery pagination inside a connector is not catalog-provider paging.
RHIDP-18850 owns the provider adaptation: use the existing source-specific
reconciliation data as a stable observation for **multiple native pages**.
The source API is not silently changed to a paginated endpoint. The nonshipping
OCI pilot must exercise a continuation across bursts and a supported restart,
after OGX smoke and before MCP qualification.

This is a proposed **nonshipping validation design**, not a new 2.2 delivery
commitment. Its changed display fallback and whole-instance removal timing are
explicitly pending maintainer review. Section 7 tasks apply to model-catalog/MCP;
skills task 6.10 supplies isolated pilot hosting/recovery fixtures only. No skills
production rollout, release publication or canonical promotion is authorized.

Preserve module initialization's `validateNoDuplicateRetentionOwners`: duplicate
`(sourceType, sourceId)` assignments across configured provider instances fail
before registration. Config-specific Location derivation does not permit two
active retention owners. The existing store is scoped by provider config ID.

The existing store already holds full owned entities, pending upserts/removals,
intended next state and OCI acknowledgment context. Retain its Backstage
database service/schema; do not store these in native private tables. Adapt
pending plans to replayable source target views before emitting native pages.
Page deterministically over those views plus every configured passive Location.
The opaque native cursor identifies the stable view/revision and offset;
reconstruct it from durable source records on a new burst. Do not replace an
in-flight view with a newer observation or use an in-memory array as restart
evidence. Missing/incompatible view state fails incomplete for supported
recovery, never successful empty completion.

`next` returns entities; Backstage submits deltas and performs provider-wide
sweep. Do not call `connection.applyMutation` inside `around` or retain the
ordinary scheduler. Source locationKeys remain conflict keys, not sweep
partitions. Healthy source upserts can progress when a peer fails, but a failed,
loading or partial source cannot authorize provider-wide completion or absence
removal. Source removals therefore wait for a complete qualified scan of the
whole instance. This is an explicit adaptation of independent legacy deltas.

Preserve partial upserts and prior absences in the source target view; preserve
committed failed/loading source data. Repeated ready observations still emit
their owned entities for marking; legacy no-op does not mean an empty native
page. Only a trusted ready/recovered complete source view participates in final
completion. Unknown initial state is not a ready empty baseline.

Separate pending **application** from deferred **removal/content release**.
Recover undelivered application for a source before replacing its in-flight
view. Native marks alone do not prove delivery: retain replayable plans until
successful page application and processed visibility establish the upserts.
`around` always invokes `burst`. Once established, both ready and partial
upsert work may advance to a newer source observation on a later Backstage
invocation even while another source blocks provider completion. Do not hold
a healthy source at v1 because v1's removal/OCI release is waiting for B; v2
and v3 upserts must continue. Refresh eligible views at their own page boundary,
never use an old view's offset for a replacement, and qualify this progress
with a persisted native cursor already positioned at the incomplete peer.

Keep deferred removal/release obligations in the existing source store,
including full digests and entities/TechDocs references still potentially
visible from prior applied views. Coalesce those obligations into the latest
eligible ready-source reconciliation, not a FIFO ACK queue. Replacing a target
must not forget content referenced by an earlier applied view. Existing OCI
content storage retains content until an authorized reconcile; retain that
behavior and its existing capacity limits. An exhausted capacity is a reported
source failure, not permission to delete still-referenced content.

Removal/content release waits for a successful complete provider scan and
processed visibility/removal checks covering accumulated obligations. Only
then POST the current ready revision with the complete retained-digest set.
No early ACK releases old content to unblock ingestion. ACK 409 supersession
discards the obsolete request, not its unfulfilled retention obligations;
later polling reconciles them with the latest eligible view. A failed ACK or
peer-delayed cleanup alone must not block newer healthy-source upserts.
Persist release context (expected URLs/removals, full digests, connector ID,
revision) before emission. Do not send differing retain sets for the same
already-ACKed revision: the existing connector rejects that with 409.
No generic SDK ACK/replay engine, new connector protocol, busy retry or
coordinator is introduced. Native pages and Backstage polls remain the only
ingestion path; earlier marks can defer cleanup until a subsequent full scan.
Qualify interrupted application and uncertain cursor delivery using supported
platform recovery before the pilot is accepted.

For isolated pilot validation, package compatible ordinary/native test artifacts
that understand the retained source records before replacing an existing lab
provider. This is not shipping rollout, publication or product qualification. No automatic migration of private native state is implied.

**Rationale:** The selected nonshipping pilot must exercise native paging while
preserving its existing conditional retention/recovery protocol. A direct-
mutation wrapper would bypass the accepted lifecycle.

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
TechDocs URLs, identity tuples and names. The shared major-release compatibility
boundary is already defined by RHIDP-18847; this profile supplies consumer
migration evidence rather than deferring a decision to that closed story.

Category values are `model-server`, `mcp-server`, and `skill`. Preserve existing
kind/type and unrelated source annotations, with SDK metadata written last.
Every asset's `rhdh.io/ai-asset-source` equals its passive Location's canonical full ref
and that Location's `rhdh.io/ai-source-ref`; validate Locations separately with
`validateSourceLocation`. All have `spec: {}` and no AI asset trio or targets.

The Location name recipe is `ai-source-` plus the first 40 lowercase
SHA-256 hex characters of UTF-8 `JSON.stringify(tuple)` with no extra whitespace.
Tuples are `["model-catalog", configId]`, `["mcp-registry", "mcpRegistry"]` for
the one supported reserved registry instance, and
`["skills", configId, sourceType, sourceId]`. Skills uses its configured namespace;
the other profiles use `default`. This separates configs without embedding
URLs/credentials and remains stable through rollback.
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
  whole-instance completion. Separate source application progress from deferred
  release, preserving durable recovery/OCI visibility through multiple updates.
- **Risk:** saved native marks precede mutation delivery → qualify supported
  recovery before adoption; never infer delivery from cursor presence.
- **Risk:** independently versioned dynamic plugins use an incompatible host →
  verify ai-integrations dependencies, native options, passive Locations and
  rollback packaging against its target Backstage level before activation.

## Migration Plan

This PR changes planning ownership and adoption profiles only. No live catalog/store/config
migration occurs. [Tasks](tasks.md) specify later runtime qualification and
rollback work; [acceptance checks](acceptance-checklist.md) verify planning.
The previous review history remains append-only in the Boost journal, with
provenance recorded in this change's own journal. The relocation preserved prior
profiles; subsequent maintainer grill-me refined completeness, healthy-source
progress, cursor compatibility and native pacing. These are future code
requirements, not runtime changes delivered by this PR.

## Open Questions

1. **OCI pilot pagination boundary — specified:** D16 requires multiple native
   pages over a durable bounded observation. Connector discovery paging alone
   does not qualify the pilot. Implementation proves stable-view recovery and
   conditional OCI visibility/retention safeguards; RHIDP-18846 is not reopened.
2. **Source-capability follow-up:** RHIDP-18849 defines the OGX profiles with
   accepted limitations (D6/D7/D11). RHIDP-18850 defines the ai-integrations
   profiles with accepted safe limitations (D12–D17). The model-catalog bridge
   version gap is an accepted limitation in D12. MCP and skills source
   guarantees are accepted at the inventory evidence level with later
   deployment qualification gates.
3. **Detailed rollout and qualification:** D6–D11 define the OGX profiles;
   D12–D17 define the ai-integrations profiles. Concrete deployment
   environments and runtime qualification remain implementation work.
4. **ai-integrations Backstage version gate:** ai-integrations declares
   Backstage 1.54.6 while Boost is at 1.57.4. The native incremental module
   version available to ai-integrations must be verified during implementation;
   a prerequisite upgrade may be required. This is an implementation
   prerequisite, not a specification decision.
