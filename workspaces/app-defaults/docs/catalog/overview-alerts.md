# Overview entity alerts

Plugins can contribute Critical / Warning / Info messages on the Catalog
Entity **Overview** tab, in the same warning band as built-in system warnings
(`EntityOrphanWarning`, `EntityRelationWarning`, processing errors).

Alerts attach to the RHDH Overview layout
(`entity-content-layout:catalog/rhdh`). Stock
`entity-content:catalog/overview` is not replaced — upstream layout selection
still applies when the RHDH layout is disabled.

## How plugins add Overview alerts

Use `EntityAlertBlueprint` with the shared `EntityAlert` UI from
`@red-hat-developer-hub/backstage-plugin-app-react` so alerts match catalog
system warning styling. Title renders as `{plugin}: {title}`. Return `null`
from `loader` when the alert should not show.

```tsx
import { createFrontendPlugin } from '@backstage/frontend-plugin-api';
import {
  EntityAlert,
  EntityAlertBlueprint,
} from '@red-hat-developer-hub/backstage-plugin-app-react';

const failingMetricsAlert = EntityAlertBlueprint.make({
  name: 'failing-metrics',
  params: {
    routePath: '/scorecard',
    filter: 'kind:component',
    loader: async () => {
      const issue = await checkMetrics();
      if (!issue) return null;
      return (
        <EntityAlert
          plugin="Scorecard"
          type="critical" // 'critical' | 'warning' | 'info'
          title={issue.title}
          description={issue.description}
        />
      );
    },
  },
});

export default createFrontendPlugin({
  pluginId: 'scorecard',
  extensions: [failingMetricsAlert],
});
```

`EntityAlert` props: `plugin`, `type`, `title`, optional `description`.

Return `null` from `loader` when neither the Overview alert nor the tab cue
should show. Optional `routePath` (for example `/scorecard`) matches the
entity tab’s catalog path; when the loader returns `<EntityAlert type="…" />`,
RHDH shows the same severity icon beside that tab in the localized entity
header. Tab body code stays unchanged.

Disable all alert-derived tab icons:

```yaml
app:
  extensions:
    - entity-header-layout:catalog/localized:
        config:
          tabAttentionFromAlerts: false
```

Disable the tab icon for one alert while keeping the Overview message:

```yaml
app:
  extensions:
    - entity-alert:scorecard/failing-metrics:
        config:
          tabCue: false
```

Filter resolution priority (highest first):

1. `app-config` `config.filter` predicate object or string (overrides params)
2. `params.filter` as a function `(entity) => boolean`
3. `params.filter` as a predicate object or string

String filters are deprecated; prefer predicate objects.

Extension id pattern: `entity-alert:<pluginId>/<name>` (for example
`entity-alert:scorecard/failing-metrics`). Attach target:
`entity-content-layout:catalog/rhdh` → input `alerts`. The localized header
reads those same Overview alerts; it is not a second attach target.

## How admins disable or narrow plugin alerts

Disable a single alert, or override its entity filter, in `app-config.yaml`:

```yaml
app:
  extensions:
    - entity-alert:scorecard/failing-metrics: false
    # or narrow which entities show it:
    - entity-alert:scorecard/failing-metrics:
        config:
          filter: kind:component
```

## How admins disable the RHDH Overview layout

Disable the RHDH layout to restore stock upstream Overview layout selection
(`DefaultEntityContentLayout`). Plugin Overview alerts and alert-derived tab
icons only apply when this layout is active, so both disappear with it:

```yaml
app:
  extensions:
    - entity-content-layout:catalog/rhdh: false
```

## See also

- Plugin README — [Catalog entity pages (NFS)](https://github.com/redhat-developer/rhdh-plugins/blob/main/workspaces/app-defaults/plugins/app-defaults/README.md#catalog-entity-pages-nfs)
- app-react — [Contributing Overview Entity Alerts](https://github.com/redhat-developer/rhdh-plugins/blob/main/workspaces/app-defaults/plugins/app-react/README.md#contributing-overview-entity-alerts)
