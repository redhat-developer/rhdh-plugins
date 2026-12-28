# cli-modules

This workspace contains CLI modules and developer CLI tools for
[Red Hat Developer Hub (RHDH)](https://developers.redhat.com/rhdh).

## Packages

- [`@red-hat-developer-hub/cli-module-rsdoctor`](./packages/cli-module-rsdoctor/README.md)
  — published CLI module that registers `backstage-cli rsdoctor` (`build`,
  `start`, `analyze`, `check`, `diff`) for [Rsdoctor](https://rsdoctor.rs)
  bundle analysis and gzip size-budget checks. Install it as a root
  `devDependency` in any Backstage workspace to use the commands.
- `@red-hat-developer-hub/translations-cli` — TMS-oriented CLI for translation
  workflows (`packages/translations-cli`)

## Getting Started

```sh
yarn install
```

Try Rsdoctor against the test plugin in this workspace:

```sh
yarn build:rsdoctor
yarn rsdoctor:check
yarn rsdoctor:analyze
```

To generate knip reports for this workspace, run:

```sh
yarn backstage-repo-tools knip-reports
```

See the [cli-module-rsdoctor README](./packages/cli-module-rsdoctor/README.md)
for install instructions, the full command reference, budget configuration,
and a `CI=true` pipeline example.

## English SOT (translation deltas)

English Source of Truth baselines for TMS delta comparison live next to the
CLI at `packages/translations-cli/sot/`:

- `backstage-en.json`
- `community-plugins-en.json`
- `rhdh-en.json`
- `rhdh-plugins-en.json`

These are process artifacts (not runtime catalogs). Compare a new extraction
against them to detect new keys and changed English values before uploading
deltas to TMS. They previously lived under `workspaces/translations/sot/`.

```sh
cd workspaces/cli-modules
yarn install
yarn workspace @red-hat-developer-hub/translations-cli build
yarn workspace @red-hat-developer-hub/translations-cli start --help
```
