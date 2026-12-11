## Canonical Touchpoints

- Add `openspec/specs/rbac-actions/spec.md` and `openspec/specs/adoption-insights-actions/spec.md` when syncing this change's capability specs into the long-lived canon.
- No existing PRD or ADR requires an update. The feature description remains the proposed Jira replacement text; this change does not edit Jira.

## Context

[RHDHPLAN-1979](https://redhat.atlassian.net/browse/RHDHPLAN-1979) exposes existing RHDH backend capabilities through MCP. The agreed scope is 13 RBAC actions and two Adoption Insights actions. Spotify provides a comparison baseline, but missing backend capabilities are separate potential enhancements. In particular, the previous draft/publication proposal is superseded.

The source baselines in [feature-description.md](feature-description.md#source-baseline-inspected) establish available upstream operations, not a certified RHDH release matrix. Before implementation contracts are finalized, record the target RHDH, Backstage, community RBAC, Adoption Insights and MCP integration versions, supported databases, and the corresponding API fixtures. This is an implementation prerequisite, not permission to expand the feature.

## Goals / Non-Goals

**Goals:** Register the agreed actions through Backstage's action registry; preserve caller identity, existing authorization and backend semantics; provide machine-readable contracts, useful report descriptions, and verification against the supported target build.

**Non-Goals:** New RBAC behavior, policy drafts or publication, new approval or versioning mechanisms, configuration-management actions, new analytics dimensions or calculations, direct database access, new UI, or a separate MCP transport/server. No changes to the backend auth plugin or permission policy are needed for this design.

## Decisions

### Companion plugins using the existing action registry

Package RBAC and Adoption Insights as two independent backend plugins in the RHDH MCP integrations workspace, following its existing `*-mcp-extras` pattern. Each can be installed and enabled without the other, using existing RHDH plugin configuration. Both use Backstage's existing MCP framework for registration, discovery, invocation and permissions. Proposed plugin/source IDs are `rbac-mcp-extras` and `adoption-insights-mcp-extras`. Keep the 15 local action names in the proposal. Verify the registry's resulting fully qualified names and packaging conventions against the target build before publishing examples.

Each plugin registers actions through `actionsRegistryServiceRef`; RHDH's existing MCP infrastructure handles discovery and invocation. Keep one action per source file and share only transport, schema and error helpers. Reads have read-only attributes; writes describe their immediate effect and appropriate destructive/idempotent attributes, based on the actual operation. Do not claim retry safety merely because an operation uses PUT or DELETE.

Alternative considered: registering modules inside the domain plugins. Companion plugins match the existing integration workspace and let operators enable the integrations independently without changing domain plugin behavior. A custom MCP server would duplicate infrastructure and is excluded.

### Delegate to public backend APIs with caller credentials

Resolve URLs through discovery. For each request obtain a plugin request token using `auth.getPluginRequestToken({ onBehalfOf: credentials, targetPluginId })`. The inspected RBAC plugin ID is `permission`; Adoption Insights is `adoption-insights`. Do not accept caller-provided backend URLs, substitute an administrator/service credential, or cache tokens across calls.

Use the APIs that already perform validation, resource checks, source restrictions and auditing. Do not import private backend internals or read their databases. This costs an internal HTTP call but avoids reimplementing policy evaluation and report calculations. The backend remains authoritative if permissions or data change between calls.

| Action                      | Existing API operation, relative to the discovered plugin URL                                                    |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `list-roles`                | GET `/roles`                                                                                                     |
| `get-role`                  | GET `/roles/:kind/:namespace/:name`, authorized assigned policies, and GET `/roles/conditions?roleEntityRef=...` |
| `list-permissions`          | GET `/plugins/policies`                                                                                          |
| `list-condition-rules`      | GET `/plugins/condition-rules`                                                                                   |
| `create-role`               | POST `/roles`                                                                                                    |
| `update-role`               | PUT `/roles/:kind/:namespace/:name`                                                                              |
| `delete-role`               | DELETE `/roles/:kind/:namespace/:name` using full-role deletion semantics                                        |
| `create-permissions`        | POST `/policies`                                                                                                 |
| `update-permissions`        | PUT `/policies/:kind/:namespace/:name`                                                                           |
| `delete-permissions`        | DELETE `/policies/:kind/:namespace/:name`                                                                        |
| `create-conditional-policy` | POST `/roles/conditions`                                                                                         |
| `update-conditional-policy` | PUT `/roles/conditions/:id`                                                                                      |
| `delete-conditional-policy` | DELETE `/roles/conditions/:id`                                                                                   |
| `list-reports`              | Version-matched report descriptors; existing report-read authorization                                           |
| `query-report`              | GET `/events` with the selected report's parameters and JSON format                                              |

For `get-role`, prefer the authorized GET `/policies` collection filtered to the requested role when the target API cannot distinguish an empty role from a hidden role on the role-specific policies endpoint. The inspected role-specific endpoint uses 404 for both absent rules and filtered access. Never generically convert that 404 into an empty assignment list. Test this choice against the target build and return only matching, authorized assignments. Return conditional policy identifiers alongside their definitions. Composition is a read convenience, not an atomic snapshot; a required backend read failure fails the action rather than producing a falsely complete role.

### Preserve permissions and principal restrictions

RBAC reads use existing `policy.entity.read` semantics; creates, updates and deletes use their corresponding existing permissions. Resource-scoped and conditional decisions remain enforced by the backend for each target. The inspected backend allows eligible service principals to read but requires a user principal for writes. Adoption Insights requires a user principal and its existing events-read permission. Propagating credentials must preserve these restrictions.

Use the permission and visibility mechanisms supported by Backstage's existing MCP framework, with existing backend permissions where supported. The inspected registry visibility field accepts basic permissions, whereas several RBAC permissions are resource permissions. Verify and document the target framework's supported behavior; do not add custom discovery filtering, a separate permission mechanism, or MCP-only RBAC permissions to overcome a framework limitation. Do not cast resource permissions to basic permissions or treat a conditional result as unrestricted access. Action metadata contains no protected data, and execution and returned data retain the backend's checks regardless of tool visibility.

`list-reports` checks the same existing permission and user-principal requirement as report execution before returning its static descriptors. Do not run an arbitrary report merely to infer authorization or support. `query-report` delegates authorization again to the backend. No new permission model or backend auth changes are introduced.

### Explicit action contracts and bounded composition

Expose role references, existing membership and metadata fields, permission rule lists, conditional policy IDs and existing condition structures as typed inputs. Role and permission updates retain the backend's old/new payload requirements where present; the wrapper must not fetch and silently overwrite newer state. Membership changes use role operations. Each write invokes one corresponding mutation, with any required backend behavior left to that operation. No role-plus-permissions orchestration, automatic compensation, or new concurrency guarantee is added.

Conditional policy updates and deletes can use an ID or select an existing policy by role, plugin, resource type and permission action, with an optional exact permission name. The selector resolves through the backend's authorized conditional-policy collection. Only a unique match supplies the ID for the mutation. Lookup and mutation are separate calls. Updates always supply the complete replacement, and named or action-only permission mappings are passed through as required by the backend version.

Validate inputs and outputs against schemas derived from the target contracts. Writes return the backend result, including any created identifier, without an automatic read-back. Clients explicitly invoke `get-role` or another available read action when they need the resulting state. Successful no-content mutations return a documented acknowledgement containing the action target and backend status, without claiming a new revision or reconstructing state. A failed post-response validation must not imply that a mutation was rolled back.

Accepted deviation for role writes: the role write schemas are narrower than the backend contract. Members accept only user and group references, because the backend accepts role references as members but does not support role inheritance. Write metadata is limited to `description` and `owner`, because the backend's role update spreads the caller's metadata into the stored record and accepting `source` would let a caller try to reclassify a role. The backend still applies all of its own validation and restrictions to every write.

Use the existing action/MCP error mechanism with stable categories for invalid input, unauthenticated, forbidden, not found, conflict when supplied by the backend, and backend unavailable/failure. Preserve safe field-validation details and deliberate non-disclosure behavior; do not relabel hidden/not-found resources as confirmed authorization denials. Forbidden errors from writes include the backend's own error message, so that a denied permission, a non-user principal and a source restriction can be told apart; forbidden errors from reads keep a generic message. A successful empty collection remains success. Redact credentials and internal response details. Transport failures after a write can leave its outcome unknown: explicitly report that the change may have taken effect and do not automatically retry mutations. Clients can inspect current state before deciding whether to retry. Do not create a second audit store; preserve domain audit events through API delegation.

### Version-matched report descriptors and direct query delegation

Maintain a typed descriptor table for the supported backend version and derive both `list-reports` output and `query-report` validation from it. Each entry describes the report ID, meaning, result shape/units, required parameters, applicable optional parameters, and existing defaults/limits. This is metadata for fixed reports, not a new event-discovery API. All reports supported in the selected target are included; an upstream-only report must not be advertised as shipped.

The inspected inventory is `total_users`, `active_users`, `top_plugins`, `top_templates`, `top_techdocs`, `top_searches`, `top_catalog_entities` and `time_saved`. Verify availability, particularly `time_saved`, against the target. Date range and timezone are required in the inspected API. Grouping, limit, kind and sorting apply only where the actual report uses them; `sort_by` is restricted to template reports in the inspected validation. The contract fixture work records the full per-report matrix before schemas are implemented.

Reject unknown reports, unknown fields and inapplicable combinations rather than passing silently ignored filters or inventing calculations. Forward supported parameters to GET `/events` without changing time boundaries, defaults, grouping, ordering or units. Return typed JSON results with the report ID; do not add CSV generation or a second query engine. `total_users` describes the backend's logged-in/licensed-user measures, not catalog population; `top_searches` describes search volume, not search terms; `time_saved`, when present, is the backend's estimate, not measured productivity. Retain the backend's enrichment and fallback behavior for TechDocs.

Alternative considered: runtime probing of every report. A version-matched compatibility contract avoids expensive queries, false negatives from authorization/no data, and advertising unsupported reports. Do not silently downgrade an incompatible installation to a smaller action set; support it through an explicitly verified compatibility update.

## Risks / Trade-offs

- **Upstream differs from shipped RHDH** → Pin the target dependency set and verify API/report fixtures before implementation. Escalate a missing agreed RBAC operation as a scope gap; do not implement it in the wrapper.
- **Action registry APIs and visibility constraints vary by Backstage version** → Verify registration, fully qualified names, visibility and execution in the target MCP server. Preserve backend authorization even when metadata visibility cannot express conditional access.
- **Live writes can be partially completed across separate client calls** → Describe immediate effects and backend-native guarantees. Do not add retries, publication or cross-operation transactions.
- **Composite reads are not a consistent snapshot** → Document this and test empty, hidden, concurrently changed and failed constituent reads without privileged fallbacks.
- **Report behavior can differ by database/version** → Compare MCP and direct API responses on each supported database, including grouping/time boundaries. Record backend defects separately; do not normalize them into new calculations in MCP.
- **Production usage guidance remains a PM question** → Confirm documentation wording for configuration-managed versus API-managed roles. RHDHPLAN-1323 is a refinement proposal, not a ban on the agreed live write actions.

## Migration Plan

No database or policy migration is needed. Implement and test the plugins against the verified target dependency set, package them using the existing dynamic-plugin delivery conventions, and document independent enablement alongside their existing backend dependencies and MCP server. Validate discovery and invocation in a representative RHDH installation before release.

Rollback disables/removes the companion plugins. Existing RBAC and Adoption Insights features continue to operate. Disabling an action plugin does not undo live RBAC changes previously made through it; restoring those uses existing supported administration procedures.

## Open Questions

- Which exact RHDH release/build and database matrix will receive this feature? Resolve in the first implementation tasks before fixing payload and report schemas.
- Does the target release retain the inspected action registry's basic-permission-only visibility constraint? Record the supported behavior in the integration contract and documentation.
- What production usage wording does PM want alongside the existing source restrictions? Resolve before publishing operator documentation; retain the agreed write scope unless PM explicitly changes it.
