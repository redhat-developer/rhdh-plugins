---
'@red-hat-developer-hub/backstage-plugin-adoption-insights-backend': patch
---

Add a test-only `POST /reset` endpoint that deletes all stored events. It is only available when `app.analytics.adoptionInsights.enableResetEndpoint` is `true`, which the Playwright e2e tests set so every locale project starts with an empty database.
