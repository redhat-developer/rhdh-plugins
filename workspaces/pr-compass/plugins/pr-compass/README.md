# PR Compass

PR Compass is an optional Red Hat Developer Hub frontend plugin. Open **PR Compass** in the sidebar to view the ranked pull requests that need your attention.

## Installation

Enable the PR Compass frontend package and its backend plugin in your RHDH dynamic plugin configuration. Install a GitHub pull request provider, configure the corresponding GitHub integration and user OAuth provider, and grant `pr-compass.pull-request.read` to the intended users through RBAC. The frontend registers its route at `/pr-compass`.

The page checks for an existing session through the host app’s SCM auth API. For GitHub Enterprise, the app must map the Enterprise host to its own OAuth provider. If multiple hosts return the same credential, PR Compass withholds it from all of them. Open **Source connections** to see each host’s status, retry a failed fetch, or choose **Connect GitHub** for a disconnected host. The page can display results from the other hosts while one source is unavailable.

## Triage pull requests

Submit a title, repository, or PR number search to search across the available pull requests. Use the repository, contributor, and status filters to narrow the results. Open **Repositories** or **Contributors** and select a row to filter the pull request list. **Latest activity** and **Oldest activity** return to page one and highlight the first PR in that order. Select the active card again on page one to restore the ranked list.

Select a PR row to see its repository, author, status, and last update in a side panel. Choose **Open in GitHub** for the description, CI checks, and conversation. Press Escape to return to the pull request list.

## Local development

Use an up-to-date release of Node.js 22 or 24. From the `pr-compass` workspace root, install dependencies and run the app with the fixture configuration:

```shell
yarn install --immutable
BACKSTAGE_ENV=fixtures yarn start
```

Open `/pr-compass` and sign in as a guest. This profile exercises the list API with real guest authentication and RBAC. It grants the local guest account read access. The public GitHub fixture is already connected. Use **Connect GitHub** for the second host to exercise a truncated result. Set `APP_CONFIG_prCompassFixtures_failEnterprise=true` before startup to exercise a failing second host instead. Fixtures run in development mode and use synthetic credentials and PR data.

For live GitHub testing:

```shell
yarn start
```

Configure GitHub OAuth as described in [Sign in with GitHub](../../README.md#sign-in-with-github) so the app can request a GitHub token, open `/pr-compass`, and connect your account.
