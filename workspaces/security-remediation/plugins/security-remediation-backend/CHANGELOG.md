# @red-hat-developer-hub/backstage-plugin-security-remediation-backend

## 0.2.0

### Minor Changes

- 2cb4fda: Backstage version bump to v1.57.4

  Pins `@backstage/cli-node` to `0.3.5` for local development on Node.js 22.
  `@backstage/cli-node@0.3.6`, shipped with Backstage 1.57, registers the node
  transform through `Module.registerHooks()`. On Node.js 22.18+ that path compiles
  workspace `.ts` sources with the built-in type stripper instead of the SWC hook,
  so `yarn start` fails with `SyntaxError: Unexpected token 'export'` when the
  backend dynamically imports a plugin entry point. The pin restores the async
  hook registration used before 1.57. Drop it once development moves to Node.js
  24, which is the runtime Backstage 1.57 supports.

### Patch Changes

- ba91e0b: Gate SBOM access behind the permission framework: the entity tab, coverage page
  and home widgets only register for users allowed
  `security-remediation.sbom.read`, and upload requires
  `security-remediation.sbom.upload`. The permission definitions live in the common
  package so frontend and backend share them.
- 2cb4fda: # Security remediation

  Initial release of Security remediation: a catalog-to-SBOM experience that
  turns vulnerability findings into an actionable fix in the developer portal.

  ## Highlights

  - **Component entity tab** — resolves the newest SBOM bound to a catalog
    component and shows findings, per-package verdicts, remediated builds, a Dev
    Spaces launch and a generated Renovate configuration.
  - **Coverage report** — catalog-wide, ecosystem-agnostic coverage with
    confirmed, needs-confirmation and not-covered states, a paginated ecosystem
    summary, a risk-ranked component table and unclaimed SBOMs.
  - **Explicit source states** — backend or configuration failures, unreachable
    sources and empty inventories are shown as clear states with retry and setup
    guidance instead of a misleading 0%.
  - **Deterministic binding** — resolves an SBOM by component label, component
    purl, an explicit `sbom-document-id` pin, then a name-only match, preferring
    the newest ingest at every tier.
  - **Home widgets** — component-health and recent-advisory widgets for the
    Backstage and RHDH home pages.
  - **Service credentials** — TPA and remediation providers authenticate from the
    backend with a static token or OAuth2 client credentials. User tokens are
    never forwarded upstream.
  - **Local development** — an env-gated mock TPA client and in-memory catalog let
    the plugin run without external services.

  ## Configuration

  Required:

  - `security-remediation.tpa.baseUrl`

  Optional:

  - `security-remediation.tpa.auth` — static token or client credentials for TPA
  - `security-remediation.integrations.<id>` — optional remediation providers,
    such as Lightwell, that enrich findings with fixes
  - `security-remediation.devspaces.baseUrl` — enables the Dev Spaces action
  - `security-remediation.tpa.uiBaseUrl` — deep links into the SBOM source

- Updated dependencies [ba91e0b]
- Updated dependencies [2cb4fda]
- Updated dependencies [2cb4fda]
  - @red-hat-developer-hub/backstage-plugin-security-remediation-common@0.2.0
