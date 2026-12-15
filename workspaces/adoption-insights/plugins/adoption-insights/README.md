# Adoption Insights Plugin for Backstage

The Adoption Insights plugin provides an interactive dashboard to visualize analytics data in Backstage. This frontend plugin integrates with the Adoption Insights backend to deliver insights into adoption trends and usage statistics.

The plugin supports both the **legacy** Backstage frontend and the **New Frontend System (NFS)**. NFS is the primary package entry point. OFS (legacy) exports are available only at `./legacy`. Translations remain available at `./alpha`.

## Getting started

Your plugin has been added to the example app in this repository, meaning you'll be able to access it by running `yarn start` in the root directory, and then navigating to [/adoption-insights](http://localhost:3000/adoption-insights).

You can also serve the plugin in isolation from the plugin directory:

- `yarn start` — New Frontend System (NFS)
- `yarn start:legacy` — legacy frontend (OFS)

## For Administrators

### Prerequisites

Before installing the frontend plugin, ensure that the Adoption Insights backend is integrated into your Backstage instance. Follow the [Adoption Insights backend plugin README](https://github.com/redhat-developer/rhdh-plugins/blob/main/workspaces/adoption-insights/plugins/adoption-insights-backend/README.md) for setup instructions.

### Estimated time saved

The templates table on the Adoption Insights page includes a **Total Est. Time Saved** column. The backend stores that total from each template's `backstage.io/time-saved` annotation. The value is an ISO 8601 duration, for example `PT8H` (8 hours) or `PT15M` (15 minutes):

```yaml
metadata:
  annotations:
    backstage.io/time-saved: PT8H
```

A missing or invalid annotation is stored as no estimate. The column then shows `--`, including when the summed total is zero. Updating the annotation does not change minutes already stored for earlier runs.

### Installation

Install the package in your frontend:

```sh
yarn workspace app add @red-hat-developer-hub/backstage-plugin-adoption-insights
```

**Note**

### Permission Framework Support

The Adoption Insights plugin has support for the permission framework.

When using the **new frontend system**, the Adoption Insights page is registered with an `if` predicate for `adoption-insights.events.read`. When permission checks deny access, the page and sidebar entry are not registered for that session.

> **Legacy (OFS) note:** The `./legacy` entry point still uses `usePermission` on the page and shows a permission-required empty state on direct navigation. The legacy sidebar item is not gated.

- When [RBAC permission](https://github.com/backstage/community-plugins/tree/main/workspaces/rbac/plugins/rbac-backend#installation) framework is enabled, for non-admin users to access adoption insights UI, the role associated with your user should have the following permission policies associated with it. Add the following in your permission policies configuration file named `rbac-policy.csv`:

```CSV
p, role:default/team_a, adoption-insights.events.read, read, ALLOW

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

### Configuration

#### NFS (New Frontend System) — app

Register the default plugin plus `adoptionInsightsTranslationsModule` in `packages/app/src/App.tsx`:

```tsx
import { createApp } from '@backstage/frontend-defaults';
import adoptionInsightsPlugin, {
  adoptionInsightsTranslationsModule,
} from '@red-hat-developer-hub/backstage-plugin-adoption-insights';

const app = createApp({
  features: [
    adoptionInsightsPlugin,
    adoptionInsightsTranslationsModule,
    // ... other plugins
  ],
});

export default app.createRoot();
```

The translations module uses `pluginId: 'app'` and is also available as the default export of `@red-hat-developer-hub/backstage-plugin-adoption-insights/adoption-insights-translations-module`.

#### OFS (legacy frontend)

1. Add the **Adoption Insights** page to your Backstage application by modifying `packages/app/src/App.tsx`:

   ```tsx
   import { AdoptionInsightsPage } from '@red-hat-developer-hub/backstage-plugin-adoption-insights/legacy';
   import { adoptionInsightsTranslations } from '@red-hat-developer-hub/backstage-plugin-adoption-insights/alpha';

   <Route path="/adoption-insights" element={<AdoptionInsightsPage />} />;
   ```

2. Add a navigation item to the Backstage sidebar by updating `packages/app/src/components/Root/Root.tsx`:

   ```tsx
   import QueryStatsIcon from '@mui/icons-material/QueryStats';

   <SidebarItem
     icon={QueryStatsIcon}
     to="adoption-insights"
     text="Adoption Insights"
   />;
   ```

Dynamic plugin configurations must use `module: Legacy` for OFS exports. See `app-config.dynamic.yaml`.

### Homepage widgets (NFS)

`adoptionInsightsPlugin` registers Popular Content homepage widgets (Top Plugins, Top Templates, Top catalog entities, and Top TechDocs) that attach to RHDH `page:homepage`.

**Prerequisite:** install and enable `@red-hat-developer-hub/backstage-plugin-homepage` (and typically `@red-hat-developer-hub/backstage-plugin-homepage-backend`) so `page:homepage` and the Add Widget catalog are available. Usage-ranked modes (`auto` / `hybrid`) also require the Adoption Insights backend.

In an NFS app feature loader / `packages/app`, import both plugins, for example:

```ts
import homepagePlugin from '@red-hat-developer-hub/backstage-plugin-homepage';
import adoptionInsightsPlugin from '@red-hat-developer-hub/backstage-plugin-adoption-insights';

export const features = [homepagePlugin, adoptionInsightsPlugin /*, … */];
```

Widgets are gated by `adoption-insights.events.read`. Users without that permission do not see Adoption Insights homepage cards on the grid or in the Add Widget catalog.

#### Top Plugins

| Field        | Value                                                 |
| ------------ | ----------------------------------------------------- |
| Extension ID | `home-page-widget:adoption-insights/top-plugins-card` |
| Widget name  | `TopPluginsCard`                                      |
| Title        | **Top Plugins**                                       |

Shows org-wide most-used plugins/extensions from Adoption Insights.

**Modes**

| Mode             | Behavior                                       |
| ---------------- | ---------------------------------------------- |
| `auto` (default) | Usage-ranked from Adoption Insights            |
| `hybrid`         | Admin pins/overrides merged with usage ranking |
| `curated`        | Admin list only (no Adoption Insights fetch)   |

**Settings / layout props**

| Prop                 | Type                               | Default | Description                                                    |
| -------------------- | ---------------------------------- | ------- | -------------------------------------------------------------- |
| `mode`               | `auto` \| `hybrid` \| `curated`    | `auto`  | Content selection mode                                         |
| `displayCount`       | number                             | `3`     | Number of rows to show                                         |
| `title`              | string                             | —       | Optional card title override                                   |
| `items`              | `{ id, title?, href?, … }[]`       | —       | Curated list (`curated`) or pins (`hybrid`); ignored in `auto` |
| `pluginDestinations` | `{ [pluginId]: '/path' \| false }` | —       | Override or disable a row link (`false` = plain text)          |

Rows link when a destination is known. Resolution order:

1. Widget `pluginDestinations` (or `items[].href` for curated/hybrid pins)
2. App-config `adoptionInsights.pluginDestinations.<pluginId>` (string or `false`)
3. The route the plugin mounted in the NFS app tree (matches `page:<id>` / `page:app/<id>`; skips shared shell ids like `app` / `root` that host many pages)
4. Built-in fallback map for historical / unmounted plugin ids

Unknown or disabled `plugin_id` values stay plain text. Analytics events from the app shell (`pluginId: app`) are not linked to an arbitrary page such as Learning Paths.

Configure **mode**, **display count**, **title**, **items**, and **pluginDestinations** via app-config `widgetLayout` props (admin-controlled — no in-card Edit settings UI). On an editable homepage you can still add the widget from the catalog; content options come from `widgetLayout` / defaults.

Optional global overrides (also under app-config):

```yaml
adoptionInsights:
  pluginDestinations:
    catalog: /software-catalog # admin remapped path
    legacy-plugin: false # never link this id
```

##### Admin-controlled modes (examples)

Props below go under
`home-page-layout:homepage/dynamic-homepage-layout` → `config.widgetLayout.TopPluginsCard.props`
(and, when using `homepage-backend`, mirror them under `homepage.defaultWidgets`).

**`auto`** — usage-ranked from Adoption Insights (default):

```yaml
widgetLayout:
  TopPluginsCard:
    props:
      mode: auto
      displayCount: 3
      title: Top Plugins
      # Optional: register custom / third-party plugin routes
      pluginDestinations:
        my-custom-plugin: /my-custom-plugin
```

**`hybrid`** — admin pins first, then fill remaining slots from usage ranking:

```yaml
widgetLayout:
  TopPluginsCard:
    props:
      mode: hybrid
      displayCount: 3
      title: Top Plugins
      items:
        # Pins / overrides (shown first; ranked items fill the rest)
        - id: catalog
          title: Software Catalog
          href: /catalog
        - id: scaffolder
          # title/href optional — filled from ranking / built-in destinations when omitted
```

**`curated`** — explicit admin list only (no Adoption Insights fetch):

```yaml
widgetLayout:
  TopPluginsCard:
    props:
      mode: curated
      displayCount: 3
      title: Recommended plugins
      items:
        - id: catalog
          title: Catalog
          href: /catalog
        - id: scaffolder
          title: Software Templates
          href: /create
        - id: techdocs
          title: TechDocs
          href: /docs
```

##### Full homepage wiring example

Example `app-config.yaml` (with the Homepage plugin). On RHDH / when
`homepage-backend` is installed, **also** list the widget under
`homepage.defaultWidgets` — the Add-widget catalog only includes refs that
match the extension name (`top-plugins-card`):

```yaml
app:
  extensions:
    - page:home: false
    - page:homepage:
        config:
          path: /
    - page:catalog:
        config:
          path: /catalog
    - home-page-layout:homepage/dynamic-homepage-layout:
        config:
          customizable: true
          widgetLayout:
            TopPluginsCard:
              priority: 400
              props:
                mode: auto
                displayCount: 5
                pluginDestinations:
                  my-custom-plugin: /my-custom-plugin
              breakpoints:
                xl: { w: 4, h: 4 }
                lg: { w: 4, h: 4 }
                md: { w: 6, h: 4 }
                sm: { w: 6, h: 4 }
                xs: { w: 12, h: 4 }
                xxs: { w: 12, h: 4 }

homepage:
  defaultWidgets:
    - id: top-plugins-card
      ref: top-plugins-card
      props:
        title: Top Plugins
        mode: auto
        displayCount: 5
```

#### Top Templates

| Field        | Value                                                   |
| ------------ | ------------------------------------------------------- |
| Extension ID | `home-page-widget:adoption-insights/top-templates-card` |
| Widget name  | `TopTemplatesCard`                                      |
| Title        | **Top templates**                                       |

Shows org-wide most-used software templates from Adoption Insights (`type=top_templates`). Ranking uses clicks on the wizard's final Create button over the last 28 days. The card shows `trend_percentage` from that response when the field is present. Estimated minutes saved stay on the Adoption Insights templates table.

**Modes** are the same as Top Plugins: `auto` (default), `hybrid`, and `curated`. Curated mode does not call Adoption Insights. `displayCount` defaults to **3**. `title` overrides the card title.

**Settings / layout props**

| Prop           | Type                            | Default | Description                                                                   |
| -------------- | ------------------------------- | ------- | ----------------------------------------------------------------------------- |
| `mode`         | `auto` \| `hybrid` \| `curated` | `auto`  | Content selection mode                                                        |
| `displayCount` | number                          | `3`     | Number of rows to show                                                        |
| `title`        | string                          | —       | Optional card title override                                                  |
| `items`        | `{ id, title?, href?, … }[]`    | —       | Curated list or hybrid pins. `id` is a template entity ref. Ignored in `auto` |

`id` values are template entity refs, for example `template:default/nodejs`. Kind and namespace are normalized, so `Template:Default/nodejs` matches the same template.

Each visible row shows rank, the catalog title, the template name, the trend, and the use count (`642 uses`). A flat trend reads **No change**. The row links to `/create/templates/{namespace}/{name}`. An `items[].href` value replaces that path. An `items[].title` value replaces the catalog title.

Templates the current user cannot read in the catalog, and templates that no longer exist, are omitted. An inaccessible pin does not take a display slot. The card still requests only `displayCount` ranked rows, so filtering can leave the list shorter than that count. A failed catalog lookup shows the shared error state and keeps the homepage loadable.

##### Admin-controlled modes (examples)

Props go under `widgetLayout.TopTemplatesCard.props` (and, when using `homepage-backend`, under `homepage.defaultWidgets` with `ref: top-templates-card`).

**`auto`**:

```yaml
widgetLayout:
  TopTemplatesCard:
    props:
      mode: auto
      displayCount: 3
      title: Top Templates
```

**`hybrid`** — accessible pins first, then usage ranking:

```yaml
widgetLayout:
  TopTemplatesCard:
    props:
      mode: hybrid
      displayCount: 3
      items:
        - id: template:default/nodejs
          title: Node.js service
        - id: template:default/python
```

**`curated`** — admin list only:

```yaml
widgetLayout:
  TopTemplatesCard:
    props:
      mode: curated
      displayCount: 3
      title: Recommended templates
      items:
        - id: template:default/nodejs
          title: Node.js service
          href: /create/templates/default/nodejs
        - id: template:default/python
          title: Python service
```

#### Top catalog entities

| Field        | Value                                                          |
| ------------ | -------------------------------------------------------------- |
| Extension ID | `home-page-widget:adoption-insights/top-catalog-entities-card` |
| Widget name  | `TopCatalogEntitiesCard`                                       |
| Title        | **Top catalog entities**                                       |

Shows org-wide most-viewed catalog entities from Adoption Insights (`type=top_catalog_entities`). Ranking uses catalog page navigations over the last 28 days.

**Modes** are the same as Top Plugins: `auto` (default), `hybrid`, and `curated`. Curated mode does not call Adoption Insights. `displayCount` defaults to **3**. `title` overrides the card title.

**Settings / layout props**

| Prop           | Type                            | Default | Description                                                                  |
| -------------- | ------------------------------- | ------- | ---------------------------------------------------------------------------- |
| `mode`         | `auto` \| `hybrid` \| `curated` | `auto`  | Content selection mode                                                       |
| `displayCount` | number                          | `3`     | Number of rows to show                                                       |
| `title`        | string                          | —       | Optional card title override                                                 |
| `items`        | `{ id, title?, href?, … }[]`    | —       | Curated list or hybrid pins. `id` is a catalog entity ref. Ignored in `auto` |

`id` values are catalog entity refs, for example `component:default/artist-lookup`. Kind and namespace are normalized, so `Component:Default/artist-lookup` matches the same entity.

Each visible row shows rank, the catalog title, kind and namespace (`Component · team-a`), the trend, and the view count (`892 views`). The percent comes from `trend_percentage` when that field is present. A flat trend reads **No change**. The row links to `/catalog/{namespace}/{kind}/{name}`. An `items[].href` value replaces that path. An `items[].title` value replaces the catalog title.

Entities the current user cannot read are omitted. An inaccessible pin does not take a display slot. The card still requests only `displayCount` ranked rows, so filtering can leave the list shorter than that count. A failed catalog lookup shows the shared error state and keeps the homepage loadable. A row with no resolvable path stays plain text.

```yaml
widgetLayout:
  TopCatalogEntitiesCard:
    props:
      mode: hybrid
      displayCount: 3
      title: Top catalog entities
      items:
        - id: component:default/artist-lookup
          title: Artist Lookup
```

#### Top TechDocs

| Field        | Value                                                  |
| ------------ | ------------------------------------------------------ |
| Extension ID | `home-page-widget:adoption-insights/top-techdocs-card` |
| Widget name  | `TopTechDocsCard`                                      |
| Title        | **Top TechDocs**                                       |

Shows org-wide most-viewed TechDocs from Adoption Insights (`type=top_techdocs`) over the last 28 days. Rows use Adoption Insights `site_name` enrichment when present, then the catalog title, then the entity name. The TechDocs index (empty `namespace` / `kind` / `name`) appears as **docs** and links to `/docs`. The card shows `trend_percentage` from that response when the field is present.

**Modes** are the same as Top Plugins: `auto` (default), `hybrid`, and `curated`. Curated mode does not call Adoption Insights. `displayCount` defaults to **3**. `title` overrides the card title.

**Settings / layout props**

| Prop           | Type                            | Default | Description                                                                  |
| -------------- | ------------------------------- | ------- | ---------------------------------------------------------------------------- |
| `mode`         | `auto` \| `hybrid` \| `curated` | `auto`  | Content selection mode                                                       |
| `displayCount` | number                          | `3`     | Number of rows to show                                                       |
| `title`        | string                          | —       | Optional card title override                                                 |
| `items`        | `{ id, title?, href?, … }[]`    | —       | Curated list or hybrid pins. `id` is a catalog entity ref. Ignored in `auto` |

`id` values are catalog entity refs for documented entities, for example `component:default/nationalparks-py`. Kind and namespace are normalized. To pin the TechDocs index, use `techdocs:root`.

Each visible row shows rank, the TechDocs site name (or catalog title), the entity name, the trend, and the view count (`12 views`). The percent comes from `trend_percentage` when that field is present. A flat trend reads **No change**. The row links to `/docs/{namespace}/{kind}/{name}` (or `/docs` for the index). An `items[].href` value replaces that path. An `items[].title` value replaces the resolved title.

Entities the current user cannot read in the catalog, and entities that no longer exist, are omitted. An inaccessible pin does not take a display slot. The TechDocs index does not require a catalog hit. The card still requests only `displayCount` ranked rows, so filtering can leave the list shorter than that count. A failed catalog lookup shows the shared error state and keeps the homepage loadable.

##### Admin-controlled modes (examples)

Props go under `widgetLayout.TopTechDocsCard.props` (and, when using `homepage-backend`, under `homepage.defaultWidgets` with `ref: top-techdocs-card`).

**`auto`**:

```yaml
widgetLayout:
  TopTechDocsCard:
    props:
      mode: auto
      displayCount: 3
      title: Top TechDocs
```

**`hybrid`** — accessible pins first, then usage ranking:

```yaml
widgetLayout:
  TopTechDocsCard:
    props:
      mode: hybrid
      displayCount: 3
      items:
        - id: component:default/nationalparks-py
          title: National Parks docs
        - id: techdocs:root
          title: Docs home
```

**`curated`** — admin list only:

```yaml
widgetLayout:
  TopTechDocsCard:
    props:
      mode: curated
      displayCount: 3
      title: Recommended TechDocs
      items:
        - id: component:default/nationalparks-py
          title: National Parks docs
          href: /docs/default/component/nationalparks-py
        - id: techdocs:root
          title: Docs home
```

##### Modules and extensions (NFS)

| Module                               | Description                                                             |
| ------------------------------------ | ----------------------------------------------------------------------- |
| `adoptionInsightsTranslationsModule` | Registers Adoption Insights translations. Add to your app's `features`. |

| Extension ID                                                   | Description                                                           |
| -------------------------------------------------------------- | --------------------------------------------------------------------- |
| `api:adoption-insights`                                        | Adoption Insights API (auto-discovered when the plugin is installed). |
| `page:adoption-insights`                                       | Adoption Insights dashboard page.                                     |
| `home-page-widget:adoption-insights/top-plugins-card`          | Homepage **Top Plugins** widget (`TopPluginsCard`).                   |
| `home-page-widget:adoption-insights/top-templates-card`        | Homepage **Top Templates** widget (`TopTemplatesCard`).               |
| `home-page-widget:adoption-insights/top-catalog-entities-card` | Homepage **Top catalog entities** widget (`TopCatalogEntitiesCard`).  |
| `home-page-widget:adoption-insights/top-techdocs-card`         | Homepage **Top TechDocs** widget (`TopTechDocsCard`).                 |

## For Users

### Using the Adoption Insights Plugin

The Adoption Insights plugin allows users to explore analytics data through an interactive dashboard.

#### Prerequisites

- A running Backstage application.
- The Adoption Insights plugin is installed and configured. See [Installation](#installation) for setup instructions.

#### Accessing the Plugin

1. Open your Backstage application.
2. Navigate to the **Adoption Insights** section from the sidebar.
3. Explore and analyze adoption metrics using the interactive dashboard.

#### Homepage Top Plugins card

On the RHDH homepage, the **Top Plugins** card (BUI `Card` / `List` / `ListRow`) lists popular plugins and extensions for your organization (rank, display name, plugin id, trend %, and visit count on a second line). Click a row to open that plugin when a destination is available. Empty and error states keep the card on the page so the homepage remains loadable. Users without `adoption-insights.events.read` do not see the card at all.

#### Homepage Top Templates card

The **Top templates** card lists the software templates your organization runs most often (rank, catalog name, template name, trend, and use count). Click a row to open that template in the scaffolder. Templates you cannot access are hidden. Empty and error states keep the homepage loadable. Users without `adoption-insights.events.read` do not see the card at all.

#### Homepage Top catalog entities card

The **Top catalog entities** card lists the catalog entities viewed most often in your organization (rank, catalog title, kind and namespace, trend, and view count). Click a row to open that entity. Entities you cannot read are hidden. Empty and error states keep the homepage loadable. Users without `adoption-insights.events.read` do not see the card at all.

#### Homepage Top TechDocs card

The **Top TechDocs** card lists the TechDocs your organization views most often (rank, site name, entity name, and view count). Click a row to open that documentation. Docs for entities you cannot access are hidden. Empty and error states keep the homepage loadable. Users without `adoption-insights.events.read` do not see the card at all.
