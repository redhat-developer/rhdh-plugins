# Scorecard Backend Module for GitHub

This is an extension module to the `backstage-plugin-scorecard-backend` plugin. It provides GitHub-specific metrics for software components registered in the Backstage catalog.

## Prerequisites

Before installing this module, ensure that the Scorecard backend plugin is integrated into your Backstage instance. Follow the [Scorecard backend plugin README](../scorecard-backend/README.md) for setup instructions.

This module also requires a GitHub integration to be configured in your `app-config.yaml`. It uses Backstage's standard GitHub integration configuration, you can check the [docs](https://backstage.io/docs/integrations/github/locations/#configuration) to see all options.

## Installation

To install this backend module:

```bash
# From your root directory
yarn workspace backend add @red-hat-developer-hub/backstage-plugin-scorecard-backend-module-github
```

```ts
// packages/backend/src/index.ts
import { createBackend } from '@backstage/backend-defaults';

const backend = createBackend();

// Scorecard backend plugin
backend.add(
  import('@red-hat-developer-hub/backstage-plugin-scorecard-backend'),
);

// Install the GitHub module
/* highlight-add-next-line */
backend.add(
  import(
    '@red-hat-developer-hub/backstage-plugin-scorecard-backend-module-github'
  ),
);

backend.start();
```

### Entity Annotations

For the GitHub metrics to work, your catalog entities must have the required GitHub annotations:

```yaml
# catalog-info.yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: my-service
  annotations:
    # Required: GitHub project slug in format "owner/repository"
    github.com/project-slug: myorg/my-service
spec:
  type: service
  lifecycle: production
  owner: team-a
```

## Available Metrics

| Metric ID                         | Provider ID           | Description                                  | Type   | Unit | Time window |
| --------------------------------- | --------------------- | -------------------------------------------- | ------ | ---- | ----------- |
| `github.openPRs`                  | `github.openPRs`      | Currently open pull requests                 | Number | —    | —           |
| `github.openIssues`               | `github.issues`       | Currently open issues (not PRs)              | Number | —    | —           |
| `github.openedIssues7d`           | `github.issues`       | Issues opened in the last 7 days             | Number | —    | 7 days      |
| `github.closedIssues7d`           | `github.issues`       | Issues closed in the last 7 days             | Number | —    | 7 days      |
| `github.openedPRs7d`              | `github.pullRequests` | PRs opened in the last 7 days                | Number | —    | 7 days      |
| `github.closedPRs7d`              | `github.pullRequests` | PRs closed in the last 7 days                | Number | —    | 7 days      |
| `github.timeToReview`             | `github.prLifecycle`  | Avg days to first review (event in window)   | Number | `d`  | 7 days      |
| `github.timeToApprove`            | `github.prLifecycle`  | Avg days to first approval (event in window) | Number | `d`  | 7 days      |
| `github.timeToMerge`              | `github.prLifecycle`  | Avg days to merge (`mergedAt` in window)     | Number | `d`  | 7 days      |
| `github.actionsStarted7d`         | `github.actions`      | Runs with `run_started_at` in window         | Number | —    | 7 days      |
| `github.actionsSuccessful7d`      | `github.actions`      | Successful completions (`updated_at`)        | Number | —    | 7 days      |
| `github.actionsFailed7d`          | `github.actions`      | Failed completions (`updated_at`)            | Number | —    | 7 days      |
| `github.actionsSuccessRatio7d`    | `github.actions`      | Success / (success+failed)                   | Number | `%`  | 7 days      |
| `github.actionsSuccessRatio24h`   | `github.actions`      | Success / (success+failed)                   | Number | `%`  | 24 hours    |
| `github.prCiFirstTimePassRate7d`  | `github.prPassRate`   | First-push CI pass rate for opened PRs       | Number | `%`  | 7 days      |
| `github.prCiFirstTimePassRate24h` | `github.prPassRate`   | First-push CI pass rate for opened PRs       | Number | `%`  | 24 hours    |

### GitHub Actions fetch limit

`github.actions` metrics fetch workflow runs with a `created` date filter. At most
**1000** runs are collected per entity request; pagination stops once the cap is
reached.

That client-side cap matches the GitHub REST API limit of **1000** results for
filtered workflow-run searches (including `created`). Raising the client cap alone
cannot return more than 1000 filtered results. On high-activity repositories that
exceed this limit within the lookback window, counts and ratios may undercount or
be skewed; a warning is logged when truncation occurs.

## Collectors

This module registers collectors to collect data from GitHub to be used by composite metric providers:

- `scorecard-backend-module-dora`:

  - `github:doraDeployments`
  - `github:doraDeploymentWorkflowRuns`
  - `github:doraDeploymentPullRequests`

### Collector contracts

Collectors in Scorecard are schema-validated at runtime. Any custom collector replacing a GitHub collector must return data that conforms to the same contract expected by consumers.

