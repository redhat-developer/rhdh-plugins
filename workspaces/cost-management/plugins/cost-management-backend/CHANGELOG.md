# @red-hat-developer-hub/plugin-cost-management-backend

## 2.5.1

### Patch Changes

- 3454221: Remove unused blank table rows from Optimizations when a page contains fewer recommendations than the selected page size.
- 35834d7: Fix OpenShift Cost exact project/cluster filters for full-access users (RHINENG-31598). The proxy no longer strips client `filter[exact:…]` params when there is no RBAC ceiling to inject. Cluster filter autocomplete now shows `cluster_alias` options from search results instead of UUIDs, and the proxy correctly decodes `+` as spaces so multi-word cluster names (e.g. "Openshift on AWS") search correctly.
- Updated dependencies [3454221]
- Updated dependencies [35834d7]
  - @red-hat-developer-hub/plugin-cost-management-common@2.5.1

## 2.5.0

### Minor Changes

- aa44c81: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

### Patch Changes

- 64d3db2: Updated dependency `@types/lodash` to `4.17.27`.
- c35bc24: Updated dependency `@types/lodash` to `4.17.28`.
- f6629fc: Fix scoped RBAC catalog fetch by using direct HCC resource-type URLs when a
  token is present, and chunk project permission authorize calls to avoid RBAC
  413 Payload Too Large on large cluster×project products.
- Updated dependencies [aa44c81]
- Updated dependencies [f6629fc]
  - @red-hat-developer-hub/plugin-cost-management-common@2.5.0

## 2.4.4

### Patch Changes

- 44504dc: Remove unused blank table rows from Optimizations when a page contains fewer recommendations than the selected page size.
- 44504dc: Fix OpenShift Cost exact project/cluster filters for full-access users (RHINENG-31598). The proxy no longer strips client `filter[exact:…]` params when there is no RBAC ceiling to inject. Cluster filter autocomplete now shows `cluster_alias` options from search results instead of UUIDs, and the proxy correctly decodes `+` as spaces so multi-word cluster names (e.g. "Openshift on AWS") search correctly.
- Updated dependencies [44504dc]
- Updated dependencies [44504dc]
  - @red-hat-developer-hub/plugin-cost-management-common@2.4.4

## 2.4.3

### Patch Changes

- 7bdbc9f: Fix scoped RBAC catalog fetch by using direct HCC resource-type URLs when a
  token is present, and chunk project permission authorize calls to avoid RBAC
  413 Payload Too Large on large cluster×project products.
- Updated dependencies [7bdbc9f]
  - @red-hat-developer-hub/plugin-cost-management-common@2.4.3

## 2.4.1

### Patch Changes

- 13a7589: Fix cluster and project UI filters on the Optimizations page. The backend proxy was stripping client-supplied `cluster`/`project` query params because it used the same keys for RBAC injection. Changed RBAC injection to use `filter[exact:cluster]`/`filter[exact:project]` keys so UI search params pass through while RBAC security is still enforced.
- 9a1afbf: Updated dependency `@types/lodash` to `4.17.25`.
  - @red-hat-developer-hub/plugin-cost-management-common@2.4.1

## 2.4.0

### Patch Changes

- @red-hat-developer-hub/plugin-cost-management-common@2.4.0

## 2.3.0

### Minor Changes

- 1fc6bbe: Backstage version bump to v1.54.6

  Also includes the workspace resolutions cleanup and MSW bump from #4459.

### Patch Changes

- Updated dependencies [1fc6bbe]
  - @red-hat-developer-hub/plugin-cost-management-common@2.3.0

## 2.2.1

### Patch Changes

- f32b8a8: fix: register dynamic RBAC permissions for cluster/project tiers (FLPATH-4207)

  Cluster-specific permissions (ros/<cluster>, ros/<cluster>/<project>) were created
  at runtime but never registered with createPermissionIntegrationRouter. The RHDH
  RBAC backend only evaluates registered permissions — unregistered ones get DENY by
  default, breaking the 3-tier RBAC model. Now fetches cluster/project data at router
  init and registers all dynamic permissions. Also improves secureProxy.ts error
  messages to include request path and error details.

- 558b7c3: fix: patch transitive dependency CVEs via yarn resolutions

  Pins vulnerable transitive dependencies to patched versions to address open Dependabot alerts:

