---
'@red-hat-developer-hub/plugin-cost-management-backend': patch
---

Fix OpenShift Cost exact project/cluster filters for full-access and RBAC-scoped users. The proxy intersects client `filter[exact:…]` values with the RBAC ceiling per dimension so UI exact filtering can narrow without bypassing access.
