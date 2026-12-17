# @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common

## 5.7.0

### Patch Changes

- 7ce48d8: Updated dependency `prettier` to `3.10.3`.
- 93adb26: Updated dependency `prettier` to `3.10.2`.

## 5.6.0

## 5.5.0

### Minor Changes

- 2f4edf2: Backstage version bump to v1.57.1

## 5.4.0

### Minor Changes

- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

### Patch Changes

- dc818df: Updated dependency `prettier` to `3.9.10`.
- b319862: Updated dependency `prettier` to `3.10.1`.
- d25a6bd: Updated dependency `prettier` to `3.10.0`.

## 5.3.10

## 5.3.9

## 5.3.8

## 5.3.7

## 5.3.6

## 5.3.5

## 5.3.4

### Patch Changes

- fb4ecee: Updated dependency `prettier` to `3.9.9`.

## 5.3.3

## 5.3.2

## 5.3.1

## 5.3.0

### Patch Changes

- 2bebbeb: Updated dependency `prettier` to `3.9.8`.
- 22ab37c: Updated dependency `prettier` to `3.9.7`.

## 5.2.0

## 5.1.0

## 5.0.2

## 5.0.1

### Patch Changes

- fe51be2: Backstage version bump to v1.54.6

## 5.0.0

### Major Changes

- 5741af9: Consolidate Intelligent Assistant RBAC permissions into four feature-linked sets: `intelligent-assistant.chat`, `intelligent-assistant.notebooks`, `intelligent-assistant.mcp.tools`, and `intelligent-assistant.skills`. Update backend routes, frontend permission checks, example RBAC policies, and documentation to use the new permission names and exported constants.

## 4.3.0

## 4.2.0

### Minor Changes

- 5238698: Backstage version bump to v1.54.5

## 4.1.0

### Minor Changes

- 6c8f76d: Removed public `iaSavedPromptsManagePermission` from the common package. Saved-prompts backend routes now require `intelligent-assistant.chat.use`. Operators should drop `intelligent-assistant.saved-prompts.manage` from RBAC CSVs; `chat.use` is enough.

## 4.0.0

### Major Changes

- adb65c9: Breaking changes to MCP permissions using behavior-linked vocabulary rather than CRUD-linked vocabulary:

  | Before (Lightspeed)     | Before (Intelligent Assistant)     | After              |
  | ----------------------- | ---------------------------------- | ------------------ |
  | `lightspeed.mcp.read`   | `intelligent-assistant.mcp.read`   | `mcp.tools.use`    |
  | `lightspeed.mcp.manage` | `intelligent-assistant.mcp.manage` | `mcp.tools.manage` |

  Removed permission CRUD action attributes; RBAC entries for these permission sets now use the generic `use` action.

  Permission variable renamed from `iaMcpReadPermission` to `iaMcpUsePermission`; `iaMcpManagePermission` keeps its name.

  Plugin documentation and example RBAC policy CSV updated to reflect the new MCP permission names.

- 0ed3adc: Breaking changes to the notebooks permissions model that uses behavior-linked vocabulary:

  | Before (Lightspeed)        | Before (Intelligent Assistant)        | After                                    |
  | -------------------------- | ------------------------------------- | ---------------------------------------- |
  | `lightspeed.notebooks.use` | `intelligent-assistant.notebooks.use` | `intelligent-assistant.notebooks.use`    |
  |                            |                                       | `intelligent-assistant.notebooks.manage` |
  - `notebooks.use` covers list/read/create session, upload document, and query endpoints
  - `notebooks.manage` covers update/delete session and document endpoints

  Removed permission CRUD action attributes; RBAC entries for notebooks permission sets now use the generic `use` action.

  Hard-coded permission names were replaced by constants from the permission entities.

  Plugin documentation and example RBAC policy CSV updated to reflect the notebooks permission model.

