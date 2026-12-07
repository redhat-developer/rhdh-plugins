# ai-integrations Provider Adoption Implementation Tasks

**Status: 33 future implementation tasks; planning only.** Tasks 4.1–7.5
retain their pre-relocation IDs. This workspace-local change now owns them;
Boost owns OGX tasks 1–3 in its separate change. There are no missing local
implementation groups. Task IDs name work, not execution order.

After specification acceptance, each in-scope task maps to exactly one coding
story under RHIDP-18842, qualified by the full
`workspaces/ai-integrations/openspec/changes/ai-catalog-provider-adoption/`
path, x.y ID and accepted revision. No stories are created by RHIDP-18850.
Keep every task unchecked through planning merge. Section 6 has an additional
explicit pilot acceptance gate. Reviews, grill-me and audits belong in the
separate [acceptance checklist](acceptance-checklist.md).

## Canonical Touchpoints

Docs-only planning. No runtime/package/canonical files change here. Task 7.4
describes later canonical consolidation after implementation and ai-integrations
maintainer confirmation. Shared contracts remain in Boost and are linked from
[design](design.md#context).

<!-- After each completed implementation task, commit its verified changes. -->

## 4. Model-catalog provider native adoption

- [ ] 4.1 Implement the native adapter/registration for each `ModelCatalogResourceEntityProvider:<config.id>` using `around(burst)` and a single successful `next` page; preserve discovery/auth targeting the receiving `config.id` plugin
- [ ] 4.2 Implement bridge collection/detail failure handling: HTTP/transport/parse failures, including a failed key fetch, yield no final page; individually fetched unmappable records log/skip without a last-good cache
- [ ] 4.3 Validate `{ uris: string[] }` and consumed `ModelCatalog` shape; reject malformed envelopes as incomplete, accept explicit `uris: []`, preserve existing generator projection and use `undefined` for the unexposed model-server version
- [ ] 4.4 Apply SDK category/source/version annotations to model-catalog entities with the builder output taking precedence over copied source annotations; preserve kinds, names, spec overrides, links and model mappings
- [ ] 4.5 Emit the deterministic passive bridge source Location, including on valid empty enumeration, and validate it separately with `validateSourceLocation`
- [ ] 4.6 Implement `/list` 404 not-ready handling as a logged non-completion reported to Backstage; add no retry scheduler or successful empty substitution
- [ ] 4.7 Integrate `validateAIAssetMetadata` with the builder's source options and a provider-bound warning callback
- [ ] 4.8 Add native adapter tests for registration, bridge shape, detail failures versus record rejection, explicit empty, 404, metadata/Location correlation, version absence and annotation projection
- [ ] 4.9 Document model-catalog adoption, bridge evidence/limitations and failed-read/valid-empty behavior in the package documentation

## 5. MCP-registry provider native adoption

- [ ] 5.1 Implement native `McpRegistryEntityProvider` pages with existing provider/locationKey `mcp-registry-provider`; complete only at natural registry exhaustion, never a truncated source window
- [ ] 5.2 Replace in-memory buffering/checkpoints with an opaque native cursor containing source continuation, scan entry count and loop-detection history; qualify burst/restart reconstruction without a second checkpoint store
- [ ] 5.3 Adapt `maxEntries` to an incomplete-scan safety bound: fail before completing a page that exceeds the bound or reaches it with continuation remaining; retain the previous native checkpoint, no sweep, and permit later scheduled resume after raising the bound
- [ ] 5.4 Build AI asset version annotations from raw `serverDoc.version`, preserving raw MCP annotations, raw-version-derived entity names, kind/type and mapping behavior
- [ ] 5.5 Emit/validate the passive registry Location and matching source annotations, retaining the Location through valid empty completion
- [ ] 5.6 Preserve filters/allowlist, mapping isolation and truthful sync-status annotation; remove cached fallback without claiming platform last-good retention, and report failed client/envelope/cursor reads incomplete
- [ ] 5.7 Integrate metadata validation with matching source options and provider-bound warnings
- [ ] 5.8 Add tests for multi-page/native cursor recovery, cap/no-sweep versus natural completion, repeated/expired cursors, mapping rejection/removal, metadata/Locations and preservation of raw version identity
- [ ] 5.9 Document native MCP configuration/migration: `pageSize` retained, `pageLimit` retired with a warning and native time budgets replacing page-count pacing, changed cap/cache semantics, supported recovery and no provider retries

## 6. SkillsCatalogProvider adoption — nonshipping OCI pilot (GATED)

**Gate:** Tasks 6.1–6.10 are pilot-only proposals, not shipping or coding-story
commitments. Maintainer acceptance of D16/D17 and this pilot task group is
required before creating their implementation stories or activating the pilot.
Planning merge alone completes none of them and does not ship skills/OCI/NPX.

- [ ] 6.1 Implement native page emission over stable source target views plus Locations, invoking `burst` from `around` and removing direct provider mutations/legacy scheduling; preserve provider name, asset identity and per-source conflict keys
- [ ] 6.2 Adapt the existing Backstage-database reconciliation store to durable replayable pending target views/revisions; preserve committed/pending/ACK data across cutover, reconstruct native page context after restart, and gate newer source observations until recovery completes without using private native tables
- [ ] 6.3 Migrate skill source annotations to canonical Location refs while preserving OCI/NPX URI/digest annotations, TechDocs URLs and identity tuples
- [ ] 6.4 Emit one deterministic passive Location per complete skills config/type/source tuple in the configured namespace; validate separately, preserve through ready-empty completion, and prevent cross-config/invalid-name collisions
- [ ] 6.5 Adapt all source-specific safeguards to native delivery: durable pending recovery, catalog visibility/removal confirmation, OCI retained-digest ACK/revision/409 behavior, cross-source collisions, duplicate retention-owner config rejection and ordered source finalization; no commit/release from a native mark alone
- [ ] 6.6 Preserve partial upserts and failed/loading committed source data; allow healthy-source upserts while any incomplete source prevents whole-instance completion/removal, and re-emit unchanged ready entities for native marking
- [ ] 6.7 Replace legacy `resolveVersion` display fallback with `buildVersionAnnotations(record.version or undefined)` and matching metadata validation; retain full artifact digest/URI identity separately and add before/after compatibility fixtures
- [ ] 6.8 Test multi-page OCI observation emission across bursts/restart, pending delivery failure before/after native marks, partial/ready/loading/failed and ready-empty behavior, healthy-peer progress, visibility/ACK/409 ordering, collisions, duplicate retention-owner config rejection and Location correlation
- [ ] 6.9 Document the nonshipping pilot's bounded observation/native paging distinction, source-store recovery, whole-instance removal barrier, metadata migration, and retained OCI/NPX protocols
- [ ] 6.10 Package isolated nonshipping OCI pilot host fixtures with required native services/options and a compatible ordinary recovery artifact for source committed/pending/view/ACK state; exercise stop/start and rollback in the pilot tests (6.8) before replacing a lab provider, without product rollout/publication or canonical promotion

## 7. Shipping-cohort cutover, integration, and canonical update

This section applies to **model-catalog and MCP only**. Skills/OCI remains
the isolated nonshipping pilot in section 6; task 6.10 owns its lab wiring and
recovery prerequisites. No production skills rollout or canonical promotion is
part of this task set. Proposed skills display/removal behavior awaits maintainer
acceptance of D16/D17.

Implementation order per shipping provider is metadata/adapter work → **7.5 → 7.1 →
7.3 → 7.2 → 7.4**. Complete the OGX smoke, then the nonshipping OCI multi-page
pilot, before MCP qualification. IDs remain stable for later 1:1 coding stories.

- [ ] 7.1 After 7.5, wire exclusive native registration per provider with existing provider names/locationKeys and remove legacy scheduler registration; preserve config and quiesce all old replicas/in-flight mutations before activation
- [ ] 7.2 After 7.1/7.3, test per-provider cutover/rollback and final ordinary reconciliation baseline, metadata/Location retention and MCP fresh traversal and native mark-before-delivery failure recovery; distinguish normal native restart from separately qualified re-adoption
- [ ] 7.3 Package native host integrations for independent dynamic plugins with dependencies/services/migrations, native options and schedule mappings, target ai-integrations Backstage qualification or prerequisite upgrade, and host-startup fixtures including passive Locations
- [ ] 7.4 Update package migration/code documentation and consolidate runtime-delivered model-catalog/MCP behavior into ai-integrations canonical destinations `workspaces/ai-integrations/openspec/specs/ai-model-server-entity-provider/spec.md` and `workspaces/ai-integrations/openspec/specs/mcp-registry-provider/spec.md` after code delivery (planned destinations subject to ai-integrations maintainer confirmation, not files created here); reconcile originating ai-integrations changes (`ai-model-server-api-kind`, `mcp-registry-provider`) and this profile before sync/archive, without creating a parallel permanent adoption capability or assuming these changes are already canonical specs
- [ ] 7.5 Before native adoption, implement and qualify separately deployable ordinary rollback artifacts retaining adopted metadata/Locations and failed-read safety; document exact artifacts and recovery limits without a runtime legacy/native toggle
