# test-plugins

Workspace for RHDH test / fixture plugins used to exercise other plugins in
isolation (for example global-header contributions and theme/UI component
fixtures).

## Packages

| Package                                                      | Role                                       |
| ------------------------------------------------------------ | ------------------------------------------ |
| `@red-hat-developer-hub/backstage-plugin-global-header-test` | Fixture UI for global-header contributions |
| `@red-hat-developer-hub/backstage-plugin-bcc-test`           | Backstage Core Components fixture pages    |
| `@red-hat-developer-hub/backstage-plugin-bui-test`           | Backstage UI (BUI) fixture pages           |
| `@red-hat-developer-hub/backstage-plugin-mui4-test`          | Material UI v4 fixture pages               |
| `@red-hat-developer-hub/backstage-plugin-mui5-test`          | Material UI v5 fixture pages               |
| `@red-hat-developer-hub/backstage-plugin-qe-theme`           | QE dynamic theme loading fixture           |

`packages/app` + `packages/backend` host the fixture plugins together for
local demos (`app-config.yaml` uses `packages: all`). Theme Light/Dark
accessibility e2e runs in **app-defaults** (`e2e-tests/custom-theme.spec.ts`),
not here.

## Development

```bash
cd workspaces/test-plugins
yarn install
yarn start
```

Or start a single plugin:

```bash
yarn workspace @red-hat-developer-hub/backstage-plugin-global-header-test start
# or
yarn workspace @red-hat-developer-hub/backstage-plugin-bcc-test start
```
