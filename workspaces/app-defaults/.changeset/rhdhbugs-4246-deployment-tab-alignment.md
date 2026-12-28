---
'@red-hat-developer-hub/backstage-plugin-app-defaults': patch
---

Align the Deployment entity header tab with adjacent tabs (RHDHBUGS-4246)

The Deployment tab renders as a header-nav group dropdown (`HeaderNavTabGroup` via `@backstage/ui`) while neighboring tabs render as plain links; its default MenuTrigger pill styling put it on a different vertical baseline. The header nav list now shares a common flex baseline and the group trigger is normalized to transparent pill-less inline-flex so all entity header tabs sit on the same line.
