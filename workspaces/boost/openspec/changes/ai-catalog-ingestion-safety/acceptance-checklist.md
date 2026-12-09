# Acceptance Checklist — RHIDP-18848

Planning evidence for the [proposal](proposal.md), [design](design.md), six
capability specs, and [future tasks](tasks.md). Checked scope decisions record
the maintainer's grill-me answers. They do not mark runtime work implemented.

## Canonical Touchpoints

Change type: **docs-only** planning. No product PRD, ADR, runtime code, or
implemented `openspec/specs/` document is modified. Earlier planning-contract
revisions are enumerated in the proposal; no canonical promotion is included.

## Confirmed mandatory scope

- [x] Every mandatory obligation traces to a minimum RHDHPLAN-1507 criterion or
      necessary correctness; reference implementations do not expand it alone.
- [x] Valid complete enumeration or supported explicit deletions can remove all
      assets. Additional existing platform guards are optional profile policy.
- [x] Failed/incomplete collection reads do not authorize destructive
      reconciliation; normal recovery waits for a later Backstage invocation.
- [x] Providers/SDK add no retry loops, sleeps, retry budgets, jitter, or second
      scheduler. Backstage owns scheduling and native backoff.
- [x] Individual malformed records are logged/skipped while valid peers
      continue. Normal Backstage outcomes, including possible removal of a
      skipped prior entry, are accepted without an SDK last-good store.
- [x] Supported recovery uses existing facilities; source-specific replay/ack
      protocols remain conditional, not universal SDK machinery.
- [x] Replica coordination belongs entirely to Backstage, including when
      platform gaps are discovered. No provider leader election, custom
      locking/fencing, replica transfer, or parallel lifecycle engine.

## Artifact acceptance

- [x] The six specs, design, and active future tasks consistently express the
      confirmed smaller contract, including the malformed-record/failed-read
      distinction and configured passive Location retention.
- [x] Affected lifecycle/SDK references agree; metadata, version, and public
      signatures are not silently redesigned.
- [x] Canceled obligations/IDs are struck through and excluded from active
      coding checkboxes; all remaining future tasks are unchecked.
- [x] Native module evidence and actual limitations remain recorded without
      claiming unprovided APIs, delivery guarantees, or runtime qualification.
- [x] No runtime code, package publication, new configuration/schema scaffolding,
      canonical-spec promotion, or coding Jira creation is included.

## Local quality gates

- [x] Workspace OpenSpec validation passes: `yarn openspec:validate`.
- [x] Prettier passes: `yarn prettier:check`.
- [x] Relative links and heading fragments resolve in all changed artifacts.
- [x] Scenario steps are testable assertions and journal history is append-only.
- [x] Active/canceled task counts and references match the revised artifacts.

## Later acceptance

- [x] Fullsend review cycle has no further findings warranting changes after
      the scope adjustment.
- [x] Independent OpenSpec audit after grill-me and review is complete.
- [ ] Maintainer accepts the final revised artifacts for merge.

Review disposition: Fullsend reviewed `9a4a1e9886` on 2026-12-05. Remaining
authorization, history-formatting, journal-event and commit-history suggestions
were assessed as requiring no further contract changes. This records the
maintainer-directed review disposition, not a claim of bot approval. The
maintainer completed a sanity check and authorized the audit cycle; final
post-audit acceptance remains pending.

Audit evidence: [Fullsend audit of `23f78f9584`](https://github.com/redhat-developer/rhdh-plugins/pull/5818#issuecomment-7446520910),
2026-12-05: zero critical findings and zero warnings. Its two suggestions concern
historical journal counts already corrected by a later append-only entry; no
further correction is needed. Active requirements, scenarios, future task counts,
cross-references and sibling ownership were independently verified. No future
implementation task is completed by this planning acceptance.

## Implementation-ownership handoff — December 9

Issue #5875 supersedes the 24 active entries in [tasks.md](tasks.md); each
entry names its SDK, Boost adoption (B) and/or ai-integrations adoption (A)
destination and the safety cases it must preserve. The eight entries already
REMOVED FROM SHARED MINIMUM keep their canceled history. **0 active local
implementation tasks remain**; that means delegated, not implemented. The only
conditional disposition is source-specific deletion/tombstone translation
(4.3), which applies only to a profile that supports explicit deletions. No
safety minimum, retry/coordination boundary or OCI qualification level
changed. The earlier "1:1" wording in the proposal and design describes their
own revision; the current model is one coding story per workspace-qualified
execution change. This ownership edit used targeted local checks, not a new
independent audit.
