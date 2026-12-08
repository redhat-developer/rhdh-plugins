---
'@red-hat-developer-hub/backstage-plugin-rbac-mcp-extras': minor
---

Add the `create-conditional-policy`, `update-conditional-policy` and `delete-conditional-policy` MCP actions to `rbac-mcp-extras`. Each action performs a single RBAC backend conditional-policy operation on behalf of the caller, takes effect immediately, and returns the policy ID and backend status without reading the policy back or retrying. The README documents that the inspected RHDH 2.1.0 RBAC backend checks condition structure, but not rule names or parameters, when a policy is saved.
