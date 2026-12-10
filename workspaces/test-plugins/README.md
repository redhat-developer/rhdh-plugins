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
local/e2e runs (`app-config.yaml` uses `packages: all`).

## E2E

Fixture-page accessibility under Light/Dark themes (BCC / BUI / MUI v4 / MUI v5
× Light/Dark with hard axe asserts). CI runs Playwright when
`playwright.config.ts` is present.

```bash
cd workspaces/test-plugins
yarn install
yarn test:e2e
```

The suite lives in
`packages/app/e2e-tests/fixture-pages-a11y.spec.ts` (“Verify accessibility of
the test pages”). Keep BCC / BUI / MUI nav titles and tab labels stable; the
test asserts them (for example BCC `Card example`, BUI `Card Example`).

Theme shell / picker / font checks for the RHDH theme itself remain in
**app-defaults** (`e2e-tests/custom-theme.spec.ts`).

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
