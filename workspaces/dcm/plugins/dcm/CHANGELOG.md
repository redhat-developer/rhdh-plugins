# @red-hat-developer-hub/backstage-plugin-dcm

## 2.1.0

### Minor Changes

- aa44c81: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.
- bcc1e28: Backstage version bump to v1.54.6

### Patch Changes

- 66c1975: Align Catalog Item Instance types with the catalog OpenAPI: move
  `resource_ids` to the top level (alongside `run_id`) and remove it from
  `spec`. Instances table reads `resource_ids` again so the column is no
  longer blank.
- 787186a: Show a 404 error page for unknown paths under /dcm instead of falling back
  to the first tab.
- d02b7d7: Default `dcm.auth.enabled` to false when unset.

  Dynamic plugin configs now use `${DCM_AUTH_ENABLED:-false}`, and frontend/
  backend fallbacks treat a missing setting as auth disabled. Set
  `DCM_AUTH_ENABLED=true` (or `dcm.auth.enabled: true`) when the control plane
  requires OIDC.

- 6439015: Expose `dcm.auth.enabled` to the frontend config schema.

  The frontend previously received `dcm.auth.enabled` as undefined when it was
  set to false, so auth-disabled deployments incorrectly required an OIDC auth
  API factory. Both plugin schemas now declare the setting with frontend
  visibility so the bundled UI can honor auth-disabled mode.

- 24e0621: Refreshes `workspaces/dcm/yarn.lock` so dependencies resolve to the newest versions their declared ranges allow, clearing 204 GitHub-advisory findings (9 critical, 106 high, 65 medium, 24 low). No `package.json` ranges change and Backstage-ecosystem packages stay put.
- d02b7d7: Fix dynamic frontend packaging so RHDH Scalprum can discover and mount `/dcm`.

  Add explicit `scalprum` metadata to the frontend package, and pin the OCI
  export CLI to 1.11.4 so the image includes `dist-scalprum` (CLI 2.x only
  emits Module Federation assets under `dist/`, which leaves `/dcm` as an
  unknown SPA route).

- 8a20f54: Disable Backstage permissions by default in the standalone DCM UI image.

  Standalone/compose deployments now set `permission.enabled` to false via
  `PERMISSION_ENABLED` (default false) in `app-config.production.yaml`, so
  catalog entity-type loading no longer depends on `/api/permission/authorize`
  when the RBAC backend has not finished initializing. Set
  `PERMISSION_ENABLED=true` when configuring real OIDC and RBAC.

- 5ec37f9: Preserve host-provided DCM client API overrides when the dynamic-plugin OIDC
  fallback is active.
- fbab9df: Support DCM authentication-disabled deployments without a host OIDC provider.

  The DCM frontend now avoids OIDC API resolution and token forwarding when
  `dcm.auth.enabled` is false, while preserving host-provided client overrides
  and OIDC token forwarding for authentication-enabled deployments. The backend proxy continues to require
  normal RHDH authentication and omits the DCM upstream Authorization header
  when DCM authentication is disabled.

- 1a8807f: Align Resources types with the latest service-type-instances OpenAPI spec:
  replace `provider_name` with `agent_name`, replace `deleted`/`delete_time`
  with `deletion_status`, and update list query params (`service_type`,
  `agent_name` replace `provider`).
- a9b743d: Split image generation into dedicated OCI and Docker scripts with an interactive entrypoint.

  `generate-image.sh` now prompts for image type and version (or accepts `oci|docker <version>`). OCI builds always push `:VERSION` and tag `:latest` via skopeo; Docker builds always push `:VERSION` and `:main`.

- Updated dependencies [66c1975]
- Updated dependencies [8a20f54]
- Updated dependencies [aa44c81]
- Updated dependencies [fbab9df]
- Updated dependencies [1a8807f]
- Updated dependencies [a9b743d]
- Updated dependencies [bcc1e28]
  - @red-hat-developer-hub/backstage-plugin-dcm-common@2.1.0

## 2.0.0

### Major Changes

- 4c64d69: Add multi-resource support for Catalog Items and Catalog Item Instances.

  **API type changes (`dcm-common`)**

  - `CatalogItemSpec` now holds a `resources?: CatalogResource[]` array instead of a single `service_type` + `fields`.
  - New `CatalogResource` interface: `{ name, service_type, requires_resources?, fields? }`.
  - `UserValue` gains a required `resource` field that identifies which resource the value targets.
  - `CatalogItemInstanceSpec` gains `resource_ids?: string[]` (replaces the top-level `resource_id`).

  **UI changes (`dcm`)**

  - Catalog Item create/edit now uses a vertical-tabbed wizard dialog (`CatalogItemWizardDialog`) with tabs: Overview, API, Resources, and one tab per resource for field configurations.
  - Catalog Item Instance create now uses a vertical-tabbed wizard dialog (`InstanceWizardDialog`) with an Overview tab and one tab per resource that has editable fields.
  - Shared components extracted: `VerticalTabDialog`, `SchemaButton`, `ResourceFieldsPanel`, `UserValueFields`.
  - Shared utility `validateJsonObject` de-duplicates JSON-object validation across `SchemaButton` and `catalogItemFormTypes`.
  - Table columns updated: "Service type" replaced by "Resources" (chips per service_type); field count sums across all resources.

