# @red-hat-developer-hub/backstage-plugin-intelligent-assistant

## 5.7.0

### Patch Changes

- 9f897ea: Show "No Resources" instead of "0 Resources" when a notebook has zero documents.
- 7ce48d8: Updated dependency `prettier` to `3.10.3`.
- 7be446f: Updated dependency `@testing-library/user-event` to `14.6.15`.
- 7cb13d0: Updated dependency `@adobe/react-spectrum` to `3.47.8`.
  Updated dependency `@yarnpkg/core` to `4.9.3`.
  Updated dependency `@react-types/shared` to `3.37.1`.
- 93adb26: Updated dependency `prettier` to `3.10.2`.
- 11828ac: When leaving fullscreen for another page, keep the assistant open as overlay and make FAB open/close stay on overlay instead of jumping back to fullscreen (RHDHBUGS-4169). Fullscreen remains available from the display-mode menu.
- c58fe7c: Preserve chat streaming across overlay/docked/fullscreen display mode changes, and restore the pre-fullscreen page when exiting fullscreen instead of always navigating to /catalog.
- 96b7ecc: Preserve notebook prompt drafts across overlay/docked/fullscreen display mode changes.
- Updated dependencies [7ce48d8]
- Updated dependencies [93adb26]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.7.0

## 5.6.0

### Minor Changes

- 7e132b6: Add a Skills typeahead to the chat input using the PatternFly slash-command pattern. Typing `/` lists available skills from `GET /v1/skills`, filters by name or description, and supports keyboard and pointer selection while preserving message context. Show loading, empty, no-match, request-error, and permission-denied states without blocking chat, using the existing `intelligent-assistant.skills` permission. Localize the menu and status messages in German, Spanish, French, Italian, and Japanese, and document how to use the suggestions and configure access. Skill command names and descriptions remain as supplied by the server.

  The shared Lightspeed GET helper now preserves HTTP status in an internal `HttpError` for all endpoints that use it, allowing Skills requests returning HTTP 403 to show the permission-denied message.

  Keep long skill lists scrollable and limit descriptions to two lines, with the full description available in a tooltip. Keep the group title reachable when scrolling or navigating back to the first skill.

  Preserve the native multiline textbox semantics of the chat input and expose the highlighted skill as the selected suggestion to assistive technology.

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.6.0

## 5.5.0

### Minor Changes

- 219d329: Add a Create Notebook modal that collects a name and optional documents before creating the notebook. Intentionally created notebooks are kept in My Notebooks on close instead of being auto-deleted as empty untitled scratch notebooks.
- 2f4edf2: Backstage version bump to v1.57.1

### Patch Changes

- 5528224: Updated dependency `@testing-library/user-event` to `14.6.13`.
- Updated dependencies [2f4edf2]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.5.0

## 5.4.0

### Minor Changes

- 4e06292: Move chat preference toggles into a new Settings > Preferences tab and keep Display mode in the chat 3-dots menu.
- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

### Patch Changes

- b6ac0a6: Hide the Intelligent Assistant FAB while dock-to-window mode is open so it no longer overlaps the chat UI.
- 9412521: Fix model selector menu overflowing the docked/overlay chat panel (RHDHBUGS-4005), and show native title tips only for clipped model labels.
- 2b3234c: Updated dependency `@adobe/react-spectrum` to `3.47.7`.
  Updated dependency `@patternfly/chatbot` to `6.9.0`.
  Updated dependency `@yarnpkg/core` to `4.9.2`.
- dc818df: Updated dependency `prettier` to `3.9.10`.
- 7c28bb7: Updated dependency `@patternfly/chatbot` to `6.9.0-prerelease.8`.
- 8620b76: Updated dependency `@testing-library/user-event` to `14.6.8`.
- 750b8d9: Updated dependency `@patternfly/react-code-editor` to `6.7.0`.
  Updated dependency `@patternfly/react-core` to `6.7.0`.
  Updated dependency `monaco-editor` to `^0.57.0`.
  Updated dependency `react-aria` to `3.53.1`.
  Updated dependency `react-stately` to `3.51.0`.
  Updated dependency `@react-types/shared` to `3.37.0`.
  Updated dependency `react-aria-components` to `1.22.1`.
- b319862: Updated dependency `prettier` to `3.10.1`.
- d25a6bd: Updated dependency `prettier` to `3.10.0`.
- Updated dependencies [0a42ebd]
- Updated dependencies [dc818df]
- Updated dependencies [b319862]
- Updated dependencies [d25a6bd]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.4.0

