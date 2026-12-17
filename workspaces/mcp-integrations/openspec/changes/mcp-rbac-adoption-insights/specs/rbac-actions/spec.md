## ADDED Requirements

### Requirement: Standard action registration and contracts

The integration SHALL register exactly these 13 RBAC actions through the standard Backstage action registry when enabled: `list-roles`, `get-role`, `list-permissions`, `list-condition-rules`, `create-role`, `update-role`, `delete-role`, `create-permissions`, `update-permissions`, `delete-permissions`, `create-conditional-policy`, `update-conditional-policy`, and `delete-conditional-policy`. Each action MUST have an input schema, output schema, concise description, and accurate read-only, destructive and idempotent attributes. The integration SHALL use RHDH's existing MCP infrastructure and SHALL NOT add draft, publish, provider-refresh or permission-plugin-registration actions.

The RBAC integration SHALL be packaged as an independent backend plugin, installable and enabled through existing RHDH plugin configuration without the Adoption Insights action plugin. Registration, discovery, invocation and permissions SHALL follow the existing Backstage MCP framework.

#### Scenario: Enabled RBAC integration

- **WHEN** the RBAC integration and its supported backend dependencies are enabled
- **THEN** the standard action registry registers all 13 actions and the existing MCP server exposes them subject to its supported visibility rules
- **AND** each action has a documented fully qualified name and validates its inputs and outputs

#### Scenario: RBAC plugin installed independently

- **WHEN** the RBAC action plugin and its required backend/MCP dependencies are enabled without the Adoption Insights action plugin
- **THEN** all 13 RBAC actions are registered through the existing framework without requiring the Adoption Insights action package

#### Scenario: Integration disabled

- **WHEN** the RBAC integration is not enabled
- **THEN** it registers no RBAC actions and existing backend RBAC functionality remains available independently

### Requirement: Existing authorization and caller identity

Every action SHALL execute with the caller's credentials and preserve the existing backend's permission, resource, conditional and principal restrictions. The integration SHALL use the permission and visibility mechanisms supported by Backstage's existing MCP framework and MUST NOT add custom discovery filtering, a separate permission mechanism or MCP-only RBAC permissions. It MUST NOT substitute privileged credentials or add a new RBAC policy model. Framework visibility limitations SHALL be verified and documented; action metadata MUST NOT contain protected data, and execution MUST retain backend authorization regardless of visibility.

#### Scenario: Framework visibility limitation

- **WHEN** the target Backstage MCP framework cannot express a resource-scoped visibility rule
- **THEN** the integration follows the framework's supported visibility behavior and preserves backend authorization on execution
- **AND** it documents the limitation without introducing a custom permission or discovery mechanism

#### Scenario: Allowed and denied roles under conditional access

- **WHEN** a caller's existing permissions allow access to one role and restrict another
- **THEN** list/read results expose only backend-authorized data and operations on the restricted role retain the backend's denial or non-disclosure behavior
- **AND** knowing an action name or role reference does not bypass those checks

#### Scenario: Service principal attempts a write

- **WHEN** a service-only principal invokes a write that the existing backend restricts to user principals
- **THEN** the action fails under that restriction without impersonating a user or using an administrator token

#### Scenario: Caller credentials reach the domain backend

- **WHEN** an authorized user invokes an action requiring a cross-plugin request
- **THEN** the request preserves that user's identity and the backend evaluates the operation for that user

### Requirement: List existing roles

`list-roles` SHALL return roles visible through the existing role-list operation, including supported metadata and policy source where available. It MUST preserve the backend's filtering and SHALL NOT infer hidden roles from another data source.

#### Scenario: Visible roles and empty results

- **WHEN** the backend returns an authorized collection containing roles or an empty collection
- **THEN** the action returns the corresponding structured collection and supported metadata without widening access or treating a successful empty result as an error

### Requirement: Inspect a role's existing configuration

`get-role` SHALL accept a role reference and return its authorized membership, metadata, assigned permission rules and conditional policies, including conditional-policy identifiers. It SHALL compose existing reads without claiming an atomic snapshot. It MUST NOT report a falsely complete role when a required read fails, or generically reinterpret hidden/not-found responses as empty assignments.

#### Scenario: Role with permissions and conditions

- **WHEN** the caller can read a role that has members, assigned permission rules and conditional policies
- **THEN** the action returns those backend-authorized details for that role, including the identifiers needed by conditional-policy update/delete actions

#### Scenario: Role without assignments

- **WHEN** authorized backend reads establish that a visible role has no permission rules or conditional policies
- **THEN** the action returns empty collections for those assignments

#### Scenario: Required constituent read fails

