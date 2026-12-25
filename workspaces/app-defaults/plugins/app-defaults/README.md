# @red-hat-developer-hub/backstage-plugin-app-defaults

RHDH app module for the **new frontend system**, registered against `pluginId: 'app'`.

The module provides:

- App layout wrapper (`appLayoutExtension`) that provides BUI routing and analytics context around routed application content, and renders the extensible application drawer (`appDrawerExtension` remains as a compatibility alias)
- Priority-ordered sidebar (`appSidebarExtension`, extension ID `nav-content:app/sidebar`) that renders `SidebarItemBlueprint`, `SidebarItemGroupBlueprint`, `SidebarElementBlueprint`, `SidebarSpacerBlueprint` and `SidebarDividerBlueprint` contributions from `@red-hat-developer-hub/backstage-plugin-app-react`
- Default sidebar layout: company logo (`sidebar-element:app/logo`, full logo while the sidebar is open and icon logo while collapsed, from `app.branding.fullLogo`, `app.branding.iconLogo` and `app.branding.fullLogoWidth`, with the RHDH logos as fallback), a gap below it (`sidebar-spacer:app/logo`), search modal (`sidebar-element:app/search`, disabled by default; while it is disabled a title-less `sidebar-item:app/search` keeps the plain Search page out of the menu; a title-less `sidebar-item:app/create` likewise hides the scaffolder page), then three menu sections — default built-in paths (top), optional plugin items (middle, with a divider only when non-empty), and a bottom block pushed down by `sidebar-spacer:app/bottom` (Administration, Settings, notifications) with a divider only when that block has visible entries. Administration (`sidebar-item-group:app/admin`, id `admin`) appears for users with admin permission once a plugin contributes an item with `group: 'admin'`. Settings and the company logo are hidden by default when the global header is present; force them with `app.sidebar.settings` / `app.sidebar.logo`. Disable or move any of them from `app-config.yaml`:

  ```yaml
  app:
    sidebar:
      settings: true
      logo: true
      defaultPinned: false
    extensions:
      - sidebar-element:app/notifications: false
      - sidebar-spacer:app/bottom:
          config:
            priority: -20
  ```

