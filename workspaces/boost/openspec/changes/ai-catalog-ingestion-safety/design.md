# Design: AI Catalog Ingestion Safety

## Canonical Touchpoints

Change type: **docs-only** planning. No PRD, ADR or implemented
`openspec/specs/` document is modified. Sibling contracts listed in the
[proposal](proposal.md) are inputs; their accepted semantics remain
authoritative.

- Product PRDs under `specifications/prd/`: **None** modified.
- ADRs under `specifications/adr/`: **None** modified.
- Long-lived specifications under `openspec/specs/`: **None** modified. The
  [implemented OGX specification](../../specs/ogx-entity-provider/spec.md)
  remains the release behavior reference.

## Context

[RHIDP-18848](https://redhat.atlassian.net/browse/RHIDP-18848) owns the safety
policy for catalog mutations and entity removals. The accepted lifecycle
(RHIDP-18846), SDK contracts (RHIDP-18847), metadata provenance (RHIDP-18844),
and version semantics (RHIDP-18845) describe the ingestion mechanics, but each
explicitly defers recovery, replay, deletion eligibility, and failure handling
to this story.

**Current safety gaps (grounded in source evidence):**

| Provider                 | Gap                                                                                                                                 | Evidence                                                                                                  |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `OgxModelEntityProvider` | Fetch failure + no cached entity submits `type: 'full'` with empty set, removing all entities                                       | `OgxModelEntityProvider.ts`: try/catch wraps `fetchModels()`; fallback uses `cachedEntity` or empty array |
| `OgxModelEntityProvider` | In-memory cache lost on restart; first post-restart scan with API unavailable produces empty full mutation                          | No durable state; single `cachedEntity` field in memory                                                   |
| `OgxAgentEntityProvider` | No external API call, so no fetch failure risk; but uses `type: 'full'` from static config                                          | Static YAML config; no durability concern                                                                 |
| `DeltaSyncManager`       | Mutation-then-cursor ordering is not atomic; crash between mutation and cursor-set → at-least-once replay                           | `applyDelta()` calls `applyMutation` then `cursorStore.set`                                               |
| `DeltaSyncManager`       | Only `InMemoryCursorStore` exists; no production durable implementation in SDK                                                      | `InMemoryCursorStore` uses `Map<>`                                                                        |
| Skills provider          | Empty `ready` snapshot removes all owned keys; risk if connector returns empty due to transient error while still signaling `ready` | Reconciliation planner: `ready` state → remove absent keys                                                |
| All providers            | No removal-threshold guards in any current provider                                                                                 | Native module v0.9.1 has configurable guards, not yet adopted                                             |
| All providers            | No retry/backoff beyond scheduler interval in OGX providers                                                                         | No `Retry-After` or exponential-backoff logic                                                             |

**Native module v0.9.1 safety capabilities (from pinned package evidence):**

The Backstage incremental module provides configurable guards:

- `rejectRemovalsAbove`: reject removal when count exceeds this percentage of
  the previous committed set.
- `rejectEmptySourceCursor`: reject a scan that would remove all entities when
  the source returned an empty cursor/result.
- Burst backoff on consecutive errors.
- Persisted marks/cursors for mechanical resume after restart.

These guards are platform-provided but require adapter configuration and
adoption. No adapter currently uses them.

**Skills provider crash-safe persistence pattern (reference design):**

The skills `SkillsCatalogProvider` implements a three-phase crash-safe pattern:

1. Persist `PendingDelta` (planned mutations + intended next state) BEFORE
   catalog mutation.
2. Apply delta mutation to catalog.
3. Atomically commit next state and clear pending delta (or save
   acknowledgment).

On restart, `replayPendingDeltas()` replays pending mutations before consuming
newer snapshots. Each source is independently isolated. This pattern is
provider-specific evidence, not a mandated SDK algorithm.

## Goals / Non-Goals

**Goals:**

- Define the minimum safety boundary for authoritative completion, record
  error isolation, source failure handling, removal guards, crash/restart
  boundaries, and replica coordination.
- Ground safety decisions in actual native module APIs and current
  SDK/skills recovery code.
- Identify adapter duties and native-module capability gaps.
- Separate minimum safety (must-have correctness) from stretch qualification
  (load/SLA/disconnected resilience).

**Non-Goals:**

- Production code, TypeScript changes, runtime migration, or package
  publication.
- SDK method/configuration choices (RHIDP-18847).
- Concrete provider adoption profiles and storage wiring (RHIDP-18849/18850).
- Load/SLA/disconnected qualification beyond the minimum-safety boundary.
- Creating coding Jira stories; unchecked future tasks map 1:1 to later
  RHIDP-18842 coding stories.

## Decisions

### Decision 1: Authoritative completion requires all sources

A provider's scan completion signal (`done: true` for native ingestion, full
mutation for ordinary providers) SHALL require every configured logical source
in its ownership scope to have been authoritatively enumerated. A source is
authoritatively enumerated when:

