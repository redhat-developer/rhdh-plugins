## Why

[RHDHPLAN-1979](https://redhat.atlassian.net/browse/RHDHPLAN-1979) should let MCP clients inspect and manage RHDH access and query portal adoption using capabilities already present in RHDH's backend plugins. Spotify's actions are a comparison baseline; exact parity is not required.

Ben Wilcock confirmed on 17 November 2026 that missing backend features must not be added solely for this feature, and useful existing capabilities can supply alternative actions. The earlier proposed draft/publication lifecycle is superseded.

## What Changes

Register 15 Backstage actions in two independently packaged plugins, RBAC and Adoption Insights, using Backstage's existing MCP framework for registration, discovery, invocation and permissions. Names below are proposed local action names; final source namespaces require target-build verification.

| Area                 | Actions                                                                               |
| -------------------- | ------------------------------------------------------------------------------------- |
| RBAC inspection      | `list-roles`, `get-role`                                                              |
| Permission discovery | `list-permissions`, `list-condition-rules`                                            |
| Role management      | `create-role`, `update-role`, `delete-role`                                           |
| Permission rules     | `create-permissions`, `update-permissions`, `delete-permissions`                      |
| Conditional policies | `create-conditional-policy`, `update-conditional-policy`, `delete-conditional-policy` |
| Adoption Insights    | `list-reports`, `query-report`                                                        |

- `get-role` combines existing membership, assigned permission, and conditional-policy data, preserving authorization and failing if a required read fails.
- RBAC writes use existing operations, take effect immediately, and retain existing identity, permission, validation, and source restrictions.
- Writes return backend results without automatic read-back. Uncertain outcomes are reported without automatic retries.
- Report discovery describes supported report types and parameters. Queries reuse the existing reports and calculations, including only capabilities available in the target RHDH versions.
- Provide schemas, structured results/errors, permission-aware discovery and execution, tests, and documentation.
- See [feature-description.md](feature-description.md) for the proposed Jira replacement text and acceptance criteria.

## Non-goals

- New RBAC or analytics product capabilities, whether in an underlying plugin or an MCP wrapper.
- Stored drafts, approval workflows, publication, policy version history, or draft conflict management.
- Permission-plugin registration, external policy-provider refresh, or other backend configuration operations.
- Unsupported event discovery, arbitrary event queries, or new analytics dimensions/calculations.
- New UI, a custom MCP server, or guaranteed atomic updates across multiple existing backend operations.

## Capabilities

### New Capabilities

- `rbac-actions`: MCP access to existing role, permission, and conditional-policy operations.
- `adoption-insights-actions`: Discovery and execution of existing Adoption Insights reports.

### Modified Capabilities

None. Underlying RBAC and report semantics remain unchanged.

## Canonical Touchpoints

- Change type: feature-spec.
- Existing PRDs/ADRs: None found in `specifications/`.
- Intended long-lived specs: `openspec/specs/rbac-actions/spec.md` and `openspec/specs/adoption-insights-actions/spec.md`; sync from this change's capability specs during implementation.

## Impact

Backend action integration around the community RBAC plugin and RHDH Adoption Insights. The design uses existing public APIs; initial implementation tasks verify target-version contracts. No application implementation or Jira edits are part of this capture.