- **WHEN** a required role, permission or conditional-policy read is denied, fails, or cannot establish the requested role's accessible state
- **THEN** the whole action fails with a structured error preserving backend non-disclosure semantics and returns no partial role as a successful result

### Requirement: Discover existing permission definitions and condition rules

`list-permissions` SHALL return available plugin permission definitions from the existing backend discovery operation. `list-condition-rules` SHALL return existing conditional rules, their plugin/resource association and available parameter schemas. These actions MUST preserve authorization and MUST NOT register plugins, create rules or confuse permission definitions with a role's assigned permission rules.

#### Scenario: Discover definitions

- **WHEN** an authorized caller invokes `list-permissions`
- **THEN** the action returns the permission definitions exposed by the backend without changing registrations or assignments

#### Scenario: Discover conditional rules

- **WHEN** an authorized caller invokes `list-condition-rules`
- **THEN** the action returns the rules and parameter schemas exposed by the backend for constructing supported conditional policies

### Requirement: Create roles using the existing operation

`create-role` SHALL create a role using the existing role-creation contract, including supported initial membership and metadata. A successful operation SHALL affect live configuration immediately. It MUST NOT create a stored draft or assign unrelated permission rules through additional mutations.

#### Scenario: Create an API-managed role

- **WHEN** an authorized caller supplies a valid role, membership and supported metadata
- **THEN** the action creates the live role through the backend and returns its documented acknowledgement
- **AND** backend validation, duplicate handling and audit behavior are preserved

### Requirement: Update roles and membership using the existing operation

`update-role` SHALL support membership and metadata updates allowed by the existing role-update contract, including its required old/new payloads. It MUST preserve existing validation and concurrency behavior and SHALL NOT silently fetch replacement old values to overwrite intervening changes.

#### Scenario: Update membership

- **WHEN** an authorized caller supplies a valid existing-role update that changes its members
- **THEN** the backend's supported membership update takes effect immediately and the action returns its documented acknowledgement

#### Scenario: Backend rejects an update

- **WHEN** the existing backend rejects an invalid or stale old/new update
- **THEN** the action reports that rejection without constructing a different update or adding a new revision mechanism

### Requirement: Delete roles using the existing operation

`delete-role` SHALL perform the existing full-role deletion operation and retain its handling of memberships, associated data and protected roles. It MUST NOT promise cleanup beyond the backend's own deletion semantics.

#### Scenario: Delete a mutable role

- **WHEN** an authorized caller deletes a role that the backend permits them to delete
- **THEN** the action performs the existing live deletion and reports the backend outcome without additional cleanup mutations

### Requirement: Create permission rules using the existing operation

`create-permissions` SHALL submit permission rule lists accepted by the existing creation operation, preserving role references, permission/resource identifiers, actions, effects and applicable validation. It MUST NOT create a new policy language or combine role creation with assignment.

#### Scenario: Add existing permission rules

- **WHEN** an authorized caller supplies supported permission rules for a mutable role
- **THEN** the backend creates the live assignments with its existing batch and duplicate semantics

### Requirement: Update permission rules using the existing operation

`update-permissions` SHALL use the backend's existing old/new permission rule update contract. It MUST preserve supported batch limitations, validation and effect semantics without emulating a broader replacement operation through multiple mutations.

#### Scenario: Update existing permission rules

- **WHEN** an authorized caller submits an old/new rule update accepted by the backend
- **THEN** the existing operation updates the live assignments and the action reports its result

#### Scenario: Unsupported batch update

- **WHEN** a caller requests an update shape or combination the backend does not support
- **THEN** the action rejects it or preserves the backend's rejection without splitting it into a new workflow

### Requirement: Delete permission rules using the existing operation

`delete-permissions` SHALL remove the selected permission rules using the existing deletion contract and authorization. It SHALL retain backend not-found and batch semantics and MUST NOT remove other rules through wrapper-side inference.

#### Scenario: Remove selected permission rules

- **WHEN** an authorized caller supplies an accepted selection of rules to remove
- **THEN** the backend removes those live assignments according to its existing semantics and the action reports the result

### Requirement: Create conditional policies using existing rules

`create-conditional-policy` SHALL accept the existing conditional-policy structure and supported rule combinations, delegate validation and creation to the backend, and return the created policy identifier. It MUST NOT introduce condition operators or resource rules absent from the backend.

#### Scenario: Create a supported conditional policy

- **WHEN** an authorized caller supplies a valid role, plugin, resource type, actions and supported condition expression
- **THEN** the backend creates the live policy and the action returns its identifier

#### Scenario: Unknown condition rule

- **WHEN** the backend rejects a submitted condition for an unavailable rule or invalid parameters
- **THEN** the action reports the backend rejection without substituting a broader unconditional permission

