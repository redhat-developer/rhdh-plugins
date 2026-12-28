---
'@red-hat-developer-hub/backstage-plugin-app-react': minor
'@red-hat-developer-hub/backstage-plugin-app-defaults': minor
---

Add NFS `CatalogColumnBlueprint` and wire `page:catalog` with a `columns` input so Catalog index table columns can be enabled, disabled, reordered, and customized (percentage width, sorting, lineClamp/wrap, field-path) via `app.extensions`. Column `width` accepts percentages only (e.g. `20%` or `20`); pixel values are not supported. Optional `kind` / `filter` hide the column when the Catalog kind filter (or loaded rows) cannot match.
