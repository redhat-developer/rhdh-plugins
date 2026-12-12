# CI/CD Workflows

## [ci.yml](./ci.yml)

Triggered on pull requests, this workflow runs tests on workspaces that have changes, plus repository-wide checks (for example Material UI v4 enforcement). Once all checks pass successfully, the pull request can be merged.

## [release_workspace.yml](./release_workspace.yml)

Handles the release process for a specific workspace from a specified branch (default: `main`). Automatic publishing requires both a package version bump and a push from merging that workspace's `Version Packages (<workspace>)` PR authored by `rhdh-bot` from `changesets-release/<workspace>/main`. Other pushes that bump versions do not publish. The explicit `force_release` input remains available for manual releases. If there is no version bump, the workflow updates the Version Packages PR from pending changesets. For more details, see the [Changesets documentation](https://github.com/changesets/changesets).

Automatic release checks and publication check out the triggering commit, not a moving branch. A SHA guard before npm publication rejects an unexpected checkout. Manual runs still check out the selected input branch.

Publishing uses npm trusted publishing (GitHub Actions OIDC), without `RHDH_NPM_TOKEN`. Configure each published package on npm with `redhat-developer/rhdh-plugins` and the calling workflow filename `release.yml` for automatic main releases. For direct manual dispatches of the reusable workflow, also configure `release_workspace.yml`. The caller and reusable publish job both grant `id-token: write`; publishing fails closed if the package has no matching trusted publisher. Configure and validate each connection with a successful publish within npm's two-day window before relying on it.

After a successful automatic release, calls [update-overlays.yml](./update-overlays.yml) to request an overlays update and comment its PR link on the merged Version Packages PR. Forced manual releases do not trigger this follow-up.

## [backport.yml](./backport.yml)

Creates a backport pull request when a pull request merged into `main` has one backport label. Comment exactly one of `/backport release-2.1`, `/backport release-1.10`, or `/backport release-1.9` on the pull request before it is merged. The 2.x label targets the repository-wide branch directly, such as `release-2.1`. The 1.9 and 1.10 labels require exactly one PR `workspace/<name>` label (not a branch) to select a legacy per-workspace branch such as `release-1.10/orchestrator`. The workflow creates the release label when needed, cherry-picks all commits from the source pull request, and opens a pull request for normal review. Missing release branches are reported and skipped; ambiguous release or workspace labels fail explicitly. Resolve cherry-pick conflicts manually on a branch based on the target release branch.

## [release_workspace_version.yml](./release_workspace_version.yml)

Handles prior-version releases. Backport pull requests for legacy 1.10-and-earlier lines target a per-workspace branch such as `release-1.10/orchestrator`. From `release-2.1` onwards, they target a repository-wide `release-x.y` branch such as `release-2.1`. A `workspace/<workspace>` branch is not a valid backport target; neither is `release-2.1/<workspace>`.

The same release process applies to both branch layouts:

1. Cherry-pick the fix onto a branch based on the appropriate release branch, include a changeset for published package changes, and merge the backport pull request after review and CI. Do not bump `package.json` versions manually. This merge does not publish to npm.
2. The workflow opens a separate `Version Packages` pull request for each affected workspace, from `maintenance-changesets-release/release-x.y/<workspace>`. A leftover branch with that name from a previous cycle must be deleted before the workflow can open a new PR. For legacy branches, the workspace comes from the target branch; for repository-wide branches, the workflow detects affected workspaces from the merged PR.
3. Merge the `Version Packages` PR authored by `rhdh-bot` to publish that workspace with the `maintenance` npm dist-tag and create its Git tag. Closing it without merging does not publish.

Both maintenance publish jobs check out and verify the triggering SHA before publication. They use npm trusted publishing without `RHDH_NPM_TOKEN`: configure each published package for the `release_workspace_version.yml` workflow on npm. The configuration is per workflow filename, not per release branch, and must be validated by a successful publish within npm's two-day window. Successful maintenance releases also call [update-overlays.yml](./update-overlays.yml). The overlays target is the matching `release-x.y` branch, including when the source branch is the legacy `release-1.x/<workspace>` layout.

