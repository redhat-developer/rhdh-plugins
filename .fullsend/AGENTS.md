# Fullsend instructions

Before working under `workspaces/`, invoke the `rhdh-workspace` skill.

CVE dependency-bump PR assessment is owned by the `cve-reviewer` harness
(`rhdh/harness/cve-review.yaml`): label `cve-fix` or comment
`/fs-cve-pr-review`. It stages Jira/CVE → GHSA floors, `yarn why -R`, and
`verification.json`, then posts an advisory PASS/FAIL/PARTIAL/ERROR comment.
It does not `/lgtm` or merge.

Dependency-update risk rating is owned by the `dependency-risk-rating`
harness (`rhdh/harness/dependency-risk-rating.yaml`): comment
`/fs-risk-rating` on any open pull request, forks included. The pre-script
stages PR metadata and base/head manifests (`pr-context.json`,
`pr-data.tar`) so the sandbox never calls GitHub; the agent runs the
`redhat-developer/rhdh-skills` `dependency-risk-rating` skill locally and
the post-script posts the rating as an advisory comment. It does not label,
review, or merge.

Run Jest tests non-interactively with `CI=true yarn test --watchAll=false`.
If Claude auto-backgrounds a verification command, invoke `TaskStop` before
finishing.

When creating a new package under `workspaces/`, run
`yarn backstage-cli repo fix --publish` at the repo root after the package
is set up. This syncs the `pluginPackages` arrays in sibling `package.json`
files and fixes alphabetical ordering. Verify the command succeeds before
committing. Then, in the workspace directory, run `yarn install` followed
by `yarn dedupe` to produce a clean, deduplicated lockfile. Include the
updated `yarn.lock` in your commit.

When rebasing a branch and encountering `yarn.lock` conflicts, do not
attempt incremental conflict resolution. Instead, revert `yarn.lock` to
the base branch version
(`git checkout origin/main -- workspaces/<workspace>/yarn.lock`), then
run `yarn install` followed by `yarn dedupe` in the workspace directory.
This produces a clean lockfile that incorporates both the base branch
dependencies and your changes.

When creating a changeset, select the bump level based on the change
type:

- `patch` for bug fixes, refactors, chores, and internal improvements
  with no user-facing behavior change.
- `minor` for new features or capabilities visible to plugin consumers.
- `major` for breaking API changes that affect runtime behavior or
  remove existing capabilities (removed exports, narrowed types,
  removed required fields, dropped support).
- `minor` is also acceptable for additive or widening type changes
  on `@public` interfaces that maintain runtime/JSON compatibility
  (new optional or required fields on response types, type widening
  from `string` to `string | null`). These changes are TypeScript
  compile-time breaking but runtime-compatible.

Match the bump level to the issue's stated intent (title prefix,
constraints), not the size of the diff.

QE cover owns the follow-up test pull request for an open dev change. The
`qe-cover` agent, dispatched by `.github/workflows/fullsend-qe-cover.yml`,
adds only the cheapest missing tests and stacks that pull request on the dev
branch. Do not fold that follow-up into a product commit. A browser spec is
opened separately in `rhdh-plugin-export-overlays` when in-process tests
cannot catch the failure. `fullsend-no-qe` skips that dispatch.
