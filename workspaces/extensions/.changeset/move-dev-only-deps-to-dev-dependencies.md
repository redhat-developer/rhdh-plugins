---
'@red-hat-developer-hub/backstage-plugin-catalog-backend-module-extensions': patch
'@red-hat-developer-hub/backstage-plugin-extensions': patch
---

Move `@backstage/cli-common` and `@backstage/frontend-defaults` from `dependencies` to `devDependencies` because they are not used by the published plugin code.