- 5fba63c: Replace Providers tab with Agents tab.

  **BREAKING CHANGES**

  The following `@public` exports have been removed:

  - `@red-hat-developer-hub/backstage-plugin-dcm-common`: `ProvidersApi`, `ProvidersClient`, `Provider`, `ProviderList`, `ProviderMetadata`, `ProviderStatus`, `ResourceCapacity`
  - `@red-hat-developer-hub/backstage-plugin-dcm`: `providersApiRef`

  These symbols were removed because the Providers API has been deprecated by the
  DCM API team and is no longer available.

  **Note:** DCM 1.x has no production consumers at this time.

  ***

  A new Agents tab has been added as the default landing tab, backed by the
  Agent API (v1alpha1). Agents register with the control plane and send periodic
  heartbeats. The UI supports listing agents with health-status filtering and
  registering new agents.

  **Follow-up**: FLPATH-4773 — rename the Resources tab "Provider" column to
  "Environment" once the Resources API replaces `provider_name` with an agent
  reference, and mark resources as degraded when the associated agent is
  unavailable.

### Minor Changes

- 50be9f2: Add internationalization (i18n) support using the Backstage translation API.
  All hardcoded English strings are replaced with translation keys.
  Includes locale files for de, es, fr, it, ja.
- e3985a8: DCM UI and catalog client updates for the example app and published plugins.

  **Example app (`packages/app`) — RBAC navigation**

  - Removed the **RBAC** sidebar entry under Administration and the `/rbac` route.
  - Dropped the `@backstage-community/plugin-rbac` frontend dependency. The RBAC backend plugin may remain for permissions; only the menu and page were removed.

  **`@red-hat-developer-hub/backstage-plugin-dcm` — Resources tab**

  - Removed the **Resources** tab from the Data Center page and all **Placement / `resources`** proxy usage from the plugin.
  - Removed `placementApiRef`, `resources` route ref, and the `PlacementClient` integration from the plugin surface.

  **`@red-hat-developer-hub/backstage-plugin-dcm-common` — placement API removed; catalog rehydrate**

  - Removed the Placement API client, types, and tests tied to the internal `resources` API.
  - Added **`rehydrateCatalogItemInstance`** on `CatalogApi` / `CatalogClient`: `POST .../catalog-item-instances/{id}:rehydrate`.

  **Catalog item instances UI**

  - Added a **Rehydrate** action (outlined button with refresh icon) on each instance row, success and error snackbars, and a unit test for the new client method.

- 019e9e2: Remove legacy Environments and Service Specs screens.

  **Removed routes**

  - `/dcm/environments` — `EnvironmentsTabContent` list page (was already orphaned from active navigation)
  - `/dcm/service-specs` — `ServiceSpecsTabContent` list page (was already orphaned from active navigation)
  - `/dcm/environments/:id/*` — `EnvironmentDetailsPage` with Overview, Entities, and Request History sub-tabs
  - `/dcm/service-specs/:id/*` — `ServiceSpecDetailsPage` with Overview, Entities, and Request History sub-tabs

  **Removed route refs**

  - `serviceSpecsRouteRef`
  - `environmentDetailsRouteRef`
  - `serviceSpecDetailsRouteRef`
  - `DCM_DETAILS_TABS`

  **Removed shared components (legacy-only)**

  - `DcmEntitiesTable`, `DcmRequestHistoryTable`, `DcmDetailsBreadcrumb`, `dataCenterNavigation`, `serviceSpecYaml`

  **Removed mock data layer**

  - `data/environments.ts`, `data/service-specs.ts`, `data/dcm-mock-rows.ts`

