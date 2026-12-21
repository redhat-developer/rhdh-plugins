# Security remediation plugin workspace

A Backstage/Red Hat Developer Hub workspace that adds a **Security remediation** tab to
every `Component`. The tab turns an SBOM into a remediation plan: which
packages are affected, which Lightwell-remediated builds fix them, and what to
change in the build file.

The required data source is **Trustify / Trusted Profile Analyzer (TPA)**:
SBOMs, advisories, packages, recommendations and uploads come from it. The
Lightwell Network API is an optional **remediation provider**: it adds the
remediated build and repository for each affected package. A provider never
blocks findings; if it is unavailable the tab still renders the TPA data and
says so. Coverage is ecosystem-agnostic, so an SBOM can belong to a Maven, PyPI,
npm or any other component.

## Packages

| Package                                                                | Role                                                                                   |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `@red-hat-developer-hub/backstage-plugin-security-remediation`         | New Frontend System entity tab, rendered with `@backstage/ui`                          |
| `@red-hat-developer-hub/backstage-plugin-security-remediation-backend` | Aggregates the TPA source and remediation providers behind `/api/security-remediation` |
| `@red-hat-developer-hub/backstage-plugin-security-remediation-common`  | Shared types, severity helpers and the browser client                                  |

## Run it locally

Prerequisites: Node 22 or 24 and Yarn 4. A TPA instance with the Lightwell
advisory feed ingested is optional when you use the mock mode below.

```bash
# 1. Point the backend at TPA (defaults to http://localhost:8080)
export SECURITY_REMEDIATION_TPA_URL='https://tpa.example.com'

# 2. Optional: enable Lightwell Network API enrichment
export SECURITY_REMEDIATION_TOKEN='<short-lived bearer token>'

# 3. Optional: enable the "Fix in Dev Spaces" action
export SECURITY_REMEDIATION_DEVSPACES_URL='https://devspaces.apps.example.com'

# 4. Start Developer Hub
yarn install
yarn start
```

The app is served at http://localhost:3000 and the backend at
http://localhost:7007. Open **Catalog → hello-world-app → Security remediation**.

To develop without Trustify/TPA, start with synthetic fixtures:

```bash
SECURITY_REMEDIATION_MOCK_TPA=true yarn start
```

Mock mode provides a label-confirmed `hello-world-app` SBOM with critical,
high and low findings, a purl-confirmed `Python-app`, a name-only
`example-website` match that needs confirmation, and an unclaimed high-risk
SBOM. The mock is ignored
when `NODE_ENV=production`. The standalone backend dev entry
(`cd plugins/security-remediation-backend && yarn start`) uses fixtures by
default; set `SECURITY_REMEDIATION_MOCK_TPA=false` and a TPA URL to use a real
source.

### Frontend plugin dev app

The plugin's own dev entry includes the Catalog and Home features, so the
coverage page, entity tab and both home widgets are reachable without the full
Developer Hub app:

```bash
# Terminal 1: coverage + API only, mock TPA, port 7007
cd plugins/security-remediation-backend && yarn start

# Terminal 2: plugin-only frontend, port 3000
cd plugins/security-remediation && yarn start
```

The dev app also provides an in-memory catalog with the same demo components,
so the catalog page, entity tab and security remediation pages all work against
the plugin backend alone. To exercise a real catalog, run the main backend with
the mock SBOM source and point the frontend at it:

```bash
SECURITY_REMEDIATION_MOCK_TPA=true yarn --cwd packages/backend start
```

Keep the frontend dev server on port 3000: the backend CORS allowlist expects
it, so overriding the port blocks API calls.

A static `SECURITY_REMEDIATION_TOKEN` is read once at backend start; restart the
backend after rotating it. Client-credentials tokens refresh automatically.

## Credentials and user authentication

The backend talks to TPA and to every integration with **service credentials**
by default. Each source or integration accepts either a static token or an
OAuth2 client-credentials grant; the backend caches the token and refreshes it
before expiry, so an expired upstream token never surfaces to the user.

```yaml
security-remediation:
  tpa:
    baseUrl: ${SECURITY_REMEDIATION_TPA_URL}
    auth:
      token: ${SECURITY_REMEDIATION_TPA_TOKEN}
      # or, fetched and refreshed by the backend:
      # clientCredentials:
      #   tokenUrl: ${OIDC_TOKEN_URL}
      #   clientId: ${OIDC_CLIENT_ID}
      #   clientSecret: ${OIDC_CLIENT_SECRET}  # inject from env/secret store
      #   scopes: [openid]
  integrations:
    lightwell:
      auth:
        clientCredentials:
          tokenUrl: ${OIDC_TOKEN_URL}
          clientId: ${LIGHTWELL_CLIENT_ID}
          clientSecret: ${LIGHTWELL_CLIENT_SECRET}
          scopes: [openid]
```

