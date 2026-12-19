---
'@red-hat-developer-hub/backstage-plugin-orchestrator-backend': patch
---

Align `@backstage-community/plugin-rbac-common` with the current RBAC major. The dev dependency moves to `^2.3.0` and the peer dependency to `^2.0.0`. The only API used by this plugin (`UnauthorizedError`) is unchanged in v2.
