---
'@red-hat-developer-hub/backstage-plugin-rbac-mcp-extras': minor
---

Add a new `rbac-mcp-extras` backend plugin with four read-only MCP actions for RBAC: `list-roles`, `get-role`, `list-permissions` and `list-condition-rules`. The actions call the RBAC backend over its HTTP API on behalf of the caller.
