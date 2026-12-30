# Developing the GitHub PR Compass module

Contributor notes for `@red-hat-developer-hub/backstage-plugin-pr-compass-backend-module-github`. Operator installation stays in [README.md](./README.md).

## Prerequisites

From `workspaces/pr-compass`, install dependencies with `yarn install`. Node 22 or 24.

## Local harness

`dev/index.ts` starts the PR Compass backend plus this module with mocked authentication and an empty catalog. The module registers the GitHub provider, so the harness lists the GitHub integration from its [`app-config.yaml`](./app-config.yaml) as a source.

```sh
yarn workspace @red-hat-developer-hub/backstage-plugin-pr-compass-backend-module-github start
```

The harness listens on port 7007. Stop it with Ctrl-C. Mocked authentication accepts the Backstage mock user token `mock-user-token`. Unlike the [backend plugin harness](../pr-compass-backend/DEVELOPING.md), this one contacts the real GitHub API, so the token values in `X-SCM-Tokens` must be real user tokens with the repository permissions you want to see.

```sh
curl -sS \
  -H 'Authorization: Bearer mock-user-token' \
  -H 'X-SCM-Tokens: {"github:github.com":"ghu_..."}' \
  'http://localhost:7007/api/pr-compass/pull-requests'
```

Do not commit tokens. For a GitHub Enterprise host, add it to the integration list in the harness `app-config.yaml` or an uncommitted `app-config.local.yaml` next to it, appended with:

```sh
yarn workspace @red-hat-developer-hub/backstage-plugin-pr-compass-backend-module-github start -- --config app-config.yaml --config app-config.local.yaml
```

## Tests

From `workspaces/pr-compass`:

```sh
yarn workspace @red-hat-developer-hub/backstage-plugin-pr-compass-backend-module-github test --watchAll=false
yarn workspace @red-hat-developer-hub/backstage-plugin-pr-compass-backend-module-github lint
```

`yarn tsc` at the workspace root checks the whole workspace.

## When this harness is not enough

The workspace's `packages/app` and `packages/backend` provide a Backstage app with the PR Compass backend and this module already registered. Start them from `workspaces/pr-compass` with `yarn start`, and use real authentication and permissions: the guest user can sign in at `http://localhost:3000` and obtain a token from `/api/auth/guest/refresh`. Supply a real GitHub token per source in `X-SCM-Tokens` when calling the API.
