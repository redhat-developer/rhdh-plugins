# @red-hat-developer-hub/backstage-plugin-pr-compass-backend

## 0.2.0

### Minor Changes

- 3e6492b: Introduce the PR Compass backend, which discovers configured SCM sources with registered providers and returns a ranked page of pull requests. Requests can be filtered by badge, and providers use tokens supplied by the caller.
- 0872e56: Add `GET /pull-request` to retrieve a single pull request with its description, CI status, and recent comments using the caller's SCM token. Providers implement the new `getPullRequest` method and can report `NOT_FOUND` through `PullRequestProviderError`. SCM failures include the source error code on the error body — `SCM_SESSION_REQUIRED`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `RATE_LIMITED`, or `FETCH_FAILED`, the same codes as the per-source statuses of `GET /pull-requests`.
- 3562e89: Add the PR Compass page in Red Hat Developer Hub for reviewing ranked GitHub pull requests. Search and filter the list, share the current view by URL, and inspect pull request metadata, repositories, contributors, and source connections.

  The list API applies search, filters, and activity sorting before pagination and can return tab counts, filter options, and summary data. The PR Compass package metadata now includes the frontend plugin.

### Patch Changes

- Updated dependencies [3e6492b]
- Updated dependencies [0872e56]
- Updated dependencies [3562e89]
  - @red-hat-developer-hub/backstage-plugin-pr-compass-common@0.2.0
  - @red-hat-developer-hub/backstage-plugin-pr-compass-node@0.2.0
