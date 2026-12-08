# Tasks: ai-integrations Provider Adoption

<!-- After each completed implementation task, commit its verified changes. -->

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

## 4. Model-catalog provider native adoption

- [ ] 4.1 Implement the native adapter/registration for each `ModelCatalogResourceEntityProvider:<config.id>` using `around(burst)` and a single successful `next` page; preserve discovery/auth targeting the receiving `config.id` plugin
- [ ] 4.2 Adapt the KServe source service's inventory-completeness gate: `/list` returns 503 before initial complete enumeration and after collection failure/incompleteness, 200 only for trustworthy complete observations; preserve its successful wire shape, distinguish established optional-kind absence from transient failure, and keep workload Ready separate
- [ ] 4.3 Validate `{ uris: string[] }` and consumed `ModelCatalog` shape; HTTP/transport/parse and failed detail reads yield no final page, individually fetched unmappable records log/skip; accept explicit empty only from a completeness-qualified producer, preserve generator projection and use `undefined` for the unexposed version
- [ ] 4.4 Apply SDK category/source/version annotations to model-catalog entities with the builder output taking precedence over copied source annotations; preserve kinds, names, spec overrides, links and model mappings
- [ ] 4.5 Emit the deterministic passive bridge source Location, including on valid empty enumeration, and validate it separately with `validateSourceLocation`
- [ ] 4.6 Honor `/list` 404/503 as logged not-ready/incomplete reported to Backstage; qualify producer/consumer compatibility before native activation, without retry scheduling or successful empty substitution
- [ ] 4.7 Integrate `validateAIAssetMetadata` with the builder's source options and a provider-bound warning callback
- [ ] 4.8 Add producer/consumer and native adapter tests for startup/failed enumeration versus genuine empty, optional-kind absence versus transient failure, workload readiness independence, bridge shape, detail failures versus record rejection, 404/503, registration, metadata/Locations and version absence
- [ ] 4.9 Document model-catalog adoption, bridge evidence/limitations and failed-read/valid-empty behavior in the package documentation

## 5. MCP-registry provider native adoption

- [ ] 5.1 Implement native `McpRegistryEntityProvider` pages, invoking `burst(context)` from `around(burst)`, with existing provider/locationKey `mcp-registry-provider`; complete only at natural registry exhaustion, never a truncated source window
- [ ] 5.2 Replace in-memory buffering/checkpoints with an opaque native cursor containing source continuation, visited cursor values and nonsecret source/traversal configuration identity; reject incompatible resume pending qualified supported fresh enumeration, excluding native pacing/equivalent secret rotation, with no second checkpoint store
- [ ] 5.3 Retire native `maxEntries` with a migration warning and remove legacy end-window soft stops; enumerate to natural source end across Backstage bursts without an all-page buffer, whole-scan cap failure or required entry-count cursor
- [ ] 5.4 Build AI asset version annotations from raw `serverDoc.version`, preserving raw MCP annotations, raw-version-derived entity names, kind/type and mapping behavior
- [ ] 5.5 Emit/validate the passive registry Location and matching source annotations, retaining the Location through valid empty completion
- [ ] 5.6 Preserve filters/allowlist, mapping isolation and truthful sync-status annotation; remove cached fallback without claiming platform last-good retention, and report failed client/envelope/cursor reads incomplete
- [ ] 5.7 Integrate metadata validation with matching source options and provider-bound warnings
- [ ] 5.8 Add tests for multi-page/restart recovery beyond the old 5,000-entry cap, compatible native pacing changes versus incompatible source/filter/mapping changes, repeated/expired cursors, mapping rejection/removal, metadata/Locations and raw version identity
- [ ] 5.9 Document native MCP configuration/migration: source `pageSize` retained, `maxEntries` and exact `pageLimit` retired with warnings, native burst/rest options replacing provider limits/pacing, cursor compatibility, removed cache fallback, supported fresh-scan recovery and no provider retries

## 6. SkillsCatalogProvider adoption — nonshipping OCI pilot (GATED)

