<!-- After each completed task, commit the changes. -->

Implementation targets the RHDH MCP integrations workspace; this repository holds the refinement artifacts and canonical specs. Each checkbox is intended as a verifiable work unit of at most two hours. Split a task before starting if the verified target contracts make it larger. Checked tasks are implemented; all unchecked tasks remain outstanding.

Complete section 1 before fixing implementation contracts. Sections 3 and 4 depend on section 2. Complete the relevant action work before its integration checks in sections 5 and 6; complete those checks before the release documentation and canonical updates in section 7. The supported-build contract and implementation must preserve the scope in [design.md](design.md) and both capability specs.

## 1. Verify the target backend contracts

- [ ] 1.1 Record the target RHDH build, Backstage/action-registry version, RBAC and Adoption Insights package versions, MCP integration baseline and supported database matrix in a compatibility document; identify discrepancies from the inspected source snapshots.
- [ ] 1.2 Capture RBAC role/discovery API fixtures, including membership/metadata, permission definitions, condition-rule schemas, empty/hidden role behavior and source/default-role restrictions; verify each selected read and role operation exists.
- [ ] 1.3 Capture RBAC permission-rule and conditional-policy API fixtures, including old/new payloads, IDs, response statuses, validation, principal restrictions and conditional authorization; flag any missing selected operation as a scope gap without adding a backend feature.
- [ ] 1.4 Record the shipped Adoption Insights report inventory and per-report parameter/default/limit matrix from the target implementation, including whether `time_saved` is present; distinguish accepted-but-ignored fields from supported filters.
- [ ] 1.5 Capture typed report result/error fixtures and metric definitions for the supported inventory, including empty data, dates/timezones, grouping and database-specific behavior; use these as the query contract baseline.
- [ ] 1.6 Verify Backstage MCP's supported visibility/execution permission mechanisms in the target version; record fully qualified naming, existing permission/principal mappings and framework limitations without adding custom discovery filtering or permission mechanisms.

## 2. Add the integration foundations

- [x] 2.1 Scaffold the RBAC companion backend plugin as an independent package using existing MCP workspace conventions, dependencies and exports; verify it builds without the Adoption Insights action package and registers no actions when not enabled.
- [ ] 2.2 Scaffold the Adoption Insights companion backend plugin as an independent package; verify it builds without the RBAC action package and leaves the domain backend usable when disabled.
- [x] 2.3 Implement the backend request helper using discovered plugin URLs and per-request on-behalf-of credentials; test target plugin selection, identity propagation, encoded paths/query values and absence of privileged credential fallback.
- [x] 2.4 Implement shared safe error/status mapping and response validation, including no-content acknowledgements and unknown write outcomes; test that responses explain when a change may have taken effect, without automatic retries or credential/internal-payload leakage.
- [ ] 2.5 Define RBAC input/output schemas from the verified fixtures, including role references, old/new updates, permission lists and conditional-policy structures; validate representative valid and invalid fixtures without adding unsupported fields.
- [ ] 2.6 Add an action-registration test harness that checks unique names, schemas, attributes and existing-permission visibility behavior for both plugin sources.

## 3. Implement the 13 RBAC actions

- [x] 3.1 Implement `list-roles`; test visible roles, existing metadata/source, backend conditional filtering, successful empty lists and denied access.
- [x] 3.2 Implement `get-role` composition using verified authorized reads; test membership/rules/condition IDs, roles without assignments and hidden roles; verify every required read failure fails the whole action without partial success or false empty results.
- [x] 3.3 Implement `list-permissions`; test existing definitions, schema shape, denial and separation from assigned role permissions without registration side effects.
- [x] 3.4 Implement `list-condition-rules`; test plugin/resource associations, rule parameter schemas, denial and empty discovery results.
- [x] 3.5 Implement `create-role`; test valid membership/metadata, live acknowledgement, duplicate/invalid rejection and one corresponding mutation only.
- [x] 3.6 Implement `update-role`; test membership/metadata changes and existing old/new validation without silently replacing old values or adding a revision mechanism.
- [x] 3.7 Implement `delete-role`; test full-role deletion, protected/default-role rejection and the backend's associated-data behavior without extra cleanup mutations.
- [x] 3.8 Implement `create-permissions`; test accepted rule lists, effects, duplicates and invalid payloads using the backend's existing batch behavior.
- [x] 3.9 Implement `update-permissions`; test accepted old/new rule updates and unsupported batch rejection without splitting the request into a new workflow.
- [x] 3.10 Implement `delete-permissions`; test selected rule removal and existing missing-rule/batch behavior without removing unrelated rules.
- [x] 3.11 Implement `create-conditional-policy`; test supported nested condition expressions, returned IDs and backend rule validation responses without unconditional fallback.
- [x] 3.12 Implement `update-conditional-policy`; test updates by ID and selector, supported expressions, missing IDs and resource-scoped denial.
- [x] 3.13 Implement `delete-conditional-policy`; test deletion by ID and selector, missing or ambiguous matches, denial and backend acknowledgement handling.

