# @red-hat-developer-hub/backstage-plugin-intelligent-assistant-backend

## 5.7.0

### Minor Changes

- 8b820f1: Add dedicated MCP token-encryption keys config and fail closed in production when no encryption keys are configured.

### Patch Changes

- 7ce48d8: Updated dependency `prettier` to `3.10.3`.
- 93adb26: Updated dependency `prettier` to `3.10.2`.
- Updated dependencies [7ce48d8]
- Updated dependencies [93adb26]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.7.0

## 5.6.0

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.6.0

## 5.5.0

### Minor Changes

- 2f4edf2: Backstage version bump to v1.57.1

### Patch Changes

- d8e9720: Remove the redundant `MiddlewareFactory` error handler from the plugin router, since the host `httpRouter` service already adds one after every plugin's routes. Move `@backstage/backend-defaults` to `devDependencies` so it is no longer bundled into the dynamic plugin.
- 9c7551e: Replace `markitdown-ts` with `unpdf` for AI Notebooks PDF text extraction. The backend no longer depends on the platform-specific `@napi-rs/canvas` binary, so it loads on non-x86-64 architectures, and its install footprint and startup memory are significantly smaller. Unreadable or password-protected PDFs, and PDFs without a text layer, are now rejected with a 400 error that does not include the file content.
- Updated dependencies [2f4edf2]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.5.0

## 5.4.0

### Minor Changes

- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

### Patch Changes

- 37485a2: Decode only the leading bytes of image attachments when checking their JPEG or WebP signature, instead of decoding the whole image.
- 8740c56: Encode conversation IDs in upstream rename URLs to preserve the authenticated user parameter.
- 9390015: Encode notebook vector-store and file IDs in outgoing Core URLs to preserve request paths when IDs contain URL delimiters.
- 9ae48d1: Prevent notebook event logs from including potentially private conversation and document content by logging only selected event metadata.
- 9618601: Preserve multibyte UTF-8 characters when notebook response streams split a character across chunks.
- b849168: Prevent notebook metadata from overriding ownership, name, description, and timestamps during session creation and updates.
- 1f2b786: Reduce upstream requests for notebook document listing and status polling by separating ownership checks from document-count loading.
- 732b55f: Preserve plain-text notebook upstream error messages by reading each error response body once before attempting JSON parsing.
- dc818df: Updated dependency `prettier` to `3.9.10`.
- b319862: Updated dependency `prettier` to `3.10.1`.
- d25a6bd: Updated dependency `prettier` to `3.10.0`.
- 7a92e3a: Avoid unused document-count lookups during notebook queries, uploads, and deletion. Reuse vector-store metadata during session updates while preserving document counts and embedding settings.
- 8a76d55: Apply JSON parsing per route so queries use their configured body limit and accept attachments larger than 100 KB.

  Check rate limits and permissions before parsing JSON on protected routes.

- fc71da4: Skip the per-user MCP settings lookup during chat requests when no MCP servers are configured.
- 2d55008: Ensure user-scoped Core proxy requests contain only the authenticated user ID. Match identity exemptions by GET method and exact route, allowing an optional trailing slash, and remove caller-supplied identities from exempt requests.
- Updated dependencies [0a42ebd]
- Updated dependencies [dc818df]
- Updated dependencies [b319862]
- Updated dependencies [d25a6bd]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.4.0

## 5.3.10

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.10

## 5.3.9

### Patch Changes

