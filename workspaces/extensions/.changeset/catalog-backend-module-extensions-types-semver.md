---
'@red-hat-developer-hub/backstage-plugin-catalog-backend-module-extensions': patch
---

Declare `@types/semver` as a devDependency of catalog-backend-module-extensions. DynamicPackageInstallStatusProcessor and LocalPackageInstallStatusProcessor import `semver`, which ships no types. In the monorepo the typecheck only passes because the workspace `postinstall` installs the repo root, whose lockfile resolves `@types/semver` transitively and hoists it to the root `node_modules`. Standalone installs of the workspace (RHDH catalog sync, which strips that postinstall) fail `yarn tsc` with TS7016.
