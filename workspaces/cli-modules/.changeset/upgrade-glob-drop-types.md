---
'@red-hat-developer-hub/translations-cli': patch
---

Upgrade `glob` from v8 to v14, in line with Backstage, and drop the `@types/glob` dev dependency because glob v14 ships its own types. File discovery results are still sorted explicitly, so output order does not change.
