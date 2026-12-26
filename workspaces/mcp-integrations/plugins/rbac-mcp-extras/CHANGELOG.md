# @red-hat-developer-hub/backstage-plugin-rbac-mcp-extras

## 0.3.0

### Minor Changes

- e52aa80: Add the `create-conditional-policy`, `update-conditional-policy` and `delete-conditional-policy` MCP actions to `rbac-mcp-extras`. Update and delete accept a policy ID or a selector by role, plugin, resource type and permission. Each action applies one mutation on behalf of the caller and returns the policy ID and backend status. Conditional policy writes accept action strings and named permissions so callers can use the format their RBAC backend requires.
- b0a8601: Add the `create-permissions`, `update-permissions` and `delete-permissions` MCP actions to `rbac-mcp-extras`. Each action performs a single RBAC backend permission-rule operation on behalf of the caller, takes effect immediately, and returns an acknowledgement without reading the rules back or retrying.
- e544dbe: Add the `create-role`, `update-role` and `delete-role` MCP actions to `rbac-mcp-extras`. Each action performs a single RBAC backend role operation on behalf of the caller, takes effect immediately, and returns an acknowledgement without reading the role back or retrying.

### Patch Changes

- f0d582e: Upgrade the MCP integrations workspace to Backstage 1.57.4.
- 772a509: Upgrade the MCP integrations workspace to Backstage 1.58.0.

## 0.2.0

### Minor Changes

- cc6b8bd: Add a new `rbac-mcp-extras` backend plugin with four read-only MCP actions for RBAC: `list-roles`, `get-role`, `list-permissions` and `list-condition-rules`. The actions call the RBAC backend over its HTTP API on behalf of the caller.
