# Fullsend AI Pilot

## What is fullsend?

[Fullsend](https://github.com/fullsend-ai/fullsend) is an agentic SDLC platform that provides AI-powered agents for triage, code review, code generation, and retrospectives. It runs as a GitHub Actions pipeline, triggered by GitHub events or the Jira poller, and uses Vertex AI (Anthropic Claude) for inference.

## GitHub triggers

The [Fullsend workflow](../.github/workflows/fullsend.yaml) uses `pull_request`
for labels added to or removed from same-repository PRs. Its `paths` filter
limits those label events to enrolled workspaces. The workflow handles
authorized `/fs-*` comments across the repository.

For PRs from forks, a maintainer can use `/fs-review` or another applicable
slash command. The CI repair labels also run on same-repository PRs. The
[CI repair workflow](../.github/workflows/fullsend-ci-repair.yml) provides a
manual dispatch when a repair or retry needs to be requested directly.

## Slash commands

The workflow accepts human `/fs-*` comments and delegates authorization to Fullsend.

Available commands:

| Command        | What it does                                              |
| -------------- | --------------------------------------------------------- |
| `/fs-triage`   | Run triage on an issue                                    |
| `/fs-code`     | Generate code for a triaged issue                         |
| `/fs-review`   | Run review on a PR                                        |
| `/fs-fix`      | Fix issues flagged in a review                            |
| `/fs-fix-stop` | Disable fix agent for a PR (adds `fullsend-no-fix` label) |

### QE cover

[QE cover](../.github/workflows/fullsend-qe-cover.yml) is the testing
counterpart of a dev pull request. When a same-repo pull request opens against
an enrolled workspace, it dispatches the `qe-cover` agent. The agent adds the
cheapest missing tests and the host script opens a pull request stacked on the
dev branch. Product code stays on the dev pull request.

A browser spec is a second pull request in
`redhat-developer/rhdh-plugin-export-overlays`, and only when a unit,
component, or integration test cannot catch the failure. That push uses
`RHDH_BOT_TOKEN`. Without the token, the dev pull request gets a comment
instead of an overlay pull request.

The command is `/qe-cover`, not `/fs-qe`. `fullsend.yaml` sends unknown
`/fs-*` comments on a pull request to review. `/qe-cover` from a write user,
or the pull request author, runs the same dispatch on demand. Add the
`fullsend-no-qe` label to skip a pull request. Renovate, Dependabot, drafts,
forks, and pull requests that already have an open stacked test pull request
are left alone.

### Jira pilot for RHDH AI and Plugins

The [Jira poll workflow](../.github/workflows/fullsend-poll-jira.yml) checks
every five minutes for `/fs-triage` and `/fs-code` comments on RHIDP work
items. Fullsend checks the command author's Jira project role. The existing
GitHub Fullsend commands are unchanged.

Each Jira query requires all of these gates:

- Project: `RHIDP`.
- Jira `Team` is RHDH AI or Plugins, selected by `cf[10001]` and the Atlassian team ID.
- Label: `fullsend` (agent opt-in).
- Status category is not Done.

Add the `fullsend` label to an eligible Jira work item before posting a
command. `/fs-triage` does not automatically start coding; use `/fs-code`
explicitly when implementation is ready. Grillme and spec commands are not
part of this Jira pilot.

To expand the cohort, add a project/team pair to the `poll_project` calls in
the workflow. Keep the `fullsend` opt-in label for each cohort.

Configure the Actions variable `JIRA_BASE_URL` and secrets
`FULLSEND_JIRA_TOKEN` and `FULLSEND_JIRA_EMAIL`. The workflow also accepts
the existing `JIRA_TOKEN` and `JIRA_USER_EMAIL` names as fallbacks. For
GitHub-origin CVE reviewer runs (`/fs-cve-pr-review` / `cve-fix`), those
values are passed to host scripts via `FULLSEND_GITHUB_RUNNER_SECRETS` under
`JIRA_API_TOKEN` / `JIRA_API_EMAIL` (do not put reserved `JIRA_TOKEN` /
`JIRA_USER_EMAIL` in that JSON — fullsend >= 0.57 refuses them; see
[BYOA host-side secrets](https://github.com/fullsend-ai/fullsend/blob/v0.57.1/docs/guides/user/bring-your-own-agent.md#pass-secrets-to-host-side-scripts-github)).
Existing Fullsend GCP and mint credentials are also required for the
downstream agents. The RHDH AI team ID comes from Parasol's poller for
`https://stage-redhat.atlassian.net`; verify the ID if `JIRA_BASE_URL` points
to a different Jira instance.

## CVE schedule (Dependabot lockfile bumps)

The [Fullsend CVE schedule](../.github/workflows/fullsend-cve-schedule.yml) workflow is a sibling of the event shim (not wired into `fullsend.yaml`). It plans a **workspace × base** matrix, runs the `cve-bump` agent per cell, and opens `chore/<workspace>-cve-bumps-<base>` PRs (`…-main`, `…-release-2.1`, …).

### Trigger

| Trigger  | Detail                                                                                |
| -------- | ------------------------------------------------------------------------------------- |
| Schedule | Mondays `08:00` UTC (`0 8 * * 1`)                                                     |
| Manual   | Actions → **Fullsend CVE schedule** (`workspace`, `bases`, `issue_number`, `dry_run`) |

Concurrency group `fullsend-cve-schedule` does not cancel in-progress runs.

### Queue / work selection

There is no external queue. [`plan-cve-matrix.cjs`](../.fullsend/rhdh/scripts/plan-cve-matrix.cjs) builds the run set from:

1. `bases` / `workspaces_by_base.<base>` / `skip` in [`.fullsend/rhdh/cve-schedule.yaml`](../.fullsend/rhdh/cve-schedule.yaml) (each base has its own allowlist; no shared `workspaces:` list). Derive each allowlist from that base’s [`catalog-index/index.json`](https://gitlab.cee.redhat.com/rhidp/rhdh-plugin-catalog/-/blob/main/catalog-index/index.json) in `rhidp/rhdh-plugin-catalog` (switch the GitLab branch to `main` / `release-2.1` / …), keep `cost-management` even when absent from the index, and omit `noop` / `repo-tools` via `skip`
2. Open Dependabot alerts (requires repo secret `RHDH_SECURITY_BOT_TOKEN` with **Dependabot alerts: read**)
3. Skip a cell when an open PR already exists on that head+base (or one labeled `fullsend-cve-failed`)
4. Ensure a tracking issue labeled `package-impact-report`

Per-workspace alert JSON is uploaded as the `cve-schedule-alerts` artifact (not embedded in matrix output). Cells always run **serially** (`max-parallel: 1` in the workflow) with concurrency `fullsend-cve-<workspace>-<base>`. Empty `bases` plans every schedule base in one run; optional `bases=` / `workspace=` inputs only narrow the matrix.

### How PRs are opened

1. Each matrix cell dispatches Fullsend `cve-bump` (`role: coder`).
2. Pre-script loads the workspace alert artifact and checks out `chore/<workspace>-cve-bumps-<base>` from that base.
3. The agent classifies / bumps the lockfile and writes `cve-result.json` (it does not push or open the PR). Sandbox sets `YARN_ENABLE_SCRIPTS=false` so lockfile bumps skip native postinstalls (PR CI still does a full install).
4. Post-script pushes with `--force-with-lease`. If an open PR already exists for that head, it re-applies labels (and `do-not-merge/hold` on **main**) and exits; otherwise it runs `gh pr create` (labels `fullsend-cve`, `workspace/<ws>`), holds **main** PRs with `do-not-merge/hold` (merge z-stream first), and comments on the tracking issue.
5. The schedule summary job posts selected / skipped cells to the same issue.

Ops: set `RHDH_SECURITY_BOT_TOKEN` before relying on the Monday cron. First enablement: `dry_run=true`, then a single-`workspace` dispatch.

## Coexistence with PR Agent

rhdh-plugins already has [PR Agent](https://github.com/Codium-ai/pr-agent) configured (`.pr_agent.toml`). Both agents run independently:

- **PR Agent** — runs on all PRs across the entire repo
- **Fullsend Review** — listens for label events on same-repository PRs touching enrolled workspaces

This parallel setup allows comparing review quality. Neither blocks the other. PR Agent configuration is not modified.

## How to expand review to more workspaces

Add paths to the `paths` filter in `.github/workflows/fullsend.yaml`:

```yaml
on:
  pull_request:
    types: [labeled, unlabeled]
    paths:
      - 'workspaces/scorecard/**'
      - 'workspaces/your-new-workspace/**' # add here
```

To enable review for ALL workspaces, remove the `paths` filter entirely.

The `paths` filter applies to PR label events. Slash commands remain available across the repository.

## Authorization model

### Slash command auth gate

The dispatcher checks repository permissions and applicable ownership rules for each command.

### CODEOWNERS protection

The `.fullsend/` directory and Fullsend workflows (`fullsend.yaml`, `fullsend-poll-jira.yml`, `fullsend-cve-schedule.yml`) are protected via CODEOWNERS, requiring `@redhat-developer/rhdh-plugins-maintainers` / `@redhat-developer/rhdh-fullsend` approval. This prevents agents from modifying their own configuration.

### GitHub branch protection

`require_code_owner_reviews: true` on the default branch ensures CODEOWNERS rules are enforced. This is the actual merge safety layer — independent of fullsend.

### Inference authentication

Fullsend uses GCP Workload Identity Federation (WIF) to authenticate GitHub Actions runs against Vertex AI. The WIF provider is scoped to this specific repo. Credentials are stored as GitHub secrets, not in committed files.

## Configuration files

| Path                                          | Purpose                                                                                              |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `.fullsend/config.yaml`                       | Declares enabled agents/roles (triage, code, review, fix, cve-bump, …)                               |
| `.fullsend/rhdh/cve-schedule.yaml`            | Per-base allowlists (`workspaces_by_base`) / skip / bases for the CVE schedule planner               |
| `.fullsend/customized/`                       | Scaffold for future agent customization (agents, harness, policies, schemas, env, scripts, skills)   |
| `.github/workflows/fullsend.yaml`             | Event shim — routes GitHub events to fullsend's reusable workflows, with auth gate on slash commands |
| `.github/workflows/fullsend-cve-schedule.yml` | Weekly Dependabot CVE bump fan-out (`cve-bump` → lockfile PR)                                        |

## Debugging

### Layer 1: Workflow logs

```bash
gh run list --workflow=fullsend.yaml --repo redhat-developer/rhdh-plugins
gh run view <run-id> --repo redhat-developer/rhdh-plugins --log
```

### Layer 2: Agent transcripts

```bash
gh run download <run-id> --repo redhat-developer/rhdh-plugins -n transcript
```

### Layer 3: Sandbox logs

Available in the workflow run logs under the sandbox creation step. Look for `fullsend run` output.

### Common issues

| Symptom                               | Likely cause                                              |
| ------------------------------------- | --------------------------------------------------------- |
| Slash command ignored                 | Commenter lacks permission to run the command             |
| Review doesn't trigger                | PR comes from a fork or touches no enrolled workspace     |
| CVE schedule plan fails on alerts     | Missing or under-scoped `RHDH_SECURITY_BOT_TOKEN` secret         |
| CVE cell skipped                      | Open PR already on `chore/<workspace>-cve-bumps-<base>`   |
| 403 from mint                         | Repo not in mint's `ALLOWED_ORGS` — contact fullsend team |
| `aiplatform.endpoints.predict` denied | WIF IAM binding missing on GCP project                    |
| Agent produces no output              | Check transcript artifact for agent errors                |

## Reference

For a comprehensive deep-dive into fullsend agents, customization, and debugging, see the [fullsend-agents.md](https://github.com/redhat-developer/rhdh-agentic/blob/main/docs/fullsend-agents.md) in rhdh-agentic.
