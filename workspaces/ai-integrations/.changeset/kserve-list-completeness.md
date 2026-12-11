---
'@red-hat-developer-hub/backstage-plugin-kserve-kubeflow-connector-backend': minor
---

`GET /list` now returns HTTP 503 (`{ "error": "Inventory incomplete" }`) in
two cases: before the first complete enumeration, and after any failed or
partial collection pass. HTTP 200 now means a trustworthy complete inventory,
which may be empty. Startup runs one enumeration pass that reconciles ready
services before they are reported. A failed pass keeps existing entries
instead of pruning them. A missing LLMInferenceService CRD (404) still counts
as a known absence and does not block completion.
