# RHDHPLAN-1979 — Add MCP actions for RBAC management and Adoption Insights metrics

Local refinement draft, updated after the 18 November 2026 grilling session. This captures the agreed replacement scope; it has not been posted to Jira.

## Feature overview

Add MCP actions that expose useful functionality already supported by RHDH's RBAC and Adoption Insights backend plugins. Administrators can inspect and manage current access configuration, and authorized Adoption Insights users can retrieve existing usage reports through an MCP client.

Spotify's MCP actions remain a comparison baseline. Differences in the underlying products are documented as parity gaps. This feature does not implement missing product capabilities in either the existing plugins or a companion MCP integration.

## Expected user outcomes

- Administrators inspect roles, membership, assigned permissions, conditional policies, and the permission definitions and condition rules available in their instance.
- Administrators create, update, and delete roles, memberships, permission rules, and conditional policies using the same supported operations and restrictions as the existing backend. Changes take effect immediately.
- Authorized users discover available Adoption Insights reports and query them without manually extracting dashboard data.

## Actions

Package the RBAC and Adoption Insights actions as two independent plugins, each installed and enabled through existing RHDH plugin configuration. Both use Backstage's existing MCP framework for registration, discovery, invocation and permissions. These are local action names; final source namespaces require target-build verification.

| Action                      | Required behavior                                                                                                                                                  |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `list-roles`                | List roles visible to the caller with existing role metadata, including source where available.                                                                    |
| `get-role`                  | Retrieve a role's membership, assigned permission rules, conditional policies and their identifiers, and existing metadata, subject to current authorization.      |
| `list-permissions`          | Discover the available plugin permission definitions. This is distinct from a role's assigned permissions returned by `get-role`.                                  |
| `list-condition-rules`      | Discover existing conditional rules and their parameter schemas.                                                                                                   |
| `create-role`               | Create a role with membership and metadata supported by the existing role operation.                                                                               |
| `update-role`               | Update a role's membership and supported metadata using the existing update contract.                                                                              |
| `delete-role`               | Delete a role using existing backend semantics.                                                                                                                    |
| `create-permissions`        | Add permission rules through the existing permission operation.                                                                                                    |
| `update-permissions`        | Update permission rules using the existing backend contract.                                                                                                       |
| `delete-permissions`        | Remove permission rules using the existing backend contract.                                                                                                       |
| `create-conditional-policy` | Create a conditional policy using existing rules and supported combinations.                                                                                       |
| `update-conditional-policy` | Update an existing conditional policy.                                                                                                                             |
| `delete-conditional-policy` | Delete an existing conditional policy.                                                                                                                             |
| `list-reports`              | Describe report types and applicable parameters supported by the target backend. This is metadata about existing reports, not enumeration of recorded event types. |
| `query-report`              | Execute a selected report using its supported parameters and existing metric definitions.                                                                          |

Role membership is managed through the role operations. The action set does not add a combined role-and-permissions transaction or a new policy model.

## Adoption Insights coverage

Expose all report types supported by the target RHDH backend. The inspected upstream implementation includes `total_users`, `active_users`, `top_plugins`, `top_templates`, `top_techdocs`, `top_searches`, `top_catalog_entities`, and `time_saved`. Confirm the inventory against the target release before committing schemas; upstream availability alone is not proof of shipped support.

Use the existing date-range, timezone, grouping, limit, kind, and sorting parameters only where applicable to each report. Retain each report's units and calculations. In particular, `top_searches` describes search volume over time, not a ranking of search terms. Unsupported combinations must be rejected clearly rather than silently ignored or synthesized by the action layer.

## Acceptance criteria

