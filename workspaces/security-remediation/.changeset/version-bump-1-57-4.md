---
'@red-hat-developer-hub/backstage-plugin-security-remediation': minor
'@red-hat-developer-hub/backstage-plugin-security-remediation-backend': minor
'@red-hat-developer-hub/backstage-plugin-security-remediation-common': minor
---

Backstage version bump to v1.57.4

Pins `@backstage/cli-node` to `0.3.5` for local development on Node.js 22.
`@backstage/cli-node@0.3.6`, shipped with Backstage 1.57, registers the node
transform through `Module.registerHooks()`. On Node.js 22.18+ that path compiles
workspace `.ts` sources with the built-in type stripper instead of the SWC hook,
so `yarn start` fails with `SyntaxError: Unexpected token 'export'` when the
backend dynamically imports a plugin entry point. The pin restores the async
hook registration used before 1.57. Drop it once development moves to Node.js
24, which is the runtime Backstage 1.57 supports.