## 5.3.10

### Patch Changes

- eb4614c: Pin Adobe Spectrum, React Aria, and React Stately dependencies to consistent versions for dynamic plugin exports.
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.10

## 5.3.9

### Patch Changes

- 8f47f98: Pin the frontend plugin dependencies `@adobe/react-spectrum` to `3.47.1`, `react-aria` to `3.49.0`, and `react-stately` to `3.47.0`.
- 102547a: Updated dependency `msw` to `2.15.0`.
  Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^1.4.1`.
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.9

## 5.3.8

### Patch Changes

- 50ec702: Fix overlay chat shifting to the left when Quickstart (or any docked drawer) is open by stopping a second `DOCKED_CONTENT_OFFSET` margin — horizontal position already follows the measured FAB inset.
- 9af7ab5: Fix docked/overlay clipping by clearing PatternFly drawer min-width in the compact shell and overlaying chat history and notebook documents panels. Isolate chat stacking so those overlays no longer block the dock width resizer.
- 50ec702: Fix Intelligent Assistant fullscreen page to fill the RHDH content well with matching shell corners, and keep the message composer and AI disclaimer footnote visible without scrolling (fill the theme SidebarPage height instead of a broken local 100vh calc; pin the chat footer and stop the history drawer from scrolling content+footer together). Also keep a solid circular FAB and avoid a short loading flash when switching from overlay/docked mode. Hide the model-selector tooltip while the menu is open so the tip does not intercept model option clicks.
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.8

## 5.3.7

### Patch Changes

- 8a61c97: Show notebook RAG source chips as soon as the assistant response completes, without requiring a page refresh. Redirect unknown Intelligent Assistant URLs to `/intelligent-assistant` when chat is allowed, or show a 404 when it is denied. Fix overlay chat loader positioning by waiting for PatternFly CSS before mounting ChatbotModal (RHDHBUGS-3803). Scope chat rename/delete modals to the overlay/docked container so they are not clipped by the history drawer.
- c7a4783: Fix chat attachment preview/edit by configuring Monaco with only the base editor worker, lazy-loaded when a file is opened.
- 1d1461c: Disable MCP Enabled toggle when Status shows an error, and surface Save validation errors in organization credential mode.
- 976be50: Raise the Intelligent Assistant FAB above typical table/list pagination so Next remains clickable.
- 705f9a1: Updated dependency `@patternfly/chatbot` to `6.9.0-prerelease.7`.
  Updated dependency `@patternfly/react-code-editor` to `6.6.1`.
- 9125990: Restore the MessageBar model selector from the active conversation when switching chats, instead of always showing the last globally selected model.
- 0753336: Ellipsize long model names and the current-page chip from available message-bar width (context chip keeps priority when both are present) and show the full name in a tooltip when truncated. The chat header selector now displays the model label instead of the raw value.

  Raise the delete-conversation modal backdrop z-index so it covers the host app masthead; the header no longer stays bright while the rest of the page is dimmed.
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.7

## 5.3.6

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.6

## 5.3.5

### Patch Changes

- ab76946: Fix MUI5 style regressions: notebooks docked scroll, file chip outline border, footer divider, and document row alignment
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.5

## 5.3.4

### Patch Changes

- 588f80f: Update README to use new `enabled` field when configuring plugins, as `disabled` is now deprecated
- fb4ecee: Updated dependency `prettier` to `3.9.9`.
- 262900c: Updated dependency `@patternfly/chatbot` to `6.9.0-prerelease.5`.
- b47cbf3: Align Intelligent Assistant Chat/Notebooks shell with PatternFly defaults and fix sticky history close hover.
- Updated dependencies [fb4ecee]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.4

## 5.3.3

### Patch Changes

- 377efe3: Updated dependency `@patternfly/chatbot` to `6.9.0-prerelease.4`.
  Updated dependency `@patternfly/react-core` to `6.6.1`.
- a669321: Updated dependency `@testing-library/user-event` to `14.6.7`.
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.3

## 5.3.2

### Patch Changes

- f5f0d02: Updated translations for RHDH 2.1 (s3297).
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.2

## 5.3.1

### Patch Changes

- 9dc3351: Split Module Federation entry points and lazy-load chat UI so NFS, FAB, and translations remotes ship minimal synchronous bundles.
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.1

## 5.3.0

### Minor Changes

- 0f9a3e8: Add screen context UX: kebab opt-in, context chip (recording/paused/unavailable), and gated DOM and screenshot attachments on send per RHIDP-14319.

### Patch Changes

- 2bebbeb: Updated dependency `prettier` to `3.9.8`.
- 22ab37c: Updated dependency `prettier` to `3.9.7`.
- Updated dependencies [2bebbeb]
- Updated dependencies [22ab37c]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.3.0

## 5.2.0

### Minor Changes

- d477924: Add Saved Prompts: create, list, and delete personal prompt templates from a settings panel (with enable/disable toggle and backend limit validation). Saved prompts appear in the chat history sidebar with search, expand/collapse, show all/less, a gear shortcut to settings, click-to-apply into the message input, and kebab actions (apply, send directly, delete). Settings state is shared between the sidebar and panel; fullscreen mode syncs the open tab via URL.

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.2.0

## 5.1.0

### Minor Changes

- c37b5f1: Gate Intelligent Assistant UI by consolidated RBAC permissions (`intelligent-assistant.chat`, `intelligent-assistant.notebooks`, `intelligent-assistant.mcp.tools`, `intelligent-assistant.skills`). Features are hidden when access is denied instead of showing permission-denied screens or read-only MCP mode.

### Patch Changes

- a9d54a1: Add createExtensionTester coverage for the NFS extensions and modules
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.1.0

## 5.0.2

### Patch Changes

- 249596b: `GET /v1/models` now returns a `supportsVision` flag on each model, so the frontend can gate image attachments directly from the model list without a per-user `POST /v1/validate-model-vision` round-trip. Each LLM's capability is probed once via a lightweight LCS test-inference and memoised in a shared cache keyed by the model identifier: a confirmed `true` for 24h, a `false` only briefly (LCS returns the same 5xx for a genuinely non-vision model and a transient error, so a real model recovers quickly). Non-LLM models (e.g. embeddings) are reported as `supportsVision: false` without a probe, and a single failed probe no longer blocks the whole list.
- 726c1de: Migrate Material UI v4 usages to MUI v5.
- 63be96e: Updated dependency `react-router-dom` to `^6.30.6`.
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@5.0.2

## 5.0.1

### Patch Changes

- 0f8225e: Show the LCORE `source` field as a label on each referenced document card so that RAG sources are distinguishable.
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

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@4.3.0

## 4.2.0

### Minor Changes

- cc6ba08: Add DOM text extraction for deep context awareness — extracts structured page content (headings, tables, alerts, text) and sends as context alongside user messages
- eb3e2d9: implement docked and overlay display modes for Notebook
- 5238698: Backstage version bump to v1.54.5

### Patch Changes

- Updated dependencies [5238698]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@4.2.0

## 4.1.0

### Minor Changes

- 6c8f76d: Removed public `iaSavedPromptsManagePermission` from the common package. Saved-prompts backend routes now require `intelligent-assistant.chat.use`. Operators should drop `intelligent-assistant.saved-prompts.manage` from RBAC CSVs; `chat.use` is enough.

### Patch Changes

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

- 4a8aa72: Replace modal-based notebook rename with inline double-click-to-edit rename on notebook cards and sidebar, and remove redundant PatternFly CSS overrides.
- e996529: Add inline rename for notebook resources with click or kebab menu, optimistic updates with rollback, frontend conflict validation, and backend PATCH endpoint with rollback on failure
- b2f8ea7: Add screenshot capture utility with sensitive data redaction and performance guardrails for deep context awareness

### Patch Changes

- fe5a58e: Improve notebook UI: enhance AddDocumentModal, OverwriteConfirmModal, NotebookCard, and NotebookView components with better UX text, document count formatting, and fix translation type errors
- bb7a863: Fix singular/plural handling for notebook card and document sidebar resource count using i18next `_one`/`_other` suffix keys.
- 549abd8: Fix MCP settings panel layout in docked and overlay modes to fill available space and remove gray borders
- 82742f0: Unify notebook terminology from "document" to "resource" across all UI strings, translations, and backend messages.
- e919230: bump monaco-editor to v0.56.0 to pick up dompurify update
- Updated dependencies [3d1d7d7]
- Updated dependencies [adb65c9]
- Updated dependencies [0ed3adc]
- Updated dependencies [f1dba9b]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@4.0.0

## 3.2.0

### Minor Changes

- 81b7ed2: add saved prompts endpoint

### Patch Changes

- 3d96cd5: Disable model selector during active chat sessions, show localized tooltip, and move attach button to the left
- e0d0986: Updated dependency `prettier` to `3.9.6`.
- 8966faf: Updated dependency `prettier` to `3.9.5`.
- Updated dependencies [81b7ed2]
- Updated dependencies [e0d0986]
- Updated dependencies [8966faf]
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@3.2.0

## 3.1.0

### Minor Changes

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

### Patch Changes

- 16a4d45: Scope PatternFly CSS imports to the chatbot component and use useLayoutEffect for dark theme class toggle to prevent white background leak on dark themes.
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@3.1.0

## 3.0.3

### Patch Changes

- f296cde: Bump `@red-hat-developer-hub/backstage-plugin-theme` to `^0.14.10` to pick up the inlined config.d.ts fix that resolves the `matchMedia` schema crash during dynamic plugin export.
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@3.0.3

## 3.0.2

### Patch Changes

- f71bd18: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.14.9`.
  - @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@3.0.2

