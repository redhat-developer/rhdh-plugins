---
'@red-hat-developer-hub/backstage-plugin-bulk-import': minor
---

Show in-product Missing Configuration guidance when SCM integrations are present without matching `auth.providers` for the active `auth.environment`, instead of opening a broken OAuth login that fails with a raw 404. In mixed GitHub/GitLab setups the approval-tool selector stays visible so users can switch back to a working provider; guidance appears in the table content for the selected tool only.

Upgrade note: Bulk Import now treats a usable `auth.providers.<github|gitlab>.<auth.environment>.clientId` as required alongside the matching `integrations` entry. The plugin config schema exposes that `clientId` to the frontend (OAuth client IDs are public; secrets remain backend-only) so the UI can detect the misconfiguration.
