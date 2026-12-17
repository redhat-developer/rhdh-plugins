## ADDED Requirements

### Requirement: Standard report action registration

The integration SHALL register `list-reports` and `query-report` through the standard Backstage action registry when enabled and expose them through RHDH's existing MCP infrastructure. Both actions MUST have typed input/output schemas, concise descriptions and read-only, non-destructive attributes. The integration SHALL NOT add an event-ingestion action or a custom MCP server.

The Adoption Insights integration SHALL be packaged as an independent backend plugin, installable and enabled through existing RHDH plugin configuration without the RBAC action plugin. Registration, discovery, invocation and permissions SHALL follow the existing Backstage MCP framework.

#### Scenario: Enabled Adoption Insights integration

- **WHEN** the integration and its supported backend dependencies are enabled
- **THEN** the two report actions are registered with documented fully qualified names and discoverable/callable subject to existing permissions

#### Scenario: Adoption Insights plugin installed independently

- **WHEN** the Adoption Insights action plugin and its required backend/MCP dependencies are enabled without the RBAC action plugin
- **THEN** both report actions are registered through the existing framework without requiring the RBAC action package

#### Scenario: Integration disabled

- **WHEN** the companion integration is disabled
- **THEN** its actions are not registered and existing Adoption Insights backend functionality remains independently available

### Requirement: Discover the supported report inventory

`list-reports` SHALL return structured descriptors for every report supported in the declared target backend version. Each descriptor MUST identify the report, explain its meaning and result shape/units, and describe required parameters, applicable optional parameters, defaults and limits. The inventory SHALL be verified against the shipped target build and MUST NOT infer report support from arbitrary query success or from upstream availability alone.

#### Scenario: Verified report inventory

- **WHEN** an authorized caller lists reports on a supported installation
- **THEN** the action describes exactly the reports supported by that backend compatibility contract
- **AND** every advertised report can be selected by `query-report` using the same descriptor's parameter rules

#### Scenario: Upstream-only report

- **WHEN** an upstream report such as `time_saved` is absent from the target backend version
- **THEN** it is not advertised or accepted as supported by that version's actions
- **AND** the integration does not calculate an equivalent metric itself

### Requirement: Query existing reports without changing their semantics

`query-report` SHALL accept a supported report identifier and its applicable parameters, execute the existing report backend operation, and return structured JSON identifying the selected report and its typed result. Equivalent requests MUST retain the backend's results, units, time boundaries, defaults, grouping, ordering, limits, enrichment and fallback behavior. The integration MUST NOT access analytics storage directly or introduce new calculations, arbitrary activity/plugin filters, page breakdowns or search-term analytics.

#### Scenario: Equivalent report request

- **WHEN** an authorized caller submits a supported report query
- **THEN** the action result matches the existing backend's JSON report for equivalent parameters and caller credentials
- **AND** the action does not reaggregate or reinterpret the backend result

#### Scenario: No matching data

- **WHEN** a valid backend query succeeds with no matching data
- **THEN** the action preserves the backend's successful empty or zero-valued result shape rather than reporting missing support or a backend failure

### Requirement: Report-specific parameter validation

The report descriptors and query schema SHALL share one version-matched parameter contract. Required date-range and timezone inputs SHALL follow the target backend contract. Grouping, limits, kind and sorting SHALL be accepted only for reports that support them. Unknown reports, unknown fields, invalid dates/ranges and unsupported parameter combinations MUST produce clear validation errors rather than ignored filters or synthesized reports.

#### Scenario: Applicable parameters

- **WHEN** a query uses the selected report's documented supported filters, grouping and limits
- **THEN** the action forwards their meaning unchanged to the backend and retains its defaults for omitted optional parameters

#### Scenario: Unsupported dimension or combination

- **WHEN** a caller supplies an arbitrary plugin/activity filter, search-term breakdown, or a parameter inapplicable to the selected report
- **THEN** the action rejects the query with a parameter-specific validation error
- **AND** it does not ignore the request or approximate the requested analysis

#### Scenario: Invalid date range

- **WHEN** a query supplies malformed dates or a start date after its end date
- **THEN** the action reports an input-validation error without executing the report

### Requirement: Accurate metric meanings

Report descriptions and results MUST preserve the backend's definitions. Where supported, `total_users` SHALL describe its logged-in/licensed-user measures rather than catalog population; `active_users` SHALL retain existing activity/bucket definitions; `top_searches` SHALL describe search volume rather than search terms; and `time_saved` SHALL be identified as an estimate using the existing backend calculation. Other reports SHALL retain their documented plugin, template, TechDocs and catalog measures without adding new dimensions.

#### Scenario: Search volume query

- **WHEN** a caller queries `top_searches`
- **THEN** the descriptor and result describe the backend's search-volume measure and do not present it as a ranking of search terms

#### Scenario: Estimated time saved

- **WHEN** the supported backend exposes `time_saved` and a caller queries it
- **THEN** the action preserves its existing units and estimate semantics without claiming measured individual productivity

### Requirement: Existing report authorization and identity

Both actions SHALL enforce the existing Adoption Insights report-read permission and user-principal restriction. Registry visibility SHALL use the existing applicable permission through Backstage's supported MCP framework mechanisms, and execution MUST independently retain authorization. Cross-plugin query requests SHALL preserve caller identity, including subsequent backend enrichment. The integration MUST NOT substitute privileged credentials, introduce new analytics permissions, or add a custom permission or discovery mechanism.

#### Scenario: Authorized report access

- **WHEN** a user with the existing report-read permission invokes either action
- **THEN** the action returns only its permitted metadata or report result and query execution reaches the backend on behalf of that user

#### Scenario: Denied report access

- **WHEN** a user lacks the existing report-read permission
- **THEN** action discovery applies the supported visibility restriction and direct invocation is denied without disclosing report data

#### Scenario: Service-only principal

- **WHEN** a service-only principal attempts either action where the existing backend requires a user
- **THEN** the action rejects the invocation without replacing the caller identity

### Requirement: Structured and distinguishable report failures

Actions SHALL use the standard action error mechanism to distinguish invalid inputs, authentication/authorization failures, unsupported reports, and backend unavailability/failure. Successful empty report results MUST remain distinguishable from errors. Backend responses SHALL be schema-validated, and failures MUST NOT expose credentials or internal response details.

#### Scenario: Backend unavailable

- **WHEN** report execution cannot reach the backend or the backend returns a failure
- **THEN** the action reports the corresponding structured failure without returning an empty report as success

#### Scenario: Incompatible backend response

- **WHEN** a backend response does not match the supported report contract
- **THEN** the action reports a backend compatibility/response failure without manufacturing missing values or silently changing report definitions

### Requirement: Compatibility verification and documentation

The integration SHALL document its supported backend versions, report inventory, parameter matrix, result meanings, required permission/principal, enablement and Spotify parity gaps. Tests MUST compare action results with direct backend results for every supported report on supported database combinations, including no data, time boundaries, grouping and applicable filters. Differences requiring backend enhancements MUST be recorded separately rather than hidden by wrapper calculations.

#### Scenario: Target-build verification

- **WHEN** the integration is prepared for a supported RHDH build
- **THEN** contract tests verify the inventory, applicable parameters and output equivalence for each supported report and database
- **AND** operator examples use that verified contract
