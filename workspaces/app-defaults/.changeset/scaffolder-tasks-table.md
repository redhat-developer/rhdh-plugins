---
'@red-hat-developer-hub/backstage-plugin-app-defaults': minor
---

The scaffolder plugin override now replaces the task list on the Tasks sub-page with a Backstage UI table. The table sorts on the server (by creation time, owner and status), and refreshes the visible page in the background (after two, five and then every five seconds, for one minute after loading, changing the query or returning to the browser tab) so new tasks and status changes appear without a reload. Tasks can be filtered by owner and by status, and each status is shown with an icon. The task detail page is unchanged.