Required entity annotations for GitHub collectors:

```yaml
metadata:
  annotations:
    github.com/project-slug: myorg/my-service
```

`github:doraDeployments`

- **Input schema**
  - `from: string` (ISO datetime)
  - `to: string` (ISO datetime)
- **Output schema**
  - `deployments: Array<{ id: string; commitSha: string; environment?: string; createdAt: string; result: 'success' | 'failure' | '' }>`
- **Annotation requirements**
  - Requires `github.com/project-slug` on the entity
- **Behavior**
  - Records are returned in ascending `createdAt` order (oldest to newest)
  - Deployment result uses the latest `success` status when one exists. GitHub can later mark that deployment `inactive` after a newer deployment in the same non-production environment succeeds. If the deployment never succeeded, the latest status is used
  - Client-side fetch cap: at most **1000** deployments are collected per request. Pagination stops once the cap is reached, the cap keeps the most recent in-window runs

`github:doraDeploymentWorkflowRuns`

- **Input schema**
  - `workflowName: string` (non-empty)
  - `from: string` (ISO datetime)
  - `to: string` (ISO datetime)
- **Output schema**
  - `deployments: Array<{ id: string; commitSha: string; environment?: string; createdAt: string; result: 'success' | 'failure' | '' }>`
- **Annotation requirements**
  - Requires `github.com/project-slug` on the entity
- **Behavior**
  - Records are returned in ascending `createdAt` order (oldest to newest)
  - `workflowName` can match the workflow display name, the full workflow path (for example `.github/workflows/deploy.yml`), or a filename suffix (for example `deploy.yml`)
  - Fetch cap: at most **1000** workflow runs are collected per request. Pagination stops once the cap is reached; the cap keeps the most recent in-window runs. This matches the GitHub REST API limit of **1000** results for filtered workflow-run searches (including `created`)

`github:doraDeploymentPullRequests`

- **Input schema**
  - `baseCommitSha: string` (non-empty)
  - `headCommitSha: string` (non-empty)
- **Output schema**
  - `pullRequests: Array<{ id: string; firstCommitAt: string }>`
- **Annotation requirements**
  - Requires `github.com/project-slug` on the entity
- **Behavior**
  - The collector resolves commits between `baseCommitSha` and `headCommitSha`, collects associated pull requests for those commits, and de-duplicates pull requests by PR number.
  - `firstCommitAt` is the timestamp of the first commit returned for that pull request (Pull requests with missing `firstCommitAt` are skipped)
  - Client-side fetch cap: at most **1000** commits are fetched for the `baseCommitSha...headCommitSha` compare range. Pagination stops once the cap is reached

For a complete collector implementation guide, see [collectors.md](../scorecard-backend/docs/collectors.md).

## Default thresholds

Default thresholds for `github.openPRs`:

```yaml
# app-config.yaml
scorecard:
  metricProviders:
    github:
      openPRs:
        thresholds:
          rules:
            - key: success
              expression: '<10'
            - key: warning
              expression: '10-50'
            - key: error
              expression: '>50'
```

Per-metric overrides for batched providers (example for Actions ratios):

```yaml
scorecard:
  metricProviders:
    github:
      actions:
        metrics:
          actionsSuccessRatio7d:
            thresholds:
              rules:
                - key: success
                  expression: '>=80'
                - key: warning
                  expression: '>=50'
                - key: error
                  expression: '<50'
```

See [threshold configuration](../scorecard-backend/docs/thresholds.md) for custom thresholds configuration.

## Configuration

### Schedule Configuration

The Scorecard plugin uses Backstage's built-in scheduler service to automatically collect metrics from all registered providers every hour by default. Schedules are keyed by **provider ID** (not metric ID):

```yaml
scorecard:
  metricProviders:
    github:
      openPRs:
        schedule:
          frequency:
            cron: '0 6 * * *'
          timeout:
            minutes: 5
          initialDelay:
            seconds: 5
      issues:
        schedule:
          frequency:
            cron: '0 */6 * * *'
          timeout:
            minutes: 5
      pullRequests:
        schedule:
          frequency:
            minutes: 60
          timeout:
            minutes: 5
      actions:
        schedule:
          frequency:
            minutes: 60
          timeout:
            minutes: 10
      prLifecycle:
        schedule:
          frequency:
            hours: 6
          timeout:
            minutes: 10
      prPassRate:
        schedule:
          frequency:
            hours: 6
          timeout:
            minutes: 10
```

The schedule configuration follows Backstage's `SchedulerServiceTaskScheduleDefinitionConfig` [schema](https://github.com/backstage/backstage/blob/master/packages/backend-plugin-api/src/services/definitions/SchedulerService.ts#L157). See [Metric Collection Scheduling](../scorecard-backend/docs/providers.md#metric-collection-scheduling) for custom schedule configuration.

## Development

Local module harness and test commands are in [DEVELOPING.md](./DEVELOPING.md).