1. The two independently packaged plugins register their respective actions through the standard Backstage action infrastructure and expose them through RHDH's MCP server when enabled. With both plugins enabled, all 15 agreed actions are available subject to framework permissions.
2. Actions have documented input/output schemas and structured errors. Each write action performs the corresponding existing operation; it does not introduce new RBAC behavior.
3. Discovery and execution follow Backstage's existing MCP permission mechanisms; framework limitations are verified and documented without adding custom permission or discovery mechanisms. Execution preserves existing resource/conditional authorization and credential-principal restrictions. Cross-plugin calls preserve the caller's identity rather than substituting a privileged service identity.
4. RBAC writes retain existing validation, audit behavior, default-role constraints, and policy-source restrictions. Configuration-managed roles are not made mutable through MCP. Successful writes affect live configuration immediately and return backend results, including any created identifier, without automatic read-back. Uncertain outcomes explicitly state that the change may have taken effect and are not automatically retried.
5. Read actions do not disclose data the caller could not obtain through the corresponding authorized backend functionality. If a required constituent read fails, `get-role` fails clearly rather than returning partial role data as success.
6. Report discovery accurately describes the supported report inventory and applicable parameters. Query results match the existing backend for equivalent requests. Empty results, invalid parameters, denied access, and backend failures produce distinguishable responses.
7. Tests cover every action, permitted and denied operations, identity propagation, source restrictions, supported conditional policies, mutation results, and report equivalence on the supported backend/database combinations. Test expectations do not assume a new draft, approval, or transaction mechanism.
8. Documentation covers enablement, required permissions, action inputs/outputs, immediate effects of writes, examples, report meanings, and the Spotify parity gaps.

## Exclusions and parity gaps

- No draft storage, draft review state, publication workflow, inactive policy collection, policy version history, or draft conflict management.
- No new analytics engine, recorded-event discovery, arbitrary activity/plugin filters, or page/search-term breakdowns absent from the existing reports.
- No permission-plugin registration, external policy-provider refresh, or backend configuration actions in this first release.
- No new frontend UI or custom MCP server.

The earlier refinement discussion about multiple drafts, reviewed versions, publishers, and publication conflicts is superseded. Missing product capabilities can be raised separately as future enhancements if needed.

## Product references

- [PM scope direction on RHDHPLAN-1979](https://redhat.atlassian.net/browse/RHDHPLAN-1979?focusedCommentId=19594451): expose useful existing capabilities; do not introduce missing backend functionality solely for these actions.
- [RHDHPLAN-766 — API Configurable RBAC](https://redhat.atlassian.net/browse/RHDHPLAN-766): Closed/Done; API management with immediately effective changes.
- [RHDHPLAN-622 — RBAC Conditional Policies](https://redhat.atlassian.net/browse/RHDHPLAN-622): Closed/Done; existing conditional access.
- [RHDHPLAN-38 — RHDH Adoption Insights](https://redhat.atlassian.net/browse/RHDHPLAN-38): Closed/Done; existing report baseline.
- [RHDHPLAN-929 — Surface RBAC role source](https://redhat.atlassian.net/browse/RHDHPLAN-929): UI work in progress; source metadata and backend enforcement already exist.
- [RHDHPLAN-1553 — Estimated Time Saved](https://redhat.atlassian.net/browse/RHDHPLAN-1553): in progress for 2.2; verify availability before exposing this report in the target build.

## Remaining design checks

- Pin target RHDH/plugin versions and verify every selected operation and report against that baseline.
- Verify source namespaces and delivery of the two independent plugin packages using existing RHDH conventions and public backend APIs.
- Verify Backstage MCP's supported permission mechanisms against the target version, preserving existing resource-scoped RBAC checks without adding custom discovery or permission mechanisms.
- Define precise schemas, report parameter compatibility, and error mappings from the actual supported contracts.
- Clarify production usage guidance with PM in light of [RHDHPLAN-1323](https://redhat.atlassian.net/browse/RHDHPLAN-1323), which remains in Refinement. Its proposed guidance is not treated here as an established restriction or a reversal of the agreed write-action scope.

## Source baseline inspected

- [Community RBAC API at 7086774](https://github.com/backstage/community-plugins/blob/7086774b8d6542e7f9ce963c3297eb0923988568/workspaces/rbac/plugins/rbac-backend/docs/apis.md).
- [Adoption Insights query validation at 5a6d789](https://github.com/redhat-developer/rhdh-plugins/blob/5a6d7899389df12db54eb22347db06ee45e68e0a/workspaces/adoption-insights/plugins/adoption-insights-backend/src/validation/event-request.ts).
- [Adoption Insights report implementation at 5a6d789](https://github.com/redhat-developer/rhdh-plugins/blob/5a6d7899389df12db54eb22347db06ee45e68e0a/workspaces/adoption-insights/plugins/adoption-insights-backend/src/database/adapters/BaseAdapter.ts).
