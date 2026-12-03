# cli-modules

This workspace hosts Backstage CLI modules. The first
module adds [Rsdoctor](https://rsdoctor.rs) bundle analysis and gzip size-budget
checks to `backstage-cli`.

## Packages

- [`cli-module-rsdoctor`](./packages/cli-module-rsdoctor/README.md) — CLI module
  that registers `backstage-cli rsdoctor` (`build`, `start`, `analyze`,
  `check`, `diff`).

## Plugins

- \[plugin-backend](./plugins/plugin-backend/README): Backend plugin that provides...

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
