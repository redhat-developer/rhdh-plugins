---
'@red-hat-developer-hub/backstage-plugin-app-defaults': minor
---

Add optional `app.defaultThemeMode` so admins can set the org default Appearance theme for users who have not saved a preference. Saved localStorage preferences still win; `auto`, unset, or unknown theme ids keep the OS-preference product fallback.
