# PR Compass backend

The PR Compass backend retrieves and aggregates pull requests from registered providers and shows unified view of ranked pull requests that need attention.
It supports SCM source discovery from integrations, and filtering and prioritization of pull requests.

## Installation

Add the backend plugin and at least one module that registers a pull request provider to `packages/backend/src/index.ts`. For example, to use the GitHub provider:

```ts
// packages/backend/src/index.ts
backend.add(
  import('@red-hat-developer-hub/backstage-plugin-pr-compass-backend'),
);
backend.add(
  import(
    '@red-hat-developer-hub/backstage-plugin-pr-compass-backend-module-github'
  ),
);
```

## Prerequisites

1. Configure the Backstage SCM integrations you want to use with PR Compass.
2. Configure the corresponding Backstage OAuth providers to enable users to authenticate with their SCM platforms.

## Configuration

`prCompass.maxPullRequests` is the maximum number of pull requests fetched across all sources. It must be an integer between `1` and `1000`. The default is `100`. The maximum is divided equally, rounding down, across the sources that will be queried. Providers are responsible for honoring the limit and reporting whether their results were truncated.

```yaml
prCompass:
  maxPullRequests: 100
```

## RBAC permissions

The PR Compass backend registers the following permission:

| Name                           | Resource type | Policy | Description                                                             |
| ------------------------------ | ------------- | ------ | ----------------------------------------------------------------------- |
| `pr-compass.pull-request.read` | -             | read   | Allows the user to read pull requests accessible with their SCM tokens. |

## How it works

1. The frontend calls `GET /api/pr-compass/sources` to discover SCM integrations that have a registered pull request provider. The backend checks the GitHub, GitLab, Azure, Bitbucket Cloud, and Bitbucket Server integrations and matches each integration's type to a registered provider.
2. For each source, the frontend uses its `baseUrl` to request the user's credentials from the Backstage `ScmAuthApi`. The source's `baseUrl` comes from the integration `baseUrl` configuration, or from its `host` when no base URL is configured.
3. The frontend sends the available tokens to `GET /api/pr-compass/pull-requests` in the `x-scm-tokens` header as a JSON map from source ID to token. Each source ID identifies an integration by its type and host in the format of `type:host`.
4. When the request asks to include owned repositories, the backend resolves the user's owned repositories through the software catalog (see [Pull requests from owned repositories](#pull-requests-from-owned-repositories)). Each provider receives the owned repositories for its host to return their pull requests in addition to review requests. An empty list means review requests only.
5. The backend passes each token to the matching provider to retrieve pull requests on behalf of the user: the pull requests requesting their review, and in addition all pull requests in their owned repositories when owned repositories are requested. It combines, deduplicates and ranks the results, returns the requested page, and reports the outcome for each source. Sources without a token are reported as requiring an SCM session.

> [!NOTE]
> SCM integrations are resolved once, when the backend starts. Adding, removing or updating integrations requires a backend restart.

> [!NOTE]
> PR Compass uses the SCM hostname to uniquely identify an SCM instance.

## Pull requests from owned repositories

PR Compass can show pull requests from all repositories the user owns, in addition to the pull requests requesting their review (`includeOwnedRepositories=true` query parameter of `GET /pull-requests`).

To resolve the owned repositories, the backend asks the software catalog for the repositories the requesting user owns — the `Component` catalog entities owned by the user or any of their groups, resolved to `owner/repo` through their `backstage.io/source-location` annotation, and capped at **500** repositories. Each provider receives the owned repositories for its host and returns their pull requests in addition to review requests.

Pull requests from owned repositories that do not request the user's review are classified either as `InProgress`, or as `MergeReady` once they are ready to merge.

### Ownership

