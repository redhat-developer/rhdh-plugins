---
'@red-hat-developer-hub/backstage-plugin-orchestrator-form-widgets': patch
---

Declare `@mui/icons-material` as a dependency of orchestrator-form-widgets. FieldHelp.tsx imports `@mui/icons-material/HelpOutline`, but the package only declared it as a peerDependency, so focused installs (RHDH catalog/Konflux export) that prune the sibling `orchestrator` plugin — the only workspace providing the package — fail the module-federation build with `Module not found`. Mirrors the `orchestrator` plugin's dependencies + peerDependencies pattern.