- 815580b: fix: additional CVE patches and dependency updates for 2.2.1

  Covers the following changes merged after the initial CVE patch (558b7c3):

  - chore(deps): update rhdh cost management dependencies (patch) (#3000) — bumps
    `@aws-sdk/core/fast-xml-parser` to 4.5.6, `request/form-data` to 2.5.5,
    `request/tough-cookie` to 4.1.4, `typeorm` to 0.3.29, and `file-type` to 21.3.4
    via yarn resolutions

  - fix: resolve lodash CVEs via workspace resolution (#3135) — pins lodash to 4.18.1
    to address GHSA-r5fr-rjxr-66jc (Code Injection via _.template, CVSS 8.1) and
    GHSA-f23m-r3pf-42rh (Prototype Pollution via _.unset/\_.omit, CVSS 6.5)

  - fix: update lodash direct deps to 4.18.1 to close Dependabot alerts (#3142) —
    updates pinned lodash versions in individual plugin package.json files so
    Dependabot can detect the fix for GHSA-r5fr-rjxr-66jc and GHSA-f23m-r3pf-42rh

  - fix: CVE patches for casbin/minimatch and fast-xml-parser (#3143) — adds
    `casbin/minimatch` resolution to 7.4.8 and bumps `fast-xml-parser` to 5.7.3

  - fix: upgrade @backstage-community/plugin-rbac-backend to ^7.12.4 (#3161) —
    upgrades rbac-backend and rbac-common to address a Backstage backend CVE

  - chore(deps): update linkifyjs to v4.3.3 (#3155) — patch version bump

- Updated dependencies [558b7c3]
- Updated dependencies [815580b]
  - @red-hat-developer-hub/plugin-cost-management-common@2.2.1

## 2.2.0

### Minor Changes

- ce8cb07: Add authorization, input validation, and confirmation dialog for Apply Recommendation workflow.

  - New `ros.apply` permission required to execute the Apply Recommendation workflow
  - New backend `POST /apply-recommendation` endpoint validates `resourceType` against server-side allowlist and checks `ros.apply` permission before forwarding to Orchestrator
  - Workflow execution now routes through the cost-management backend instead of directly to the Orchestrator plugin, enabling server-side authorization and audit logging
  - Confirmation dialog added before workflow execution to prevent accidental clicks

- 7b7bab9: **BREAKING**: Changed permission name separator from `.` to `/` for cluster-specific and cluster-project-specific permissions.

  This resolves an ambiguity where dotted cluster names (e.g., `my.cluster`) could not be distinguished from the separator in permission names like `ros.my.cluster.project`.

  New format:

  - `ros/{clusterName}` and `ros/{clusterName}/{projectName}` (was `ros.{clusterName}` and `ros.{clusterName}.{projectName}`)
  - `cost/{clusterName}` and `cost/{clusterName}/{projectName}` (was `cost.{clusterName}` and `cost.{clusterName}.{projectName}`)

  Generic permissions (`ros.plugin`, `ros.apply`, `cost.plugin`) are unchanged.

  See `docs/rbac.md` for a migration guide.

- ab26a80: Move Cost Management data fetching server-side to eliminate token exposure and RBAC bypass

  - Added secure backend proxy (`/api/cost-management/proxy/*`) that authenticates requests via Backstage httpAuth, checks RBAC permissions, retrieves SSO tokens internally, and injects server-side cluster/project filters before forwarding to the Cost Management API
  - Removed `/token` endpoint that exposed SSO service account credentials to the browser
  - Removed `dangerously-allow-unauthenticated` proxy configuration from `app-config.dynamic.yaml`
  - Updated `OptimizationsClient` and `CostManagementSlimClient` to route through the new secure backend proxy instead of the old Backstage proxy
  - Eliminated client-side RBAC filter injection that could be bypassed by calling the proxy directly

### Patch Changes

- 5148408: Migrated to Jest 30 as required by @backstage/cli 0.36.0.
- 1df822e: Updated dependency `@types/express` to `4.17.25`.
  Updated dependency `@types/lodash` to `4.17.21`.
- 1df822e: Updated dependency `lodash` to `4.17.23`.
- 1df822e: Updated dependency `@types/lodash` to `4.17.23`.
- 1df822e: Updated dependency `@types/lodash` to `4.17.22`.
- 4f8c5f7: Updated dependency `@types/lodash` to `4.17.24`.
- Updated dependencies [ce8cb07]
- Updated dependencies [5148408]
- Updated dependencies [7b7bab9]
- Updated dependencies [ab26a80]
  - @red-hat-developer-hub/plugin-cost-management-common@2.2.0

## 2.0.2

### Patch Changes

- a889090: - Migrate from rhdh-theme to the theme within rhdh-plugins repo
  - Fix package name in README and CHANGELOG
  - Align pluginId in package.json to group pluginPackages
- 03c0a11: Fix #1317: updated the outdated repository reference.
- Updated dependencies [a889090]
- Updated dependencies [03c0a11]
  - @red-hat-developer-hub/plugin-cost-management-common@2.0.1

## 2.0.1

### Patch Changes

- 59b885a: Updated dependency `@types/lodash` to `4.17.19`.
- 5681ed0: Updated dependency `@types/lodash` to `4.17.20`.

## 2.0.0

### Major Changes

- 02bf923: plugin for viewing and applying Red Hat Insight recommendations
- 67c18a8: sync with original repo

### Patch Changes

- 54ca4c1: Updated dependency `@types/express` to `4.17.23`.
  Updated dependency `@types/lodash` to `4.17.18`.
- Updated dependencies [02bf923]
- Updated dependencies [67c18a8]
  - @red-hat-developer-hub/plugin-cost-management-common@2.0.0

## 1.1.0

### Minor Changes

- 613061d: bump backstage to 1.34.2 and remove @spotify/prettier-config

## 1.0.6

### Patch Changes

- a42b983: Removed usages and references of `@backstage/backend-common`

## 1.0.5

### Patch Changes

- a3c0dc2: Removed `export-dynamic` script and Janus IDP cli from the build process and npm release.

## 1.0.4

### Patch Changes

- 3a1aab2: Backstage version bump to v1.32.2

## 1.0.3

### Patch Changes

- df1288f: Backstage version bump to v1.31.2

## 1.0.2

### Patch Changes

- b209d3b: Backstage version bump to v1.30.2

## 1.0.1

### Patch Changes

- ae2ee8a: Updated dependency `@types/supertest` to `^6.0.0`.
  Updated dependency `supertest` to `^7.0.0`.

## 1.0.0

### Major Changes

- 02dd072: Adds the cost-management plugin

  This is the first iteration for this plugin. Your feedback is more than welcome!