- Sidebar items and groups declared in `app-config.yaml` under `app.sidebar`, merged with the contributed ones (see [Sidebar items from app-config](#sidebar-items-from-app-config)). Optional org default for pin state: [Default sidebar pin state](#default-sidebar-pin-state)
- Extensible scaffolder template card (`templateCardExtension`)
- Localized page layout (`component:app/core-page-layout`, replacing the default of `@backstage/plugin-app`): the page header title, tabs and breadcrumbs that `PageBlueprint` / `SubPageBlueprint` pass as plain English strings (e.g. Settings, Scaffolder, DevTools) are looked up in the `@red-hat-developer-hub/backstage-plugin-app-react` translations — titles under `pages.<title>` (shared with the sidebar), tab labels under `pageTabs.<title>`. Unknown titles keep their English label; add a key to the app-react translations (and each locale) to localize a new one
- Common RHDH icon catalog via `IconBundleBlueprint` (`icon-bundle:app/common`) — same IDs as the legacy `CommonIcons` map (`home`, `group`, `category`, `extension`, `school`, `add`, `developerHub`, …)
- **Plugin overrides** (via the default feature loader) for catalog, catalog-graph, API docs, TechDocs, and scaffolder — including empty-state pages and **RHDH catalog entity page defaults** (see below)
- Learning Paths page at `/learning-paths` (`learningPathsModule`) with proxy-backed data and static JSON fallback
- Global header masthead (wrapper module, default toolbar/menu items, and translations) loaded by the default feature loader — see [Global header](#global-header)
- **RHDH theme** (`rhdhThemeModule`) — PatternFly-inspired light/dark `ThemeBlueprint` extensions, Red Hat fonts, and BUI tokens, loaded by the feature loader. OFS helpers (`getThemes`, `useThemes`, …) remain available from `@red-hat-developer-hub/backstage-plugin-app-defaults/theme-legacy`. Customize via `app.branding.theme` / `app.branding.customCSS` in `app-config.yaml`.
- Optional org default Appearance theme via `app.defaultThemeMode` (see [Default theme mode](#default-theme-mode))

## Theme

The feature loader registers `rhdhThemeModule` (also exported as `./theme-module`).
Workspace TechDocs cover registration, `app.branding` configuration, and
migration from `@red-hat-developer-hub/backstage-plugin-theme`:

- [Theme overview](../../docs/theme/index.md)
- [Configuration](../../docs/theme/configuration.md)
- [New Frontend System](../../docs/theme/new-frontend-system.md)
- [Migration](../../docs/theme/migration.md)

Quick NFS import when not using the feature loader (use `./theme-module` so
other root imports do not pull theme side effects):

```tsx
import { createApp } from '@backstage/frontend-defaults';
import rhdhThemeModule from '@red-hat-developer-hub/backstage-plugin-app-defaults/theme-module';

export default createApp({
  features: [rhdhThemeModule /* ... */],
});
```

OFS helpers: `@red-hat-developer-hub/backstage-plugin-app-defaults/theme-legacy`.

## Customizing Learning Paths

Learning Paths loads card data from the Developer Hub proxy:

`{proxyBaseUrl}{developerHub.proxyPath || '/developer-hub'}/learning-paths`

Configure the proxy in `app-config.yaml`. This is the supported way to deliver customized content in production. See also the [RHDH customizing guide](https://docs.redhat.com/en/documentation/red_hat_developer_hub/1.10/html/customizing_red_hat_developer_hub/customize-the-learning-paths-in-rhdh_customizing-rhdh).

#### Hosted JSON file (recommended)

Publish your JSON to a web server (GitHub, GitLab, or internal HTTP), then point the proxy at it:

```yaml
proxy:
  endpoints:
    '/developer-hub':
      target: https://raw.githubusercontent.com/
      pathRewrite:
        '^/api/proxy/developer-hub/learning-paths': '/redhat-developer/rhdh/release-1.10/packages/app/public/learning-paths/data.json'
      changeOrigin: true
      secure: true
```

Replace `target` and the `pathRewrite` value with your hosted JSON location. An example default file is at [redhat-developer/rhdh learning-paths/data.json](https://raw.githubusercontent.com/redhat-developer/rhdh/release-1.10/packages/app/public/learning-paths/data.json).

If you also configure the Home page or Tech Radar through the same `/developer-hub` proxy, add the `learning-paths` `pathRewrite` **before** broader rules such as `'^/api/proxy/developer-hub'`.

#### Customization service

For a dedicated backend that serves Learning Paths JSON:

```yaml
proxy:
  endpoints:
    '/developer-hub/learning-paths':
      target: ${LEARNING_PATH_DATA_URL}
      changeOrigin: true
      secure: true
```

Set `LEARNING_PATH_DATA_URL` to your service endpoint (for example `http://rhdh-customization-provider/learning-paths`).

#### Optional proxy mount override

If your proxy endpoint uses a path other than `/developer-hub`:

```yaml
developerHub:
  proxyPath: /custom-hub
```

The frontend then requests `{proxyBaseUrl}/custom-hub/learning-paths`.

#### Fallback when the proxy is unavailable

When the proxy request fails, the page uses bundled demo data from `src/learning-paths/data/data.json` (included in the plugin bundle at build time).

## Default sidebar pin state

Admins can set the default sidebar pin state for users who have not saved their own preference:

```yaml
app:
  sidebar:
    defaultPinned: false
```

Precedence:

1. The user's saved preference in localStorage (`sidebarPinState`)
2. `app.sidebar.defaultPinned` when set to a boolean
3. Pinned (`true`) — the existing Backstage / RHDH product fallback

Existing saved preferences are never overwritten. Changing `defaultPinned` only affects users who have never had a `sidebarPinState` value (including first-time visitors); after the first load the seeded value is stored like any other preference. When the key is unset or invalid, behavior matches today (sidebar pinned). Users can still change the pin state from the UI; that choice is stored in localStorage and takes precedence on later visits.

## Default theme mode

Admins can set the default Appearance theme for users who have not saved their own preference:

```yaml
app:
  defaultThemeMode: dark
```

Valid values are `auto` (OS preference — the product fallback when the key is unset) or any installed theme id (`light`, `dark`, and customized ids such as `light-customized` when those themes are registered).

Precedence:

1. The user's saved preference in localStorage (`theme`)
2. `app.defaultThemeMode` when set to an installed theme id
3. Auto (OS preference) — existing Backstage / RHDH product fallback

Existing saved preferences are never overwritten. Invalid or unknown values fall back to auto without crashing. Branding palettes (`app.branding.theme.{light,dark}.palette`) are unchanged. Users can still change the theme in Settings → Appearance.

## Sidebar items from app-config

`app-config.yaml` is the primary way to add remote links and other simple sidebar entries: a link to an external site or to a page that is already part of the app, optionally placed inside a group, without writing a plugin. `app.sidebar.items` and `app.sidebar.groups` accept the same fields as `SidebarItemBlueprint` and `SidebarItemGroupBlueprint`, except that config items cannot carry an `onClick` handler and therefore must have a `to` link (groups may omit it). The entries are merged with the contributed ones and ordered together by `priority`:

```yaml
app:
  sidebar:
    items:
      # Top-level entry, rendered among the plugin pages (priority 0).
      - title: Docs
        icon: school
        to: https://example.com/docs
        target: _blank
      # Joins the Administration group shipped by app-defaults; only shown
      # when a page is registered at /audit-log.
      - title: Audit log
        icon: security
        to: /audit-log
        group: admin
        requiresRoute: true
      - title: Grafana
        to: /grafana
        group: tools
    groups:
      # New group collecting the items above with `group: tools`.
      - id: tools
        title: Tools
        icon: extension
        priority: -5
        variant: flyout
      # Same id as a contributed group: overrides its title, icon, link,
      # priority or variant instead of adding a second group.
      - id: admin
        title: Admin area
```

`icon` is the key of a system icon registered via `IconBundleBlueprint` (for example the common RHDH icons `home`, `category`, `school`, `extension`); unknown keys fall back to a generic icon. Optional `target` (`_blank` or `_self`) sets the HTML anchor target (`_blank` opens in a new tab and adds `rel="noopener noreferrer"`; `_self` in the same tab). Invalid values are ignored. External `http(s)` links with `target: _blank` show a launch icon in the sidebar. Items with `group` render inside the group with that `id`, regardless of whether the group comes from config or from an extension; items whose group does not exist render at the top level.

### Per-plugin entries

The same `items` and `groups` can also be declared under `app.sidebar.plugins.<pluginName>`; all of them are flattened into one list together with the top-level entries. This form is primarily meant for the RHDH dynamic plugin configuration, where each plugin ships its own app-config fragment: arrays in Backstage config replace each other instead of merging, so several plugins declaring `app.sidebar.items` would overwrite each other, while separate `plugins.<pluginName>` keys merge cleanly. RHDH uses it to ship sidebar defaults together with some plugins, for example the RBAC entry in the Administration group:

```yaml
app:
  sidebar:
    plugins:
      rbac:
        items:
          - title: RBAC
            icon: admin
            to: /rbac
            group: admin
            requiresRoute: true
```

A group declared at the top level of `app.sidebar` overrides a plugin group with the same `id`, which in turn overrides a contributed group.

For advanced use cases — items that run an action instead of navigating (`onClick`), entries with their own React component, spacers and dividers, or entries a plugin ships together with its pages — use the sidebar blueprints from `@red-hat-developer-hub/backstage-plugin-app-react` instead: `SidebarItemBlueprint`, `SidebarItemGroupBlueprint`, `SidebarElementBlueprint`, `SidebarSpacerBlueprint` and `SidebarDividerBlueprint`. See [Contributing Sidebar Items and Groups](https://github.com/redhat-developer/rhdh-plugins/blob/main/workspaces/app-defaults/plugins/app-react/README.md#contributing-sidebar-items-and-groups) and [Contributing Custom Sidebar Elements](https://github.com/redhat-developer/rhdh-plugins/blob/main/workspaces/app-defaults/plugins/app-react/README.md#contributing-custom-sidebar-elements) in the app-react README.

## Usage

- **Dynamic loading**: default export is a `FrontendModule` suitable for `@backstage/frontend-dynamic-feature-loader`. The feature loader also registers the three [global header](#global-header) modules (`globalHeaderModule`, `globalHeaderPlugin`, `globalHeaderTranslationsModule`).
- **Static**: import `appDefaultsModule` from `@red-hat-developer-hub/backstage-plugin-app-defaults`. For a full RHDH masthead when loading statically, also register the three [global header](#global-header) modules (or rely on the feature loader above).

For apps that need only the app layout and drawer wrapper, import `appLayoutModule` from `@red-hat-developer-hub/backstage-plugin-app-defaults/app-layout-module`. The previous `app-drawer-module` entry point remains available as a compatibility alias.

Override entry points (for advanced installs):

| Export                                | Role                                                                                                              |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `./catalog-plugin-override`           | Catalog index empty state, `columns` input, overview layout, Dependencies / System Diagram tabs, card attachments |
| `./catalog-module`                    | Localized entity header + builtin `catalog-column:*` extensions                                                   |
| `./catalog-graph-plugin-override`     | Graph empty state, RHDH relations graph cards                                                                     |
| `./api-docs-plugin-override`          | API docs empty state, definition card hidden on Overview, API cards on Dependencies                               |
| `./scaffolder-plugin-override`        | Scaffolder empty state                                                                                            |
| `./docs-plugin-override`              | TechDocs empty state                                                                                              |
| `./global-header`                     | Default toolbar widgets and dropdown menu items (`pluginId: 'global-header'`)                                     |
| `./global-header-module`              | Global header wrapper + system icons only (no default toolbar/menu items)                                         |
| `./global-header-translations-module` | Global header translation resource                                                                                |
| `./global-header-components`          | Global-header building-block UI (`GlobalHeaderMenuItem`, …)                                                       |

## Global header

The default feature loader registers:

1. `globalHeaderModule` — `app-root-wrapper:app/global-header` (icon ids come from `appDefaultsModule` / `commonIconsExtension`)
2. `globalHeaderPlugin` — default toolbar widgets and dropdown menu items (`pluginId: 'global-header'`)
3. `globalHeaderTranslationsModule` — masthead translation resource

Extension APIs for contributing items (`GlobalHeaderComponentBlueprint`,
`GlobalHeaderMenuItemBlueprint`, context hooks) live in
`@red-hat-developer-hub/backstage-plugin-app-react`.

**Migration:** `@red-hat-developer-hub/backstage-plugin-global-header` is
discontinued. Plugins that still import its blueprints or data refs
(`globalHeaderComponentDataRef` / `globalHeaderMenuItemDataRef`) must switch
those imports to `app-react`. The string IDs are unchanged, but the ref
objects differ — contributions wired to the old refs may not attach to this
module. **Existing `app-config.yaml` (`globalHeader.*`, related
`app.extensions` overrides) needs no changes** — only plugin code imports.
See the
[app-react migration note](https://github.com/redhat-developer/rhdh-plugins/blob/main/workspaces/app-defaults/plugins/app-react/README.md#migrating-from-red-hat-developer-hubbackstage-plugin-global-header).

### Enable in an app

With the feature loader (typical RHDH / sample app path):

```typescript
import { createApp } from '@backstage/frontend-defaults';
import appDefaultsFeatureLoader from '@red-hat-developer-hub/backstage-plugin-app-defaults';

export default createApp({
  features: [appDefaultsFeatureLoader /* … */],
});
```

Or register the pieces yourself:

```typescript
import {
  globalHeaderModule,
  globalHeaderPlugin,
  globalHeaderTranslationsModule,
} from '@red-hat-developer-hub/backstage-plugin-app-defaults';

export default createApp({
  features: [
    globalHeaderModule,
    globalHeaderPlugin,
    globalHeaderTranslationsModule,
    // …
  ],
});
```

Focused subpaths: `./global-header-module` and
`./global-header-translations-module` (wrapper/icons and translations only);
add `./global-header` (or `globalHeaderPlugin` from the package root) when
you want the default toolbar/menu items. Dynamic plugin hosts must load
`./global-header` — the package-root FeatureLoader is not registered in
`backstage.features`.

### Disable or customize defaults

Turn off the whole masthead:

```yaml
app:
  extensions:
    - app-root-wrapper:app/global-header:
        disabled: true
```

Disable or reorder individual defaults (`gh-component:global-header/<name>`,
`gh-menu-item:global-header/<name>`):

```yaml
app:
  extensions:
    - gh-component:global-header/notification-button:
        disabled: true
    - gh-component:global-header/search:
        config:
          priority: 50
    - gh-menu-item:global-header/settings:
        disabled: true
```

Default toolbar names: `company-logo`, `search`, `spacer`, `self-service-button`,
`starred-dropdown`, `app-launcher-dropdown`, `help-dropdown`,
`notification-button`, `divider`, `profile-dropdown`.

Default menu item names: `settings`, `my-profile`, `logout` (profile);
`support-button` (help); `app-launcher-devhub`, `app-launcher-rhdh-local`
(app launcher).

### Config-driven extras

Add simple toolbar buttons and dropdown links without writing a plugin:

```yaml
globalHeader:
  components:
    - title: Dashboard
      icon: dashboard
      link: /dashboard
      priority: 75
  menuItems:
    - target: help
      title: Docs
      icon: article
      link: https://docs.example.com
      priority: 80
```

### Contribute from a plugin

```typescript
import { createFrontendPlugin } from '@backstage/frontend-plugin-api';
import { GlobalHeaderMenuItemBlueprint } from '@red-hat-developer-hub/backstage-plugin-app-react';

const docsItem = GlobalHeaderMenuItemBlueprint.make({
  name: 'docs',
  params: {
    target: 'help',
    priority: 50,
    loader: () => import('./DocsMenuItem').then(m => m.DocsMenuItem),
  },
});

export default createFrontendPlugin({
  pluginId: 'my-plugin',
  extensions: [docsItem],
});
```

Prefer a blueprint `loader` and import building-block UI only from
`/global-header-components` inside that lazy file so MUI stays off the root
NFS sync chunk. Read collected items with `useGlobalHeaderComponents` /
`useGlobalHeaderMenuItems` from `app-react` (do not invent a private React
context).

### Building-block UI

```typescript
import {
  GlobalHeaderMenuItem,
  GlobalHeaderIconButton,
  GlobalHeaderDropdown,
  GlobalHeaderCompanyLogo,
} from '@red-hat-developer-hub/backstage-plugin-app-defaults/global-header-components';
```

| Export                    | Role                                   |
| ------------------------- | -------------------------------------- |
| `GlobalHeaderMenuItem`    | Dropdown menu item with link + icon    |
| `GlobalHeaderIconButton`  | Toolbar icon button                    |
| `GlobalHeaderDropdown`    | Dropdown that collects `gh-menu-item`s |
| `GlobalHeaderCompanyLogo` | Header masthead logo (`logo` prop)     |

Do **not** confuse `GlobalHeaderCompanyLogo` with the package-root sidebar
`CompanyLogo` (`fullLogo` / `iconLogo`). Both read `app.branding.fullLogo`, but
the prop APIs differ on purpose.

## Catalog index table columns (NFS)

The Catalog index page (`page:catalog`) accepts a `columns` input. Builtin
columns and a PE field-path contributor ship from `catalog-module`. Configure
them under `app.extensions`.

### Default columns and order

These extensions are **enabled by default**. Left-to-right table order matches
this list (kind filters still hide some columns for certain entity kinds, same
as upstream Catalog):

1. `catalog-column:catalog/title` — hidden; used for search
2. `catalog-column:catalog/name`
3. `catalog-column:catalog/system`
4. `catalog-column:catalog/owner`
5. `catalog-column:catalog/type`
6. `catalog-column:catalog/lifecycle`
7. `catalog-column:catalog/namespace`
8. `catalog-column:catalog/targets`
9. `catalog-column:catalog/description`
10. `catalog-column:catalog/tags`
11. `catalog-column:catalog/fields` — YAML-only custom field-path columns
    (no columns until you configure `columns:`)

### Enable, disable, and reorder

Under `app.extensions`:

- **Disable** a builtin: `- catalog-column:catalog/owner: false`
- **Reorder / interleave customs**: list the extensions in the order you want
  them to appear. The extension you place at a given position (including
  `catalog-column:catalog/fields`) appears at that place in the table.
- Builtin extensions you do **not** mention and do **not** set to `false` stay
  enabled and keep their relative default order with the rest of the layout
  (typically after the ones you explicitly listed, unless you list them too).

`catalog-column:catalog/fields` is a **single** extension that can contribute
**many** columns. Those custom columns appear as a block where you put
`catalog-column:catalog/fields` in `app.extensions`, in the order of the
`columns:` array.

### Display options

| Key               | Default                                   | Meaning                                                                                                                                                                                                                                |
| ----------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`           | (required for fields / optional override) | Column header                                                                                                                                                                                                                          |
| `width`           | unset                                     | **Percentage of table only** (e.g. `20%`). A bare number (`20`) means the same percent. **Pixels are not supported.**                                                                                                                  |
| `sortable`        | **`true`**                                | Column is sortable by default (string `localeCompare` on the field value). Set `sortable: false` to disable.                                                                                                                           |
| `wrap`            | off                                       | When `true`, cell text wraps onto multiple lines. **`lineClamp` is ignored** if `wrap` is true.                                                                                                                                        |
| `lineClamp`       | `1` for field-path columns                | Max lines before ellipsis (tooltip). Used only when `wrap` is not true.                                                                                                                                                                |
| `kind` / `filter` | unset                                     | When set, the **column is hidden** if the current Catalog kind filter (or loaded rows) cannot match — same idea as builtin kind-aware columns. On an unfiltered mixed list the column stays visible and non-matching cells stay empty. |
| `field`           | (required for fields)                     | Entity JSON path, e.g. `metadata.annotations['…']`                                                                                                                                                                                     |
| `defaultValue`    | unset                                     | Fallback when the path is empty                                                                                                                                                                                                        |

Example:

```yaml
app:
  extensions:
    # Explicit order: name, then custom fields, then system.
    # owner is disabled. Other builtins you don't list stay available
    # in their default relative order.
    - catalog-column:catalog/name
    - catalog-column:catalog/fields:
        config:
          columns:
            - name: security-tier
              title: Security Tier
              field: "metadata.annotations['example.com/security-tier']"
              width: 20%
              # sortable defaults to true — omit unless you need false
              sortable: false
              wrap: true # wraps; lineClamp would be ignored
              # lineClamp: 2     # ellipsis after N lines (when wrap is not set)
            - name: team
              title: Team
              field: "metadata.annotations['example.com/team']"
              width: 15%
              lineClamp: 2
    - catalog-column:catalog/system
    - catalog-column:catalog/owner: false
    - catalog-column:catalog/description:
        config:
          width: 40%
          lineClamp: 3
```

Plugins can contribute rich columns with `CatalogColumnBlueprint` from
`@red-hat-developer-hub/backstage-plugin-app-react`.

## Catalog entity pages (NFS)

When this package’s **default feature loader** is enabled (`appDefaultsFeatureLoader` from the package root export), catalog entity pages follow **RHDH 1.10–style** NFS composition **without** extra `app.extensions` YAML. Adopters can still override individual extensions in `app.extensions` if needed.

### Overview layout

- Extension: `entity-content-layout:catalog/rhdh` on stock `entity-content:catalog/overview` (upstream overview content is **not** replaced)
- That layout declares an **`alerts`** input so plugins can contribute warning-band messages; `EntityAlertBlueprint` attaches here
- Disabling `entity-content-layout:catalog/rhdh` restores stock upstream Overview layout selection (`DefaultEntityContentLayout`) and drops plugin alerts with the RHDH layout
- **Info** cards (About, Links) → **left** column — `type: info` is set in `catalog-plugin-override`, not in app config
- **Content** cards (default / `type: content`) → **right** column
- Full-width warnings for orphan, relation, and processing errors (same as upstream), then plugin **alerts**

#### Overview alerts (`EntityAlertBlueprint`)

Plugins can surface Critical / Warning / Info validation messages next to `EntityOrphanWarning` via `EntityAlertBlueprint` + shared `EntityAlert` from `@red-hat-developer-hub/backstage-plugin-app-react` (title format `{plugin}: {title}`), matching catalog system warning styling:

```tsx
import {
  EntityAlert,
  EntityAlertBlueprint,
} from '@red-hat-developer-hub/backstage-plugin-app-react';

export const failingMetricsAlert = EntityAlertBlueprint.make({
  name: 'failing-metrics',
  params: {
    // Optional entity filter (string expression or predicate).
    filter: 'kind:component',
    loader: async () => (
      <EntityAlert
        plugin="Scorecard"
        type="critical" // 'critical' | 'warning' | 'info'
        title="2 metrics failing"
        description="GitHub open PRs and code coverage are below threshold."
      />
    ),
  },
});
```

Filter resolution priority (highest first):

1. `app-config` `config.filter` string (overrides params)
2. `params.filter` as a function `(entity) => boolean`
3. `params.filter` as a string expression

Disable or narrow per install:

```yaml
app:
  extensions:
    - entity-alert:scorecard/failing-metrics: false
    # or:
    - entity-alert:scorecard/failing-metrics:
        config:
          filter: kind:component
```

Optional override (only if you need to change defaults):

```yaml
app:
  extensions:
    - entity-card:catalog/about:
        config:
          type: info
```

### Extra entity tabs

| Tab            | Extension id                                         | Entities    | Notes                                      |
| -------------- | ---------------------------------------------------- | ----------- | ------------------------------------------ |
| Dependencies   | `entity-content:catalog/rhdh-component-dependencies` | `component` | NFS-composed from entity cards (see below) |
| System Diagram | `entity-content:catalog/rhdh-system-diagram`         | `system`    | Custom tab body (legacy RHDH diagram)      |

Stock Backstage tabs (Documentation group, Kubernetes, etc.) are unchanged.

### Cards moved off Overview

These **stock** extension IDs stay enabled but are **re-attached** to the Dependencies tab (`entity-content:catalog/rhdh-component-dependencies`) via plugin overrides — they no longer appear on Overview:

- `entity-card:catalog/depends-on-components`
- `entity-card:catalog/depends-on-resources`
- `entity-card:catalog/has-subcomponents`
- `entity-card:api-docs/consumed-apis`
- `entity-card:api-docs/provided-apis`

To show one of these on Overview again, override its attachment back to `entity-content:catalog/overview` in your app (or fork the override).

### Disabled or replaced on Overview

| Extension                                                         | Default behavior                                                          |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `entity-card:catalog-graph/relations`                             | Hidden via factory filter; restore with `config.useOriginalFactory: true` |
| `entity-card:catalog-graph/rhdh-overview-relations`               | Overview graph for **API** and **System** only                            |
| `entity-card:catalog-graph/rhdh-component-dependencies-relations` | Dependencies graph for **components** only                                |
| `entity-card:api-docs/definition`                                 | Hidden via factory filter; restore with `config.useOriginalFactory: true` |

Optional tuning (height, direction):

```yaml
app:
  extensions:
    - entity-card:catalog-graph/rhdh-overview-relations:
        config:
          height: 500
```

### Reverting to stock Backstage NFS entity UX

1. **Overview columns only**: disable the RHDH Overview layout. Stock upstream Overview layout selection applies again; plugin Overview alerts only render when the RHDH layout is active.

```yaml
app:
  extensions:
    - entity-content-layout:catalog/rhdh: false
```

2. **Stock relations card**: restore the original factory and disable both `rhdh-*-relations` extensions:

```yaml
app:
  extensions:
    - entity-card:catalog-graph/relations:
        config:
          useOriginalFactory: true
    - entity-card:catalog-graph/rhdh-overview-relations: false
    - entity-card:catalog-graph/rhdh-component-dependencies-relations: false
```

3. **API Definition card on Overview**: restore the stock factory (Definition tab content is unchanged):

```yaml
app:
  extensions:
    - entity-card:api-docs/definition:
        config:
          useOriginalFactory: true
```

4. **Overview cards**: remove card attachment overrides by not loading app-defaults catalog / api-docs overrides, or re-attach cards to Overview in your own overrides.
5. **Tabs**: disable `entity-content:catalog/rhdh-component-dependencies` and `entity-content:catalog/rhdh-system-diagram` in `app.extensions`.

Reference: [Migrating entity pages to the new frontend system](https://github.com/redhat-developer/rhdh/blob/main/docs/dynamic-plugins/migrating-entity-pages-to-the-new-frontend-system.md) (RHDH product docs).

### Manual test plan

Use the app-defaults workspace dev app (`yarn start` in `workspaces/app-defaults`) and example catalog entities.

| Check                  | Steps                                    | Expected                                                                   |
| ---------------------- | ---------------------------------------- | -------------------------------------------------------------------------- |
| RHIDP-16564 AC         | Open a **component** → **Overview**      | About (and Links) in the **left** column                                   |
| Component overview     | **component** → Overview                 | No depends-on / subcomponent / consumed-provided API cards                 |
| Component Dependencies | **component** → **Dependencies**         | Graph and list cards side by side at lg+; stacked full width when narrower |
| API overview           | **api** → Overview                       | Relations graph on the right; no API **Definition** card                   |
| API Definition         | **api** → Documentation → **Definition** | Definition content present                                                 |
| System overview        | **system** → Overview                    | Relations graph on the right                                               |
| System Diagram         | **system** → **System Diagram**          | Diagram tab content loads                                                  |
| Group / User           | **group** or **user** → Overview         | About left; no duplicate org profile cards on overview (verify visually)   |

## Links

- [Backstage new frontend system](https://backstage.io/docs/plugins/new-frontend-system/)
- [Entity cards and layouts (catalog-react)](https://backstage.io/docs/features/software-catalog/software-catalog-overview#entity-pages)
