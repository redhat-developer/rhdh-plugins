# Design: AI Catalog Ingestion Safety

## Canonical Touchpoints

Change type: **docs-only** planning. No runtime code, PRD, ADR, dependency,
configuration, or implemented `openspec/specs/` behavior is changed. The
[implemented OGX specification](../../specs/ogx-entity-provider/spec.md)
remains the release behavior reference. Normative revisions to the earlier
lifecycle/SDK planning contracts and adoption handoff apply the confirmed
minimum consistently. The proposal enumerates those revisions; metadata,
version, and public API contracts are unchanged.

## Context and traceability

[RHDHPLAN-1507](https://redhat.atlassian.net/browse/RHDHPLAN-1507) requires a
versioned provider SDK, correct additions/updates/deletions relative to source
state, individual record-error isolation, and reuse of the existing catalog
subsystems. It retains Dev Preview QoS. Full load/SLA/disconnected qualification
remains stretch.

[RHIDP-18848](https://redhat.atlassian.net/browse/RHIDP-18848) elaborates that
minimum. The maintainer confirmed that an elaboration becomes mandatory only
when an explicit minimum criterion or necessary correctness justifies it.
Reference implementations and optional protection do not independently expand
product scope. Earlier review history remains in the append-only journal;
the confirmed decisions below supersede broader planning policies.

| Area                         | Minimum justification                                                                   | Additional policy boundary                                                               |
| ---------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Record errors                | Explicit contextual log/reject/continue requirement                                     | No universal SDK last-good retention guarantee/store                                     |
| Complete versus failed reads | Necessary for correct incremental deletions with native mark/sweep                      | No parallel SDK scan/mark database                                                       |
| Poll failures                | Safe unsuccessful attempt; no outage-as-empty replacement                               | Next Backstage invocation is normal; no provider retry machinery                         |
| Deletions                    | Explicit additions/updates/deletions/tombstones contract                                | No mandatory 100% veto or SDK percentage-guard implementation                            |
| Recovery                     | Supported synchronization must recover without silent permanent loss or unsafe sweeping | Mechanism selected for the actual source/platform path, not a universal replay/ack queue |
| Replicas                     | Existing platform scheduling and catalog ownership                                      | All coordination remains Backstage-owned, even when a gap is found                       |

The merged RHIDP-18843–18847 artifacts are reviewed planning inputs. Their draft
metadata and unchecked future tasks do not claim runtime implementation.

## Platform evidence and limitations

The evaluated native candidate remains module **v0.9.1**, identified in the
[accepted lifecycle evidence](../ai-catalog-incremental-ingestion/design.md#context).
Its published [package](https://registry.npmjs.org/@backstage/plugin-catalog-backend-module-incremental-ingestion/-/plugin-catalog-backend-module-incremental-ingestion-0.9.1.tgz)
was inspected at `dist/index.d.ts`, `engine/IncrementalIngestionEngine.cjs.js`,
`database/IncrementalIngestionDatabaseManager.cjs.js`, and
`module/WrapperProviders.cjs.js` under `dist/`:

- `next()` returns entity payloads, a cursor, and completion. Only emitted
  entities are marked; there is no public mark-only/retain-prior-ref field.
- A previously tracked entity omitted throughout a completed scan can be swept.
  A record's rejection does not trigger a special native last-good lookup.
- The optional `rejectRemovalsAbovePercentage` and
  `rejectEmptySourceCollections` guards use current provider-wide mark counts,
  including Locations. They do not promise per-source asset-only protection.
- Marks/cursor are persisted before the page mutation. Resume from those records
  alone is not proof of replay of an undelivered page. Keep this limitation
  visible and assess the supported recovery path in the adoption profile.
- The module owns scheduling, backoff, mutations, marks, and reconciliation.

Installed catalog-backend **4.0.6** distinguishes envelope rejection from later
processing failure. `connectEntityProviders` validates mutation envelopes;
one invalid envelope can reject the mutation. After admission, processing can
retain prior processed output while recording an error (`DefaultProcessingDatabase`
and `performStitching`). These observations explain the accepted boundary;
they do not create a new SDK retention mechanism or qualify another host version.

The ai-integrations
[`SkillsCatalogProvider`](../../../../ai-integrations/plugins/catalog-backend-module-skills-catalog-provider/src/SkillsCatalogProvider.ts)
has source-specific durable pending mutations and acknowledgments. That is
existing reference evidence for its adoption profile, not a universal SDK
algorithm. Under the [provider inventory](../ai-catalog-provider-adoption/provider-inventory.md),
NPX-backed skills are in the 2.2 shipping cohort and OCI-backed skills remain a
nonshipping demo (2026-12-08 correction).
No existing runtime safeguard is removed by this documentation change.

## Decisions

### Decision 1: Complete enumeration is scoped to the registered provider

All configured sources and required pages must be enumerated before native
`done: true`. Configuration sources need no fictitious remote API request.
Configured passive Locations are represented in each completed scan. Rejection
of one malformed record does not make an otherwise complete collection read
incomplete. Completion does not assert that every emitted entity was processed
successfully by the catalog.

A transport, collection parsing, or remaining-page failure is different:
report it through the platform path; do not return false completion. Native
valid pages may already have been submitted. Ordinary full providers withhold
an incomplete replacement instead of constructing a required last-good cache.

### Decision 2: Record failures use normal catalog outcomes

Catch/log/skip each malformed record, continue valid peers and pages, and emit
valid Backstage envelopes. Include safe provider/source context and identity
when available, without raw tokens or unfiltered payloads.

The SDK does not preserve every prior representation itself. Backstage may keep
prior processed output after an admitted entity fails processing. When an
adapter omits an entity from a completed native/full observation, normal
reconciliation may remove that prior entry. Ordinary delta omission does not
itself remove an entry. These outcomes are accepted; unknown identity does not
require a lookup store, freeze all removals, or prevent scan completion.

### Decision 3: Wait for the next Backstage-scheduled poll

After an unsuccessful collection attempt, report the failure/incompleteness
and return control. Backstage owns the next scheduled poll/native invocation
and any native backoff. Providers and the shared SDK add no retry loops,
sleeps, timers, retry budgets, jitter, or second scheduler. This is the normal
path, not a fallback after local retry attempts are exhausted.

HTTP 429/5xx responses are unsuccessful attempts, not successful empty pages.
Source-specific timing/configuration constraints belong to adoption using
existing platform/client capabilities; no generic Retry-After engine is
promised. Native pagination within a successful burst is normal enumeration,
not an extra retry mechanism. Generic observation-history storage is likewise
outside this shared minimum; source change detection follows accepted contracts.

### Decision 4: Legitimate deletions can remove all assets

Complete valid enumeration, or supported explicit source deletion signals,
permits normal ownership-scoped removals, including the entire prior asset set.
Configured passive Locations remain; they do not justify false completion of
a failed source. A source deconfiguration follows the profile's normal platform
ownership/reconciliation path, not an assumed Location-deletion cascade.

There is no mandatory SDK percentage guard, unconditional empty-source veto,
retained-baseline ledger, or new guard configuration surface. Adoption may
choose existing platform protections and document their actual semantics.
Tombstones map to removals rather than active entities. No generic SDK tombstone
history, ordering ledger, or acknowledgment store is required. Concrete source
protocol obligations remain conditional on a provider that actually needs them.
Catalog idempotency is not a source-ordering rule.

### Decision 5: Recovery specifies supported outcomes

Use existing facilities for a documented, tested safe recovery path: trustworthy
resume or fresh enumeration where supported. Exceptional full enumeration is
compatible with normal incremental operation. Incomplete checkpoints are not
proof of complete enumeration or delivered mutations.

Legacy mutation-before-cursor ordering can cause an identical delta to be
processed again on a later poll; normal catalog upsert/removal semantics cover
that replay. Native ordering differs as recorded above. A real risk of permanent
silent change loss or destructive reconciliation in a claimed supported path
still needs mitigation. It is addressed in platform/adoption work, not by
inventing a universal SDK recovery engine. No guarantee about every hypothetical
crash window or unsupported deployment is added here.

Rejected adapter-owned tokens can be cleared through the accepted SDK contract;
that operation starts no fetch. The supported reset/re-enumeration occurs on a
later Backstage-scheduled invocation. Native state remains module-owned.
Existing source-specific pending-delta/acknowledgment protocols stay conditional
and must be preserved where their actual source contract needs them.

### Decision 6: Replica coordination stays entirely in Backstage

Use stable provider identity, existing catalog ownership, and supported global
Backstage scheduling. The native module owns its task; adapters add no competing
loop. Providers and the SDK never implement leader election, replica-state
transfer, custom distributed locks/fencing, or equivalent coordination, including
as a workaround for a platform gap. Source-specific tokens/protocol state are
not a replica-transfer feature. Provider identity changes and supported topology
qualification remain adoption concerns.

### Decision 7: Minimum contract and conditional work remain separate

| Mandatory shared outcome                                           | Conditional or optional work                                                  |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Valid-peer ingestion and safe diagnostics                          | Last-good retention already supplied by platform behavior; no added SDK store |
| No destructive reconciliation from failed/partial collection reads | Optional existing platform removal guards                                     |
| Correct normal deletions, including valid empty results            | Concrete source event-order/acknowledgment protocols when needed              |
| Safe supported recovery and normal scheduled re-entry              | Specific recovery/storage choices in adoption profiles                        |
| Exclusive Backstage scheduling/coordination                        | Platform fixes/configuration qualification for actual supported paths         |

Load/SLA/disconnected qualification remains stretch. Canceled future tasks and
superseded source entries retain their IDs without active checkboxes. Execution
belongs to SDK and the two workspace adoption changes, each with one coding
story under RHIDP-18842 and unchecked x.y checklist items. Planning evidence
lives in the [acceptance checklist](acceptance-checklist.md), not implementation
tasks.

## Risks and follow-up boundaries

- A malformed record skipped before emission may lose its old catalog entry;
  that is an accepted platform outcome, diagnosed and retried only on a later
  scheduled observation. There is no SDK last-good guarantee.
- Native v0.9.1 persistence is not a delivery acknowledgment. Adoption must
  exercise its real recovery path and address demonstrated unsafe behavior.
- A source needing more than platform polling and normal delta semantics needs
  an explicit profile. The skills provider informs that work without defining a
  universal protocol for every SDK consumer.
- Optional guard configuration, concrete source state, migration/rollback, and
  host compatibility stay RHIDP-18849/RHIDP-18850. This PR implements none of them.
