# Acceptance Checklist — RHIDP-18847

This checklist tracks planning acceptance criteria. Each item is independently
verifiable. Implementation tasks are in `tasks.md` with x.y numbering for
1:1 coding-story mapping under RHIDP-18842.

## Specification completeness

- [ ] The design states which contracts are common and which vary by kind/type,
      with supported mappings and validation scenarios (Decision 1)
- [ ] The SDK extends Backstage contracts where needed and does not reimplement
      its ingestion engine (Decisions 5, 7)
- [ ] Public package/export boundaries, dependency direction, compatibility,
      and breaking-change policy are specified (spec: sdk-public-api)
- [ ] Provider conformance includes metadata, version/provenance, per-entity
      isolation, and the approved synchronization boundary
      (spec: sdk-adapter-conformance)
- [ ] Migration-readiness references retain pending catalog
      architect/maintainer approval unless evidence closes it (Decision 9,
      conformance spec)
- [ ] Numbered implementation tasks are individually verifiable and support one
      future coding story per x.y task (tasks.md)

## Sibling deferral resolution

- [ ] RHIDP-18844 (metadata-provenance) validation-routing deferral resolved
      (spec: sdk-validation-contracts, Decision 3 Location separation)
- [ ] RHIDP-18845 (version-semantics) scheme-type and helper-export deferral
      resolved (spec: sdk-version-integration, Decisions 2-3)
- [ ] RHIDP-18845 unified fallback format selected (Decision 3: `0.0.0-unknown`)
- [ ] RHIDP-18845 short hex reclassification settled (Decision 2: 7-12 = commit,
      13-63 = opaque, 64 = digest)
- [ ] RHIDP-18845 compile-time type for scheme settled (Decision 2: string union)
- [ ] RHIDP-18846 (incremental-ingestion) DeltaSyncManager adaptations specified
      (spec: sdk-delta-sync-contracts, Decisions 4-7)
- [ ] RHIDP-18846 cursor disambiguation resolved (Decision 4: purpose discriminator)
- [ ] RHIDP-18846 scan-lifecycle integration specified (spec: scan-lifecycle signals)
- [ ] RHIDP-18846 mark/sweep delegated to native reconciliation (Decision 5)
- [ ] RHIDP-18846 durable CursorStore scoped to adoption profiles (Decision 6)

## Downstream scope boundaries

- [ ] Detailed recovery/replay/deletion policy left to RHIDP-18848
- [ ] Concrete OGX adoption profile left to RHIDP-18849
- [ ] Concrete MCP/other adoption profiles left to RHIDP-18850
- [ ] No production code, package publication, or coding story creation included

## Quality gates

- [ ] OpenSpec strict validation passes
- [ ] Workspace Prettier formatting passes
- [ ] Local-link checks pass for this change and sibling ai-catalog-\* changes
- [ ] Scenario steps are testable assertions only; non-normative notes in prose
- [ ] Tasks numbered x.y, individually verifiable, one future coding story each
- [ ] No files changed under `plugins/` or `packages/`