## 4. Implement the two Adoption Insights actions

- [ ] 4.1 Implement the version-matched typed report descriptor table from section 1, including meanings, result shapes/units, applicable parameters/defaults and limits; test inventory completeness and omission of upstream-only reports.
- [ ] 4.2 Implement `list-reports` using the descriptor table and existing report-read permission/user-principal checks; test allowed/denied discovery and invocation without executing reports to probe support.
- [ ] 4.3 Implement report-specific `query-report` input validation from the same descriptor table; test unknown reports/fields, invalid dates/ranges and inapplicable grouping, limit, kind, sorting or arbitrary filters.
- [ ] 4.4 Implement `query-report` delegation to the existing JSON report endpoint; test credential and parameter forwarding, typed results, backend defaults and successful empty/zero-valued results without recalculation.
- [ ] 4.5 Test report failure handling for unauthenticated/denied/service-only callers, unavailable backend and incompatible responses; verify none becomes a successful empty report and no privileged enrichment is added.

## 5. Verify authorization and live RBAC behavior

- [ ] 5.1 Add target-backend integration coverage for all RBAC read/discovery actions with allowed, denied and conditionally restricted user credentials; verify no hidden role/policy data leaks through composed reads.
- [ ] 5.2 Add target-backend integration coverage for role writes with allowed/denied users and service-only principals, configuration-managed/default-role restrictions, live results and existing audit attribution.
- [ ] 5.3 Add target-backend integration coverage for permission-rule writes with allowed/denied users and service-only principals, source restrictions, existing batch results and audit attribution.
- [ ] 5.4 Add target-backend integration coverage for conditional-policy writes with allowed/denied users and service-only principals, rule validation, source restrictions, live results and audit attribution.
- [ ] 5.5 Verify writes return backend results/created IDs without automatic read-back, including for callers without read permission; verify independent outcomes, no retries after uncertain responses, and that disabling action plugins leaves prior writes and domain functionality intact.

## 6. Verify reports and MCP delivery

- [ ] 6.1 Add direct-backend versus MCP equivalence cases for supported user/activity/search reports, including empty data, date/timezone boundaries, grouping and existing limits across the declared database matrix.
- [ ] 6.2 Add equivalent cases for supported plugin/template reports, including applicable ordering/limits and existing metric units across the declared database matrix.
- [ ] 6.3 Add equivalent cases for supported TechDocs/catalog reports and `time_saved` when present, including kind filtering, existing enrichment/fallback behavior and estimate units across the declared database matrix.
- [ ] 6.4 Verify standard MCP discovery and invocation of all 15 actions in the target RHDH build, including framework-supported visibility and direct-invocation denial; confirm use of existing permission mechanisms without a custom discovery layer or server.
- [ ] 6.5 Deliver two independent plugin packages through existing dynamic-plugin conventions and add enablement examples; verify each installs and operates with its required backend/MCP dependencies while the other action package is absent.
- [ ] 6.6 Run the affected workspace's required type checks, lint, unit/integration tests and package/build checks; record the verified versions, database matrix and any separately tracked backend defects.

## 7. Document and update the canonical specs

- [ ] 7.1 Document RBAC enablement, fully qualified names, input/output examples, permissions/principals, visibility limits, source restrictions, immediate write effects, uncertain outcomes and disablement behavior; confirm production usage wording with PM without assuming RHDHPLAN-1323 changes the agreed scope.
- [ ] 7.2 Document Adoption Insights enablement, permissions/principals, supported versions, report/parameter matrix, result meanings and examples; include both capabilities' Spotify parity gaps and separate potential enhancement ownership.
- [ ] 7.3 Sync the verified RBAC capability requirements directly into `openspec/specs/rbac-actions/spec.md`, reconcile any implementation-discovered contract clarifications in this change, and validate the resulting canonical spec.
- [ ] 7.4 Sync the verified Adoption Insights capability requirements directly into `openspec/specs/adoption-insights-actions/spec.md`, reconcile supported-version clarifications in this change, and validate the resulting canonical spec.
- [ ] 7.5 Check requirement/scenario coverage against the implementation evidence and feature acceptance criteria; run strict OpenSpec validation and record remaining release limitations without marking unimplemented behavior complete.