- 102547a: Updated dependency `msw` to `2.15.0`.
  Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^1.4.1`.
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.9

## 5.3.8

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.8

## 5.3.7

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.7

## 5.3.6

### Patch Changes

- c947abc: Expose `intelligent-assistant.screen-context` on the backend config schema with `@visibility frontend` so RHDH includes it in the frontend-injected config and the Enable screen context kebab option can appear.
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.6

## 5.3.5

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.5

## 5.3.4

### Patch Changes

- fb4ecee: Updated dependency `prettier` to `3.9.9`.
- Updated dependencies [fb4ecee]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.4

## 5.3.3

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.3

## 5.3.2

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.2

## 5.3.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.1

## 5.3.0

### Patch Changes

- 2bebbeb: Updated dependency `prettier` to `3.9.8`.
- 22ab37c: Updated dependency `prettier` to `3.9.7`.
- 84e4ad1: Retry vector store attach and file upload requests when lightspeed-core responds with HTTP 429 Too Many Requests. lightspeed-core bounds concurrent file uploads and vector store attaches with per-endpoint semaphores and rejects excess requests rather than queuing them, so bursty notebook uploads could fail intermittently. `VectorStoresOperator` now retries these two calls, honoring the `Retry-After` header when present and otherwise backing off exponentially (capped, up to 8 attempts).
- Updated dependencies [2bebbeb]
- Updated dependencies [22ab37c]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.0

## 5.2.0

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.2.0

## 5.1.0

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.1.0

## 5.0.2

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.0.2

## 5.0.1

### Patch Changes

- fe51be2: Backstage version bump to v1.54.6
- Updated dependencies [fe51be2]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.0.1

## 5.0.0

### Major Changes

- 5741af9: Consolidate Intelligent Assistant RBAC permissions into four feature-linked sets: `intelligent-assistant.chat`, `intelligent-assistant.notebooks`, `intelligent-assistant.mcp.tools`, and `intelligent-assistant.skills`. Update backend routes, frontend permission checks, example RBAC policies, and documentation to use the new permission names and exported constants.

### Patch Changes

- Updated dependencies [5741af9]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.0.0

## 4.3.0

### Minor Changes

- cfdfe68: Accept WebP (`image/webp`) image attachments on the `/v1/query` route alongside the existing JPEG support, validating them by their `RIFF....WEBP` magic bytes.

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@4.3.0

## 4.2.0

### Minor Changes

- 5238698: Backstage version bump to v1.54.5

### Patch Changes

- Updated dependencies [5238698]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@4.2.0

## 4.1.0

### Minor Changes

- 6c8f76d: Removed public `iaSavedPromptsManagePermission` from the common package. Saved-prompts backend routes now require `intelligent-assistant.chat.use`. Operators should drop `intelligent-assistant.saved-prompts.manage` from RBAC CSVs; `chat.use` is enough.

### Patch Changes

- c0d97e4: Removed unused `@langchain/core` and `@langchain/openai` dependencies left over after the backend switched from an in-process LangChain client to the Lightspeed Core HTTP proxy.
- e5deac5: AI Notebooks will use markitdown to clean up data before vectorizing documents
- Updated dependencies [6c8f76d]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@4.1.0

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

### Minor Changes

- e996529: Add inline rename for notebook resources with click or kebab menu, optimistic updates with rollback, frontend conflict validation, and backend PATCH endpoint with rollback on failure
- 0f32982: Deep context inteeligent-assistant model vision verification for 500 is not cached anymore
- 3d1d7d7: introduced new endpoint to proxy to LCORE /v1/skills endpoint, to be able to list available skills. also the backend endpoint will be gated by the new rbac permission: intelligent-assistant.skills.access

### Patch Changes

- 82742f0: Unify notebook terminology from "document" to "resource" across all UI strings, translations, and backend messages.
- Updated dependencies [3d1d7d7]
- Updated dependencies [adb65c9]
- Updated dependencies [0ed3adc]
- Updated dependencies [f1dba9b]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@4.0.0

## 3.2.0

### Minor Changes

- 81b7ed2: add saved prompts endpoint
- 9d2012f: add model-validation route to verify whether a model is multimodal. Can now attach images to models that support it.

### Patch Changes

- 21e3f43: Require `intelligent-assistant.chat.update` on `PUT /v2/conversations/:conversation_id` instead of the `intelligent-assistant.chat.create` permission.
- e0d0986: Updated dependency `prettier` to `3.9.6`.
- 8966faf: Updated dependency `prettier` to `3.9.5`.
- Updated dependencies [81b7ed2]
- Updated dependencies [e0d0986]
- Updated dependencies [8966faf]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@3.2.0

## 3.1.0

### Patch Changes

- 94e2278: Refactor the MCP server configure modal with PatternFly layout and improved credential management:

  - Add **Use organization default token** / **Use personal token** radio selectors when an app-config default token is available, replacing the remove-personal-token flow
  - Show server status, tools list, and enabled toggle with local draft state applied on Save
  - Hide the tools section when the server is disabled; keep status consistent while drafting an unverified personal token
  - Disable Save after a failed token validation until the input changes
  - Auto-enable the server after a successful personal token save
  - Add sortable **Name** and **Status** columns to the MCP servers table, with always-visible sort icons (gray when inactive, directional when active)
  - Keep the DCR configure modal aligned with personal-token servers (status, tools, enabled toggle, and Save/Cancel) with an additional DCR info alert and no token input
  - Show **Fetching status...** in the Status section while server tools/status are loading
  - Bump `@patternfly/react-core` to 6.6.0 and add translations for new modal strings (de, es, fr, it, ja)

  The backend now exposes `hasOrgToken` on MCP server list and patch responses so the UI can distinguish organization default tokens from personal-only servers.
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@3.1.0

## 3.0.3

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@3.0.3

## 3.0.2

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@3.0.2

## 3.0.1

### Patch Changes

- f2c72f4: Updated dependency `multer` to `^2.2.0`.
- f5068f1: Updated dependency `http-proxy-middleware` to `^3.0.7`.
- 9b05257: Updated dependency `form-data` to `^4.0.6`.
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@3.0.1

## 3.0.0

### Major Changes

- 95d26f7: BREAKING CHANGE: Rename Lightspeed plugins to Intelligent Assistant. npm package names, Backstage plugin IDs (`pluginId`), backend API base URLs (`/api/lightspeed` → `/api/intelligent-assistant`), app-config namespace (`lightspeed:` → `intelligent-assistant:`), RBAC permission names (`lightspeed.*` → `intelligent-assistant.*`), scalprum identifiers, NFS extension names, and translation refs have all been updated. See the backend plugin README migration guide for full details.
- 95d26f7: BREAKING CHANGE: The configuration namespace has been renamed from `lightspeed` to `intelligent-assistant`. Update your `app-config.yaml` to replace `lightspeed:` with `intelligent-assistant:`. RBAC permission policy names have also been renamed (e.g., `lightspeed.chat.read` → `intelligent-assistant.chat.read`). Update your `rbac-policy.csv` accordingly. See the migration guide in the lightspeed-backend plugin's README for full details.

### Minor Changes

- 95d26f7: Add DCR (Dynamic Client Registration) authentication support for Backstage-internal MCP servers, allowing the Lightspeed backend to mint per-user plugin request tokens instead of requiring static tokens.
- 95d26f7: add rate limiting to lightspeed and notebooks
- 95d26f7: bugfix - Notebooks routes 404 passthrough error resolved
- 95d26f7: Backstage version bump to v1.52.1

### Patch Changes

- 95d26f7: removed unused llama stack dependency (and transitive dependencies). removed dead constant.
- 95d26f7: Removed hardcoded vector_store_ids override to enable BYOK RAG sources
- 95d26f7: Add input size validation for queries and attachments to prevent resource exhaustion. Queries are limited to 32K characters, individual attachments to 20MB, and total attachments to 50MB.
- 95d26f7: Updated dependency `prettier` to `3.8.4`.
- 95d26f7: Updated dependency `llama-stack-client` to `^0.7.0`.
  Updated dependency `msw` to `2.14.6`.
  Updated dependency `langsmith` to `^0.7.0`.
  Updated dependency `@patternfly/react-core` to `6.5.1`.
  Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.14.0`.
