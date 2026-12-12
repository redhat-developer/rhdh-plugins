# AI integrations development backend

The development backend loads Backstage's
`@backstage/plugin-catalog-backend-module-incremental-ingestion` once. That
module owns native provider scheduling, migrations, cursor/mark persistence,
page mutations and sweep. The model-catalog, MCP registry and shared skills
modules register their providers with it; they do not start a second scheduler.

## Source relations

This AI-only host also loads [`aiSourceRelationsModule`](src/aiSourceRelations.ts)
once. It registers the published SDK's `AIAssetSourceRelationsProcessor`, which
turns canonical `rhdh.io/ai-asset-source` references into persisted `sourcedFrom`
and inverse `sourceOf` relations. All adopting providers share that processor.
The existing catalog graph in the development app includes both relation types
and their inverse pair, so assets and passive source Locations have visible
navigation in both directions.

A combined host loading the published OGX provider module must **omit**
`aiSourceRelationsModule`: OGX already registers the shared processor. Keep the
upstream incremental-ingestion module installed exactly once in either
composition. Package installation alone does not load backend features. There
is no processor registration in each individual AI provider, and the AI-only
host does not require OGX.

## Native adoption fixtures

From the `workspaces/ai-integrations` root, run:

```sh
yarn test --watchAll=false --runInBand packages/backend/src/nativeAdoption.integration.test.ts
yarn test --watchAll=false --runInBand packages/app/src/components/catalog/SourceGraph.test.tsx
```

The backend fixtures use the real catalog and SQLite to qualify provider
startup, upstream migrations before invocation, stable native task identities,
passive Locations and stored source relations. Mixed-host cases use the
published OGX module, not a copy of its implementation. A separate public
connection fault fixture records a mark before rejecting page delivery and
verifies repair through Backstage's supported fresh-scan operation.

For an interrupted or incompatible scan, the upstream administrative endpoint
`POST /api/catalog/incremental/providers/<provider-name>/start` requests a fresh
cycle using the caller's normal catalog authorization. It cancels an active
cycle before starting a new one; it is not a provider-local retry or an
exactly-once delivery guarantee. On the qualified native 0.9.1 module, canceling a
failed scan and starting a fresh one does not guarantee discovery/deletion of
all roots from earlier scan history. The fixture qualifies missed-page upsert
repair, not universal old-root removal after cancellation. A normal failed scan
resumes on the next attempt; do not cancel it merely to retry a transient read.
The normal transient failure path is still
the next attempt scheduled by Backstage. Do not edit native ingestion tables.

These are repository integration tests and development-host configuration.
Published-plugin installation, export/publication and dev-cluster rollout use
the established maintenance pipeline outside RHIDP-19958. Defects found during
that operational validation are tracked as bugs or new Jiras.

## Development

To run the example backend, first go to the project root and run

```bash
yarn install
```

You should only need to do this once.

After that, go to the `packages/backend` directory and run

```bash
yarn start
```

If you want to override any configuration locally, for example adding any secrets,
you can do so in `app-config.local.yaml`.

The backend starts up on port 7007 per default.

## Populating The Catalog

If you want to use the catalog functionality, you need to add so called
locations to the backend. These are places where the backend can find some
entity descriptor data to consume and serve. For more information, see
[Software Catalog Overview - Adding Components to the Catalog](https://backstage.io/docs/features/software-catalog/#adding-components-to-the-catalog).

To get started quickly, this template already includes some statically configured example locations
in `app-config.yaml` under `catalog.locations`. You can remove and replace these locations as you
like, and also override them for local development in `app-config.local.yaml`.

## Authentication

We chose [Passport](http://www.passportjs.org/) as authentication platform due
to its comprehensive set of supported authentication
[strategies](http://www.passportjs.org/packages/).

Read more about the
[auth-backend](https://github.com/backstage/backstage/blob/master/plugins/auth-backend/README.md)
and
[how to add a new provider](https://github.com/backstage/backstage/blob/master/docs/auth/add-auth-provider.md)

## Documentation

- [Backstage Readme](https://github.com/backstage/backstage/blob/master/README.md)
- [Backstage Documentation](https://backstage.io/docs)
