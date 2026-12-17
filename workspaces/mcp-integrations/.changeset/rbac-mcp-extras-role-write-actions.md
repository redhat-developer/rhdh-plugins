---
'@red-hat-developer-hub/backstage-plugin-rbac-mcp-extras': minor
---

Add the `create-role`, `update-role` and `delete-role` MCP actions to `rbac-mcp-extras`. Each action performs a single RBAC backend role operation on behalf of the caller, takes effect immediately, and returns an acknowledgement without reading the role back or retrying.
