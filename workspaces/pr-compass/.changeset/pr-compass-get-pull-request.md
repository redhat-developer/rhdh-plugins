---
'@red-hat-developer-hub/backstage-plugin-pr-compass-backend': minor
'@red-hat-developer-hub/backstage-plugin-pr-compass-common': minor
'@red-hat-developer-hub/backstage-plugin-pr-compass-node': minor
---

Add `GET /pull-request` to retrieve a single pull request with its description, CI status, and recent comments using the caller's SCM token. Providers implement the new `getPullRequest` method and can report `NOT_FOUND` through `PullRequestProviderError`.
