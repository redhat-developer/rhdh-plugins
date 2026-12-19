---
'@red-hat-developer-hub/backstage-plugin-app-defaults': patch
---

Align the `@backstage-community/plugin-rbac-common` dependency with the current RBAC major (`^2.3.0`), dropping the stale v1 major. The `policyEntityCreatePermission` export used by this plugin is unchanged in v2.
