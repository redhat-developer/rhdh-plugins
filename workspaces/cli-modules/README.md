# cli-modules

<<<<<<< HEAD
This workspace contains CLI modules and developer CLI tools for
[Red Hat Developer Hub (RHDH)](https://developers.redhat.com/rhdh).

## Packages

- `@red-hat-developer-hub/translations-cli` — TMS-oriented CLI for translation
  workflows (`packages/translations-cli`)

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
=======
This workspace contains CLI modules for [Red Hat Developer Hub (RHDH)](https://developers.redhat.com/rhdh).
The first module adds [Rsdoctor](https://rsdoctor.rs) bundle analysis and gzip size-budget
checks to `backstage-cli`.

## Packages

- [`cli-module-rsdoctor`](./packages/cli-module-rsdoctor/README.md) — CLI module
  that registers `backstage-cli rsdoctor` (`build`, `start`, `analyze`,
  `check`, `diff`).

## Getting Started

To start the app, run:

```sh
yarn install
yarn start
```

To generate knip reports for this app, run:

```sh
yarn backstage-repo-tools knip-reports
```

See the [cli-module-rsdoctor README](./packages/cli-module-rsdoctor/README.md)
for the full command reference and budget configuration.
>>>>>>> 0ada9184f (rebased and addressed fullsend review comments)