For `yarn.lock`-only fixes without plugin code changes, no changeset or npm release is needed; update the corresponding overlays `source.json` `repo-ref` instead. See [Backporting patches](../../CONTRIBUTING.md#backporting-patches-prior-release-lines) for the full procedure, including the follow-up `CHANGELOG` PR to `main`.

## [update-overlays.yml](./update-overlays.yml)

Reusable post-release workflow; it has no manual or pull-request trigger. It runs only in `redhat-developer/rhdh-plugins`, after the caller's publish and tag jobs succeed. The helper in `scripts/ci/update-overlays.js`:

1. Resolves the exact merged, bot-authored Version Packages PR from the release commit.
2. Skips the workspace with a warning when its `backstage.json` version is on a newer minor than overlays `versions.json` on the target branch. Overlays never selects such a release, so it is picked up once overlays moves to that Backstage version.
3. Waits up to 10 minutes until the npm registry lists every public package version at the release commit. `npm publish` returns before the registry shows new versions, and overlays discovery that runs too early keeps the previous commit.
4. Dispatches overlays' existing `update-plugins-repo-refs.yaml` workflow from `main`, scoped to the released workspace and matching target branch. If an update PR already exists, passes `pr-to-update` to refresh it.
5. Waits up to 30 minutes for an open or merged overlays PR whose `source.json` references this repository and the release commit. It also accepts a newer commit only when GitHub confirms that it descends from this release and is the merge of a bot-authored Version Packages PR for the same workspace and source branch. The comment identifies the original published commit and explains when overlays tracks a newer release commit. Foreign, unrelated, diverged, and unverified source refs are not accepted.

Each successful publish retains its own follow-up; the reusable workflow has no shared concurrency group that could replace an older pending job. If releases A, B, and C overlap and overlays coalesces their updates into C, all three Version Packages PRs can receive the verified C overlays link. A cancelled dispatch or a successful run with no matching PR does not immediately discard its follow-up: it continues looking for an exact or verified newer release PR within the polling limit. The one exception is a completed run whose `Update Branches / Update` job was skipped (for example, the workspace is below the branch's Backstage floor): it can no longer produce the PR, so the follow-up stops immediately with that warning and leaves the release to a later discovery run. Reruns reuse matching PRs and do not duplicate the same release's link to the same overlays PR.

Workspaces missing from overlays or owned by a different upstream are skipped with a warning. The follow-up never fails the release: packages are already on npm, so every problem, including failed, cancelled, no-op, and timed-out overlays updates, is reported as a warning in the job annotations and summary, with the overlays run URL where one exists. The job also sets `continue-on-error`. The scheduled overlays discovery usually picks up a missed release later; inspect the warning and linked overlays run if it does not. A link can be posted as soon as the matching PR exists; the overlays workflow's subsequent publish checks remain separate.

### Prerequisites and rollout

- The existing `RHDH_BOT_TOKEN` must have **Actions: read/write**, **Contents: read**, and **Pull requests: read** on `redhat-developer/rhdh-plugin-export-overlays`, plus **Contents: read** and **Pull requests: read/write** on `redhat-developer/rhdh-plugins`. A classic PAT needs `repo` scope and access to both repositories. The default repository-scoped `GITHUB_TOKEN` cannot perform this cross-repository dispatch.
- Install the companion overlays concurrency change before enabling this caller: group discovery runs by workspace and target branch so different workspaces cannot cancel one another. Include the PR number for explicit refreshes so retrying the same PR can supersede its previous refresh.
- Backport this workflow, its helper, and the caller changes together to each source release branch where automatic propagation is needed. The helper is checked out at the triggering commit, not from a moving `main` branch.
- Dispatch requests use GitHub REST API version `2026-03-10`, which returns the new workflow run ID. No run is selected by a timestamp or by searching for the latest run.

Local checks cover workflow syntax (`actionlint`), helper linting (ESLint), and formatting (Prettier). Live cross-repository verification requires an approved test setup. Do not dispatch production updates or publish packages for local validation.

## Bootstrap new npm packages

npm requires a package name to exist before it can have a trusted publisher. For an unpublished public package in any workspace, [prepare-npm-bootstrap.yml](./prepare-npm-bootstrap.yml) builds a prerelease tarball **without npm credentials or publishing**. It selects only packages absent from npm, from an open bot-authored `Version Packages (<workspace>)` PR or its merged release commit, then packs them in dependency order from the exact approved source SHA. The tarballs and a manifest with hashes are available as a seven-day Actions artifact. The workflow also accepts `workflow_call` for preparation, but the interactive maintainer helper currently verifies and accepts only successful `workflow_dispatch` runs from `main`.

Once the workflow and scripts are merged to `main`, dispatch with **one** source input:

```bash
# Preferred: approved bot Version Packages PR before it merges.
gh workflow run prepare-npm-bootstrap.yml --ref main \
  -f workspace=<workspace> -f pr_number=<bot-pr-number>

# Recovery after an already-merged release fails (boost PR #5693):
gh workflow run prepare-npm-bootstrap.yml --ref main \
  -f workspace=boost -f release_sha=06b93298ae715c7d936878ebc9a055a1c92b02b8
```

To test preparation **locally before dispatching CI**, make a clean linked worktree of the approved release SHA. The command rejects the primary checkout and requires artifact output outside the worktree. From this repository's root, for the already-merged boost release:

```bash
BOOT=$(mktemp -d)
git worktree add --detach "$BOOT/source" 06b93298ae715c7d936878ebc9a055a1c92b02b8
(cd "$BOOT/source" && YARN_ENABLE_SCRIPTS=false yarn install --immutable)
(cd "$BOOT/source/workspaces/boost" && YARN_ENABLE_SCRIPTS=false yarn install --immutable)
node scripts/ci/prepare-npm-bootstrap.js --local \
  --root "$BOOT/source" --out "$BOOT/artifacts" \
  --workspace boost --sha 06b93298ae715c7d936878ebc9a055a1c92b02b8 \
  --pr 5693 --source-kind merged
RHDH_GH_BIN="$(realpath "$(command -v gh)")" \
RHDH_NPM_BIN="$(realpath "$(command -v npm)")" \
  node scripts/ci/bootstrap-npm-packages.js --workspace boost --artifact-dir "$BOOT/artifacts"
# --artifact-dir only previews and runs npm publish --dry-run; --apply is refused.
```

Preparation runs the same TypeScript, build, and Yarn pack steps as the release pipeline; it changes package versions only in the disposable worktree. The local artifacts remain for manual inspection. A local preview cannot authorize publication: the publishing helper requires a verified successful GitHub Actions artifact for `--apply`.

Check that the CI run succeeded and review its approved source commit. From a checkout containing `scripts/ci/bootstrap-npm-packages.js`, the maintainer previews the exact packages, hashes, dependencies, and `npm publish --dry-run` contents, then logs in personally and confirms the real publish. Select the trusted installations of `gh` and `npm` by absolute path; the helper does not look them up on `PATH`:

```bash
export RHDH_GH_BIN="$(realpath "$(command -v gh)")"
export RHDH_NPM_BIN="$(realpath "$(command -v npm)")"
# Inspect both resolved paths before continuing; do not use tools from the artifact directory.
node scripts/ci/bootstrap-npm-packages.js --workspace=<workspace> --run-id=<run-id>
npm login  # authorized maintainer; browser 2FA, not a CI secret
node scripts/ci/bootstrap-npm-packages.js --workspace=<workspace> --run-id=<run-id> --apply
# Review the list and type the exact PUBLISH <count> requested.
```

The intended stable `X.Y.Z` becomes `X.Y.Z-bootstrap.0`, published under a separate `bootstrap` npm tag, **not** `latest`. The helper refuses changed PR heads, unexpected package identities or hashes, already-existing nonmatching versions, and unresolved `workspace:` dependencies. Reruns skip only byte-identical bootstrap versions with the same tag. Public npm versions cannot normally be overwritten: publishing is a human-reviewed, irreversible operation. If the PR changed or merged since the artifact was prepared, prepare a new run. Nothing in CI receives npm publish credentials.

**Configure trust only when the stable OIDC release is ready**, not when the bootstrap is published. For each new package, an authorized maintainer configures `redhat-developer/rhdh-plugins` / `release.yml` with npm publish permission (for example, with `npm trust github <package> --file release.yml --repo redhat-developer/rhdh-plugins --allow-publish -y`, using npm CLI >= 11.15 and interactive 2FA). Review existing connections rather than replacing them blindly. Merge the Version Packages PR or retry its failed release so the stable version publishes through `release.yml` within two days of _creating that connection_. Prior-version `release_workspace_version.yml` trust is a separate connection and should be configured when a maintenance release is ready. An already-published bootstrap version does **not** validate either workflow. This preparation workflow is opt-in; the Version Packages comment below requests maintainer involvement for new package names.

## [remind-unvalidated-release.yml](./remind-unvalidated-release.yml)

On bot-authored `Version Packages (<workspace>)` PRs from this repository, checks only public packages whose `package.json` version changes in the PR (including newly added packages). It compares npm registry publication times with successful publish jobs from the corresponding workflow and target branch, using the version at the merged release commit. A main release cannot validate a prior-version release. It distinguishes packages absent from npm from existing packages with no confirmed workflow publish. For an absent package it asks the reviewer to ping `@rhdh-cope` in `#rhdh-plugins-ecosystem` on Slack to arrange a first bootstrap release using the workflow above. It updates its own existing comment when the package state changes, but never edits a human comment. The cutoff is supplied as an RFC 3339 UTC timestamp per base branch in the repository Actions variable `TRUSTED_PUBLISHING_CUTOVERS`, for example `{"main":"2026-11-26T12:00:00Z","release-2.1":"2026-11-27T09:00:00Z"}`. Set each entry to the time the token-free workflow reached that branch; omit branches that have not migrated yet. A branch without an entry is skipped with a notice. The workflow sparsely checks out only its helper from the trusted base commit with shallow history and reads PR manifests as data via GitHub API; it never executes PR code. It skips Actions queries when npm shows no post-cutover publish and stops paging runs as soon as all affected packages have been validated. This check assumes the token-free workflows are the only publish paths after the cutover.

The `Trusted publishing validation` job fails while a versioned package has no post-cutover npm publish through the matching release workflow. **Do not add it as a required check**: the first Version Packages PR may need to merge despite this failure to produce the first token-free release. Reviewers should make that decision explicitly. After the initial release, rerun the check on any still-open Version Packages PRs to refresh the result. Verify the first token-free publish and its package output before closing the rollout.

## [release.yml](./release.yml)

Responsible for releasing all workspaces in parallel by invoking the `release_workspace.yml` workflow for each workspace. It runs on the main branch whenever new changes are pushed. The workflow relies on `release_workspace.yml` to determine if a workspace requires publishing.

## [version_bump.yml](./version_bump.yml)

Handles version bumping for specific workspaces. It creates a new branch for the version bump, updates the necessary files, commits the changes, and creates a pull request to merge the updates into the main branch.
