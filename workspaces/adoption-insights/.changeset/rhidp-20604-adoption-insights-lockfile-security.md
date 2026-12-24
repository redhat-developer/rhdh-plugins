---
'@red-hat-developer-hub/backstage-plugin-adoption-insights': patch
---

Refreshes `workspaces/adoption-insights/yarn.lock` so dependencies resolve to the newest versions their declared ranges allow, clearing 35 GitHub-advisory findings (13 high, 14 medium, 8 low). No `package.json` ranges change and Backstage-ecosystem packages stay put.

https://redhat.atlassian.net/browse/RHIDP-20604
