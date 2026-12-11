# Developing the PR Compass backend

Contributor notes for `@red-hat-developer-hub/backstage-plugin-pr-compass-backend`. For installation and configuration, see [README.md](./README.md).

## Prerequisites

Use Node 22 or 24 and install dependencies with `yarn install` from `workspaces/pr-compass`.

## Local harness

The package's `dev/index.ts` starts a backend with mocked authentication, a mock catalog, and fixture providers for GitHub and GitLab. The providers return fixed pull requests covering all three badges without contacting an SCM. The token values in `X-SCM-Tokens` are ignored. The mock catalog serves fixture `Component` entities owned by the mock user (`user:default/mock`), resolved to owned repositories through their `backstage.io/source-location` annotation.

From `workspaces/pr-compass`, start the harness:

```sh
yarn workspace @red-hat-developer-hub/backstage-plugin-pr-compass-backend start
```

The harness loads the package's [`app-config.yaml`](./app-config.yaml) and listens on port 7007. Stop it with Ctrl-C. To exercise truncation, set `prCompass.maxPullRequests` in [`app-config.yaml`](./app-config.yaml) below the number of fixture pull requests; the maximum is divided equally, rounding down, across the queried sources.

Mocked authentication accepts the Backstage mock user token `mock-user-token`. Requests without credentials are rejected with `401`. The read permission is allowed by default. List the available sources with:

```sh
curl -sS -H 'Authorization: Bearer mock-user-token' \
  http://localhost:7007/api/pr-compass/sources
```

Fetch pull requests by providing a token for each source. The values can be placeholders in this harness:

```sh
curl -sS \
  -H 'Authorization: Bearer mock-user-token' \
  -H 'X-SCM-Tokens: {"github:github.com":"dummy","gitlab:gitlab.com":"dummy"}' \
  'http://localhost:7007/api/pr-compass/pull-requests?pageSize=5'
```

Filter by badge and request the second page:

```sh
curl -sS \
  -H 'Authorization: Bearer mock-user-token' \
  -H 'X-SCM-Tokens: {"github:github.com":"dummy","gitlab:gitlab.com":"dummy"}' \
  'http://localhost:7007/api/pr-compass/pull-requests?badge=NeedsReview&page=2&pageSize=1'
```

A source omitted from `X-SCM-Tokens` is reported with `SCM_SESSION_REQUIRED`; unknown source IDs are ignored.

Fetch the pull request details by its ID and provider, both as returned by `GET /pull-requests`:

```sh
curl -sS \
  -H 'Authorization: Bearer mock-user-token' \
  -H 'X-SCM-Tokens: {"github:github.com":"dummy"}' \
  'http://localhost:7007/api/pr-compass/pull-request?id=github.com/acme/platform%23841&provider=github'
```

The request fails with `400` when `id` or `provider` is missing or malformed, `404` when no source is found for the provider and host, and `401` when no token is supplied for the source. SCM-related failures include the source error code on the serialized error, using the same codes as the per-source statuses of `GET /pull-requests`. In this harness the fixture providers produce only `SCM_SESSION_REQUIRED` (`401`, no token supplied) and `NOT_FOUND` (`404`, unknown pull request); `UNAUTHORIZED`, `FORBIDDEN`, `RATE_LIMITED`, and `FETCH_FAILED` require a real SCM provider, see [When this harness is not enough](#when-this-harness-is-not-enough).

Include pull requests from the repositories the mock user owns. Each owned repository contributes one additional pull request:

```sh
curl -sS \
  -H 'Authorization: Bearer mock-user-token' \
  -H 'X-SCM-Tokens: {"github:github.com":"dummy","gitlab:gitlab.com":"dummy"}' \
  'http://localhost:7007/api/pr-compass/pull-requests?includeOwnedRepositories=true&pageSize=20'
```

Without `includeOwnedRepositories` (the default), only review requests are returned.

## Tests

From `workspaces/pr-compass`:

```sh
yarn workspace @red-hat-developer-hub/backstage-plugin-pr-compass-backend test --watch=false
yarn workspace @red-hat-developer-hub/backstage-plugin-pr-compass-backend lint
```

Run `yarn tsc` from the workspace root to type-check the whole workspace.

## When this harness is not enough

The workspace's `packages/app` and `packages/backend` provide a Backstage app with the PR Compass backend. Start them from `workspaces/pr-compass` with `yarn start`. No pull request provider is registered by default, so the sources list is empty until a provider module is added.

To use a real provider with the backend harness, add its module as a development dependency, register it in `dev/index.ts` in place of the fixture providers, and configure its SCM integration in the harness [`app-config.yaml`](./app-config.yaml). Supply a real user token with the necessary repository permissions in `X-SCM-Tokens`.

Testing permissions requires Backstage app. The standalone harness uses mock authentication, does not provide `/api/auth/guest/refresh`, and allows the read permission by default.

### Testing permissions

These steps require the workspace app and backend started.

In the workspace app, the guest user can manage roles at `/rbac` but does not automatically have `pr-compass.pull-request.read`. Create a role for `user:development/guest` and grant that permission to allow listing pull requests. Remove the permission to test the denied response.

To call the endpoint as the guest user, obtain a Backstage token and use it in the request:

```sh
PR_COMPASS_GUEST_TOKEN=$(curl -fsS -H 'X-Requested-With: XMLHttpRequest' \
  'http://localhost:7007/api/auth/guest/refresh' | \
  node -p 'JSON.parse(require("fs").readFileSync(0, "utf8")).backstageIdentity.token')
curl -i -H "Authorization: Bearer ${PR_COMPASS_GUEST_TOKEN}" \
  http://localhost:7007/api/pr-compass/pull-requests
```

The request returns `403` without the permission and `200` when allowed. Without a registered provider, the successful response contains no pull requests or sources.