1. The source API was reachable and returned a successful response.
2. All pages were received without transport or parsing error.
3. All configured source Locations are present in the marked set.
4. Invalid records were handled per Decision 2 (error isolation).

**Rationale:** The lifecycle contract (RHIDP-18846) requires that partial scans
MUST NOT trigger sweep. This decision makes that requirement concrete: a
source that failed to respond is not "partially scanned," it is "not
authoritatively enumerated." The distinction prevents the OGX empty-full-
mutation gap from producing accidental mass deletion.

**Gap addressed:** OGX providers currently submit empty full mutations on
fetch failure. The safety policy requires that failed sources preserve their
previously committed entities, not submit them as empty.

### Decision 2: Per-record error isolation preserves valid peers

Individual record processing errors (mapping failures, validation errors,
unmappable structures) SHALL be caught and logged per record. Valid peer
records continue to be processed and submitted. A skipped record never implies
absence; previously committed entities for skipped records remain in the marked
set.

**Known versus unknown identity:** When a record maps to a deterministic entity
reference (known identity), its previously committed entity is preserved on
failure. When a record cannot produce a stable entity reference (unknown
identity), it is logged and skipped without affecting any existing entity.

**Rationale:** The SDK validation contract (RHIDP-18847) requires that the
processor handles one entity at a time and that entity-scoped errors do not
cascade. This decision extends that per-entity isolation to the provider's
source-record processing loop.

**Diagnostic context:** The provider logs record errors with provider name,
source Location reference, entity reference (when known), kind/type (when
available), and failure description. No secret values in diagnostics.

### Decision 3: Failure handling uses preserve-and-retry

Source failures (outages, partial pages, rate limits, transient errors) default
to preserving previously committed entities and retrying on subsequent scan
cycles. The minimum safety boundary is:

- **Source outage:** Preserve committed entities; log the failure.
- **Partial page:** Retain successfully received records; treat scan as
  incomplete; preserve previously committed entities not yet re-enumerated.
- **Rate limit (HTTP 429):** Respect `Retry-After`; apply exponential backoff
  if absent; independent of burst pacing.
- **Transient error (5xx):** At least one retry with backoff; after exhaustion,
  mark source as failed and preserve committed entities.
- **Empty result (HTTP 200, zero records):** Valid enumeration but subject to
  the large-removal guard (Decision 4).

**Stretch (not minimum safety):** Consecutive-failure alerting, automatic
circuit-breaker, offline/disconnected mode, SLA-based degradation. These
remain stretch goals for later qualification.

**Rationale:** Preserve-and-retry is the safest default. It may cause stale
data during outages, but stale data is recoverable; deleted data is not.

### Decision 4: Large-removal guard uses native module capabilities

The native incremental module v0.9.1 provides `rejectRemovalsAbove` and
`rejectEmptySourceCursor` guards. Adapters SHALL enable and configure these
guards rather than implementing competing removal-threshold logic.

For ordinary providers using `type: 'full'` mutations (pre-migration), the
adapter SHALL implement an equivalent guard: compare the new entity count
against the previously committed count before submission, and block the
mutation when the removal exceeds the configured threshold.

**Default threshold:** 100% removal of a source with more than zero previously
committed entities (empty-source guard). Configurable per-provider percentage
thresholds are an adoption-profile concern (RHIDP-18849/18850).

**Passive Location retention:** Configured source Locations survive removal
guards, source outages, and empty results. A Location is removed only when the
source is explicitly deconfigured by the operator. A retained Location does
not by itself authorize asset removals; it records configuration intent.

**Rationale:** Reuse platform-provided guards rather than duplicating them
in the SDK, consistent with the lifecycle decision to prefer native
capabilities. The OGX empty-mutation gap is the primary safety target.

### Decision 5: Crash/restart boundaries are at-least-once

The minimum safety guarantee is **at-least-once delivery** with idempotent
mutations. No atomic exactly-once checkpoint/mutation transaction is required
at the minimum-safety boundary.

**Native ingestion:** The module persists marks before mutation submission.
Crash between marks and mutation → resume replays the page. Safe because
delta upserts are idempotent.

**Legacy delta:** `DeltaSyncManager` persists cursor after mutation success.
Crash between mutation and cursor → replay re-processes from old cursor. Safe
because delta upserts are idempotent.

**Skills pattern:** Persist pending delta before mutation; replay on restart
before consuming newer data. This is a stronger guarantee (crash-safe with
source acknowledgment) but is not required as the minimum-safety baseline for
all providers.

