# Intelligent Assistant

Red Hat Developer Hub Intelligent Assistant (Intelligent Assistant for RHDH) is a virtual assistant powered by generative AI that offers in-depth insights into Red Hat Developer Hub (RHDH), including its wide range of capabilities. You can interact with this assistant to explore and learn more about RHDH in greater detail.

The Intelligent Assistant for RHDH provides a natural language interface within the RHDH console, helping you easily find information about the product, understand its features, and get answers to your questions as they come up.

## Plugin Architecture

This plugin supports two frontend systems:

| Entry Point    | System                        | Import Path                                                            |
| -------------- | ----------------------------- | ---------------------------------------------------------------------- |
| `./` (default) | **NFS** (New Frontend System) | `@red-hat-developer-hub/backstage-plugin-intelligent-assistant`        |
| `./legacy`     | **OFS** (Old Frontend System) | `@red-hat-developer-hub/backstage-plugin-intelligent-assistant/legacy` |
| `./alpha`      | Translations only             | `@red-hat-developer-hub/backstage-plugin-intelligent-assistant/alpha`  |

NFS is the primary and recommended mode. OFS is available exclusively at the `./legacy` subpath for community consumers until Backstage 2.x drops OFS support.

## For administrators

### Migration from `lightspeed` to `intelligent-assistant`