**Gate:** Tasks 6.1–6.10 are pilot-only proposals, not shipping or coding-story
commitments. Maintainer acceptance of D16/D17 and this pilot task group is
required before creating their implementation stories or activating the pilot.
Planning merge alone completes none of them and does not ship skills/OCI/NPX.
The originating `oci-npx-skills-registry-demo` change owns the existing skills
capability. Canonical reconciliation with that owner is deferred until explicit
pilot acceptance and a separate shipping commitment; these pilot tasks do not
claim or promote its canonical specification.

- [ ] 6.1 Implement native page emission over stable source target views plus Locations, invoking `burst` from `around` and removing direct provider mutations/legacy scheduling; preserve provider name, asset identity and per-source conflict keys
- [ ] 6.2 Adapt the existing source reconciliation store to durable target views/revisions, separating undelivered application recovery from deferred removal/release obligations across all prior applied views; reconstruct native context after restart without private tables, and allow newer views once upserts are applied/visible despite outstanding cleanup
- [ ] 6.3 Migrate skill source annotations to canonical Location refs while preserving OCI/NPX URI/digest annotations, TechDocs URLs and identity tuples
- [ ] 6.4 Emit one deterministic passive Location per complete skills config/type/source tuple in the configured namespace; validate separately, preserve through ready-empty completion, and prevent cross-config/invalid-name collisions
- [ ] 6.5 Adapt source-specific recovery/release safeguards: retain accumulated full digests/expected URLs/removals until complete-scan and processed-visibility checks pass, coalesce into the latest eligible current-ready OCI ACK, preserve obligations on 409/failure without blocking newer applied-source work, and retain collision/duplicate-owner checks; no early release or generic ACK queue
- [ ] 6.6 Preserve partial upserts and failed/loading committed data; emit healthy ready-source v2/v3 updates while a peer remains incomplete even with the saved cursor at that peer, keeping each replacement view at its own boundary; retain provider-wide completion/removal barrier and unchanged-ready marking
- [ ] 6.7 Replace legacy `resolveVersion` display fallback with `buildVersionAnnotations(record.version or undefined, sourceOptions)` and metadata validation with matching source options; retain full artifact digest/URI identity separately and add before/after compatibility fixtures
- [ ] 6.8 Test native multi-page/burst/restart, undelivered application recovery, healthy A v1→v2→v3 while B remains failed and cursor is at B, retention of all prior visible content through restart/peer recovery, failed/409 ACK without ingestion freeze, partial/ready-empty safety, visibility/removal ordering, collisions and Locations
- [ ] 6.9 Document the nonshipping pilot's bounded observation/native paging distinction, application versus deferred-release recovery, healthy-source progress during peer failure, whole-instance removal barrier, retained-content capacity behavior, metadata migration and existing OCI/NPX protocols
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
- [ ] 7.2 After 7.1/7.3, test per-provider cutover/rollback and final ordinary baseline, producer/consumer completeness compatibility, metadata/Locations, MCP fresh traversal/config mismatch and cold ordinary rollback beyond the legacy cap, and mark-before-delivery recovery; distinguish restart from separately qualified re-adoption
- [ ] 7.3 Package native host integrations for independent dynamic plugins with dependencies/services/migrations, native options and schedule mappings, target ai-integrations Backstage qualification or prerequisite upgrade, and host-startup fixtures including passive Locations
- [ ] 7.4 Update package migration/code documentation and consolidate runtime-delivered model-catalog/MCP behavior into ai-integrations canonical destinations `workspaces/ai-integrations/openspec/specs/ai-model-server-entity-provider/spec.md` and `workspaces/ai-integrations/openspec/specs/mcp-registry-provider/spec.md` after code delivery (planned destinations subject to ai-integrations maintainer confirmation, not files created here); reconcile originating ai-integrations changes (`ai-model-server-api-kind`, `mcp-registry-provider`) and this profile, obtaining explicit acceptance from the originating capability owners before canonical writes/sync/archive, without creating a parallel permanent adoption capability or assuming these changes are already canonical specs
- [ ] 7.5 Before native adoption, implement/qualify ordinary rollback artifacts retaining adopted metadata/Locations and bridge completeness safety; MCP full replacement must enumerate the complete scope or withhold incomplete publication even after cold restart beyond the old cap; document artifacts/recovery limits without a runtime toggle
