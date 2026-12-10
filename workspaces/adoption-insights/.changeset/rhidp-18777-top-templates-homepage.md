---
'@red-hat-developer-hub/backstage-plugin-adoption-insights': minor
---

Add a Top Templates homepage card for the new frontend system. The card lists org-wide most-used software templates from Adoption Insights over the last 28 days, with rank, catalog name, template name, trend, and use count. The percent comes from `trend_percentage` when that field is present; a flat trend reads "No change" instead of "0%". The Top Plugins card shares that flat-trend label. Admins set `auto`, `hybrid`, or `curated` mode, row count, title, and pinned template entity refs through app-config `widgetLayout` props. Rows link to the scaffolder wizard. Templates the current user cannot read are omitted. Users without `adoption-insights.events.read` do not see the card on the homepage or in the Add Widget catalog.