- Updated dependencies [95d26f7]
- Updated dependencies [95d26f7]
- Updated dependencies [95d26f7]
- Updated dependencies [95d26f7]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@3.0.0

# @red-hat-developer-hub/backstage-plugin-lightspeed-backend

## 2.9.1

### Patch Changes

- 2714194: Security: Sanitize LCS error responses to prevent information disclosure
- d49a228: add middleware for identity resolution
- e142be3: refactor permission handling and update proxy passthrough
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.9.1

## 2.9.0

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.9.0

## 2.8.7

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.8.7

## 2.8.6

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.8.6

## 2.8.5

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.8.5

## 2.8.4

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.8.4

## 2.8.3

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.8.3

## 2.8.2

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.8.2

## 2.8.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.8.1

## 2.8.0

### Minor Changes

- 3c9c556: - Hide notebooks tab when `lightspeed.notebooks.enabled: false` in config
  - Fix notebook queries to display correct model from config instead of chat's selected model
  - Add `/notebook-conversation-ids` endpoint to filter notebook conversations from chat list even when notebooks disabled
- 674f043: URL filetype backend support removed

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.8.0

## 2.7.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.7.1

## 2.7.0

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.7.0

## 2.6.8

### Patch Changes

- 02f64dc: add return statement to /v1/feedback error handler to prevent unhandled error fallthrough
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.6.8

