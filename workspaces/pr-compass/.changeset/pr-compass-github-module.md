---
'@red-hat-developer-hub/backstage-plugin-pr-compass-backend-module-github': minor
'@red-hat-developer-hub/backstage-plugin-pr-compass-backend': minor
'@red-hat-developer-hub/backstage-plugin-pr-compass': patch
---

Introduce the GitHub module for PR Compass. It registers the GitHub pull request provider, which gathers the open pull requests that directly request the signed-in user's review on the configured GitHub hosts using the caller's token, classifies them into the NeedsReview, InProgress, and MergeReady badges, and fetches a single pull request by ID with its recent comments.