- f1dba9b: Breaking changes to the permissions model that uses behavior-linked vocabulary rather than CRUD-linked vocabulary:

  | Before (Lightspeed)      | Before (Intelligent Assistant)      | After                               |
  | ------------------------ | ----------------------------------- | ----------------------------------- |
  | `lightspeed.chat.read`   | `intelligent-assistant.chat.read`   | `intelligent-assistant.chat.access` |
  | `lightspeed.chat.create` | `intelligent-assistant.chat.create` | `intelligent-assistant.chat.use`    |
  | `lightspeed.chat.delete` | `intelligent-assistant.chat.delete` | `intelligent-assistant.chat.manage` |
  | `lightspeed.chat.update` | `intelligent-assistant.chat.update` | `intelligent-assistant.chat.manage` |

  Changes are applied to `lightspeed` (Frontend), `lightspeed-backend`, and `lightspeed-common` plugins.

  Removed permission CRUD action attributes, rbac entries for permission sets now to generic 'use' action, allows `intelligent-assistant.chat.manage` to combine the update and delete actions.

  Any hard-coded permission names have been replaced by constants, source references permission names from the permission entities.

  `Trans.test.tsx` component test unit has permission names to reflect Intelligent Assistant for RHDH.

  Additionally, hard-coded permission names have been replaced by local constants with the new names set.

  Plugin documentation changes to revise information to permissions model changes to Intelligent Assistant for RHDH.

  Changed permission variable 'lightspeed' prefix to 'ia' to use Intelligent Assistant rebranding.

  Changes to example RBAC policy CSV file to reflect Intelligent Assistant for RHDH.

### Patch Changes

- 3d1d7d7: introduced new endpoint to proxy to LCORE /v1/skills endpoint, to be able to list available skills. also the backend endpoint will be gated by the new rbac permission: intelligent-assistant.skills.access

## 3.2.0

### Minor Changes

- 81b7ed2: add saved prompts endpoint

### Patch Changes

- e0d0986: Updated dependency `prettier` to `3.9.6`.
- 8966faf: Updated dependency `prettier` to `3.9.5`.

## 3.1.0

## 3.0.3

## 3.0.2

## 3.0.1

## 3.0.0

### Major Changes

- 95d26f7: BREAKING CHANGE: Rename Lightspeed plugins to Intelligent Assistant. npm package names, Backstage plugin IDs (`pluginId`), backend API base URLs (`/api/lightspeed` → `/api/intelligent-assistant`), app-config namespace (`lightspeed:` → `intelligent-assistant:`), RBAC permission names (`lightspeed.*` → `intelligent-assistant.*`), scalprum identifiers, NFS extension names, and translation refs have all been updated. See the backend plugin README migration guide for full details.
- 95d26f7: BREAKING CHANGE: The configuration namespace has been renamed from `lightspeed` to `intelligent-assistant`. Update your `app-config.yaml` to replace `lightspeed:` with `intelligent-assistant:`. RBAC permission policy names have also been renamed (e.g., `lightspeed.chat.read` → `intelligent-assistant.chat.read`). Update your `rbac-policy.csv` accordingly. See the migration guide in the lightspeed-backend plugin's README for full details.

### Minor Changes

- 95d26f7: Backstage version bump to v1.52.1

### Patch Changes

- 95d26f7: Updated dependency `prettier` to `3.8.4`.

# @red-hat-developer-hub/backstage-plugin-lightspeed-common

## 2.9.1

## 2.9.0

## 2.8.7

## 2.8.6

## 2.8.5

## 2.8.4

## 2.8.3

## 2.8.2

## 2.8.1

## 2.8.0

## 2.7.1

## 2.7.0

## 2.6.8

## 2.6.7

## 2.6.6

## 2.6.5

## 2.6.4

## 2.6.3

## 2.6.2

### Patch Changes

- 5148408: Migrated to Jest 30 as required by @backstage/cli 0.36.0.

## 2.6.1

## 2.6.0

## 2.5.1

## 2.5.0

## 2.4.0

## 2.3.0

## 2.2.1

## 2.2.0

## 2.1.0

## 2.0.0

### Minor Changes

