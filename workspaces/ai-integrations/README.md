# [Backstage](https://backstage.io)

This workspace targets Backstage 1.57.4. It patches `csv-stringify@5.6.5`
to map its synchronous entry point to the bundled browser implementation
when used in the frontend. The catalog's CSV exporter otherwise loads the
Node stream implementation and crashes the catalog index before it renders.
Keep the workspace's `.yarn/patches/` file with its resolution and lockfile;
revisit the patch when upgrading the catalog exporter dependency.

## Running the modules

To run ai-integrations in development mode:

1. Run `yarn install` to install dependencies

2. Run `yarn clean`, `yarn:tsc:full`, and `yarn build:all` to compile

3. Run `yarn dev` to launch the module

## Building the plugin archive

**Note:** We suggest building on an x86 environment (we've found the plugin archive does not successfully deploy when built on an arm64 environment)

The ai-experience plugins are packaged as part of an OCI archive.

To build the plugin archive, ensure you have `docker` or `podman` installed on your system, and run:

```
npx --yes @red-hat-developer-hub/cli@latest plugin package --tag "${PLUGIN_CONTAINER_TAG}"
```

Where `PLUGIN_CONTAINER_TAG` is the image tag you would like to use (e.g. `quay.io/<your-user>/ai-experience:latest`)

If you would like to build with `docker`, add the `--user-docker` tag like so:

```
npx --yes @red-hat-developer-hub/cli@latest plugin package --tag --tag "${PLUGIN_CONTAINER_TAG}" --use-docker
```

## Native AI catalog providers

Model-catalog, MCP registry and the shared NPX/OCI SkillsCatalogProvider use
Backstage's incremental-ingestion module with the published AI entity-provider
SDK. The [development backend guide](packages/backend/README.md) describes the
required native module, exactly-once shared source processor, visible source
navigation, automated recovery fixtures and existing deployment boundary.
Package READMEs document per-instance `ingestion` options and legacy migration.
NPX skills are the shipping path; OCI remains a working nonshipping demo.

## MCP Registry

### Official Live Deployments

To ingest MCP servers from the official MCP Registry into the catalog, see
[Using Official MCP Registries](./docs/using-official-mcp-registries.md).

### Deploy Locally

To run a local MCP Registry for provider development, see
[Deploy MCP Registry Locally](./docs/deploy-mcp-registry-locally.md).
