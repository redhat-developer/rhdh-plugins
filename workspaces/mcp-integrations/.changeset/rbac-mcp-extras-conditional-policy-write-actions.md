---
'@red-hat-developer-hub/backstage-plugin-rbac-mcp-extras': minor
---

Add the `create-conditional-policy`, `update-conditional-policy` and `delete-conditional-policy` MCP actions to `rbac-mcp-extras`. Update and delete accept a policy ID or a selector by role, plugin, resource type and permission. Each action applies one mutation on behalf of the caller and returns the policy ID and backend status. Conditional policy writes accept action strings and named permissions so callers can use the format their RBAC backend requires.
