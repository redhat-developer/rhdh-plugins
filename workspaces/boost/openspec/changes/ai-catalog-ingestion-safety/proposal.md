# Proposal: AI Catalog Ingestion Safety

## Why

[RHIDP-18848](https://redhat.atlassian.net/browse/RHIDP-18848) specifies the
minimum failure behavior needed to deliver
[RHDHPLAN-1507](https://redhat.atlassian.net/browse/RHDHPLAN-1507): correct
incremental additions/updates/deletions, contextual record-error isolation,
and reuse of the existing Backstage catalog infrastructure. The feature keeps
its Dev Preview designation; it does not introduce a new ingestion subsystem.

The maintainer confirmed a smaller mandatory contract during grill-me. A
mandatory obligation must follow an explicit minimum feature requirement or
necessary correctness. Optional protection and a reference provider's recovery
protocol do not automatically become shared SDK requirements.

The merged RHIDP-18843 through RHIDP-18847 changes are planning baselines, not
claims of runtime implementation. This change includes narrow reconciliation
of sibling references affected by the confirmed safety decisions. No
implemented specification under `openspec/specs/` is changed.

## What Changes

- Define complete versus failed/incomplete enumeration for a provider's whole
  ownership scope. Source data may come from APIs, configuration, or another
  documented source contract.
- Log and skip individual malformed records while continuing valid peers.
  Backstage owns catalog processing and reconciliation outcomes; the SDK does
  not guarantee last-good retention for an entity an adapter omits.
- Report failed attempts to Backstage and normally wait for its next scheduled
  poll or native invocation. Providers do not implement retry loops, sleeps,
  retry budgets, jitter, or another scheduler.
- Allow legitimate removals, including all assets, after complete enumeration
  or supported explicit deletion signals. Existing platform removal guards
  are optional adoption/deployment policy, not a mandatory SDK veto.
- Require a safe supported recovery path using existing facilities: resume
  trustworthy state or re-enumerate when appropriate. Additional source
  protocols remain conditional on concrete adoption needs.
- Leave replica coordination entirely to Backstage. No SDK/provider leader
  election, replica-transfer protocol, custom locking/fencing, or second loop.
- Keep configured passive source Locations even when their asset sets are
  empty. A failed collection read is not a successful empty collection.

## Capabilities

### New Capabilities

- `authoritative-completion`: Complete ownership-scope enumeration versus a
  failed/incomplete collection read.
- `record-error-isolation`: Per-record rejection, safe diagnostics, valid-peer
  progress, and normal Backstage processing/reconciliation behavior.
- `source-failure-resilience`: Safe failed attempts with platform-owned polling.
- `removal-safety`: Normal ownership-scoped deletions and passive Location
  retention, with additional platform guards optional.
- `crash-recovery-boundaries`: Supported platform/source recovery outcomes;
  no universal SDK replay or acknowledgment subsystem.
- `replica-coordination-safety`: Exclusive Backstage coordination and existing
  catalog ownership boundaries, not an additional coordination feature.

### Modified Capabilities

Narrow planning-reference reconciliation in the lifecycle and SDK changes as
needed by this confirmed scope. No implemented capability is changed here.

## Canonical Touchpoints

Change type: **docs-only** planning. No PRD, ADR, runtime code, or implemented
`openspec/specs/` document is modified. Metadata/version/public API decisions
remain with RHIDP-18844/RHIDP-18845/RHIDP-18847.

## Non-Goals

- Runtime implementation, provider rollout, package publication, or coding
  Jira creation. Active future tasks remain unchecked for later 1:1 mapping
  under RHIDP-18842 after adoption prerequisites.
- SDK-managed last-good entity stores, mandatory percentage/empty-source
  vetoes, generic tombstone history, or universal source acknowledgment queues.
- Provider/SDK retry and replica-coordination mechanisms.
- Concrete adoption profiles and source-specific storage/protocol decisions
  owned by RHIDP-18849/RHIDP-18850. Existing OCI/skills safeguards remain reference
  evidence and are not removed by this planning work.
- New configuration/schema scaffolding, canonical-spec promotion, or stretch
  load/SLA/disconnected qualification.

## Impact

The six capability areas document the smaller minimum boundary. Canceled
obligations and task IDs are struck through as history, not marked completed.
There are no TypeScript, dependency, runtime configuration, or package changes.