**Expired cursors:** Rejected or expired cursors trigger full-scan fallback.
The expired cursor is deleted from storage before the full scan begins.

**Checkpoint/sweep isolation:** A mid-scan checkpoint does not authorize sweep.
Authoritative completion must be re-established after restart before sweep
runs.

**Rationale:** At-least-once with idempotent mutations is the simplest correct
crash-recovery model that works with both native and legacy paths. It matches
the actual behavior of `DeltaSyncManager` and the native module's resume logic.
Stronger guarantees (exactly-once, pending-delta persistence) are adoption
profile choices.

### Decision 6: Replica coordination uses platform scheduling only

Replicas coordinate through `SchedulerService` with effective `scope: 'global'`.
No custom distributed coordination. The native module creates its own scheduler
task; the adapter does not create a second one.

**Handoff safety:** The new replica reads from durable state (database cursors,
marks, committed sets). It does not inherit in-memory state. Mid-scan crash
handoff follows the crash-recovery contract.

**Duplicate-owner prevention:** Two providers with different
`getProviderName()` values MUST NOT write to the same ownership scope
concurrently. Ownership migration between provider identities is an adoption
concern.

**In-memory state loss:** Provider-local state (cached entities, rate-limit
counters) is lost on handoff. The new replica must not use the absence of
cached state as evidence for empty-mutation submission.

**Rationale:** Backstage's scheduler provides effective global coordination.
Adding custom coordination would contradict the workspace AGENTS.md rule
against building custom scheduling equivalents.

### Decision 7: Minimum safety versus stretch qualification

This change defines **minimum safety** — the correctness boundary that
prevents data loss, accidental deletion, and silent corruption. Stretch
qualification targets are documented but deferred:

| Category             | Minimum safety (this change)               | Stretch (later)                              |
| -------------------- | ------------------------------------------ | -------------------------------------------- |
| Completion           | All sources authoritatively enumerated     | Timeout-bounded completion SLA               |
| Error isolation      | Per-record catch/log/continue              | Structured error aggregation and alerting    |
| Failure handling     | Preserve-and-retry per cycle               | Circuit breaker, offline mode                |
| Removal guards       | Empty-source guard, configurable threshold | Operator override, gradual rollout           |
| Crash recovery       | At-least-once with idempotent mutations    | Exactly-once with pending-delta persistence  |
| Replica coordination | Platform scheduler, durable state          | Active health monitoring, automatic failover |

**Rationale:** Shipping minimum safety unblocks adoption (RHIDP-18849/18850)
without coupling it to stretch goals that require runtime qualification
evidence.

## Risks / Trade-offs

### Risk 1: At-least-once replay increases mutation volume

**Likelihood:** Medium
**Impact:** Low

Crash replay re-submits entities that were already applied. For providers with
large page sizes, this increases mutation volume during crash recovery.

**Mitigation:** Catalog delta mutations are idempotent upserts. The additional
mutations are operationally redundant, not incorrect. If mutation volume
becomes a concern, pending-delta persistence (skills pattern) reduces replays
to exactly the unacknowledged set.

### Risk 2: Preserve-and-retry produces stale data during extended outages

**Likelihood:** Medium
**Impact:** Medium

If a source is unreachable for an extended period, the catalog retains
increasingly stale entities. Consumers cannot distinguish current data from
preserved-during-outage data.

**Mitigation:** Stale-state reporting (source-failure-resilience spec) logs
the outage duration and consecutive failure count. Stretch goals include a
degraded annotation or freshness indicator on affected entities. Stale data is
recoverable; deleted data is not.

### Risk 3: Empty-source guard may block legitimate bulk removal

**Likelihood:** Low
**Impact:** Medium

If an operator intentionally decommissions all assets from a source, the
empty-source guard blocks the removal. The operator must deconfigure the
source or override the guard.

**Mitigation:** The guard is configurable. Operator override is a stretch goal.
Deconfiguring the source removes its Location and all associated entities.

## Open Questions

1. **Native module guard configuration:** Which `rejectRemovalsAbove` and
   `rejectEmptySourceCursor` values should be default versus per-provider?
   Adoption profiles (RHIDP-18849/18850) must supply concrete values.
2. **Stale-entity annotation:** Should preserved-during-outage entities carry a
   degraded/stale annotation? Stretch goal requiring frontend coordination.
3. **Tombstone storage:** Where are tombstone identities stored and for how
   long? Source-specific; adoption profiles must define retention.
4. **Acknowledgment replay scope:** Which providers require the full
   persist-before-mutate pattern versus simple at-least-once? Adoption
   profiles determine this per-provider.
