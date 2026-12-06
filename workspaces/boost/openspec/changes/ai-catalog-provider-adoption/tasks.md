# Provider adoption implementation tasks

**Status: Implementation tasks defined for RHIDP-18849 OGX provider adoption;
implementation deferred until sibling contracts are accepted.** RHIDP-18843
supplies the provider inventory, cohort, and pilot inputs. RHIDP-18849 defines
the OGX model and agent provider adoption profiles and their implementation
tasks below. RHIDP-18850 ai-integrations tasks remain deferred.

This file is reserved for RHDHPLAN-1507 implementation work covered by this
change: code that delivers the specified functionality, associated automated
tests, and documentation for the new or changed code. Planning reviews,
evidence gathering, grill-me decisions, specification audits, and planning
acceptance are tracked in the separate
[RHIDP-18843 acceptance checklist](acceptance-checklist.md).

Stories under RHIDP-18839 and RHIDP-18840 establish the shared metadata/SDK and
incremental-ingestion contracts. Those stories define implementation tasks in
their relevant OpenSpec changes. Under RHIDP-18841, RHIDP-18849 and RHIDP-18850
use the accepted shared contracts to refine provider adoption specifications
and the implementation tasks in this change. Final scope and task boundaries
remain deferred until those contracts and profiles are accepted.

Every implementation task has a change-local `x.y` ID. Each task maps to
exactly one coding Jira story, and every in-scope task has one such story, tied
to the OpenSpec change path and accepted revision. Coding stories are created
only after specification acceptance. Planning-checklist IDs are not part of
this mapping.

Implementation tasks remain unchecked when planning specifications merge; mark
them complete only when the specified implementation work and its required
verification are complete. Merging this planning change does not establish
runtime implementation, migration, qualification, or readiness to apply this
change.

<!-- After each completed task, commit the changes. -->

## 1. OGX model provider native adoption

- [ ] 1.1 Implement native `AIAssetIncrementalEntityProvider` adapter for
      `OgxModelEntityProvider`: `next()`/`around()` with single-page completion,
      `getProviderName()` returning `ogx-model-entity-provider`, register via
      `incrementalIngestionProvidersExtensionPoint.addProvider()`
- [ ] 1.2 Extend `readOgxEntityProviderConfig` to read `serverVersion` from
      `ai-catalog.entityProviders.ogx.serverVersion`; add `serverVersion` to
      `config.d.ts` declaration; classify version scheme via SDK
      `classifyVersionScheme()`
- [ ] 1.3 Add `rhdh.io/ai-asset-version-scheme` and
      `rhdh.io/ai-asset-version-original` annotations to model entity; migrate
      `rhdh.io/ai-asset-source` from bare `ogx` to Location entity reference
- [ ] 1.4 Emit passive `kind: Location` entity for the OGX model source with
      `spec: {}` and `rhdh.io/ai-source-ref` self-reference matching asset source
      annotation
- [ ] 1.5 Implement failed-read versus valid-empty distinction: failed
      `/v1/models` fetch reports failure without submitting empty entity set;
      valid zero-models response produces one aggregate entity with empty
      `spec.models.available`; malformed individual model entries logged and
      skipped with valid peers emitted
- [ ] 1.6 Integrate SDK `validateAIAssetMetadata()` for model entity validation
      before submission
- [ ] 1.7 Unit and integration tests for model native adapter: registration,
      single-page completion, metadata/version/source annotations, Location
      emission, `serverVersion` config reading, failed-read safety, valid-empty
      handling, per-record isolation
- [ ] 1.8 Code documentation for model provider adoption changes: native
      adapter, `serverVersion` resolution, metadata compliance, safety guarantees

## 2. OGX agent provider native adoption

- [ ] 2.1 Implement native `AIAssetIncrementalEntityProvider` adapter for
      `OgxAgentEntityProvider`: `next()`/`around()` with single-page config-backed
      completion, `getProviderName()` returning `ogx-agent-entity-provider`
- [ ] 2.2 Add `rhdh.io/ai-asset-version-scheme` and
      `rhdh.io/ai-asset-version-original` annotations to agent entities; migrate
      `rhdh.io/ai-asset-source` from bare `ogx` to Location entity reference
- [ ] 2.3 Emit passive `kind: Location` entity for the OGX agent configuration
      source with `spec: {}` and `rhdh.io/ai-source-ref` self-reference; ensure
      Location persists through valid-empty agent enumeration
- [ ] 2.4 Document agent name sanitization/truncation collision risk as an
      accepted limitation with follow-up detection task
- [ ] 2.5 Integrate SDK `validateAIAssetMetadata()` for agent entity validation
      before submission
- [ ] 2.6 Unit and integration tests for agent native adapter: registration,
      single-page config completion, metadata/version/source annotations, Location
      emission, valid-empty config handling, per-agent isolation
- [ ] 2.7 Code documentation for agent provider adoption changes: native
      adapter, metadata compliance, collision limitation, config-backed safety

## 3. Cutover, integration, and canonical update

- [ ] 3.1 Replace direct catalog mutation with native registration for both
      providers in the same module change; verify `getProviderName()` returns
      existing provider IDs for implicit ownership transfer; confirm no period of
      dual entity ownership
- [ ] 3.2 Integration tests for cutover: identity preservation (entity names,
      namespace, `locationKey`), rollback reversal, ownership/provenance
      distinction
- [ ] 3.3 Update canonical OGX specification at
      `openspec/specs/ogx-entity-provider/spec.md` with adopted native
      registration, metadata/version/Location behavior, and safety requirements

## Canonical Touchpoints

Change type: **docs-only** planning. No canonical document updates in this
spec-only change.

- Product PRDs under `specifications/prd/`: **None** modified. RHDHPLAN-1507 and
  RHIDP-18843/RHIDP-18849 define this stage's scope.
- ADRs under `specifications/adr/`: **None** modified. Shared SDK and ingestion
  architecture decisions remain with their owning stories.
- Long-lived specifications under `openspec/specs/`: **None** modified in this
  spec-only change. The
  [implemented OGX specification](../../specs/ogx-entity-provider/spec.md) remains
  the release behavior reference. Task 3.3 specifies a future update after
  implementation; it is not performed here.
