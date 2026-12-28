# @red-hat-developer-hub/translations-cli

## 0.5.1

### Patch Changes

- c36a052: Docs-only: point TESTING.md examples at cli-modules / app-defaults after the
  global-header and translations migrations. No package release needed.
- 2c64baa: Upgrade `glob` from v8 to v14, in line with Backstage, and drop the `@types/glob` dev dependency because glob v14 ships its own types. File discovery results are still sorted explicitly, so output order does not change.

## 0.5.0

### Minor Changes

- 6a86329: Moved the translations-cli package from `workspaces/translations` into
  `workspaces/cli-modules`.

  Carries the queued Backstage v1.56.4 minor bump
  that was pending as `workspaces/translations/.changeset/version-bump-1-56-4.md`
  before the workspace move (plugins from that changeset are archived).

## 0.4.0

### Minor Changes

- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

## 0.3.0

### Minor Changes

- 71cd222: Backstage version bump to v1.54.6

## 0.2.0

### Minor Changes

- 772a1a6: Backstage version bump to v1.52.1

## 0.1.0

### Minor Changes

- 36f1834: Backstage version bump to v1.49.3

## 0.0.2

### Patch Changes

- 80e6605: Replaced vitest with backstage-cli package test command

## 0.0.1

### Patch Changes

- 8ada47f: Initial version of the RHDH translations-cli.