Save-time rule validation depends on the RBAC backend version. Version 7.12.5 can accept unknown rules. Version 8.2.1 checks whether each rule is declared for the resource type.

### Requirement: Update conditional policies by ID or selector

`update-conditional-policy` SHALL update an existing policy selected by ID or by the selector below, using the backend's supported payload, validation and target-resource authorization. It SHALL preserve the backend's treatment of missing policies and unsupported combinations.

#### Scenario: Update a supported conditional policy

- **WHEN** an authorized caller updates an accessible policy identifier with a valid condition expression
- **THEN** the backend updates that live policy and the action reports the result

#### Scenario: Restricted policy identifier

- **WHEN** a caller submits the identifier of a conditional policy they cannot update
- **THEN** the action preserves the backend's denial or non-disclosure outcome and does not modify the policy

### Requirement: Delete conditional policies by ID or selector

`delete-conditional-policy` SHALL delete a policy selected by ID or by the selector below through the existing backend operation and SHALL retain its authorization, missing-policy and audit semantics.

#### Scenario: Delete an accessible conditional policy

- **WHEN** an authorized caller deletes an existing policy the backend permits them to delete
- **THEN** the backend deletes that live policy and the action returns its documented acknowledgement

### Requirement: Resolve conditional policy selectors through the backend

For updates and deletes, the caller SHALL supply either the policy ID or a selector with the existing role reference, plugin ID, resource type, permission action and optional exact permission name. The action SHALL resolve the selector against policies visible to the caller and invoke the mutation by ID only for a unique match. A supplied permission name MUST match a named mapping for the specified action. An update SHALL also supply the complete replacement policy.

#### Scenario: Selector does not identify one visible policy

- **WHEN** the selector matches zero or multiple visible policies
- **THEN** the action returns a not-found or conflict error respectively without issuing a mutation

### Requirement: Preserve source restrictions and live mutation semantics

All write actions MUST preserve existing configuration-managed/default-role restrictions, ownership checks, input validation and audit behavior. They SHALL perform only their corresponding existing mutation. They SHALL NOT add draft storage, approvals, policy versions, automatic retries, cross-operation transactions or compensation. Descriptions and documentation MUST state that successful writes affect live configuration immediately.

#### Scenario: Configuration-managed or protected data

- **WHEN** a write targets data that existing source or default-role restrictions make immutable for that operation
- **THEN** the action preserves the backend's rejection and does not copy, reclassify or rewrite the data to bypass the restriction

#### Scenario: Independent writes have independent outcomes

- **WHEN** a client successfully creates a role and a subsequent permission action fails
- **THEN** the successful role creation remains effective according to backend semantics and the failed action reports its own result without claiming a transaction rollback

### Requirement: Structured results and failures

Actions SHALL expose schema-validated structured successes and distinguish invalid input, authentication/authorization failures, not-found, backend-reported conflicts and backend failures using the standard action error mechanism. They MUST preserve deliberate non-disclosure behavior and safe validation detail without exposing credentials or internal error payloads. Writes SHALL return the backend result and any created identifier without an automatic read-back; no-content successes SHALL return a documented acknowledgement. Uncertain write outcomes MUST state that the change may already have taken effect and MUST NOT be reported as confirmed failures with guaranteed rollback.

#### Scenario: Malformed action input

- **WHEN** an input fails the published action schema
- **THEN** the action returns an input-validation error before issuing a mutation

#### Scenario: Write response is lost

- **WHEN** a mutation request may have reached the backend but its result cannot be determined
- **THEN** the action reports an unknown outcome without automatically retrying or claiming that state is unchanged
- **AND** the response explains that the change may have taken effect and the client can inspect current state before deciding whether to retry

#### Scenario: Successful write without read-back

- **WHEN** the backend successfully completes a write, including when the caller lacks permission to read the resulting configuration
- **THEN** the action returns the backend result and any created identifier without issuing a follow-up read or requiring additional read permission

#### Scenario: Successful no-content response

- **WHEN** the backend successfully completes a mutation without a response body
- **THEN** the action returns a schema-valid acknowledgement without inventing a policy revision or requiring an additional read permission

### Requirement: Supported-version verification and operator documentation

The integration SHALL document its supported backend versions, enablement, fully qualified names, schemas, required permissions/principals, visibility limitations, live-write behavior and parity gaps. Verification MUST cover every action, denial and caller identity, source restrictions, conditional access, and representative successful/failed mutations against the supported backend. A missing backend capability MUST be recorded as a gap rather than implemented in the wrapper.

#### Scenario: Release verification

- **WHEN** the integration is prepared for a target RHDH build
- **THEN** tests demonstrate that each registered action matches its supported backend operation and the documentation identifies the verified compatibility baseline
