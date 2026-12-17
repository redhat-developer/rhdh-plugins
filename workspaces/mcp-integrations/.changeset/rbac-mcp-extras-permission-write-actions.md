---
'@red-hat-developer-hub/backstage-plugin-rbac-mcp-extras': minor
---

Add the `create-permissions`, `update-permissions` and `delete-permissions` MCP actions to `rbac-mcp-extras`. Each action performs a single RBAC backend permission-rule operation on behalf of the caller, takes effect immediately, and returns an acknowledgement without reading the rules back or retrying.
