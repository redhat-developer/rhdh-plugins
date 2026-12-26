# @red-hat-developer-hub/backstage-plugin-kubernetes-mcp-extras

## 0.3.1

### Patch Changes

- f0d582e: Upgrade the MCP integrations workspace to Backstage 1.57.4.
- 772a509: Upgrade the MCP integrations workspace to Backstage 1.58.0.

## 0.3.0

### Minor Changes

- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

## 0.2.0

### Minor Changes

- 8c23687: Add a new `kubernetes-mcp-extras` backend plugin with two MCP actions ported from backstage/backstage#33832: `get-kubernetes-clusters` and `get-kubernetes-resources-for-entity`. The actions call the `kubernetes-backend` plugin over its HTTP API on behalf of the caller.