## 3.0.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-intelligent-assistant-common@3.0.1

## 3.0.0

### Major Changes

- 95d26f7: BREAKING CHANGE: Rename Lightspeed plugins to Intelligent Assistant. npm package names, Backstage plugin IDs (`pluginId`), backend API base URLs (`/api/lightspeed` → `/api/intelligent-assistant`), app-config namespace (`lightspeed:` → `intelligent-assistant:`), RBAC permission names (`lightspeed.*` → `intelligent-assistant.*`), scalprum identifiers, NFS extension names, and translation refs have all been updated. See the backend plugin README migration guide for full details.
- 95d26f7: BREAKING CHANGE: Legacy (OFS) component exports have been removed from the main `./` entry point and are now exclusively available at the `./legacy` subpath. OFS consumers must update their imports:

  ```diff
  - import { LightspeedDrawerProvider } from '@red-hat-developer-hub/backstage-plugin-lightspeed';
  + import { LightspeedDrawerProvider } from '@red-hat-developer-hub/backstage-plugin-intelligent-assistant/legacy';
  ```

  **New:** Graduate the New Frontend System (NFS) plugin from `./alpha` to the primary `./` entry point.

  Translations remain at `./alpha`. Existing OFS dynamic plugin configurations using `module: Legacy` continue to work unchanged.

