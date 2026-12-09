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

The following role write actions are provided. Each one performs exactly one
RBAC backend request, and a successful write changes the live RBAC
configuration immediately:

- `create-role` — creates a role with its initial members and optional
  `description` and `owner` (`POST /roles`). It does not assign permissions.
- `update-role` — replaces a role's members and metadata, or renames it
  (`PUT /roles/:kind/:namespace/:name`). The caller supplies the current
  members in `oldRole` (for example from `get-role`) and the new values in
  `newRole`. The action never fetches the old values itself, so the RBAC
  backend rejects stale values instead of the action overwriting changes made
  in the meantime.
- `delete-role` — deletes the whole role and all of its memberships
  (`DELETE /roles/:kind/:namespace/:name`). No further cleanup is performed;
  permission rules and conditional policies are handled only as the RBAC
  backend's role deletion handles them.

The following permission rule write actions are provided. Successful writes
change the live RBAC configuration immediately; see
[Permission rule writes](#permission-rule-writes).

- `create-permissions` — assigns permission rules to one or more roles.
- `update-permissions` — replaces existing permission rules of a role with new
  rules.
- `delete-permissions` — removes the listed permission rules from a role,
  keeping its other rules.

The following conditional policy write actions are provided. Successful writes
change the live RBAC configuration immediately; see
[Conditional policy writes](#conditional-policy-writes).

- `create-conditional-policy` — creates a conditional policy for a role and
  returns its ID.
- `update-conditional-policy` — replaces an existing conditional policy selected
  by ID or by its role, plugin, resource type and permission.
- `delete-conditional-policy` — deletes a conditional policy selected the same way.

## Action names, inputs and outputs

Actions are registered under the `rbac-mcp-extras` plugin ID. The actions
registry identifies them as `rbac-mcp-extras:<name>`. With the default
`mcpActions.namespacedToolNames: true` setting, MCP clients see them as
`rbac-mcp-extras.<name>`; with `namespacedToolNames: false`, they see the short
name only.

| MCP tool name                               | Actions registry ID                         | Input                                                                                                   | Output                                                                                                    |
| ------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `rbac-mcp-extras.list-roles`                | `rbac-mcp-extras:list-roles`                | none (`{}`)                                                                                             | `roles`: array of `{ name, memberReferences, metadata? }`                                                 |
| `rbac-mcp-extras.get-role`                  | `rbac-mcp-extras:get-role`                  | `roleEntityRef`, e.g. `role:default/admin`                                                              | `role`, `permissions` (assigned permission rules), `conditionalPolicies` (conditional policies with `id`) |
| `rbac-mcp-extras.list-permissions`          | `rbac-mcp-extras:list-permissions`          | none (`{}`)                                                                                             | `plugins`: array of `{ pluginId, policies: [{ name, policy, resourceType? }] }`                           |
| `rbac-mcp-extras.list-condition-rules`      | `rbac-mcp-extras:list-condition-rules`      | none (`{}`)                                                                                             | `plugins`: array of `{ pluginId, rules: [{ name, description, resourceType, paramsSchema? }] }`           |
| `rbac-mcp-extras.create-role`               | `rbac-mcp-extras:create-role`               | `name`, `memberReferences`, `metadata?` (`description?`, `owner?`)                                      | `roleEntityRef`, `status` (`201`)                                                                         |
| `rbac-mcp-extras.update-role`               | `rbac-mcp-extras:update-role`               | `roleEntityRef`, `oldRole` (`memberReferences`), `newRole` (`name?`, `memberReferences`, `metadata?`)   | `roleEntityRef` (after any rename), `status` (`200`, or `204` when nothing changed)                       |
| `rbac-mcp-extras.delete-role`               | `rbac-mcp-extras:delete-role`               | `roleEntityRef`                                                                                         | `roleEntityRef`, `status` (`204`)                                                                         |
| `rbac-mcp-extras.create-permissions`        | `rbac-mcp-extras:create-permissions`        | `permissions`: array of `{ entityReference, permission, policy, effect }`                               | `roleEntityRefs`, `status` (`201`)                                                                        |
| `rbac-mcp-extras.update-permissions`        | `rbac-mcp-extras:update-permissions`        | `roleEntityRef`, `oldPolicy` and `newPolicy`: arrays of `{ permission, policy, effect }`                | `roleEntityRef`, `status` (`200`, or `204` when nothing changed)                                          |
| `rbac-mcp-extras.delete-permissions`        | `rbac-mcp-extras:delete-permissions`        | `roleEntityRef`, `permissions`: array of `{ permission, policy, effect }`                               | `roleEntityRef`, `status` (`204`)                                                                         |
| `rbac-mcp-extras.create-conditional-policy` | `rbac-mcp-extras:create-conditional-policy` | `roleEntityRef`, `pluginId`, `resourceType`, `permissionMapping`, `conditions`                          | `id`, `roleEntityRef`, `status` (`201`)                                                                   |
| `rbac-mcp-extras.update-conditional-policy` | `rbac-mcp-extras:update-conditional-policy` | `id` or `selector`, plus `roleEntityRef`, `pluginId`, `resourceType`, `permissionMapping`, `conditions` | `id`, `status` (`200`)                                                                                    |
| `rbac-mcp-extras.delete-conditional-policy` | `rbac-mcp-extras:delete-conditional-policy` | `id` or `selector`                                                                                      | `id`, `status` (`204`)                                                                                    |

In permission rules, `policy` is one of `create`, `read`, `update`, `delete` or
`use`, and `effect` is `allow` or `deny`. Rules returned by `get-role` can be
passed as they are. `entityReference` is required only by `create-permissions`,
which uses it as the role to assign each rule to. `update-permissions` and
`delete-permissions` take the role from `roleEntityRef` alone and ignore any
`entityReference` or `metadata` on a rule.

Role `metadata` fields (`description`, `source`, `author`, `modifiedBy`,
`owner`, `createdAt`, `lastModified`, `isDefault`) are returned as the RBAC
backend reports them. They may be missing or `null`, for example `owner` on
migrated roles.

The role write actions check their input before sending any request, and these
checks mirror the RBAC backend's role validation:

- Role names, members and owners must be full entity references such as
  `role:default/developers`, `user:default/alice` or `group:default/platform`.
- `memberReferences` must list at least one member, in both `oldRole` and
  `newRole` for `update-role`.
- The owner must be a user or group reference.

There is one intentional difference. The RBAC backend also accepts role
references as members, but it does not support role inheritance, so the role
write actions accept only user and group members.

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

Example `update-role` input that adds a member:

```json
{
  "roleEntityRef": "role:default/developers",
  "oldRole": { "memberReferences": ["group:default/dev-team"] },
  "newRole": {
    "memberReferences": ["group:default/dev-team", "user:default/alice"],
    "metadata": { "owner": "group:default/platform" }
  }
}
```

The RBAC backend removes the members listed in `oldRole.memberReferences` and
adds those in `newRole.memberReferences`, so list all current members in
`oldRole` to replace the whole member list. When
`newRole.metadata.description` is omitted, the RBAC backend keeps the current
description. When `newRole.metadata.owner` is omitted, the RBAC backend clears
the owner, so pass the current owner to keep it.

The RBAC backend returns no content for role writes. The write actions
therefore return an acknowledgement with the target `roleEntityRef` and the
backend `status`, and never read the role back. Use `get-role` to inspect the
resulting state.

Example `update-permissions` input and output:

```json
{
  "roleEntityRef": "role:default/developers",
  "oldPolicy": [
    { "permission": "catalog-entity", "policy": "delete", "effect": "allow" }
  ],
  "newPolicy": [
    { "permission": "catalog-entity", "policy": "delete", "effect": "deny" }
  ]
}
```

```json
{ "roleEntityRef": "role:default/developers", "status": 200 }
```

Each action also publishes these examples, and its JSON input and output
schemas, through the actions registry.

## Permission rule writes

Each write action sends exactly one request to the RBAC backend, which applies
its own validation, source restrictions and audit logging:

| Action               | Backend operation                                                      |
| -------------------- | ---------------------------------------------------------------------- |
| `create-permissions` | `POST /policies` with the rule list                                    |
| `update-permissions` | `PUT /policies/:kind/:namespace/:name` with `{ oldPolicy, newPolicy }` |
| `delete-permissions` | `DELETE /policies/:kind/:namespace/:name` with the rules to remove     |

- Before sending any request, the actions reject role references that are not
  full `role:<namespace>/<name>` references, empty rule lists, an empty
  `permission`, and an unknown `policy` or `effect`.
- Batches follow the backend's rules. The backend rejects the whole request if
  any rule is invalid, is a duplicate, already exists (create) or does not exist
  (update and delete). `update-permissions` is rejected when `oldPolicy` has
  more rules than `newPolicy`. The actions never split a request into several
  backend calls.
- Rules can only be changed for roles whose source is `rest` or `legacy`.
  Rules of roles from other sources, such as a CSV file or configuration, are
  rejected with a `NotAllowedError`.
- `update-permissions` does not fetch the current rules. `oldPolicy` must list
  rules that still exist (see `get-role`), otherwise the update is rejected.
- The actions return the backend status as an acknowledgement. They do not
  read the rules back, so the caller does not need read access; use
  `get-role` to inspect the result.
- Requests are never retried. If the backend fails or the connection drops
  after the request was sent, the action reports that the outcome is unknown
  and the change may already have taken effect. Inspect the current state
  before deciding whether to retry.

## Conditional policy writes

Each action sends one mutation to the RBAC backend, which applies its own
validation, authorization and audit logging.

| Action                      | Backend operation                                 |
| --------------------------- | ------------------------------------------------- |
| `create-conditional-policy` | `POST /roles/conditions` with the policy          |
| `update-conditional-policy` | `PUT /roles/conditions/:id` with the whole policy |
| `delete-conditional-policy` | `DELETE /roles/conditions/:id`                    |

A conditional policy has a `roleEntityRef`, the `pluginId` and `resourceType`
it applies to, `permissionMapping` and `conditions`. Use the mapping format
supported by your backend. RBAC backend 7.12.5 uses action strings such as
`"delete"`. RBAC backend 8.2.1 requires named mappings such as
`{ "name": "catalog.entity.delete", "action": "delete" }` for REST writes.
The supported actions are `create`, `read`, `update`, `delete` and `use`.
The actions always send the policy with `result: CONDITIONAL`.
`conditions` is either a rule condition
`{ rule, resourceType, params? }` or a combination of conditions with
`{ allOf: [...] }`, `{ anyOf: [...] }` or `{ not: ... }`, nested to any depth.
Use `list-condition-rules` to find the available rules and their parameter
schemas, and `get-role` to find the IDs of existing policies.

Example `create-conditional-policy` input with named mappings and its output

```json
{
  "roleEntityRef": "role:default/developers",
  "pluginId": "catalog",
  "resourceType": "catalog-entity",
  "permissionMapping": [
    { "name": "catalog.entity.refresh", "action": "update" },
    { "name": "catalog.entity.delete", "action": "delete" }
  ],
  "conditions": {
    "anyOf": [
      {
        "rule": "IS_ENTITY_OWNER",
        "resourceType": "catalog-entity",
        "params": { "claims": ["group:default/dev-team"] }
      },
      {
        "not": {
          "rule": "IS_ENTITY_KIND",
          "resourceType": "catalog-entity",
          "params": { "kinds": ["System"] }
        }
      }
    ]
  }
}
```

```json
{ "id": 3, "roleEntityRef": "role:default/developers", "status": 201 }
```

### Select a policy to update or delete

Supply exactly one of `id` or `selector`. Use the ID from
`create-conditional-policy` or `get-role` to send the mutation directly, or
describe the existing policy as in this `delete-conditional-policy` input.

```json
{
  "selector": {
    "roleEntityRef": "role:default/developers",
    "pluginId": "catalog",
    "resourceType": "catalog-entity",
    "action": "delete",
    "permissionName": "catalog.entity.delete"
  }
}
```

Omit `permissionName` for an action-only mapping. When provided, it matches an
exact permission name in a named mapping. A selector for any action in a
multi-action policy targets the whole policy. The action first looks up policies
visible to the caller through `GET /roles/conditions`. No matches produce
`NotFoundError`. Multiple matches produce `ConflictError`, and you can refine
the selector with a permission name or use the ID. The lookup and write are
separate requests, so concurrent changes can occur between them.

- Before sending any request, the actions reject role references that are not
  full `role:<namespace>/<name>` references, an empty `pluginId` or
  `resourceType`, an empty or unknown `permissionMapping`, and `conditions`
  that do not follow the structure above, such as an empty `allOf`, a `not`
  with an array, or a condition without a `rule`. Policy IDs must be positive
  integers.
- `update-conditional-policy` replaces the whole policy, so all policy fields
  must be given. Use the existing policy's fields in `selector` and the desired
  values in the top-level fields. To update by ID, edit the policy returned by
  `get-role` and pass it back with its `id`.
- A missing policy ID, or the ID of a policy that is not visible to the
  caller, is reported as a `NotFoundError`. A denial for the caller or for the
  target role is reported as a `NotAllowedError` with the RBAC backend's
  message.
- If the backend rejects a policy, the action returns the error and sends
  no further requests.
- `create-conditional-policy` returns the ID created by the RBAC backend. The
  update and delete actions return the policy ID and the backend status. None
  of the actions read the policy back; use `get-role` to inspect the result.
- If the backend fails or the connection drops after a write request was
  sent, the action reports that the outcome is unknown and the change may
  already have taken effect. Inspect the current state before deciding whether
  to retry.

### Save-time rule validation

The actions check the structure of `conditions`. Rule validation varies by
backend version. RBAC backend 7.12.5 can save a policy with an unknown rule.
Version 8.2.1 rejects rules that the plugin has not declared for the resource
type. Use `list-condition-rules` to find rule names and parameter schemas for
your installation.

## Authorization

Every action calls the RBAC backend with a plugin request token issued on
behalf of the MCP caller. No service or administrator credentials are used and
tokens are not cached, so the RBAC backend evaluates its existing permissions
(`policy.entity.read` for the read actions, and `policy.entity.create`,
`policy.entity.update` and `policy.entity.delete` for the create, update and
delete write actions respectively), conditional filters and principal
restrictions for the caller on every invocation. The RBAC backend only accepts
writes from user principals, so a service principal can call the read actions
but receives a `NotAllowedError` from the write actions.

The RBAC backend also rejects writes to roles managed by another source, such
as roles defined in a CSV file or in configuration (including the default
role), with a `NotAllowedError`. The write actions return these rejections as
a `NotAllowedError` that includes the RBAC backend's message, so the different
causes can be told apart.

The Backstage actions registry only accepts basic permissions as an action
`visibilityPermission`, while `policy.entity.read`, `policy.entity.update` and
`policy.entity.delete` are resource permissions. For consistency, no action
sets a `visibilityPermission`, including `create-role`,
`create-permissions` and `create-conditional-policy` (whose
`policy.entity.create` permission is basic). All
actions are therefore listed to all MCP clients, and access is enforced by the
RBAC backend when an action is invoked. Action metadata contains no protected
data.

`get-role` combines three reads (`GET /roles/:kind/:namespace/:name`,
`GET /policies?entityRef=...` and `GET /roles/conditions?roleEntityRef=...`).
The result is not an atomic snapshot.

Errors are reported with the standard Backstage error types: `InputError`,
`AuthenticationError`, `NotAllowedError`, `NotFoundError` (also used for roles
that are hidden from the caller), `ConflictError` and `ServiceUnavailableError`.

Write actions are never retried. If a write request fails without a response,
or the backend fails with an unexpected status, the `ServiceUnavailableError`
states that the outcome is unknown and that the change may already have taken
effect. Inspect the current state, for example with `get-role`, before
deciding whether to retry.

## Compatibility

The REST contracts used by this plugin were verified against
`@backstage-community/plugin-rbac-backend` 8.2.1 and the actions registry of
`@backstage/backend-plugin-api` 1.10.0. The permission rule write contracts
were verified against the 8.2.1 source and are covered by unit tests with a
mocked backend, not yet by tests against a running RBAC backend. The
conditional policy lookup and write contracts were checked against the
published RBAC backend 7.12.5 and 8.2.1 sources. The conditional policy action
tests use a mocked backend.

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
