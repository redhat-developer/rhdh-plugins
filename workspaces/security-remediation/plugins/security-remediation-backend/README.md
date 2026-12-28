# Security remediation backend plugin

Aggregates SBOM data from Trustify/TPA into a single payload for the Security
remediation entity tab and optionally enriches packages through remediation
providers. TPA is the required source (`src/sbomsource/tpa/`); integrations
(`src/providers/`) only add fixes and never block findings. New integrations
implement `RemediationProvider` in `src/providers/types.ts` and are registered
in `src/providers/registry.ts`.

## Endpoints

| Endpoint                            | Auth | Purpose                                    |
| ----------------------------------- | ---- | ------------------------------------------ |
| `GET /health`                       | none | Liveness probe                             |
| `GET /sboms?q=&limit=`              | user | SBOM list for the picker                   |
| `GET /summary?entityRef=&sbomId=`   | user | Findings, packages, signals, remediation   |
| `GET /binding?entityRef=&refresh=`  | user | Newest SBOM, confidence and Dev Spaces URL |
| `GET /coverage?refresh=`            | user | Catalog-to-SBOM coverage report            |
| `POST /sbom?format=cyclonedx\|spdx` | user | Upload an SBOM document                    |

"user" means a Backstage user credential from the normal sign-in flow. That is
independent from the credentials the backend uses towards TPA and integrations
(see [Authentication](#authentication)).

## Permissions

Every request is authorized before the cache is read:

| Permission                         | Endpoints                                                     |
| ---------------------------------- | ------------------------------------------------------------- |
| `security-remediation.sbom.read`   | `GET /sboms`, `GET /summary`, `GET /binding`, `GET /coverage` |
| `security-remediation.sbom.upload` | `POST /sbom`                                                  |

They are defined in
`@red-hat-developer-hub/backstage-plugin-security-remediation-common` and
re-exported by this package, so a policy can compare against their `name`:

```ts
import {
  securityRemediationSbomReadPermission,
  securityRemediationSbomUploadPermission,
} from '@red-hat-developer-hub/backstage-plugin-security-remediation-backend';

// inside PermissionPolicy.handle(request, user)
if (request.permission.name === securityRemediationSbomReadPermission.name) {
  return { result: AuthorizeResult.ALLOW };
}
if (request.permission.name === securityRemediationSbomUploadPermission.name) {
  const groups = user?.info.ownershipEntityRefs ?? [];
  return {
    result: groups.includes('group:default/platform')
      ? AuthorizeResult.ALLOW
      : AuthorizeResult.DENY,
  };
}
```

`/summary` also loads the component with the caller's credentials and answers
`404` when the entity is not visible, including for cached summaries. The demo
app runs the RBAC backend with `packages/backend/rbac-policies.csv`, which grants
both permissions to `role:default/security-team`. With
`permission.enabled: false` the RBAC module installs an allow-all policy
instead, so every signed-in user can read SBOM data.

## Local development without TPA

The standalone dev backend (`yarn start` in this package) uses an in-memory
mock TPA client by default. From the workspace root, enable the same fixtures
for the main app backend:

```bash
SECURITY_REMEDIATION_MOCK_TPA=true yarn start
```

The fixtures provide a label-confirmed `hello-world-app` SBOM with critical,
high and low findings, a purl-confirmed `Python-app`, a name-only
`example-website` match and an unclaimed high-risk SBOM, so the coverage,
findings, remediation and orphan states are all visible. Mock mode
logs a warning, skips remediation providers, and is disabled when
`NODE_ENV=production`. Set `SECURITY_REMEDIATION_MOCK_TPA=false` and a real
`SECURITY_REMEDIATION_TPA_URL` to exercise Trustify/TPA.

## Configuration

```yaml
security-remediation:
  tpa: # required: the SBOM source
    baseUrl: http://localhost:8080
    uiBaseUrl: http://localhost:8080 # optional "Open in source" link
    timeoutMs: 10000
    auth: # optional; omit for an unauthenticated TPA. Use one of:
      token: ${SECURITY_REMEDIATION_TPA_TOKEN}
      # clientCredentials:
      #   tokenUrl: https://sso.example.com/realms/trustify/protocol/openid-connect/token
      #   clientId: rhdh-security-remediation
      #   clientSecret: ${SECURITY_REMEDIATION_TPA_CLIENT_SECRET}
      #   scopes: [read:document]
      #   tokenEndpointAuthMethod: client_secret_basic
  integrations: # optional remediation providers
    lightwell:
      baseUrl: https://console.redhat.com/api/lightwell/v0.1
      auth:
        # short-lived static token …
        token: ${SECURITY_REMEDIATION_TOKEN}
        # … or client credentials, cached and refreshed by the backend
        # clientCredentials:
        #   tokenUrl: https://sso.redhat.com/auth/realms/redhat-external/protocol/openid-connect/token
        #   clientId: ${LIGHTWELL_CLIENT_ID}
        #   clientSecret: ${LIGHTWELL_CLIENT_SECRET}
        #   scopes: [openid]
      renovate: # optional, these are the defaults
        preset: github>lightwell-experience/renovate-config:java-manager#1.0.0
        registryUrl: https://packages.redhat.com/lightwell/java/remediated
  devspaces: # optional
    baseUrl: https://devspaces.apps.example.com
    editor: che-incubator/che-code/latest
```

TPA is always the source; integrations only enrich its findings. `lightwell`
is the only supported integration key for this release — any other key fails
startup with the supported list — and it is enabled when it has credentials,
unless `enabled: false` is set explicitly. `baseUrl`, the renovate preset and
registry, and the token scopes all have defaults, so a deployment usually only
supplies `auth`.

Adding another provider type means a sibling key under `integrations` plus a
case in `providers/registry.ts`; the runtime configuration type stays the same.

## Authentication

There are two separate authentication layers:

1. **Users → RHDH**: handled by the platform's Backstage sign-in provider
   (guest, OIDC, OpenShift, …). The plugin only reads the resulting identity.
2. **Backend → TPA / integration**: configured per source or integration under
   its `auth` block. This is what this section is about.

### Credential modes

Each `auth` block accepts exactly one of:

| Mode               | Fields              | Behaviour                                                                                                                                                 |
| ------------------ | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Anonymous          | omit `auth`         | No `Authorization` header. Only for instances that allow anonymous reads (e.g. a local `trustd-pm` with `AUTH_DISABLED=true`).                            |
| Static token       | `token`             | Sent as `Bearer <token>` on every request. Use a service token or a short-lived user token. No refresh.                                                   |
| Client credentials | `clientCredentials` | The backend POSTs `grant_type=client_credentials` to `tokenUrl`, caches `access_token` until shortly before `expires_in`, and refreshes it automatically. |

If both `token` and `clientCredentials` are set, `token` wins.

`clientCredentials` fields:

| Field                     | Required | Default               | Notes                                                            |
| ------------------------- | -------- | --------------------- | ---------------------------------------------------------------- |
| `tokenUrl`                | yes      | —                     | The **token endpoint**, not the realm and not the discovery URL. |
| `clientId`                | yes      | —                     | Confidential client id.                                          |
| `clientSecret`            | yes      | —                     | Inject from the environment or a secret store.                   |
| `scopes`                  | no       | client defaults       | Requested scopes, space separated on the wire.                   |
| `tokenEndpointAuthMethod` | no       | `client_secret_basic` | `client_secret_basic` or `client_secret_post`.                   |
| `timeoutMs`               | no       | `10000`               | Token endpoint timeout.                                          |

### Deriving `tokenUrl` for Keycloak / RH SSO

The token endpoint is `<issuer>/protocol/openid-connect/token`. For example:

- issuer `https://sso.example.com/realms/trustify`
- discovery `https://sso.example.com/realms/trustify/.well-known/openid-configuration`
- **tokenUrl** `https://sso.example.com/realms/trustify/protocol/openid-connect/token`

The discovery document also states the authoritative value in its
`token_endpoint` field. Using the realm URL or the discovery URL as `tokenUrl`
results in a 404/400 from the token request.

### Token lifecycle

- Tokens are cached per source/integration and shared across concurrent
  requests; a refresh is collapsed into a single in-flight request.
- Refresh happens 60 seconds before the advertised expiry.
- A 401/403 from the target API invalidates the cached token and retries once
  with a fresh one.
- A failure to obtain a token never surfaces as a sign-in prompt; it is an
  operator problem. See the error mapping below.
- Secrets never reach the browser. Client-credentials tokens are only used by
  the backend.

### Clients per source

- **TPA / Trustify**: use a confidential client with `serviceAccountsEnabled:
true` and only the scopes the plugin needs — `read:document` for SBOMs,
  advisories and recommendations, plus `create:document` when SBOM upload is
  used. Do not reuse the operator's `cli` client in production: it has
  `fullScopeAllowed: true` and the `trustify-manager` realm role, which also
  allows update and delete.
- **Lightwell**: either a short-lived RH SSO token or a confidential RH SSO
  client with the client-credentials grant. The public `frontend` client used
  for interactive sign-in cannot use client credentials.

### Service credentials only

TPA and integrations are always called with backend service credentials. The
plugin does not forward a signed-in user's token upstream, so per-user upstream
authorization and audit are intentionally out of scope. Backstage still
authenticates users for API access and catalog visibility; that session is not
used for TPA calls.

### Secrets

- `token` and `clientSecret` are marked `@visibility secret` in `config.d.ts`.
- Prefer environment variables or a secret store over inline values:
  `${SECURITY_REMEDIATION_TPA_CLIENT_SECRET}`.
- Rotate a client secret by updating the Keycloak/SSO client, then updating the
  configured secret and restarting the backend.

### Error mapping

| Situation                                                                     | Response                                                  |
| ----------------------------------------------------------------------------- | --------------------------------------------------------- |
| TPA returns 404                                                               | `404 SBOM_NOT_FOUND`                                      |
| TPA unreachable or 5xx                                                        | `502 SOURCE_UNAVAILABLE`                                  |
| TPA credentials cannot be obtained (token endpoint down, `invalid_client`, …) | `502 SOURCE_AUTH_FAILED`                                  |
| SBOM upload rejected by TPA (4xx)                                             | `400 SBOM_REJECTED`                                       |
| Forwarding enabled but no user token                                          | `401 AUTH_REQUIRED`                                       |
| Integration returns 401/403                                                   | Summary still succeeds; `remediation.error: auth-expired` |
| Integration unavailable or credentials fail                                   | Summary still succeeds; `remediation.error: unavailable`  |

### Troubleshooting

| Symptom                                            | Likely cause                                                                    |
| -------------------------------------------------- | ------------------------------------------------------------------------------- |
| Token request returns 404 or HTML                  | `tokenUrl` is the realm or discovery URL, not `/protocol/openid-connect/token`. |
| `invalid_client`                                   | Wrong realm, wrong client id, or wrong/rotated secret.                          |
| `unauthorized_client`                              | Client is public, or `serviceAccountsEnabled` is off.                           |
| `SOURCE_AUTH_FAILED` with a timeout                | Token endpoint not reachable from the backend (network policy, DNS).            |
| Integration shows `auth-expired`                   | A static Lightwell token expired; refresh it or switch to client credentials.   |
| Integration stays `unavailable` and is never tried | No credentials configured and `enabled` was not set.                            |

## Behaviour

- The summary is assembled from `/api/v3/sbom/{id}/packages`,
  `/api/v3/sbom/{id}/advisory` and `/api/v3/purl/recommend`. Recommendations
  are requested only for purls that appear in an `affected` advisory status.
- Summaries are cached for 60 seconds, SBOM lists for 30 seconds.
- Remediation-provider failures never fail the request. A 401/403 becomes
  `remediation.error: auth-expired`; anything else becomes `unavailable`.
- `GET /binding` returns `SecurityRemediationBinding`, which adds `repositoryUrl`
  and `devspacesUrl` when the component has a source location and Dev Spaces is
  configured. The URL contains no credentials.
- A source 404 becomes `SBOM_NOT_FOUND`; other upstream failures become
  `SOURCE_UNAVAILABLE` with HTTP 502.
- Coverage requests the SBOM inventory with `advisories=true`, so each row and
  orphan carries `risk` (critical/high/medium/low counts) and `totals.risk` /
  `totals.orphanRisk`. Orphan ingests are collapsed by document (with `builds`)
  and ranked by risk. `labelKeys` and `totals.labeledSboms` report whether the
  inventory can produce high-confidence label bindings.
- Coverage also carries `sourceSummary`: the newest SBOM ingest, the advisory
  inventory total and the newest advisory ingest (from
  `/api/v3/advisory?limit=1&sort=ingested:desc&total=true`).
