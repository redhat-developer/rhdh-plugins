---
'@red-hat-developer-hub/backstage-plugin-app-defaults': minor
---

The scaffolder plugin override now replaces the task list on the Tasks sub-page with a Backstage UI table. The table sorts on the server (by creation time, owner and status), and refreshes the visible page every five seconds so new tasks and status changes appear without a reload. The task detail page is unchanged.
