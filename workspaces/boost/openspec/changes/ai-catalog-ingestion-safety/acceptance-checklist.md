# Acceptance Checklist — RHIDP-18848

This is planning evidence for the [proposal](proposal.md), [design](design.md)
and six ingestion-safety capability specs. Final maintainer acceptance, an
independent OpenSpec audit, runtime qualification and architect approval are
separate. The [future tasks](tasks.md) remain unchecked and provisional for
1:1 coding stories under RHIDP-18842 after prerequisite contracts are accepted.
Checked specification items record artifact-level review against the accepted
sibling contracts, not runtime implementation or architect approval.

## Canonical Touchpoints

Change type: **docs-only** planning. No PRD, ADR or implemented long-lived
specification is modified. Sibling metadata/version/lifecycle/SDK contracts
are consumed as inputs, not silently rewritten.

## Specification acceptance

- [ ] Authoritative completion requires all configured sources in the ownership
      scope to be authoritatively enumerated before `done: true` or full
      mutation, consistent with the lifecycle contract (RHIDP-18846 Phase 4).
- [ ] Empty-source versus failed-source distinction prevents outage-induced
      mass deletion; matches RHIDP-18844's Location-retention requirement.
- [ ] Per-record error isolation preserves valid peers; skipped/unmappable
      records never imply absence; consistent with RHIDP-18847's entity-scoped
      validation contract (SDK task 3.5).
- [ ] Known/unknown record-identity handling and diagnostic context preserve
      previously committed entities and log actionable information.
- [ ] Source-outage preservation retains committed entities; no removal
      evidence accumulates from failed scans.
- [ ] Rate-limit and transient-error handling uses bounded retry with backoff,
      independent of burst pacing, consistent with RHIDP-18846 Phase 3.
- [ ] Native `rejectRemovalsAbovePercentage` and `rejectEmptySourceCollections`
      are defense-in-depth; per-source asset-only guards, committed-baseline
      retention, and native capability gaps are explicit adoption gates.
- [ ] Passive Locations survive removal guards, outages, and empty results;
      Location retention does not mask empty asset sets or authorize deletion.
- [ ] Tombstone/event-race resolution uses ownership-scoped delta removals,
      source ordering or authoritative revalidation, and idempotent replay;
      catalog idempotency is not claimed to order events.
- [ ] Crash-recovery boundaries are at-least-once with idempotent mutations;
      mid-scan checkpoints do not authorize sweep; expired cursors trigger
      qualified full-scan fallback; native pre-mutation persistence is an
      explicit delivery gap requiring qualification before adoption.
- [ ] Source-acknowledgment ordering requires durable commit before ack;
      pending acknowledgments are replayed before newer data.
- [ ] Replica coordination uses platform `SchedulerService` only; no custom
      distributed coordination; handoff reads from durable state.
- [ ] Minimum safety is separated from stretch load/SLA/disconnected
      qualification; design Decision 7 documents the boundary.
- [ ] Future tasks remain unchecked; x.y IDs map 1:1 to later coding stories.
- [ ] Provider rollout/storage wiring deferred to RHIDP-18849/RHIDP-18850.

## Quality gates

Checked gates record completed local checks. Scenario-discipline audit and
final maintainer acceptance remain separate; these checks do not complete
future implementation tasks.

- [x] OpenSpec validation passes: `yarn openspec:validate`.
- [x] Prettier check passes: `yarn prettier:check`.
- [x] Relative links and heading fragments resolve.
- [ ] Scenario steps are verifiable assertions; governance stays in prose.
- [x] All future task IDs are preserved and unchecked.
- [x] No production code, runtime tests, package publication or coding Jira
      creation is included in this PR.
