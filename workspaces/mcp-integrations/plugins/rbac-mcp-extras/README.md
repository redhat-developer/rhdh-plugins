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

## Action names, inputs and outputs

Actions are registered under the `rbac-mcp-extras` plugin ID. The actions
registry identifies them as `rbac-mcp-extras:<name>`. With the default
`mcpActions.namespacedToolNames: true` setting, MCP clients see them as
`rbac-mcp-extras.<name>`; with `namespacedToolNames: false`, they see the short
name only.

| MCP tool name                          | Actions registry ID                    | Input                                      | Output                                                                                                    |
| -------------------------------------- | -------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `rbac-mcp-extras.list-roles`           | `rbac-mcp-extras:list-roles`           | none (`{}`)                                | `roles`: array of `{ name, memberReferences, metadata? }`                                                 |
| `rbac-mcp-extras.get-role`             | `rbac-mcp-extras:get-role`             | `roleEntityRef`, e.g. `role:default/admin` | `role`, `permissions` (assigned permission rules), `conditionalPolicies` (conditional policies with `id`) |
| `rbac-mcp-extras.list-permissions`     | `rbac-mcp-extras:list-permissions`     | none (`{}`)                                | `plugins`: array of `{ pluginId, policies: [{ name, policy, resourceType? }] }`                           |
| `rbac-mcp-extras.list-condition-rules` | `rbac-mcp-extras:list-condition-rules` | none (`{}`)                                | `plugins`: array of `{ pluginId, rules: [{ name, description, resourceType, paramsSchema? }] }`           |

Role `metadata` fields (`description`, `source`, `author`, `modifiedBy`,
`owner`, `createdAt`, `lastModified`, `isDefault`) are returned as the RBAC
backend reports them. They may be missing or `null`, for example `owner` on
migrated roles.

Example `get-role` input:

```json
{ "roleEntityRef": "role:default/developers" }
```

Example `get-role` output:

```json
{
  "role": {
    "name": "role:default/developers",
    "memberReferences": ["group:default/dev-team"],
    "metadata": { "source": "rest" }
  },
  "permissions": [
    {
      "entityReference": "role:default/developers",
      "permission": "catalog-entity",
      "policy": "read",
      "effect": "allow",
      "metadata": { "source": "rest" }
    }
  ],
  "conditionalPolicies": [
    {
      "id": 1,
      "roleEntityRef": "role:default/developers",
      "result": "CONDITIONAL",
      "pluginId": "catalog",
      "resourceType": "catalog-entity",
      "permissionMapping": ["delete"],
      "conditions": {
        "rule": "IS_ENTITY_OWNER",
        "resourceType": "catalog-entity",
        "params": { "claims": ["group:default/dev-team"] }
      }
    }
  ]
}
```

Example `list-roles` output (the input is `{}`):

```json
{
  "roles": [
    {
      "name": "role:default/developers",
      "memberReferences": ["group:default/dev-team"],
      "metadata": { "source": "rest", "description": "Developer access" }
    }
  ]
}
```

Each action also publishes these examples, and its JSON input and output
schemas, through the actions registry.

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

Unlike the other `*-mcp-extras` plugins, this plugin is deliberately not added
to the workspace dev backend in `packages/backend`. That backend does not run
the RBAC backend plugin (`@backstage-community/plugin-rbac-backend`), so every
action would fail with a `ServiceUnavailableError`. To try the actions, add
the plugin to a backend that also runs the RBAC backend, as described in
[Installation](#installation).
