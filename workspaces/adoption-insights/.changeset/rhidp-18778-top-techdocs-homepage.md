---
'@red-hat-developer-hub/backstage-plugin-adoption-insights': minor
---

Add a Top TechDocs homepage card for the new frontend system. The card lists org-wide most-viewed TechDocs from Adoption Insights over the last 28 days, with rank, site name (from Adoption Insights enrichment when available), entity name, and view count. Admins set `auto`, `hybrid`, or `curated` mode, row count, title, and pinned catalog entity refs through app-config `widgetLayout` props. Rows link to the TechDocs reader; the docs index uses `techdocs:root` and links to `/docs`. Entities the current user cannot read are omitted. Users without `adoption-insights.events.read` do not see the card on the homepage or in the Add Widget catalog.
