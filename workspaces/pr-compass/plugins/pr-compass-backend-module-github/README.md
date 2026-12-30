# PR Compass backend module for GitHub

Extension module to the `backstage-plugin-pr-compass-backend` plugin. It registers the GitHub pull request provider for the PR Compass backend to collect open pull requests on configured GitHub hosts that have been requested for review by the currently signed-in user.

## Prerequisites

1. The PR Compass backend plugin must be installed. Follow the [PR Compass backend plugin README](../pr-compass-backend/README.md) for setup instructions.
2. A GitHub integration must be configured in `app-config.yaml`. The module uses Backstage's standard GitHub integration configuration; see the [docs](https://backstage.io/docs/integrations/github/locations/#configuration) for all options.

```yaml
integrations:
  github:
    - host: github.com
```

The integration supplies the host and API location. All requests run with the caller's token from the `x-scm-tokens` header, not integrations credentials.

## Installation

```bash
# From your root directory
yarn workspace backend add @red-hat-developer-hub/backstage-plugin-pr-compass-backend-module-github
```

```ts
// packages/backend/src/index.ts
import { createBackend } from '@backstage/backend-defaults';

const backend = createBackend();

// PR Compass backend plugin
backend.add(
  import('@red-hat-developer-hub/backstage-plugin-pr-compass-backend'),
);

// Install the GitHub module
/* highlight-add-next-line */
backend.add(
  import(
    '@red-hat-developer-hub/backstage-plugin-pr-compass-backend-module-github'
  ),
);

backend.start();
```

## Gathering

The module runs two GitHub searches, most recently updated first, and deduplicates the results:

- `review-requested:<login>` — open pull requests requesting the user's review, directly or from a team they belong to.
- `reviewed-by:<login> -review-requested:<login>` — open pull requests the user has reviewed where nothing awaits them anymore: those ready to merge are classified `MergeReady`, the rest `InProgress`.

Pull requests outside the catalog are included. Review requests take priority for the `prCompass.maxPullRequests` gather cap. At most 100 pull requests are fetched per search request and 20 search requests are made per list call, pull requests left out are reported as truncated.

When owned repositories are requested, their most recently updated open pull requests are gathered too, in batches of 25 repositories per request with at most 10 pull requests each. The user's own pull requests are not included.

## Badges

Each pull request is classified relative to the signed-in user. See the [PR Compass backend plugin README](../pr-compass-backend/README.md#badges) for the badge API.

| Badge         | Rule                                                                                                                                                                                                                                                       |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NeedsReview` | The pull request requests the user's review — directly, from a team they belong to, or by an explicit re-request. Draft pull requests never count.                                                                                                         |
| `MergeReady`  | The user approved the current head, and GitHub reports the pull request mergeable with required reviews (if any) and checks satisfied.                                                                                                                     |
| `InProgress`  | Everything else: the author is not finished or nothing awaits the user — drafts, new commits since the user's review without a re-request, standing change requests and comments, the user's own pull requests, and pull requests from owned repositories. |

`MergeReady` is independent of the GitHub auto-merge setting.

## Development

Local module harness and test commands are in [DEVELOPING.md](./DEVELOPING.md).