## 2.6.7

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.6.7

## 2.6.6

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.6.6

## 2.6.5

### Patch Changes

- 96041ee: update default LCORE host from 0.0.0.0 to 127.0.0.1
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.6.5

## 2.6.4

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.6.4

## 2.6.3

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.6.3

## 2.6.2

### Patch Changes

- 5148408: Migrated to Jest 30 as required by @backstage/cli 0.36.0.
- Updated dependencies [5148408]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.6.2

## 2.6.1

### Patch Changes

- 3dfbbee: Update multer to v2.1.1
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.6.1

## 2.6.0

### Minor Changes

- c346ec1: updated config.d.ts to reflect app-config.yaml notebooks settings. Update notebooks system prompting

### Patch Changes

- cd803ed: harden proxy passthrough by adding allowlist for routes
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.6.0

## 2.5.1

### Patch Changes

- 5d17950: Retain Lightspeed chat and tool-call state when the chat UI remounts (for example when switching display mode between embedded and overlay), so the active thread and tool metadata are not dropped while messages are still streaming or before history refetches.
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.5.1

## 2.5.0

### Patch Changes

- d9df5b8: Add notebook chat with streaming support, document management, and UI improvements.
  - Backend: add SSE transform to normalize Responses API format to legacy streaming format so notebook chat streams token-by-token like the chat tab.
  - Frontend: add notebook chat view with conversation messages, document sidebar with per-document delete, and topic summary display.
  - Fix stale document list when re-opening a notebook by setting query staleTime to 0.
  - Hide model selector on the Notebooks tab while keeping the settings ellipsis menu visible.
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.5.0

## 2.4.0

### Minor Changes

- 161c1f2: ai-notebooks route name is now notebooks. Added a route to fetch single notebooks session by id

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.4.0

## 2.3.0

### Minor Changes

- dff8f34: All lightspeed query is now called with rhdh-docs vector_store. Notebooks app-config only now requires queryDefaults model and provider
  All files uploaded to lightspeed-stack will be converted to .txt

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.3.0

## 2.2.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.2.1

## 2.2.0

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.2.0

## 2.1.0

### Minor Changes

- cc98168: Migrated AI Notebooks from direct Llama Stack server to Lightspeed-Core integration

### Patch Changes

- 4379c1a: change casing of notebooks to lowercase
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.1.0

## 2.0.0

### Major Changes

- 7db4bed: Implement AI Notebooks session, document, and query service

### Minor Changes

- 024d5a8: Added MCP Server management backend APIs with per-user preferences, on-demand validation, and new permissions (lightspeed.mcp.read, lightspeed.mcp.manage)
- 0277bd0: Added the MCP servers selector/settings feature in Lightspeed with backend
  integration for listing servers, per-user token updates, and validation.

  In the settings panel, users can review server status, enable or disable
  eligible servers, configure personal tokens, and get inline token validation
  feedback. Token validation now runs automatically after typing stops and shows
  success (`Connection successful`) or error (`Authorization failed. Try again.`)
  before save.

- 01241c2: Backstage version bump to v1.49.2
  moved existing app to app-legacy
  app now runs the NFS model

### Patch Changes

- a98cbba: Encrypt MCP user tokens at rest using AES-256-GCM when backend.auth.keys is configured, fix Bearer prefix for direct MCP server validation
- c45aa19: Add stop button to interrupt a streaming conversation
- 7f44387: remove bearer from mcp header to adhere to LCORE standard
- Updated dependencies [024d5a8]
- Updated dependencies [7db4bed]
- Updated dependencies [01241c2]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.0.0

## 1.4.0

### Minor Changes

