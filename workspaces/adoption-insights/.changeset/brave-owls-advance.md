---
'@red-hat-developer-hub/backstage-plugin-analytics-module-adoption-insights': patch
---

Import `AnalyticsImplementationBlueprint` from `@backstage/plugin-app-react` instead of the deprecated re-export in `@backstage/frontend-plugin-api`, and declare the new dependency so the published package resolves it. This follows the legacy frontend component deprecations in Backstage v1.57.
