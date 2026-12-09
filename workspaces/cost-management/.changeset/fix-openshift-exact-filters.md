---
'@red-hat-developer-hub/plugin-cost-management': patch
'@red-hat-developer-hub/plugin-cost-management-backend': patch
'@red-hat-developer-hub/plugin-cost-management-common': patch
---

Fix OpenShift Cost exact project/cluster filters for full-access users (RHINENG-31598). The proxy no longer strips client `filter[exact:…]` params when there is no RBAC ceiling to inject.
