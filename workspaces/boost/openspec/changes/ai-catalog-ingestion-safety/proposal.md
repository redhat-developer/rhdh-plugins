# Proposal: AI Catalog Ingestion Safety

## Why

[RHIDP-18848](https://redhat.atlassian.net/browse/RHIDP-18848) defines the
safety policy that determines when catalog mutations and entity removals are
safe. The accepted lifecycle (RHIDP-18846), SDK contracts (RHIDP-18847), and
metadata/version semantics (RHIDP-18844/RHIDP-18845) describe what providers
emit, how they page, and what they report as complete, but they deliberately
defer the question of when that completion evidence authorizes deletion and how
failures, crashes, races, and partial results are handled safely. Without this
contract, providers cannot distinguish an empty source from a failed one, a
safe sweep from an unsafe one, or an idempotent replay from a duplicate write.

"Accepted" inputs here means the maintainer-reviewed planning baselines merged
by RHIDP-18843 through RHIDP-18847. Their `status: draft` metadata and unchecked
tasks do not establish implementation or runtime qualification. Later planning
revisions still require review; this change consumes the current baselines.

## What Changes

- Define provider-wide authoritative completion across all configured sources
  and the evidence required before sweep/removal is eligible.
- Specify per-record error isolation: valid peers survive malformed records;
  skipped or unmappable records never imply absence.
- Specify known/unknown record-identity handling, diagnostic context, and
  stale-state reporting.
- Define source failure handling: outages, partial pages, empty results, large
  removals, retries, rate limits, and backoff boundaries.
- Define crash/restart boundaries between mutation, checkpoint, and source
  acknowledgment; expired-cursor recovery; replay/idempotency guarantees.
- Specify tombstone/soft-deletion semantics and event-race resolution.
- Specify replica handoff and duplicate-owner safety.
- Retain configured passive Locations; their presence must not mask an empty
  asset set or authorize deletion.
- Separate minimum safety (must-have correctness) from stretch qualification
  (load/SLA/disconnected resilience).

## Capabilities

### New Capabilities

- `authoritative-completion`: Provider-wide completion evidence, empty-source
  handling, and the conditions under which sweep/removal becomes eligible.
- `record-error-isolation`: Per-record fault isolation, known/unknown identity
  handling, diagnostic context, and skipped/unmappable record policy.
- `source-failure-resilience`: Source outages, partial pages, empty results,
  stale-state detection, rate limits, retries, and backoff policy.
- `removal-safety`: Sweep eligibility, large-removal guards, passive Location
  retention, tombstones, and event-race deletion resolution.
- `crash-recovery-boundaries`: Mutation/checkpoint/source-acknowledgment
  ordering, restart safety, expired-cursor recovery, and replay/idempotency.
- `replica-coordination-safety`: Replica handoff, duplicate-owner prevention,
  and state-transfer boundaries.

### Modified Capabilities

None. No implemented specification is changed by this planning PR.

## Canonical Touchpoints

Change type: **docs-only** planning.

- Product PRDs under `specifications/`: **None** modified.
- ADRs: **None** modified; no ADR directory is introduced.
- Long-lived specifications under `openspec/specs/`: **None** modified.
- Sibling change contracts from RHIDP-18843 through RHIDP-18847 are consumed
  as inputs; their accepted semantics remain authoritative.

## Non-Goals

- Production code, TypeScript changes, runtime migration, or package
  publication.
- Executing future implementation tasks or creating coding Jira stories; unchecked future tasks map
  1:1 to later RHIDP-18842 coding stories.
- SDK method/configuration choices (RHIDP-18847).
- Concrete provider adoption profiles and storage wiring (RHIDP-18849/18850).
- Template, configuration, build scaffolding, or canonical-spec promotion.
- Load/SLA/disconnected qualification beyond the minimum-safety boundary.

## Impact

- `workspaces/boost/openspec/changes/ai-catalog-ingestion-safety/` — this
  change directory (new).
- No runtime code, plugin packages, dependencies, or configuration changes.