- 95d26f7: BREAKING CHANGE: The configuration namespace has been renamed from `lightspeed` to `intelligent-assistant`. Update your `app-config.yaml` to replace `lightspeed:` with `intelligent-assistant:`. RBAC permission policy names have also been renamed (e.g., `lightspeed.chat.read` → `intelligent-assistant.chat.read`). Update your `rbac-policy.csv` accordingly. See the migration guide in the lightspeed-backend plugin's README for full details.

### Minor Changes

- 95d26f7: Rebrand Lightspeed to Intelligent Assistant: update UI text, translations, URL route, icons, and bot avatar assets to align with Red Hat Developer Hub branding guidelines.
- 95d26f7: Add DCR (Dynamic Client Registration) authentication support for Backstage-internal MCP servers, allowing the Lightspeed backend to mint per-user plugin request tokens instead of requiring static tokens.
- 95d26f7: Replace inline SourcesCard with a compact chip + popover for notebook sources display, using PatternFly's native Popover component with custom FileTypeIcon badges and i18n support for all languages.
- 95d26f7: Backstage version bump to v1.52.1

### Patch Changes

- 95d26f7: Fix MCP settings panel and options dropdown behavior:
  - Keep MCP settings panel open during navigation in fullscreen mode
  - Prevent options dropdown from auto-focusing first item on open

- 95d26f7: Improve chat history sidebar UI: add icons to chat action menu, fix sidebar icon alignment, improve delete modal styling with rounded corners and chat name in title, keep New Chat button always visible but disabled, and update empty state messages.
- 95d26f7: Polish MCP settings and chatbot options menu: remove the settings button hover tooltip, relabel it to "Options", show MCP server edit actions on row hover only, display token-required status with a red warning icon, and align the MCP servers table background with the panel in dark mode.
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

# @red-hat-developer-hub/backstage-plugin-lightspeed

## 2.9.1

### Patch Changes

- b5bb972: fix(lightspeed): Update missing permission view with responsive layout and new illustration
- 5bc0a03: add processing resources loading state for first-time notebook uploads
- d0f4682: Updated dependency `@patternfly/chatbot` to `6.6.0`.
- 9a0f571: Fixes background color of the remove/delete buttons
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.9.1

