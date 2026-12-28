---
'@red-hat-developer-hub/backstage-plugin-kubernetes-mcp-extras': patch
'@red-hat-developer-hub/backstage-plugin-rbac-mcp-extras': patch
'@red-hat-developer-hub/backstage-plugin-scaffolder-mcp-extras': patch
'@red-hat-developer-hub/backstage-plugin-software-catalog-mcp-extras': patch
'@red-hat-developer-hub/backstage-plugin-techdocs-mcp-extras': patch
---

Move `@backstage/backend-defaults` from `dependencies` to `devDependencies` because it is only used for local development and tests.