- 2022ea0: Add server-side cursor pagination to all tabs and harden pagination handling across APIs.

  **All six tabs now use server-side cursor pagination**

  Previously only Service Types, Catalog Items, and Catalog Item Instances fetched data page-by-page from the backend. Providers, Policies, and Resources loaded everything in a single call and silently lost records beyond the first page.

  - **Providers** and **Policies** — converted to `usePaginatedCrudTab` (same pattern as Catalog Items). Next / Previous buttons appear below the table; search filters the current page client-side without an extra round-trip.
  - **Resources** — converted to `usePaginatedFetch` (same as Service Types). Retains the same read-only layout.

  **`dcm-common`: new pagination utilities and updated API interfaces**

  - `buildPaginationQuery` extracted from `CatalogClient` into `dcm-common/src/utils/buildPaginationQuery.ts` and exported publicly so all clients can share the same URL-builder.
  - `ProvidersApi` / `ProvidersClient` — `listProviders` now accepts an optional `PaginationParams` argument.
  - `PolicyManagerApi` / `PolicyManagerClient` — `listPolicies` now accepts an optional `PaginationParams` argument.
  - `ServiceTypeList`, `CatalogItemList`, `CatalogItemInstanceList` — `next_page_token` is now optional (`?`) to match the real backend behaviour where the field is absent (not just empty) when there is only one page of results.

  **Dropdown options loaded once on mount**

  Service-type dropdown loads (used in the Providers and Catalog Items create/edit forms) are now fetched once on component mount via a dedicated `useEffect`, not on every page navigation. The request uses `max_page_size: 100` to avoid silently truncating valid options.

  **Test coverage**

  Added `ProvidersTabContent.test.tsx` and `ResourcesTabContent.test.tsx` with full cursor navigation test suites (initial load, error/retry, Next/Previous button states and token passing). Updated `PoliciesTabContent.test.tsx` with equivalent cursor navigation tests and refreshed mock return types.

- 4a316f7: Refactor DCM frontend plugin for reusability, maintainability, and test coverage.

  **New shared utilities & hooks**

  - `createYupValidator` – factory that wraps a Yup schema and returns stable `validate` / `isValid` helpers, eliminating per-tab validation boilerplate.
  - `useCrudTab` – custom React hook that centralises data loading, client-side search/pagination, and create/edit/delete dialog state for every CRUD tab. Tabs now consist only of feature-specific rendering logic.

  **New shared components**

  - `DcmCrudTabLayout` – generic layout that handles loading spinners, load-error alerts with a Retry button, empty states, and a searchable paginated table inside an `InfoCard`.
  - `DcmFormDialogActions` – reusable Save / Cancel button row with loading spinner and disabled states, used by all form dialogs.
  - `DcmErrorSnackbar` – transient error snackbar for surfacing delete-operation failures.
  - `DcmDeleteDialog` – standalone confirmation dialog component extracted from inline usage.

  **Per-feature file decomposition**

  Each CRUD tab now has dedicated files for form types, Yup schema, field components, and column definitions:

  - `providers/` → `providerFormTypes.ts`, `components/ProviderFormFields.tsx`, `components/ProviderStatus.tsx`, `components/CopyButton.tsx`
  - `policies/` → `policyFormTypes.ts`, `components/PolicyFormFields.tsx`
  - `catalog-items/` → `catalogItemFormTypes.ts`, `components/CatalogItemFormFields.tsx`
  - `catalog-item-instances/` → `instanceFormTypes.ts`, `components/InstanceFormFields.tsx`
  - `resources/` → `resourceFormTypes.ts`, `components/ResourceFormFields.tsx`

  **Error handling improvements**

  Load errors and delete errors are now surfaced in the UI via `DcmCrudTabLayout` (inline alert with Retry) and `DcmErrorSnackbar` respectively, replacing silent `.catch(() => {})` handlers.

  **Dead code removal**

  Removed the unused `ExampleComponent` directory and its tests.

  **Test coverage**

  Added unit tests for `extractApiError`, `createYupValidator`, `useCrudTab`, `DcmFormDialogActions`, `DcmDeleteDialog`, and form-type validators for providers, policies, and resources.

### Patch Changes

- 5394da1: UI code-quality improvements: replace all inline styles with makeStyles classes, use theme palette tokens (status.ok, error, text) instead of hardcoded colours, merge duplicate style files into a single useDcmStyles hook, add destructive-action styling to delete dialogs, and move RhdhLogoFull/RhdhLogoIcon into the plugin so they can be wired in RHDH without relying on the dev-only app shell.
- 483a960: Show a success snackbar after every CRUD operation in the Providers, Policies, and Catalog Items tabs.

  - Extended `useCrudTab` with optional `createSuccessMessage`, `editSuccessMessage`, and `deleteSuccessMessage` options and a `successMessage` / `clearSuccessMessage` pair in the returned result.
  - Wired `DcmSuccessSnackbar` into `ProvidersTabContent`, `PoliciesTabContent`, and `CatalogItemsTabContent` with contextual messages (e.g. "Provider registered successfully.", "Policy deleted successfully.").
  - Fixed a bug where deleting the last item on a non-zero page left the table showing "No records to display" instead of navigating back to the last valid page.

- 0239de6: Disable the Provider Name field when editing an existing provider.

  The Name field in the Edit Provider dialog is now read-only. Provider names are
  immutable identifiers and should not be changed after creation.