## 2.9.0

### Minor Changes

- 824efa9: documents cannot be uploaded when a document processing is in progress

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.9.0

## 2.8.7

### Patch Changes

- 798b7d4: Updated dependency `monaco-editor` to `^0.56.0`.
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.8.7

## 2.8.6

### Patch Changes

- 3b0851a: Backport: Fix document upload gating and conversation deletion in notebooks

  This backports fixes from commits f7d96f8, e49fc2c, and d5199d6 on main to the 1.10 release line:
  - Prevent additional document uploads while another document is still being processed, avoiding race conditions in the notebook vector store
  - Fix document deletion to use the proper conversations API abstraction instead of direct internal base URL access
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.8.6

## 2.8.5

### Patch Changes

- 52ac724: fix(lightspeed): prevent JSS class name prefix from leaking into host application styles
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.8.5

## 2.8.4

### Patch Changes

- 556c5a1: fix(lightspeed): fix toast notifications being obscured by Global Header
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.8.4

## 2.8.3

### Patch Changes

- 4b07772: Translations updated for de/es/fr/it/ja
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.8.3

## 2.8.2

### Patch Changes

- 326f2cb: Scope all JSS class names with a `lightspeed-` prefix via seeded `StylesProvider` to prevent CSS collisions with other dynamically loaded plugins in RHDH.
- 326f2cb: UI improvements and bug fixes: unify MessageBar across display modes, fix message content overflow, rename chat section titles, update chat history panel icons, remove redundant success upload alerts, add delete resource confirmation modal, replace MCP settings icon with gear and add New badge.
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.8.2

## 2.8.1

### Patch Changes

- e5d33ba: Improved normalization of user chat input before send and display. A short intro followed by a numbered list, ASCII bullet lists (hyphen, asterisk, or plus, with optional indentation), or Unicode bullet lines is folded into one Markdown paragraph using hard line breaks and marker escaping where needed. That preserves intended line breaks (soft breaks no longer collapse list lines into one sentence) and keeps list-oriented prompts from splitting awkwardly in the chat UI. Excessive blank lines are tightened, CRLF is normalized, and whitespace-only prompts are not submitted.
- e6cd084: Fix notebook prompts and add Developer preview badge for Notebooks tab
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.8.1

## 2.8.0

### Minor Changes

- 3c9c556: - Hide notebooks tab when `lightspeed.notebooks.enabled: false` in config
  - Fix notebook queries to display correct model from config instead of chat's selected model
  - Add `/notebook-conversation-ids` endpoint to filter notebook conversations from chat list even when notebooks disabled

### Patch Changes

- a866b21: fixed dark theme issues
- 17e0527: Updated dependency `@patternfly/react-core` to `6.4.3`.
  Updated dependency `@red-hat-developer-hub/backstage-plugin-app-react` to `^0.0.5`.
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.8.0

## 2.7.1

### Patch Changes

- 75181f0: preserve indentation for lists in chat window
- ca793d5: Disable automatic model refetch on window focus to prevent unnecessary network requests
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.7.1

## 2.7.0

### Minor Changes

- 41c1901: Implemented fullscreen chat UX updates including:
  - Collapsible history panel with new expand/collapse icons
  - Redesigned message bar with inline model selector and attachment menu
  - New collapsed history strip with quick new chat functionality
  - Updated header with Lightspeed logo
  - Improved conversation list with hover-only options menu

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.7.0

## 2.6.8

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.6.8

## 2.6.7

### Patch Changes

- 3d2854b: fixed tool call response
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.6.7

## 2.6.6

### Patch Changes

- c6824df: fixed notebooks empty state backgroundColor
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.6.6

## 2.6.5

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.6.5

## 2.6.4

### Patch Changes

- cab4992: Internationalize the Lightspeed floating action button: tooltip and `aria-label` use `tooltip.fab.open` / `tooltip.fab.close`, with German, Spanish, French, Italian, and Japanese translations.
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.6.4

## 2.6.3

### Patch Changes

- d4d74cf: ### Lightspeed shell and Notebooks
  - **Fullscreen**: Chat and Notebooks stay on separate tabs. While the Notebooks tab is active, chat-only header actions (for example chat history, pinned chats, and MCP settings) are hidden so the header matches the active surface.
  - **Overlay and docked**: Only the **Chat** surface is shown; the Chat/Notebooks tab strip is not shown, because Notebooks is intended for the fullscreen experience only.
  - **Leaving fullscreen from Notebooks**: If you switch from fullscreen while on Notebooks to overlay or docked, you land on **Chat** in the shell, and the next time you open fullscreen you start on **Chat** again (no lingering Notebooks selection).
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.6.3

