---
'@red-hat-developer-hub/backstage-plugin-dcm': patch
---

Refreshes `workspaces/dcm/yarn.lock` so dependencies resolve to the newest versions their declared ranges allow, clearing 204 GitHub-advisory findings (9 critical, 106 high, 65 medium, 24 low). No `package.json` ranges change and Backstage-ecosystem packages stay put.