- 4da4d17: Enhance the Delete Dialog UX: keep the dialog open on API errors and display them inline, disable the Delete button and show a loading spinner during submission to prevent double-clicks, use an error-red background for the Delete button, and suppress the external action alert for delete errors in favour of the in-dialog error banner.
- 30fb181: Fix form UX issues in the Catalog Items and Catalog Item Instances screens.

  - Catalog Items: service_type is now required; the field shows a validation error and blocks submission when no service type is selected.
  - Catalog Item Instances: the Create button is now disabled when the form is invalid, consistent with other tabs.
  - Catalog Item Instances: clicking the Rehydrate icon now shows a confirmation dialog warning that rehydrating may assign a new resource ID.
  - Catalog Item Instances: fields with a boolean schema type now render as a Switch instead of a plain text input.

- 8f788d6: Replace hardcoded colors and shadows with theme-aware values for dark mode support.

  - ProviderStatus: chip border now uses `theme.palette.divider` instead of `rgba(0,0,0,0.2)`
  - CopyButton: "copied" checkmark color now uses `theme.palette.success.main` instead of `#28a745`
  - dcmStyles: overview card box-shadow is suppressed in dark mode via `theme.palette.type` check

- 201cdbe: Fix pagination not resetting to page 1 when a search/filter is applied.

  When a user navigates to a later page and then types in the search field, the
  table would appear empty because the page index was left pointing past the end
  of the now-smaller filtered result set.

  All table components now reset to page 0 whenever the search or filter value
  changes, consistent with the existing behaviour in `DcmEntitiesCard`.

  Affected tabs: Providers, Policies, Catalog Items, Catalog Item Instances,
  Resources, Service Types, Service Specs, Environments, and Request History.

- 11dc527: Fix policy form validation for Description and Priority fields, normalize enabled
  checks, and reject whitespace-only required fields.

  - Add a 255-character max-length Yup rule to the Description field, with inline error
    feedback matching the Display Name pattern (validation error on blur rather than
    hard-blocking input at the DOM level).
  - Add `.integer()` and `.required()` Yup rules to the Priority field so decimal values
    (e.g. 500.5) and an empty field are rejected with an explicit error message instead of
    silently coercing to an integer or defaulting to 500.
  - Add `step={1}` to the Priority number input and block `.`/`e`/`E` characters via
    `onKeyDown` and `onChange` guards to prevent decimal strings from bypassing the Yup
    integer check through JavaScript's `Number()` coercion.
  - Update the Priority label to "Priority \*" to indicate it is a required field.
  - Update the Priority helper text to surface the API uniqueness constraint
    (priority must be unique per policy type) so users are informed before hitting a 409.
  - Normalize the three inconsistent `enabled` checks in `PoliciesTabContent` to
    `p.enabled ?? true` so the Enabled column, Actions toggle, and edit form all agree
    when `enabled` is undefined.
  - Add `.trim()` to the `display_name` and `rego_code` Yup rules so whitespace-only
    values are rejected client-side instead of passing validation and being silently
    rejected by the API after submit.

- eab245a: Catalog Item: validate duplicate paths, block adding empty field rows, live-validate JSON in schema modal, surface invalid default_value / validation_schema inline. Policy: add structural Rego validation (package declaration + selected_provider reference) and monospace font to the code editor. Catalog Instance: enforce required/min/max constraints from validation_schema on user-value fields and enable submit-button gating.
- 5394da1: Refresh DCM plugin API reports and align UI internals around shared route/tab constants and reusable detail components.
- ba41609: Add Docker/Podman deployment support for the DCM plugin.

  - Added `Dockerfile` (multi-stage build) to produce a standalone Backstage image
  - Added `app-config.production.yaml` for container runtime configuration
  - Added `scripts/generate-image.sh` (renamed from `dynamic-plugins.sh`) with commands to build and push both the OCI dynamic-plugin artifact and the full Backstage application image
  - Added `.dockerignore` to exclude sensitive and dev-only files from the build context
  - Configured guest auth (`dangerouslyAllowOutsideDevelopment`) for container environments
  - Skip SSO token exchange in the backend proxy when `clientId`/`clientSecret` are not set

- 23ab1ea: Add a manual refresh button to the Providers table to update health status without a full page reload.

  A sync icon button now appears next to the search field in the Providers card header. Clicking it re-fetches the provider list (including `health_status`) while keeping the table visible. A spinner is shown on the button during the request. The initial page load behaviour is unchanged.

- f5f0d02: Updated translations for RHDH 2.1 (s3297).
- Updated dependencies [ba41609]
- Updated dependencies [e3985a8]
- Updated dependencies [c287a53]
- Updated dependencies [4c64d69]
- Updated dependencies [5fba63c]
- Updated dependencies [2022ea0]
- Updated dependencies [4a316f7]
  - @red-hat-developer-hub/backstage-plugin-dcm-common@2.0.0