Entities owned by the user directly or by their direct groups are included. Whether groups higher up the hierarchy count depends on transitive parent group membership. If you are using Red Hat Developer Hub (RHDH), see the [transitive parent group enablement documentation](https://docs.redhat.com/en/documentation/red_hat_developer_hub/1.5/html-single/authorization_in_red_hat_developer_hub/index#enabling-transitive-parent-groups) to enable it.

### Limitations

Owned repositories are resolved on a best-effort basis:

- Source locations from `backstage.io/source-location` annotation with unusual URL layouts, such as an SCM served under a sub-path, may not resolve to the correct `owner/repo`.
- Owned repositories are capped at 500 to bound how many repositories providers fetch per request.
- Batches are queried in catalog order and the gather cap cuts them in that order, so pull requests may be left out of repositories later in the catalog even if they were updated more recently, the source is reported as truncated when that happens.

## API

### `GET /health`

Returns `{ "status": "ok" }` without authentication.

### `GET /pull-requests`

Returns a page of pull requests and the outcome for each source. This endpoint requires the `pr-compass.pull-request.read` permission.

| Query                      | Meaning                                                                                                                                                                                                                                                        |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `page`                     | Page number; defaults to `1`.                                                                                                                                                                                                                                  |
| `pageSize`                 | Page size; defaults to `20` and cannot exceed `50`.                                                                                                                                                                                                            |
| `badge`                    | Filter by `NeedsReview`, `InProgress`, or `MergeReady`.                                                                                                                                                                                                        |
| `q`                        | Search titles and repositories. A bare number also matches the exact PR number. Use `#42` to search by PR number only.                                                                                                                                         |
| `repo`                     | Filter by the repository ID returned in `overview.filters`.                                                                                                                                                                                                    |
| `author`                   | Filter by the contributor ID returned in `overview.filters`.                                                                                                                                                                                                   |
| `sort`                     | `ranked` (default), `latest`, or `oldest`.                                                                                                                                                                                                                     |
| `includeOverview`          | Set to `true` to return status counts, filter options, and the current summary.                                                                                                                                                                                |
| `includeOwnedRepositories` | Whether to also fetch pull requests in repositories the user owns, resolved through the software catalog (see [Pull requests from owned repositories](#pull-requests-from-owned-repositories)); `true` or `false`, defaults to `false` (review requests only). |

Provide SCM tokens in the `x-scm-tokens` header as a JSON-encoded map from source ID to token:

```text
X-SCM-Tokens: {"github:github.com":"ghu_..."}
```

The header value must not exceed 4,096 bytes.

| Response field     | Meaning                                                                                       |
| ------------------ | --------------------------------------------------------------------------------------------- |
| `items`            | Pull requests on the requested page.                                                          |
| `page`, `pageSize` | Page information.                                                                             |
| `total`            | Total number of gathered pull requests after filtering.                                       |
| `sources`          | Per-source outcome, including truncation or an error when applicable.                         |
| `overview`         | Optional status counts, filter options, and current-view summary when `includeOverview=true`. |

Each list request calls the provider once per connected source for a bounded set of pull requests. The backend divides `prCompass.maxPullRequests` evenly across those sources. The overview reuses the same results. Search, repository, author, and badge filters and sorting are applied to that set before pagination. Overview counts are calculated after search, repository, and author filters but before the badge filter; the summary describes the selected view before pagination.

A source without a token is reported with `SCM_SESSION_REQUIRED`. Providers can report `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `RATE_LIMITED`, or `FETCH_FAILED` using `PullRequestProviderError`. Other failures are reported with `FETCH_FAILED` as well. Tokens for unknown sources are ignored. When no providers are registered, the response contains no source statuses.

### `GET /pull-request`

Returns a single pull request details, retrieved with the caller's SCM token. This endpoint requires the `pr-compass.pull-request.read` permission.

| Query      | Meaning                                                                                       |
| ---------- | --------------------------------------------------------------------------------------------- |
| `id`       | Pull request ID in the form of `host/owner/repo#number`, as returned by `GET /pull-requests`. |
| `provider` | SCM provider type matching the source, e.g. `github`, as returned by `GET /pull-requests`.    |

Provide SCM tokens in the `x-scm-tokens` header as a JSON-encoded map from source ID to token:

```text
X-SCM-Tokens: {"github:github.com":"ghu_..."}
```

The header value must not exceed 4,096 bytes.

The response is the pull request with these additional fields:

| Response field      | Meaning                                                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------------------------- |
| `description`       | The pull request description as written by its author.                                                          |
| `ciStatus`          | The CI status of the pull request, aggregated across its checks: `Success`, `Failure`, `Pending`, or `Unknown`. |
| `comments`          | The most recent comments, at most 50, in chronological order.                                                   |
| `commentsTruncated` | Whether older comments were omitted because of the limit.                                                       |

Error responses use the standard Backstage error body. Errors reported by the SCM include the source error `code`, with the same codes as the per-source statuses of `GET /pull-requests`. Provider error details are not included in the response.

| Status | `code`                 | Meaning                                                           |
| ------ | ---------------------- | ----------------------------------------------------------------- |
| `400`  | —                      | `id` or `provider` missing or malformed.                          |
| `400`  | —                      | Missing, malformed, or oversized `x-scm-tokens` header.           |
| `401`  | —                      | Missing or invalid user credentials.                              |
| `401`  | `SCM_SESSION_REQUIRED` | No token supplied for the source.                                 |
| `401`  | `UNAUTHORIZED`         | The SCM rejected the caller's credentials.                        |
| `403`  | —                      | The `pr-compass.pull-request.read` permission was denied in RHDH. |
| `403`  | `FORBIDDEN`            | The SCM denied access to the pull request.                        |
| `404`  | —                      | No source found for the provider and host.                        |
| `404`  | `NOT_FOUND`            | The pull request was not found on the source.                     |
| `429`  | `RATE_LIMITED`         | The SCM rate limited the request, retry later.                    |
| `500`  | —                      | Unexpected internal failure, e.g. an invalid provider response.   |
| `500`  | `FETCH_FAILED`         | The provider failed while retrieving the pull request.            |

### `GET /sources`

Lists SCM sources with both an integration and a registered pull request provider. This endpoint requires the `pr-compass.pull-request.read` permission. The frontend can use these sources to determine which credentials to request.

```json
{
  "sources": [
    {
      "id": "github:github.com",
      "type": "github",
      "host": "github.com",
      "title": "github.com",
      "baseUrl": "https://github.com"
    }
  ]
}
```

The `id` has the format `type:host` and is used as the key in `x-scm-tokens`. The `baseUrl` is used to obtain credentials through `ScmAuthApi`.

## Badges

Pull requests are sorted by badge in the order below, then by most recently updated within each badge.

| Badge         | Title            | Meaning                                                          |
| ------------- | ---------------- | ---------------------------------------------------------------- |
| `NeedsReview` | Needs your input | You still owe a review on the pull request.                      |
| `InProgress`  | In progress      | The pull request is moving, but is not waiting on you or a draft |
| `MergeReady`  | Merge-ready      | The pull request is approved and mergeable.                      |