## 2.6.2

### Patch Changes

- 5148408: Migrated to Jest 30 as required by @backstage/cli 0.36.0.
- Updated dependencies [5148408]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.6.2

## 2.6.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.6.1

## 2.6.0

### Patch Changes

- 9f5f22a: Fix new chat streams when switching threads and scope Stop to the streaming conversation (RHDHBUGS-3040).
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.6.0

## 2.5.1

### Patch Changes

- d621f93: Improved notebook upload modal and MessageBar UX.
- d621f93: Fixed overwrite flow to add duplicate files to the Add Document modal instead of uploading immediately. Reduced notebook delete toast timeout to 2 seconds.
- 5d17950: Retain Lightspeed chat and tool-call state when the chat UI remounts (for example when switching display mode between embedded and overlay), so the active thread and tool metadata are not dropped while messages are still streaming or before history refetches.
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.5.1

## 2.5.0

### Minor Changes

- d9df5b8: Add notebook chat with streaming support, document management, and UI improvements.
  - Backend: add SSE transform to normalize Responses API format to legacy streaming format so notebook chat streams token-by-token like the chat tab.
  - Frontend: add notebook chat view with conversation messages, document sidebar with per-document delete, and topic summary display.
  - Fix stale document list when re-opening a notebook by setting query staleTime to 0.
  - Hide model selector on the Notebooks tab while keeping the settings ellipsis menu visible.

- 8b0cb12: Add dedicated route for individual notebook view (/lightspeed/notebooks/:notebookId).

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.5.0

## 2.4.0

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.4.0

## 2.3.0

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.3.0

## 2.2.1

### Patch Changes

- 0c0e14e: Add an empty state for unconfigured LLM.
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.2.1

## 2.2.0

### Minor Changes

- 82a9ee8: Add notebook creation and document upload flow with file type validation, overwrite confirmation, collapsible document sidebar, file type icons, i18n support, and unit tests.

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.2.0

## 2.1.0

### Minor Changes

- cc98168: Migrated AI Notebooks from direct Llama Stack server to Lightspeed-Core integration

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.1.0

## 2.0.0

### Minor Changes

- 6ae51d4: migrated plugin to nfs
- f20f9f3: Add AI notebooks UI, hooks, and backend support for listing/renaming/deleting sessions.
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

- 5d4f070: update how tool call info is retrived
- afd7a1e: Update translations for Lightspeed.
- c45aa19: Add stop button to interrupt a streaming conversation
- c0f9d6a: fixes lightspeed overlay (remove horizontal scrollbar, and adds vertical scrollbar for newly created chats)
- 8f2c7f2: fix the overlay mode opening underneath the ApplicationDrawer
- a8b3dd9: Fixed "new chat" cta behavior
  Added vertical scroll when too many models are available
  Removed model grouping/categories in the model selector dropdown
- 7ce8caa: Added a missing permission screen for the Notebooks tab. When a user lacks the `lightspeed.notebooks.use` permission, the Notebooks tab now displays a "Missing permission" message with a "Go back" button instead of the notebook list.
- Updated dependencies [024d5a8]
- Updated dependencies [7db4bed]
- Updated dependencies [01241c2]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@2.0.0

## 1.4.0

### Patch Changes

- f6d5102: Translation updated for German and Spanish
- 6106526: Moved the `CustomDrawer` component from `packages/app` to `plugins/lightspeed/dev` to resolve workspace accessibility issues during development.
- b6f1568: updated plugin readme
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.4.0

## 1.3.0

### Minor Changes

- 0a7c742: Backstage version bump to v1.47.3

### Patch Changes

- cc12a51: Updated dependency `@patternfly/react-core` to `6.4.1`.
- Updated dependencies [0a7c742]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.3.0

## 1.2.3

### Patch Changes

- da2e71d: some ux improvements and persisting the display mode preference
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.2.3

## 1.2.2

### Patch Changes

- 00a1d21: Added missing display mode translations (`settings.displayMode.*`) for Japanese (ja) and Italian (it) locales.
- aaac497: Updated dependency `prettier` to `3.8.1`.
- Updated dependencies [aaac497]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.2.2