- 024d5a8: Added MCP Server management backend APIs with per-user preferences, on-demand validation, and new permissions (lightspeed.mcp.read, lightspeed.mcp.manage)
- 7db4bed: Implement AI Notebooks session, document, and query service
- 01241c2: Backstage version bump to v1.49.2
  moved existing app to app-legacy
  app now runs the NFS model

## 1.4.0

## 1.3.0

### Minor Changes

- 0a7c742: Backstage version bump to v1.47.3

## 1.2.3

## 1.2.2

### Patch Changes

- aaac497: Updated dependency `prettier` to `3.8.1`.

## 1.2.1

### Patch Changes

- 9c17c36: Updated dependency `prettier` to `3.8.0`.

## 1.2.0

## 1.1.2

## 1.1.1

## 1.1.0

### Minor Changes

- 99f35d5: Backstage version bump to v1.45.2

## 1.0.4

### Patch Changes

- 58e26ba: '@red-hat-developer-hub/backstage-plugin-lightspeed' :
  - Added missing translations for untranslated labels across the Lightspeed chat UI.
  - Added lightspeed settings kebab menu
  - Added a new “Pinned” section. The section is conditionally visible only when pinning chats are enabled in Lightspeed settings. It shows an empty state when no chats are pinned.
  - Added Kebab menu actions to each chat item with actions: Rename, Pin, Unpin
  - Implemented logic to move chats between Pinned and Recent sections based on the selected action (“Pin” / “Unpin”).
  - Updated search behavior to show results under both Pinned and Recent groups (when enabled), including appropriate empty search messaging.
  - The Rename action opens a dialog with an editable text field and confirm/cancel actions.
  - Replaced the patternfly components with MUI to match the Figma designs [Design 1](https://www.figma.com/design/urwU8VqRvHfbxMqxeVknrv/RHDH-Lightspeed---AI-Assistant?node-id=1523-1670&t=CqnUYsxar0PtjAjZ-0)
    [Design 2](https://www.figma.com/design/urwU8VqRvHfbxMqxeVknrv/RHDH-Lightspeed---AI-Assistant?node-id=2514-5415&t=PphIEOl5Yzmgv5tI-0)

  '@red-hat-developer-hub/backstage-plugin-lightspeed-common':

  Added the Update api client

- 40b80fe: Remove "lifecycle" keywords and "supported-versions" in package.json. Change "lifecycle" to active in catalog.yaml

## 1.0.3

## 1.0.2

## 0.4.0

### Minor Changes

- d922b04: Backstage version bump to v1.42.5

## 0.3.4

### Patch Changes

- 0e00cb6: Upgrade backstage to 1.39.1

## 0.3.3

### Patch Changes

- a79f849: Updated dependency `prettier` to `3.6.2`.

## 0.3.2

### Patch Changes

- 5d80736: Renamed permissions to align with the updated naming convention:
  - `lightspeed.conversations.read` → `lightspeed.chat.read`
  - `lightspeed.conversations.create` → `lightspeed.chat.create`
  - `lightspeed.conversations.delete` → `lightspeed.chat.delete`

## 0.3.1

### Patch Changes

- a9e5f32: Updated dependency `@openapitools/openapi-generator-cli` to `2.20.0`.
  Updated dependency `prettier` to `3.5.3`.
  Updated dependency `@redhat-developer/red-hat-developer-hub-theme` to `0.5.1`.
  Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.6.0`.
  Updated dependency `@janus-idp/cli` to `3.5.0`.

## 0.3.0

### Minor Changes

- 91a66a8: Backstage version bump to v1.35.1

## 0.2.1

### Patch Changes

- 8001249: fix dynamic plugins packaging

## 0.2.0

### Minor Changes

- e41a860: Backstage version bump to v1.34.2

## 0.1.3

### Patch Changes

- d59e940: Updated dependency `prettier` to `3.4.2`.

## 0.1.2

### Patch Changes

- 5f6faba: update peer dependancies

## 0.1.1

### Patch Changes

- c113d1a: add rbac permission support
