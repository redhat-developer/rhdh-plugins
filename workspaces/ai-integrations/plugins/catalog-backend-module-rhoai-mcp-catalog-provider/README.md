# RHOAI MCP Catalog Provider

Imports MCP servers from the RHOAI MCP Catalog as Backstage `API` entities with
`spec.type: mcp-server`. This Developer Preview provider targets the RHOAI
`/api/mcp_catalog/v1alpha1/mcp_servers` contract and uses Backstage native
incremental ingestion.

The provider is separate from the generic MCP Registry provider: RHOAI uses a
different schema, opaque `nextPageToken` pagination, and bearer authentication.

## Reliability and coexistence

The provider uses an independent native-ingestion bucket and location key. It
can run alongside the generic MCP Registry and KServe model-catalog providers
without sharing ownership of their entities.

An authentication, TLS, transport, or RHOAI availability failure marks only
this provider as backing off. The catalog and other providers remain available,
and the last successfully ingested RHOAI entities remain visible. A later
successful scheduled read recovers automatically. Error messages report the
failure class or HTTP status without including bearer tokens or response
bodies. Disabling or removing this provider's configuration removes only its
owned entities.

## Installation

Install the AI model catalog module and native incremental-ingestion module once
in the catalog host, then add this module:

```ts
backend.add(import('@backstage/plugin-catalog-backend-module-ai-model'));
backend.add(
  import('@backstage/plugin-catalog-backend-module-incremental-ingestion'),
);
backend.add(
  import(
    '@red-hat-developer-hub/backstage-plugin-catalog-backend-module-rhoai-mcp-catalog-provider'
  ),
);
```

## Configuration

Only same-cluster Developer Preview use is currently qualified. The package is
inactive unless the reserved provider instance is present.

```yaml
catalog:
  providers:
    rhoaiMcpCatalog:
      default:
        enabled: true
        baseUrl: https://model-catalog-route.example.com
        # Optional; defaults to Kubernetes' projected service-account token.
        # tokenFile: /var/run/secrets/kubernetes.io/serviceaccount/token
        # Alternatively use an environment-substituted token.
        # token: ${RHOAI_MCP_CATALOG_TOKEN}
        # Optional KubeConfig-style base64-encoded PEM CA certificate.
        # caData: ${RHOAI_MCP_CATALOG_CA_DATA}
        pageSize: 100
        defaultOwner: unknown
        defaultLifecycle: production
        ingestion:
          burstInterval: { seconds: 5 }
          burstLength: { minutes: 2 }
          restLength: { minutes: 30 }
```

Set `enabled: false` to disable this provider without deleting the rest of its
configuration. When enabled, `baseUrl` must use HTTPS and must not contain URL
credentials. Cross-cluster configuration is deferred.

### Bearer credentials

The preferred same-cluster credential is the projected RHDH service-account
token at the default `tokenFile` path. The file is reread for every request so
Kubernetes can rotate the token without an RHDH restart. For a dedicated token,
mount a Kubernetes Secret as a file and set `tokenFile` to its absolute path.

The `token` option exists for environment substitution such as
`${RHOAI_MCP_CATALOG_TOKEN}` and is marked secret in the Backstage config
schema. Do not place a literal token in `app-config.yaml`, Helm values, a
Backstage custom resource, or source control.

The RHDH service account must be authorized to read the RHOAI `model-catalog`
service in `rhoai-model-registries`. The exact Role and RoleBinding are owned by
the installer configuration because the RHDH service-account name and namespace
are deployment-specific.

### TLS and custom CA trust

The provider always validates HTTPS certificates and deliberately has no
`skipTLSVerify` option. A route using a publicly trusted certificate needs no
additional configuration. For a self-signed or private endpoint, set `caData`
to a base64-encoded PEM CA certificate through secret-backed environment
substitution. This follows the existing KubeConfig-style AI integration
configuration and scopes the extra trust to this provider. Do not put the CA
value directly in source-controlled configuration. The client also rejects
redirects so bearer credentials cannot be forwarded to another origin.
