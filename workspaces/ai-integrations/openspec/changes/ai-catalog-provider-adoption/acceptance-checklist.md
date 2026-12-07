# RHIDP-18850 Acceptance Checklist

These checks verify this workspace's planning artifacts. Future implementation
tasks remain unchecked. Shared inventory, OGX acceptance and earlier audit
evidence remain with the Boost change; they do not certify this new local change.

## Provider profile verification

These checks accept planning evidence, not future runtime implementation.
Checked items AC-1–AC-11 record the author's local verification only, not
independent review, audit or maintainer sign-off. Item AC-12 is the separate
maintainer acceptance gate. The merged shared contracts are inputs; final
ai-integrations profile acceptance remains pending. Prior review evidence
remains historical in the Boost journal/checklist.

- [x] AC-1 Verify all three ai-integrations profiles against the actual provider
      implementations, their tests, configuration, and ai-integrations
      conventions (design D12–D17).
- [x] AC-2 Verify the model-catalog profile maps the bridge two-step protocol to
      a single-page enumeration distinguishing failed detail reads from record
      rejection, bridge response verification against consumed `ModelCatalog`
      types, and the version-gap safe limitation (D12/D13).
- [x] AC-3 Verify the MCP-registry profile maps cursor pagination to native
      multi-page enumeration, replaces in-memory state with native persistence,
      and preserves per-entry isolation and loop detection (D14/D15).
- [x] AC-4 Verify the SkillsCatalogProvider profile dispositions every existing
      safeguard as retained/replaced/adapted, preserving pending-delta replay,
      partial/ready completion barriers, native multi-page OCI views, OCI
      acknowledgments, cross-source collision detection, and visibility checks
      (D16).
- [x] AC-5 Verify metadata/version/source annotation compliance for all three
      providers, including source annotation migration, version input sources,
      and passive Location emission (D17).
- [x] AC-6 Verify cutover/rollback for all three providers, including identity
      preservation, durable-state continuity for skills, fresh MCP traversal,
      and retained metadata/Locations on rollback.
- [x] AC-7 Verify failed-read versus valid-empty safety for all three providers
      against the RHIDP-18848 minimum contract.
- [x] AC-8 Verify all new implementation tasks have unique x.y IDs, remain
      unchecked, and describe code, associated tests, or code documentation.
      Confirm no duplicate with the 20 existing OGX tasks or four superseded
      version-adoption placeholders.
- [x] AC-9 Verify the diff contains no runtime/config/package/canonical changes,
      generated schema/config scaffolding, or expanded stretch scope.
- [x] AC-10 Verify RHIDP-18850 deferral language is updated across all artifacts
      and current owning-artifact deferrals are closed; earlier
      checkpoints/journals remain history.
- [x] AC-11 Complete formatting, OpenSpec validation, relative-link, task-ID, and
      journal checks against the revised artifacts and record actual evidence.
- [ ] AC-12 Obtain maintainer acceptance of the final ai-integrations
      profiles/tasks; no final profile, feature-architect, or merge approval is
      implied.

## Relocation verification

- [x] AC-13 All 33 ai-integrations task IDs/text are preserved in this change;
      Boost retains its 20 OGX tasks and no duplicate active task owners.
- [x] AC-14 The nine requirements and 29 scenarios preserve the prior behavior;
      all source/shared-contract links resolve from the new workspace.
- [x] AC-15 Shared version-adoption supersession links point to this change's
      tasks and design; inventory/cohort/OGX links remain in Boost.
- [x] AC-16 Both workspaces pass formatting; Boost and the relocated change
      pass OpenSpec; ai-integrations type check runs as required by its AGENTS.md.
- [x] AC-17 Existing journals are append-only; this local journal records origin,
      relocation and review dispositions without claiming a new audit result.

## Remaining acceptance

Maintainer sanity check, grill-me, independent audit and final profile approval
remain pending. [Audit status](audit.md) is explicitly pending. No production
readiness, runtime migration or completion of implementation tasks is implied.

## Current local verification

The relocation preserves all 33 ai-integrations task IDs/text and all nine
requirements/29 scenarios (only resolved link destinations changed). Boost
retains its 20 unchanged OGX tasks and unchanged OGX behavioral requirements;
shared version semantics retains 15 unchecked tasks. All future implementation
tasks remain unchecked.

Formatting passes in both workspaces; ai-integrations `yarn tsc` passes. Boost
OpenSpec validation passes 21/21; the ai-integrations adoption change passes
1/1. Full ai-integrations validation reports 6/11 passing with five failing
legacy changes. A clean HEAD snapshot has the identical five failures and
issue payloads (5/10 passing before adding this valid change), so they are
inherited rather than relocation regressions. No unrelated specs are repaired.

The relocation check resolves 168 local links/fragments and checks 39 external
URL strings for syntax, proves no runtime/package/canonical changes, and
verifies existing journal prefixes. This is local verification, not independent
audit or maintainer approval. Audit freshness remains pending in `audit.md`.
