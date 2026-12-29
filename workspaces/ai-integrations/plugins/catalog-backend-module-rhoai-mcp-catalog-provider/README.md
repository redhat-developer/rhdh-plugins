# RHOAI MCP Catalog Provider

Imports MCP servers from the RHOAI MCP Catalog as Backstage `API` entities with
`spec.type: mcp-server`. This Developer Preview provider targets the RHOAI
`/api/mcp_catalog/v1alpha1/mcp_servers` contract and uses Backstage native
incremental ingestion.

The provider is separate from the generic MCP Registry provider: RHOAI uses a
different schema, opaque `nextPageToken` pagination, and bearer authentication.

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
      rhoaiMcpCatalog:
        baseUrl: https://model-catalog-route.example.com
        # Prefer a projected rotating token file in production.
        tokenFile: /var/run/secrets/kubernetes.io/serviceaccount/token
        # Alternatively use an environment-substituted token.
        # token: ${RHOAI_MCP_CATALOG_TOKEN}
        pageSize: 100
        defaultOwner: unknown
        defaultLifecycle: production
        ingestion:
          burstInterval: { seconds: 5 }
          burstLength: { minutes: 2 }
          restLength: { minutes: 30 }
```

The RHDH service account must be authorized to read the RHOAI `model-catalog`
service. Cross-cluster configuration is deferred. The client rejects redirects
so bearer credentials cannot be forwarded to another origin.