If you are upgrading from a previous version, the configuration namespace and RBAC permission names have changed. See the [backend plugin migration guide](../intelligent-assistant-backend/README.md#migration-from-lightspeed-to-intelligent-assistant) for the full list of renamed config keys and permission policies.

> **Warning**: The old `lightspeed:` config key and `lightspeed.*` permission names are no longer recognized. Existing deployments that do not update will silently lose functionality.

### Prerequisites

- Follow the lightspeed backend plugin [README](https://github.com/redhat-developer/rhdh-plugins/blob/main/workspaces/intelligent-assistant/plugins/intelligent-assistant-backend/README.md) to integrate lightspeed backend in your Backstage instance.

**Note**

### Permission Framework Support

The Lightspeed plugin has support for the permission framework.

Skills access uses the existing `intelligent-assistant.skills` permission. If a user is denied this permission, typing `/` in the chat input displays a permission-denied message. The user can continue chatting if they have chat access.

- When [RBAC permission](https://github.com/backstage/community-plugins/tree/main/workspaces/rbac/plugins/rbac-backend#installation) framework is enabled, for non-admin users to access lightspeed UI, the role associated with your user should have the following permission policies associated with it. Add the following in your permission policies configuration file named `rbac-policy.csv`:

```CSV
p, role:default/team_a, intelligent-assistant.chat, use, allow

# Required for Notebooks feature (if enabled)
p, role:default/team_a, intelligent-assistant.notebooks, use, allow

# Required for MCP server management (if configured)
p, role:default/team_a, intelligent-assistant.mcp.tools, use, allow

# Required for Skills feature (if enabled)
p, role:default/team_a, intelligent-assistant.skills, use, allow

g, user:default/<your-user-name>, role:default/team_a

```

You can specify the path to this configuration file in your application configuration:

```yaml
permission:
  enabled: true
  rbac:
    policies-csv-file: /some/path/rbac-policy.csv
    policyFileReload: true
```

### Installation

```console
yarn workspace app add @red-hat-developer-hub/backstage-plugin-intelligent-assistant
```

### Configuration

#### NFS (New Frontend System) — Recommended

NFS is the default export. Import modules directly from the package root and register them as features in `createApp`:

```tsx
import { createApp } from '@backstage/frontend-defaults';

import { appDrawerModule } from '@red-hat-developer-hub/backstage-plugin-app-react/alpha';
import {
  intelligentAssistantFABModule,
  intelligentAssistantRedirectModule,
  intelligentAssistantTranslationsModule,
} from '@red-hat-developer-hub/backstage-plugin-intelligent-assistant';

export default createApp({
  features: [
    appDrawerModule,
    intelligentAssistantFABModule,
    intelligentAssistantRedirectModule,
    intelligentAssistantTranslationsModule,
    // ...other modules
  ],
});
```

Enable the extensions in `app-config.yaml`:

```yaml
app:
  extensions:
    - app-root-wrapper:app/drawer
    - app-root-wrapper:app/intelligent-assistant-fab
    - translation:app/intelligent-assistant-translations
    - api:app/app-language:
        config:
          availableLanguages: ['en', 'de', 'es', 'fr', 'it', 'ja']
          defaultLanguage: 'en'
```

> **Important:** The order of `app-root-wrapper` extensions matters. `app/drawer` must come before `app/intelligent-assistant-fab` to ensure correct React Context nesting.

#### OFS (Old Frontend System / Legacy)

Legacy components are available at the `./legacy` subpath:

```tsx
import {
  LightspeedDrawerProvider,
  LightspeedIcon,
  LightspeedPage,
} from '@red-hat-developer-hub/backstage-plugin-intelligent-assistant/legacy';
```

Add a route in `packages/app/src/App.tsx`:

```tsx
<Route path="/intelligent-assistant" element={<LightspeedPage />} />
```

Add a sidebar entry in `packages/app/src/components/Root/Root.tsx`:

```tsx
<SidebarItem
  icon={LightspeedIcon as IconComponent}
  to="intelligent-assistant"
  text="Intelligent assistant"
/>
```

## For users

### Using the Lightspeed plugin in Backstage

Lightspeed is a front-end plugin that enables you to interact with any LLM server running a model with OpenAI's API compatibility.

#### Prerequisites

- Your Backstage application is installed and running.
- You have installed the Lightspeed plugin. For installation process, see [Installation](#installation).

#### Procedure

1. Open your Backstage application and select the **Intelligent assistant** nav item from the **Navigation**.
2. Ask your questions to the intelligent assistant chatbot.

### Skills slash commands

When Skills are configured, the chat input offers available commands from the Skills catalog (`GET /v1/skills`), with a name and description for each entry. Long lists can be scrolled. Descriptions display up to two lines; when a description is truncated, hover over the skill to read its full description in a tooltip above the skill.

1. Type `/` at the start of a word, either at the beginning of your message or after whitespace, to open the Skills suggestions.
2. Continue typing after `/` to filter by skill name or description. Matching is case-insensitive.
3. Use **Arrow Up** and **Arrow Down** to highlight a skill, then press **Enter** to insert it, or select it with the pointer. Selecting a skill preserves the rest of your message as context; it does not send the message.
4. Add any further context and send your message when ready. You can insert multiple skills in the same message.

Press **Escape** or **Tab** to close the suggestions without changing your draft. **Shift+Enter** continues to insert a new line. Slashes within URLs do not open the suggestions.

The suggestions display a message while Skills are loading, when no Skills are available, when no Skills match the filter, or when the catalog cannot be loaded. If you lack the `intelligent-assistant.skills` permission, a permission-denied message is displayed. These states leave the input available so you can continue chatting.

The Skills menu and status messages follow the selected application language. Skill command names and descriptions appear as supplied by the server.

### Display modes and chat continuity

Intelligent assistant supports multiple **display modes** from the chatbot options (3-dots) menu (for example overlay, docked, embedded, and fullscreen). Switching modes can remount the chat surface; your **current conversation**, **in-flight stream** (tokens, tool calls, Stop), and **tool-call metadata** stay with the session so the active chat is not reset. Exiting fullscreen restores the page you were on before entering it (falling back to `/catalog` when there is no prior path).

### Screen Context

Screen context attaches structured page content from the current RHDH viewport to chat messages (headings, tables, alerts, form fields, filters, and optional screenshots) so the LLM can give more accurate, context-aware responses.

Enablement has two levels:

1. **Administrator** — set `screen-context.enabled: true` in `app-config.yaml` (default: `false`).
2. **User** — opt in from **Settings > Preferences** with the **Screen context** toggle. Sharing is off until the user opts in.

When sharing is on, a **context chip** in the message bar shows the current page label and state:

- **Recording** — context will be attached on send; click the chip to pause.
- **Paused** — context is not attached; click to resume.
- **Unavailable** — fullscreen mode; switch to Overlay or Docked to use screen context.

Configure in `app-config.yaml`:

```yaml
intelligent-assistant:
  screen-context:
    enabled: true # Master switch for screen context (default: false)
    screenshots:
      enabled: true # Screenshot capture within screen context (default: true)
    dom-extraction:
      enabled: true # DOM text extraction (default: true when screen-context is on)
      maxChars: 8000 # Max characters extracted per page (default: 8000)
```

- `screen-context.enabled` — enables the full screen-context feature (DOM extraction and optional screenshots). Users must still opt in via **Settings > Preferences**.
- `screen-context.screenshots.enabled` — toggles screenshot capture. Screenshots are only attached when the selected model supports vision (`supportsVision`).
- `screen-context.dom-extraction.enabled` — toggles DOM text extraction independently of screenshots.
- `screen-context.dom-extraction.maxChars` — caps the extracted text size to control LLM token usage.

Form fields are emitted as cleaned HTML to preserve label/input structure; all other sections are plain text.

### Settings panel

Open the settings panel from the chatbot options menu (**Settings**). The panel has three tabs; **Preferences** is the default:

- **Preferences** — chat preferences such as Pinned chats, Saved prompts visibility, and Screen context
- **MCP servers** — manage MCP server connections
- **Saved prompts** — create, view, and delete reusable prompts

#### MCP servers

From the MCP servers tab, users can:

- View configured MCP servers and current status
- Enable or disable eligible servers
- Configure a personal token per server
- See inline status and validation feedback

##### Token validation behavior

When configuring a server token in the settings modal, the token is validated
automatically after typing stops briefly. The input shows inline feedback:

- Success: `Connection successful`
- Error: `Authorization failed. Try again.`

Users can then save the configuration after validation feedback is displayed.

#### Saved prompts

From the Saved prompts tab, users can:

- Create prompts with a title and prompt body
- Delete saved prompts they no longer need
- Enable or disable the saved prompts feature (when disabled, prompts are hidden from the chat history sidebar)

Saved prompts also appear in the **chat history sidebar** under **Saved prompts**, where users can apply a prompt to the input box, send it directly, or open settings from the section gear icon.

When saved prompts are enabled, they can also surface in the welcome prompt area using priority-based selection alongside app-config and default sample prompts.

#### PatternFly Chatbot dependency

Saved prompts sidebar integration requires `@patternfly/chatbot@6.9.0-prerelease.2` (or newer) for `ConversationGroup` APIs used in chat history navigation. Upgrade to the stable `6.9.0` release when it is available.

### Notebooks (Developer Preview)

Notebooks is an experimental feature that enables **document-based conversations with Retrieval-Augmented Generation (RAG)**. This feature allows you to:

- **Create persistent notebook sessions** with their own vector databases
- **Upload and manage documents** to query against, including:
  - Text files (`.txt`, `.md`, `.log`)
  - PDF documents with automatic text extraction
  - Structured data (`.json`, `.yaml`)
  - Web content via URL (up to 20MB per file)
- **Query your documents** using natural language and get context-aware AI responses
- **Organize documents** by sessions with metadata and tagging
- **Maintain context** across conversations - all uploaded documents remain available throughout the session

#### How Notebooks Works

1. **Session Management**: Create a notebook session, which is backed by its own vector database
2. **Document Upload**: Upload documents - they are automatically processed, chunked, and embedded into the vector database
3. **RAG Conversations**: Ask questions about your documents - relevant chunks are retrieved and provided as context to the LLM
4. **Persistent Storage**: Your documents and conversations remain available throughout the session lifecycle

#### Prerequisites for Notebooks

- Notebooks requires a **Lightspeed Stack service** to be running
- The backend administrator must enable the feature (see [Backend Configuration](../intelligent-assistant-backend/README.md#notebooks-developer-preview))
- Users need the appropriate RBAC permissions (if enabled)

#### Using Notebooks

1. Ensure Notebooks is enabled in your Backstage instance
2. Navigate to the Intelligent assistant page
3. Create a new notebook session or select an existing one
4. Upload documents you want to query
5. Start asking questions about your uploaded documents

For backend configuration and API details, administrators should refer to the [Lightspeed Backend Plugin Documentation](../intelligent-assistant-backend/README.md#notebooks-developer-preview).

## Loading as Dynamic Plugin

### NFS Mode (Module Federation)

NFS mode uses standard Module Federation for dynamic plugin loading. Set the following environment variables on the RHDH instance:

```env
APP_CONFIG_app_packageName=app-next
ENABLE_STANDARD_MODULE_FEDERATION=true
```

Enable the plugin and its extensions in your dynamic plugins configuration:

```yaml
plugins:
  - package: './local-plugins/red-hat-developer-hub-backstage-plugin-intelligent-assistant'
    enabled: true
```

Then configure extensions in `app-config.yaml`:

```yaml
app:
  extensions:
    - app-root-wrapper:app/drawer
    - app-root-wrapper:app/intelligent-assistant-fab
    - translation:app/intelligent-assistant-translations
    - api:app/app-language:
        config:
          availableLanguages: ['en', 'de', 'es', 'fr', 'it', 'ja']
          defaultLanguage: 'en'
```

**Verify** the modules are exposed by checking:

```
http://localhost:7007/.backstage/dynamic-features/remotes
```

Expected: entries for `IntelligentAssistantFABModule` and `IntelligentAssistantTranslationsModule`.

---

### OFS Mode (Scalprum / Legacy)

OFS mode uses Scalprum for dynamic plugin loading. Legacy exports require `module: Legacy`. Translation resources require `module: Alpha`:

```yaml
plugins:
  - package: './local-plugins/red-hat-developer-hub-backstage-plugin-intelligent-assistant'
    enabled: true
    pluginConfig:
      dynamicPlugins:
        frontend:
          red-hat-developer-hub.backstage-plugin-intelligent-assistant:
            translationResources:
              - importName: lightspeedTranslations
                module: Alpha
                ref: intelligentAssistantTranslationRef
            dynamicRoutes:
              - path: /intelligent-assistant
                importName: LightspeedPage
                module: Legacy
            mountPoints:
              - mountPoint: application/listener
                importName: LightspeedFAB
                module: Legacy
              - mountPoint: application/provider
                importName: LightspeedDrawerProvider
                module: Legacy
              - mountPoint: application/internal/drawer-state
                importName: LightspeedDrawerStateExposer
                module: Legacy
              - mountPoint: application/internal/drawer-content
                importName: LightspeedChatContainer
                module: Legacy
                config:
                  id: intelligent-assistant
                  priority: 100
```

**Verify** the plugin is loaded via:

```
http://localhost:7007/api/scalprum/plugins
```

---

### Installing locally

Export the dynamic plugin assets and install into your RHDH instance:

```bash
cd workspaces/intelligent-assistant/plugins/intelligent-assistant
yarn install
yarn tsc
yarn build
npx @red-hat-developer-hub/cli plugin export --dev --dynamic-plugins-root <path-to-dynamic-plugins-root>
```

Then configure the plugin for either NFS or OFS mode as described above.

---

## Migration Guide

### NFS consumers

```ts
// Before (alpha subpath)
import { intelligentAssistantFABModule } from '@red-hat-developer-hub/backstage-plugin-intelligent-assistant/alpha';

// After (default entry point)
import { intelligentAssistantFABModule } from '@red-hat-developer-hub/backstage-plugin-intelligent-assistant';
```

### Legacy / OFS consumers

Legacy component imports have been **removed from the main package path**. OFS consumers must update imports to use the `./legacy` subpath:

```ts
// Before (no longer works)
import { LightspeedPage, LightspeedDrawerProvider } from '@red-hat-developer-hub/backstage-plugin-intelligent-assistant';

// After (required)
import { LightspeedPage, LightspeedDrawerProvider } from '@red-hat-developer-hub/backstage-plugin-intelligent-assistant/legacy';
```

### Dynamic plugin configuration (OFS)

Legacy exports are available exclusively from the `Legacy` module. Use `module: Legacy` in your dynamic plugin configuration:

```yaml
dynamicRoutes:
  - path: /intelligent-assistant
    importName: LightspeedPage
    module: Legacy
```

### Dynamic plugin module name change

The `LightspeedPlugin` scalprum module has been removed. Configurations that previously used `module: LightspeedPlugin` should be updated:

- **OFS/Legacy** — use `module: Legacy` (required since legacy exports are no longer on the default module)
- **NFS** — use the default `module: PluginRoot` (or omit `module` entirely)

```yaml
# Before
dynamicRoutes:
  - path: /intelligent-assistant
    importName: LightspeedPage
    module: LightspeedPlugin

# After (OFS)
dynamicRoutes:
  - path: /intelligent-assistant
    importName: LightspeedPage
    module: Legacy
```
