# Translations workspace

This workspace now hosts only `@red-hat-developer-hub/translations-cli`, the
TMS-oriented CLI for translation workflows.

The translations frontend API, translations backend, and translations-test
plugin moved into the RHDH foundation stack:

- https://github.com/redhat-developer/rhdh/tree/main/plugins/translations
- https://github.com/redhat-developer/rhdh/tree/main/plugins/translations-backend
- https://github.com/redhat-developer/rhdh/tree/main/plugins/translations-test

See [ADR-0006 in RHDH](https://github.com/redhat-developer/rhdh/blob/main/docs/adr/0006-translations-in-foundation-stack.md).

## CLI

```sh
cd workspaces/translations
yarn install
yarn workspace @red-hat-developer-hub/translations-cli build
yarn workspace @red-hat-developer-hub/translations-cli start --help
```

Historical plugin source (before the RHDH move) is tagged at
[`@red-hat-developer-hub/backstage-plugin-translations@0.7.0`](https://github.com/redhat-developer/rhdh-plugins/tree/%40red-hat-developer-hub%2Fbackstage-plugin-translations%400.7.0/workspaces/translations)
(see also [ARCHIVED_WORKSPACES.md](../../ARCHIVED_WORKSPACES.md)).