## 1.2.1

### Patch Changes

- 9c17c36: Updated dependency `prettier` to `3.8.0`.
- b0f22e5: Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.12.0`.
  Updated dependency `monaco-editor` to `^0.55.0`.
- 98bb56f: Render new lines in deepThinking component
- Updated dependencies [9c17c36]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.2.1

## 1.2.0

### Minor Changes

- bb8ef80: Added chatbot display modes (overlay, docked, fullscreen) with the ability to switch between modes via settings dropdown.
- 275b45e: feat: add conversation sorting with persistence, persisting pinned chats and pinned chats toggle per-user

### Patch Changes

- 7f4be01: Fixed file attachments being lost when changing display mode (overlay, docked, window).
- c5606c3: Refactor ToolCallContent component to use PatternFly components.
- e16075b: show expandable card for deep thinking responses
- fa48491: Added tool call support to display AI tool execution results
- ea9109f: Fixes an issue where the Chat History Drawer was remaining collapsed when loading the Lightspeed page in fullscreen/embedded mode on desktop.
- 1d656f2: Added a dark logo for light themes
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.2.0

## 1.1.2

### Patch Changes

- f74564d: Added 'it' and 'ja' i18n support and updated 'fr' translation strings.
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.1.2

## 1.1.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.1.1

## 1.1.0

### Minor Changes

- 99f35d5: Backstage version bump to v1.45.2

### Patch Changes

- Updated dependencies [99f35d5]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.1.0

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
- b609890: update lightspeed model dropdown styles
- Updated dependencies [58e26ba]
- Updated dependencies [40b80fe]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.0.4

## 1.0.3

### Patch Changes

- 5a26e61: Rever PF upgrade to reduce the bundle size
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.0.3

## 1.0.2

### Patch Changes

- ad1528c: Add localStorage persistence for last selected model

  The Lightspeed plugin now remembers the user's last selected model across page refreshes, automatically restoring it when available.

- f686a9a: updated legal text
- be83b61: Upgrade patternfly chatbot

  Monaco editor is used from npm package instead of cdn allowing us to remove custom csp rules

- c5fa204: Updated dependency `@types/express` to `4.17.25`.
  Updated dependency `msw` to `2.11.6`.
  Updated dependency `@patternfly/chatbot` to `6.4.1`.
  Updated dependency `@patternfly/react-core` to `6.4.0`.
- 71bb80d: fix streaming response in lightspeed UI
- d8bb650: Remove unsupported file type from lightspeed
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@1.0.2

## 1.0.1

### Patch Changes

- 7ba5eb5: use only llm models in the model dropdown

## 1.0.0

### Major Changes

- 2204143: Align lightspeed UI with LCS

## 0.6.1

### Patch Changes

- 51c5897: Export i18n resources from alpha module

## 0.6.0

### Minor Changes

- 693c3df: Add internationalization (i18n) support with German, French and Spanish translations in lightspeed.
- d922b04: Backstage version bump to v1.42.5

### Patch Changes

- cfa3434: Updated dependency `@patternfly/chatbot` to `6.3.2`.
  Updated dependency `@patternfly/react-core` to `6.3.1`.
- Updated dependencies [d922b04]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.4.0

## 0.5.7

### Patch Changes

- 0e00cb6: Upgrade backstage to 1.39.1
- Updated dependencies [0e00cb6]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.3.4

## 0.5.6

### Patch Changes

- 2ba3742: Add feedback API endpoints and controls in the UI to collect user feedback
- bab4647: Update functional and legal disclaimers
- 9133ae8: Add description in message source card
- a79f849: Updated dependency `prettier` to `3.6.2`.
- Updated dependencies [a79f849]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.3.3

## 0.5.5

### Patch Changes

- 5d80736: Renamed permissions to align with the updated naming convention:
  - `lightspeed.conversations.read` → `lightspeed.chat.read`
  - `lightspeed.conversations.create` → `lightspeed.chat.create`
  - `lightspeed.conversations.delete` → `lightspeed.chat.delete`

- 936c52c: Update the plugin name to Developer lightspeed
- 717c505: change the lightspeed user and bot avatars
- Updated dependencies [5d80736]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.3.2

## 0.5.4

### Patch Changes

- 555ef5b: Added support for Drag and Drop attachment upload
- ee1da3b: enable only supported file types in file picker
- 13dd7b1: Updated dependency `@patternfly/chatbot` to `6.3.0-prerelease.20`.
  Updated dependency `@patternfly/react-core` to `6.3.0-prerelease.17`.
- 717a32b: Updated dependency `@patternfly/react-core` to `6.3.0-prerelease.16`.
- 6495f17: Make source card links as external links

## 0.5.3

### Patch Changes

- b3cca2b: Reset localstorage if the conversations are empty

## 0.5.2

### Patch Changes

- fe413e3: Functional disclaimer with topic restriction
- a9e5f32: Updated dependency `@openapitools/openapi-generator-cli` to `2.20.0`.
  Updated dependency `prettier` to `3.5.3`.
  Updated dependency `@redhat-developer/red-hat-developer-hub-theme` to `0.5.1`.
  Updated dependency `@red-hat-developer-hub/backstage-plugin-theme` to `^0.6.0`.
  Updated dependency `@janus-idp/cli` to `3.5.0`.
- 3a76aaf: Updated dependency `@patternfly/react-core` to `6.3.0-prerelease.4`.
- 002f7c9: Updated dependency `@testing-library/user-event` to `14.6.1`.
- ab6a532: Add configurable sample prompts
- dc4ff7c: Add file attachment support
  Update functional and legal disclaimers
  Add citation links in the bot response
  Update initial user prompts
- db3257b: Upgrade PF chatbot
- Updated dependencies [a9e5f32]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.3.1

## 0.5.1

### Patch Changes

- e6c1643: Pause autoscroll when user scrolls up during streaming chat responses

## 0.5.0

### Minor Changes

- f9d1bc4: Align with road-core service API response

## 0.4.3

### Patch Changes

- f406790: Bump PF chatbot version

## 0.4.2

### Patch Changes

- 5fcce0c: Bumped Patternfly and chatbot versions

## 0.4.1

### Patch Changes

- 5d5904b: Remove CSS resets from PatternFly CSS import

## 0.4.0

### Minor Changes

- 91a66a8: Backstage version bump to v1.35.1

### Patch Changes

- Updated dependencies [91a66a8]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.3.0

## 0.3.3

### Patch Changes

- 0b0eec1: Make lightspeed conversation drawer resizable and default to closed on smaller screens

## 0.3.2

### Patch Changes

- 8001249: fix dynamic plugins packaging
- Updated dependencies [8001249]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.2.1

## 0.3.1

### Patch Changes

- 66c4da3: Updated dependency `@patternfly/chatbot` to `2.2.0-prerelease.10`.

## 0.3.0

### Minor Changes

- e41a860: Backstage version bump to v1.34.2

### Patch Changes

- Updated dependencies [e41a860]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.2.0

## 0.2.5

### Patch Changes

- 7b21401: Upgrade to latest PF chatbot version
- 9556c86: Persist last conversation state and reload on user revisit
- 18547a0: Updated dependency `msw` to `1.3.5`.
- d59e940: Updated dependency `prettier` to `3.4.2`.
- Updated dependencies [d59e940]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.1.3

## 0.2.4

### Patch Changes

- Updated dependencies [5f6faba]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.1.2

## 0.2.3

### Patch Changes

- 0cb862f: rename janus references in README.md

## 0.2.2

### Patch Changes

- 193645a: add delete confirmation modal during chat delete

## 0.2.1

### Patch Changes

- dd818f9: fix crash when switching between conversation during streaming

## 0.2.0

### Minor Changes

- c113d1a: - add RBAC permission support.
  - add multiple chats, chat creation, deletion and searching. [#2501](https://github.com/janus-idp/backstage-plugins/pull/2501)

### Patch Changes

- Updated dependencies [c113d1a]
  - @red-hat-developer-hub/backstage-plugin-lightspeed-common@0.1.1

## 0.1.3

### Patch Changes

- 9fccf3f: Migrated from [janus-idp/backstage-plugins](https://github.com/janus-idp/backstage-plugins).

### Features

- **lightspeed:** add a new lightspeed plugin with basic implementation of chat ([#1889](https://github.com/janus-idp/backstage-plugins/issues/1889)) ([cb80e38](https://github.com/janus-idp/backstage-plugins/commit/cb80e38d4d35a8097cd84b57c1b8eb12ec5af6b4))
- **lightspeed:** add api client ([#2020](https://github.com/janus-idp/backstage-plugins/issues/2020)) ([ff09574](https://github.com/janus-idp/backstage-plugins/commit/ff095742c542869c7a330d391bd619e97473218c))
