---
'@red-hat-developer-hub/backstage-plugin-adoption-insights': minor
'@red-hat-developer-hub/backstage-plugin-adoption-insights-backend': minor
---

Add a Top catalog entities homepage card for the new frontend system. The card lists org-wide most-viewed catalog entities from Adoption Insights over the last 28 days, with rank, catalog title, kind and namespace, trend, and view count.

`GET /api/adoption-insights/events?type=top_catalog_entities` now includes `trend` and `trend_percentage` on each row. `trend` is the catalog-page visit counts per date bucket. `trend_percentage` compares the first bucket with the last. One bucket, or equal first and last buckets, is `0`. The card shows that percent when the field is present. A value that rounds to zero reads "No change". `grouping` chooses the bucket size; when it is omitted, the range length chooses it. `format=csv` includes the new fields.

Admins set `auto`, `hybrid`, or `curated` mode, row count, title, and pinned entity refs through app-config `widgetLayout` props. Rows link to the catalog entity page. Entities the current user cannot read are omitted. An inaccessible pin does not take a display slot. The card still requests only `displayCount` ranked rows, so filtering can leave the list shorter than that count. Users without `adoption-insights.events.read` do not see the card on the homepage or in the Add Widget catalog.
