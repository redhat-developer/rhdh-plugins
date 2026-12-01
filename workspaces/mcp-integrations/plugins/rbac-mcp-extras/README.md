# rbac-mcp-extras

A backend plugin that registers MCP actions for RHDH role-based access control
(RBAC) with the Backstage actions registry. It talks to the RBAC backend
(`@backstage-community/plugin-rbac-backend`, plugin ID `permission`) over its
HTTP API, so the RBAC backend plugin must also be installed and enabled in your
backend.

The following read-only actions are provided:

- `list-roles` — lists the roles visible to the caller, with their members and
  metadata such as the policy `source`. An empty list is a successful result;
  a caller without read access receives a `NotAllowedError` instead.
- `get-role` — returns a role's members, metadata, assigned permission rules
  and conditional policies, including the conditional policy IDs. It fails if
  the role is not visible or if any of the underlying reads fails, rather than
  returning a partial role.
- `list-permissions` — lists the permission definitions exposed by each plugin.
- `list-condition-rules` — lists the conditional rules exposed by each plugin,
  with their resource type and parameter schema.

## Authorization

Every action calls the RBAC backend with a plugin request token issued on
behalf of the MCP caller. No service or administrator credentials are used and
tokens are not cached, so the RBAC backend evaluates its existing permissions
(`policy.entity.read` for these actions), conditional filters and principal
restrictions for the caller on every invocation.

The Backstage actions registry only accepts basic permissions as an action
`visibilityPermission`, while `policy.entity.read` is a resource permission.
These actions are therefore listed to all MCP clients, and access is enforced
by the RBAC backend when an action is invoked. Action metadata contains no
protected data.

`get-role` combines three reads (`GET /roles/:kind/:namespace/:name`,
`GET /policies?entityRef=...` and `GET /roles/conditions?roleEntityRef=...`).
The result is not an atomic snapshot.

Errors are reported with the standard Backstage error types: `InputError`,
`AuthenticationError`, `NotAllowedError`, `NotFoundError` (also used for roles
that are hidden from the caller), `ConflictError` and `ServiceUnavailableError`.

## Compatibility

The REST contracts used by this plugin were verified against
`@backstage-community/plugin-rbac-backend` 8.2.1 and the actions registry of
`@backstage/backend-plugin-api` 1.10.0.

## Installation

This plugin is installed via the `@red-hat-developer-hub/backstage-plugin-rbac-mcp-extras` package. To install it to your backend package, run the following command:

```bash
# From your root directory
yarn --cwd packages/backend add @red-hat-developer-hub/backstage-plugin-rbac-mcp-extras
```

Then add the plugin to your backend in `packages/backend/src/index.ts`:

```ts
const backend = createBackend();
// ...
backend.add(import('@red-hat-developer-hub/backstage-plugin-rbac-mcp-extras'));
```

To expose the actions through the MCP server, add `rbac-mcp-extras` to the
action plugin sources in your app config:

```yaml
backend:
  actions:
    pluginSources:
      - 'rbac-mcp-extras'
```

## Development

This plugin backend can be started in a standalone mode from directly in this
package with `yarn start`. It is a limited setup that is most convenient when
developing the plugin backend itself.

If you want to run the entire project, including the frontend, run `yarn start` from the root directory.
