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
claims of runtime implementation. This PR revises normative requirements,
scenarios, and future tasks in the earlier RHIDP-18846 lifecycle and
RHIDP-18847 SDK-contract changes to reflect the maintainer's confirmed scope.
The RHIDP-18843 inventory/adoption handoff is reconciled with the same minimum.
These are contract revisions, not just cross-reference corrections. No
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

None under `openspec/specs/`. Earlier planning contracts are revised below;
this does not modify an implemented capability.

## Sibling Planning Contract Revisions

The following earlier planning requirements are revised:

- RHIDP-18846 **Completed scan and reconciliation**: valid complete empty
  enumeration may remove all assets; malformed-record omission follows normal
  catalog outcomes, while failed/incomplete collection reads cannot sweep.
- RHIDP-18846 **Burst pacing for multi-page scans**: unsuccessful attempts
  return control to Backstage; no provider/SDK retry loop is introduced.
- RHIDP-18846 **Restart recovery** and **Stateless burst context**: the adopted
  supported path can resume trustworthy state or freshly enumerate without
  previous process memory. Rejected-token reset starts no immediate fetch.
- RHIDP-18847 **Per-entity isolation and authoritative completion**: contextual
  rejection and valid-peer progress do not require SDK last-good storage or a
  blanket completion veto for individually omitted records.
- RHIDP-18847 **Complete ownership scope and source Locations**: legitimate
  complete-scan/explicit deletions are permitted, including all assets;
  additional existing platform guards remain optional policy.
- RHIDP-18847 **Separate source change-token state**: additional source-specific
  acknowledgment/replay protocols remain conditional, not a universal store.
- RHIDP-18843 **Recovery and deletion constraints remain visible**: preserve
  observed inventory evidence while assessing it against this minimum in the
  later adoption profiles, without implying mandatory last-good SDK storage.

Related design text, the lifecycle acceptance checklist, lifecycle tasks 3.3,
4.3, 5.1–5.4 and 8.3, and SDK task 3.5 are revised accordingly. Task 8.3 tests
registration/global platform scheduling, not Backstage's lock algorithm. All
sibling task IDs remain present and unchecked. Metadata, version, public
signatures, and implemented capabilities are unchanged.

## Canonical Touchpoints

Change type: **docs-only** planning. No PRD, ADR, runtime code, or implemented
`openspec/specs/` document is modified. Metadata/version/public API decisions
remain with RHIDP-18844/RHIDP-18845/RHIDP-18847.

## Non-Goals

- Runtime implementation, provider rollout, package publication, or coding
  Jira creation. This source change delegates execution to SDK and the two
  workspace adoption changes, each with one coding story under RHIDP-18842.
  Their x.y tasks remain unchecked implementation checklists, subject to the
  accepted prerequisites.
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