- 18aa761: **BREAKING** Replaces `fetch` function with built-in one and refactors source to fit the change. This change comes from [ADR014](https://github.com/backstage/backstage/blob/master/docs/architecture-decisions/adr014-use-fetch.md) that now recommends the use of the global built-in `fetch` function since Node v20.

  The changes are contained for the `lightspeed-backend` plugin, the `node-fetch` direct dependency is removed from `package.json` and makes the following changes to the `router.ts` source:

  ```diff
  import { MiddlewareFactory } from '@backstage/backend-defaults/rootHttpRouter';
  import { NotAllowedError } from '@backstage/errors';
  import { createPermissionIntegrationRouter } from '@backstage/plugin-permission-node';

  import express, { Router } from 'express';
  import { createProxyMiddleware } from 'http-proxy-middleware';
  -import fetch from 'node-fetch';

  import {
    lightspeedChatCreatePermission,
    lightspeedChatDeletePermission,
    lightspeedChatReadPermission,
    lightspeedPermissions,
  } from '@red-hat-developer-hub/backstage-plugin-lightspeed-common';

  +import { Readable } from 'node:stream';
  +
  import { userPermissionAuthorization } from './permission';
  import {
    DEFAULT_HISTORY_LENGTH,
    QueryRequestBody,
    RouterOptions,
  } from './types';
  import { validateCompletionsRequest } from './validation';
  ```

  Response piping has changed for the result of the built-in `fetch`:

  ```diff
  if (!fetchResponse.ok) {
    // Read the error body
    const errorBody = await fetchResponse.json();
    const errormsg = `Error from lightspeed-core server: ${errorBody.error?.message || errorBody?.detail?.cause || 'Unknown error'}`;
    logger.error(errormsg);

    // Return a 500 status for any upstream error
    response.status(500).json({
      error: errormsg,
    });
  +
  +  return
  }

  // Pipe the response back to the original response
  -fetchResponse.body.pipe(response);
  +if (fetchResponse.body) {
  +  const nodeStream = Readable.fromWeb(fetchResponse.body as any);
  +  nodeStream.pipe(response);
  +}
  ```

- 5ad82d7: Add support for multiple MCP servers with individual authentication headers

### Patch Changes

- 442ccf5: Updated dependency `msw` to `2.12.9`.
- b1417ce: Updated dependency `msw` to `2.12.8`.
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.4.0

## 1.3.0

### Minor Changes

- 0a7c742: Backstage version bump to v1.47.3

### Patch Changes

- Updated dependencies [0a7c742]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.3.0

## 1.2.3

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.2.3

## 1.2.2

### Patch Changes

- aaac497: Updated dependency `prettier` to `3.8.1`.
- Updated dependencies [aaac497]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.2.2

## 1.2.1

### Patch Changes

- 9c17c36: Updated dependency `prettier` to `3.8.0`.
- Updated dependencies [9c17c36]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.2.1

## 1.2.0

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.2.0

## 1.1.2

### Patch Changes

- ee71606: Updated dependency `msw` to `2.12.7`.
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.1.2

## 1.1.1

### Patch Changes

- b0c55d6: Updated dependency `msw` to `2.12.4`.
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.1.1

## 1.1.0

### Minor Changes

- 99f35d5: Backstage version bump to v1.45.2

### Patch Changes

- Updated dependencies [99f35d5]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.1.0

## 1.0.4

### Patch Changes

- 234cc73: Updated dependency `msw` to `2.12.2`.
- 40b80fe: Remove "lifecycle" keywords and "supported-versions" in package.json. Change "lifecycle" to active in catalog.yaml
- Updated dependencies [58e26ba]
- Updated dependencies [40b80fe]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.0.4

## 1.0.3

### Patch Changes

- e102a81: proxy PUT /v2/conversations/:conversation request
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.0.3

## 1.0.2

### Patch Changes

- c5fa204: Updated dependency `@types/express` to `4.17.25`.
  Updated dependency `msw` to `2.11.6`.
  Updated dependency `@patternfly/chatbot` to `6.4.1`.
  Updated dependency `@patternfly/react-core` to `6.4.0`.
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.0.2

## 1.0.1

### Patch Changes

- 4fcf3d4: update the question validation prompt

## 1.0.0

### Major Changes

- c6e4f39: migrate from road-core to lightspeed-core

### Patch Changes

- 2204143: Align lightspeed UI with LCS

## 0.6.0

### Minor Changes

- d922b04: Backstage version bump to v1.42.5

### Patch Changes

- 4786755: Updated dependency `msw` to `2.11.3`.
- 1bbd3c2: Updated dependency `@langchain/openai` to `^0.6.0`.
  Updated dependency `msw` to `2.11.1`.
- Updated dependencies [d922b04]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.4.0

## 0.5.7

### Patch Changes

- d703c31: introduce systemPrompt config for user to change and override default system prompt

## 0.5.6

### Patch Changes

- 0e00cb6: Upgrade backstage to 1.39.1
- Updated dependencies [0e00cb6]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.3.4

## 0.5.5

### Patch Changes

- 2ba3742: Add feedback API endpoints and controls in the UI to collect user feedback
- a79f849: Updated dependency `prettier` to `3.6.2`.
- Updated dependencies [a79f849]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.3.3

## 0.5.4

### Patch Changes

- 5d80736: Renamed permissions to align with the updated naming convention:
  - `lightspeed.conversations.read` → `lightspeed.chat.read`
  - `lightspeed.conversations.create` → `lightspeed.chat.create`
  - `lightspeed.conversations.delete` → `lightspeed.chat.delete`

- d51643f: Make Lightspeed service port configurable
- 7ca64e4: Updated dependency `msw` to `2.10.2`.
- Updated dependencies [5d80736]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.3.2

## 0.5.3

### Patch Changes

- 4db7d36: Updated dependency `msw` to `2.8.7`.
- 5f129c4: Updated dependency `@types/express` to `4.17.23`.

## 0.5.2

### Patch Changes

- 1704cd9: Updated dependency `msw` to `2.7.6`.
- a9e5f32: Updated dependency `@openapitools/openapi-generator-cli` to `2.20.0`.
  Updated dependency `prettier` to `3.5.3`.
  Updated dependency `@redhat-developer/red-hat-developer-hub-theme` to `0.5.1`.
  Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.6.0`.
  Updated dependency `@janus-idp/cli` to `3.5.0`.
- 174e08c: Updated dependency `node-fetch` to `2.7.0`.
- 571d93e: Updated dependency `@types/express` to `4.17.22`.
- Updated dependencies [a9e5f32]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.3.1

## 0.5.1

### Patch Changes

- d6bbaa9: Updated dependency `@langchain/openai` to `^0.5.0`.

## 0.5.0

### Minor Changes

- 0d6deb0: Updated @backstage/backend-test-utils to 1.3.0 and @backstage/repo-tools to 1.13.0

## 0.4.1

### Patch Changes

- 9fa7890: Updated dependency `msw` to `2.7.3`.

## 0.4.0

### Minor Changes

- 91a66a8: Backstage version bump to v1.35.1

### Patch Changes

- Updated dependencies [91a66a8]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.3.0

## 0.3.3

### Patch Changes

- 8001249: fix dynamic plugins packaging
- Updated dependencies [8001249]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.2.1

## 0.3.2

### Patch Changes

- dc61798: Updated dependency `@langchain/core` to `^0.3.0`.

## 0.3.1

### Patch Changes

- e0ef375: Updated dependency `@langchain/openai` to `^0.3.0`.

## 0.3.0

### Minor Changes

- e41a860: Backstage version bump to v1.34.2

### Patch Changes

- Updated dependencies [e41a860]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.2.0

## 0.2.2

### Patch Changes

- 5e4bdd2: Updated dependency `msw` to `2.7.0`.
- d59e940: Updated dependency `prettier` to `3.4.2`.
- 414250a: Updated dependency `msw` to `2.6.8`.
- Updated dependencies [d59e940]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.1.3

## 0.2.1

### Patch Changes

- Updated dependencies [5f6faba]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.1.2

## 0.2.0

### Minor Changes

- c113d1a: - add RBAC permission support
  - list all conversations for logged in users and generate conversation summary. [#2465](https://github.com/janus-idp/backstage-plugins/pull/2465)
  - add conversation create API endpoint. [#2403](https://github.com/janus-idp/backstage-plugins/pull/2403)
  - add streaming support in chat completion API. [#2238](https://github.com/janus-idp/backstage-plugins/pull/2238)
  - add conversation GET and DELETE API endpoints. [#2211](https://github.com/janus-idp/backstage-plugins/pull/2211)
  - Lightspeed backend plugin [#2115](https://github.com/janus-idp/backstage-plugins/pull/2115)

### Patch Changes

- Updated dependencies [c113d1a]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.1.1

## 0.1.1

### Patch Changes

- 9fccf3f: Migrated from [janus-idp/backstage-plugins](https://github.com/janus-idp/backstage-plugins).