Security remediation never forwards a user's token to TPA. TPA and integration
calls always use the service credentials above; the backend caches and refreshes
client-credentials tokens and never exposes them to the browser. Backstage still
authenticates the user for API access and catalog visibility, but that session is
not used for upstream TPA authorization.

## Demo path

The demo restricts SBOM access to the security team, so sign in as a member of
`group:default/security-team` first; see
[Restricting SBOM access in this demo](#restricting-sbom-access-in-this-demo). A
guest has no Security remediation tab and no coverage page at all.

1. Open `Catalog → hello-world-app → Security remediation`.
2. Select **Upload SBOM** and choose `examples/demo/sbom.cdx.json`.
   The demo component's package URL annotation matches the SBOM root, so the
   Coverage page reports it as confirmed after refreshing the report.
3. Expect 7 packages: logback-classic, logback-core and snakeyaml show
   **Fix available** (`1.2.11.rhlw-00001` and `1.33.0.rhlw-00001`),
   commons-lang3 and jackson-databind show **No remediated build**, guava and
   the application itself are **Clean**.
4. For an affected package, select **Copy Maven snippet** to copy the exact
   dependency block, then select **Fix in Dev Spaces** to open the component
   repository in a preconfigured Java workspace.
5. In the workspace, apply the target, run `mvn -f my-app/pom.xml test` and
   commit the change.
6. Rebuild and upload the new SBOM. The finding disappears because the tab
   resolves the newest ingest.
7. Select **Open in source** to inspect the same SBOM in Trustify.

### Alternative: removing a vulnerability with Renovate

Renovate remains available as an automation path when Dev Spaces is not used:

1. Copy the generated `renovate.json` into the application repository root.
2. Run Renovate (`npx renovate@42.99.0 --platform=local`, or a hosted bot).
3. Review the branch: only the packages TPA recommends move, and only to their
   `.rhlw-NNNNN` build.
4. Rebuild, then re-upload the new SBOM. The vulnerabilities disappear from
   this tab.

SBOMs are a time series: every build produces a new document, and ingesting the
same document again produces a new TPA id. The plugin therefore resolves a
component to its **newest** ingest at read time instead of pinning one id. The
strongest available key wins:

1. A TPA SBOM label `component=component:default/<name>`, written at ingest.
2. `security-remediation.io/component-purl` matched against the SBOM root package.
3. `security-remediation.io/sbom-document-id`: an explicit pin to one SBOM
   document. It resolves the newest ingest of that document and is used only
   when no label or purl matches, before name-only guesses.
4. The SBOM root package name.
5. The SBOM document name.

Label and purl matches are high confidence; name-only matches are reported as
"resolved, unconfirmed". When several different root packages compete, the
coverage row is "ambiguous" and pinning one SBOM is the correct escape hatch.
Uploading or selecting an SBOM in the entity tab chooses it for that browser
session; it does not create a lasting catalog binding.

The entity tab always opens on the newest ingest for the resolved binding. A
manual pick in the SBOM picker lasts for the current session only, so a reload
never keeps you on a stale build.

To pin a scan explicitly:

```yaml
metadata:
  annotations:
    security-remediation.io/sbom-document-id: urn:uuid:... # optional pin; label/purl win first
    security-remediation.io/ecosystem: maven # any purl type (maven, pypi, npm, ...); otherwise inferred from tags or the purl
    security-remediation.io/component-purl: pkg:maven/com.example/app@1.0.0 # optional
```

The **Security remediation coverage** page reports how much of the catalog has
SBOM evidence: the headline shows matched components (any binding) versus
confirmed ones (annotation, component label or purl), and the bar splits
confirmed, needs-confirmation and not-covered. A clickable legend under the bar
filters the table to confirmed, needs-confirmation or not-covered components.
Not covered counts every component without a resolved SBOM: missing, broken
binding, and components with no ecosystem, so the bar and the counts always
agree. Coverage breakdown keeps the state splits, including the unclassified
metadata lens, and a separate coverage-by-ecosystem table lists each ecosystem
with its covered count, coverage bar and risk. The table is sorted by component
count and paginated 10 rows at a time, so a catalog with many ecosystems does
not push the components table off the page. An evidence card shows the SBOM
inventory size, labeled and unclaimed SBOMs with their advisory severity, and
source freshness (the newest SBOM ingest, the newest advisory ingest and the
total advisory count), beside a coverage breakdown card. Each row and each
unclaimed SBOM shows the advisory severity counts of its SBOM, and unclaimed
SBOMs are ranked by risk, so the highest-risk evidence that no component claims
is visible first. Coverage is never shown as 0% when it cannot be computed:
a backend or configuration failure, an unreachable source, and an empty
inventory each get an explicit state with Retry. The source states also offer
a copyable `security-remediation.tpa` configuration snippet and a link to this
configuration guide instead of a misleading zero. Ecosystem counts are component counts: each component is
counted once with its newest resolved SBOM, so two components that share an SBOM
count its advisories twice. When no SBOM
carries a component label, the strip says so: name-only matches stay
unconfirmed until they are pinned or labelled at ingest. For components with an
unknown ecosystem, **Review unclassified** filters the table and **Add metadata**
provides a copyable ecosystem or package URL annotation. Add it to the
component's catalog source, then refresh Coverage. The page opens the source
edit link when Backstage provides one; it does not modify catalog metadata
itself.

The **Scaffolder → Security Remediation Java Service** template creates the same service
with `pom.xml`, `renovate.json`, a VS Code extension recommendation for Red Hat
Dependency Analytics, and a pre-generated `sbom.cdx.json`. The template publishes
to GitHub, so export `GITHUB_TOKEN` before using it.

## Configuration

```yaml
security-remediation:
  tpa: # required: SBOM inventory, advisories, packages, uploads
    baseUrl: ${SECURITY_REMEDIATION_TPA_URL:-http://localhost:8080}
    uiBaseUrl: ${SECURITY_REMEDIATION_TPA_UI_URL:-http://localhost:8080}
    token: ${SECURITY_REMEDIATION_TPA_TOKEN:-} # optional
    timeoutMs: 10000
  integrations: # optional remediation providers
    lightwell:
      baseUrl: https://console.redhat.com/api/lightwell/v0.1
      token: ${SECURITY_REMEDIATION_TOKEN:-} # optional, short-lived
      renovate: # optional, these are the defaults
        preset: github>lightwell-experience/renovate-config:java-manager#1.0.0
        registryUrl: https://packages.redhat.com/lightwell/java/remediated
  devspaces: # optional; enables "Fix in Dev Spaces"
    baseUrl: ${SECURITY_REMEDIATION_DEVSPACES_URL:-}
    editor: che-incubator/che-code/latest
```

`security-remediation.tpa.baseUrl` must be reachable **from the backend**, not
the browser.

### Integrations

TPA is the required SBOM source: inventory, advisories, packages, uploads and
coverage all come from it. Everything under `security-remediation.integrations`
is an optional **remediation provider** that enriches those findings with fixes
(Lightwell publishes remediated builds today). A provider never blocks findings:
if it is unavailable, the summary keeps the TPA data and records
`remediation.error`.

`lightwell` is the only integration key this release supports; any other key is
rejected at startup with the list of supported integrations. There is no
`type` and no instance id — the key names the provider, and one Lightwell
instance is configured per deployment. Everything except the credential block
has a default, so the snippet above is the whole configuration.

A second provider type (for example `snyk`) becomes a sibling key under
`integrations` when it is added; the configuration shape does not change.

A new integration implements `RemediationProvider`
(`plugins/security-remediation-backend/src/providers/types.ts`), lives in its
own directory under `providers/`, and is added to the factory switch in
`providers/registry.ts`. Future data sources (ACS images, GitHub repositories)
implement the `SbomSource` contract or a generalized version of it; nothing in
the router, coverage builder or shared types mentions a specific vendor.

## Backend API

| Endpoint                                                   | Purpose                         |
| ---------------------------------------------------------- | ------------------------------- |
| `GET /api/security-remediation/health`                     | Liveness probe, unauthenticated |
| `GET /api/security-remediation/sboms?q=&limit=`            | SBOM list for the picker        |
| `GET /api/security-remediation/summary?entityRef=&sbomId=` | Aggregated entity payload       |
| `GET /api/security-remediation/binding?entityRef=`         | Newest SBOM bound to the entity |
| `GET /api/security-remediation/coverage`                   | Catalog-to-SBOM coverage report |
| `POST /api/security-remediation/sbom?format=cyclonedx`     | Forward an SBOM document to TPA |

A summary and an entity binding are cached for 60 seconds, the SBOM list for 30
seconds and the coverage report for 5 minutes. Pass `?refresh=1` to recompute
coverage or a binding.

## Verdict vocabulary

| Verdict                | Meaning                                        |
| ---------------------- | ---------------------------------------------- |
| `clean`                | No advisory in the feed affects this package   |
| `remediated-available` | Affected, and TPA recommends a Lightwell build |
| `no-remediated-build`  | Affected, but no Lightwell build exists yet    |
| `affected`             | Affected with no recommendation data           |
| `unknown`              | The SBOM entry has no purl                     |

An empty recommendation is **never** reported as clean.

## Development

```bash
yarn lint          # eslint + prettier
yarn tsc           # typecheck
yarn test          # jest
```

## Permissions

Reads and uploads are authorized through the Backstage permission framework:

| Permission                         | Guards                                        |
| ---------------------------------- | --------------------------------------------- |
| `security-remediation.sbom.read`   | `/sboms`, `/summary`, `/binding`, `/coverage` |
| `security-remediation.sbom.upload` | `POST /sbom`                                  |

Checks run before any cache lookup, and `/summary` also resolves the component
with the caller's credentials, so a cached payload is never served to a user
who cannot see that component.

Both permissions are defined in
`@red-hat-developer-hub/backstage-plugin-security-remediation-common` and
re-exported from
`@red-hat-developer-hub/backstage-plugin-security-remediation-backend`, so a
frontend `usePermission` check and a backend `PermissionPolicy` match on the same
definitions.

### Home page widgets

The demo home page is the RHDH homepage plugin
(`@red-hat-developer-hub/backstage-plugin-homepage` + `-backend`), mounted at
`/`. The upstream community home page is not mounted (`page:home: false`) and
`homepageHomeModule` is not installed, so the homepage plugin owns the only home
route. Widgets come from
`homepage.defaultWidgets`, and the homepage backend filters them per user before
the frontend renders anything:

```yaml
homepage:
  defaultWidgets:
    - id: security-remediation-component-health
      ref: component-health-rhdh
      if:
        groups: [group:default/security-team]
```

`ref` is the widget extension name, the last segment of
`home-page-widget:<plugin>/<extension>` — here `component-health-rhdh` or
`advisories-rhdh`. It is not the widget `name`
(`security-remediation-component-health`): a default widget whose `ref` matches
no registered extension is skipped without an error.

The layout is customizable (`customizable: true`), so `homepage.defaultWidgets`
is the initial layout. A user who never edits the grid sees exactly those
widgets; a saved layout, including an empty one, takes precedence over them. Set
`customizable: false` for a strictly read-only home page where the config always
wins.

`if` accepts `users`, `groups` and `permissions` (OR logic) plus an `unless`
denylist — plain config, no code. Both security remediation widgets use the
group rule, so a guest never receives them and a catalog member of
`security-team` does.

`defaultWidgets` only shapes the default layout. Each widget extension also
declares `if: { permissions: { $contains: 'security-remediation.sbom.read#read' } }`,
so a user without the permission does not get the widget registered at all — it
never appears in the "Add widget" picker either. Default widgets from the homepage plugin (onboarding,
entities, templates, quick access, recently and most visited) are listed next to
them.

## Restricting SBOM access in this demo

The demo app runs the RBAC backend plugin
(`@backstage-community/plugin-rbac-backend`) and loads roles, users and groups
from a Casbin CSV file. `permission.enabled` is the switch:

```yaml
permission:
  enabled: true # false -> RBAC installs an allow-all policy
  rbac:
    policies-csv-file: ./rbac-policies.csv # relative to packages/backend
    policyFileReload: true
    admin:
      users:
        - name: group:default/security-team
    defaultPermissions: # RBAC denies by default; keep the catalog browsable
      defaultRole: role:default/authenticated
      basicPermissions:
        - permission: catalog.entity.read
          action: read
        - permission: catalog-entity
          action: read
        # Homepage reads its default widget list with this permission.
        - permission: homepage.default-widgets.read
          action: read
```

`packages/backend/rbac-policies.csv` grants both SBOM permissions to one role and
assigns it to the security team and to one user:

```
p, role:default/security-team, security-remediation.sbom.read, read, allow
p, role:default/security-team, security-remediation.sbom.upload, create, allow
g, group:default/security-team, role:default/security-team
g, user:default/karthikjeeyar, role:default/security-team
```

Group membership comes from the catalog (`examples/org.yaml`):
`user:default/karthikjeeyar` belongs to `group:default/security-team`.

The sign-in page comes from the RHDH `app-auth` module and offers **Guest** and
**GitHub**:

```yaml
auth:
  environment: development # guest is only offered in development
signInPage: [guest, github] # omit to follow the auth.providers keys
```

Provider credentials are backend-only, so export both variables before starting:

```bash
export AUTH_GITHUB_CLIENT_ID=...
export AUTH_GITHUB_CLIENT_SECRET=...
yarn start
```

The GitHub OAuth App callback is
`http://localhost:7007/api/auth/github/handler/frame`.

Sign in as guest to see the denied state. The entity tab, the coverage page and
the home page widgets are gated extensions, so a user without
`security-remediation.sbom.read` gets none of them: the entity page shows no
Security remediation tab, `/security-remediation/coverage` is not routed, the
widgets are absent from the home page, and the API answers `403`. The "No access
to SBOM data" card is what the page and tab render when their component is
mounted without that gate, such as in tests; the new frontend app never
registers the extensions for a denied user.

To turn the restriction off for a demo, set `permission.enabled: false` and
restart — the RBAC module then installs an allow-all policy.

> The backend also depends on `mongodb` even though this demo uses SQLite:
> `typeorm-adapter`, used by RBAC, requires the module at import time.
