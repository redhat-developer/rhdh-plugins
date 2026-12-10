---
'@red-hat-developer-hub/backstage-plugin-app-defaults': minor
'@red-hat-developer-hub/backstage-plugin-app-react': minor
---

Add Overview `alerts` via `EntityAlertBlueprint` (attaches to `entity-content-layout:catalog/rhdh`) and a shared `EntityAlert` UI component that matches catalog system warnings.

Disabling `entity-content-layout:catalog/rhdh` restores upstream Overview layout selection. Plugin alerts render only when the RHDH layout is active.
