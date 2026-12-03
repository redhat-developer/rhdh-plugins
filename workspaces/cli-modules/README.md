# cli-modules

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
