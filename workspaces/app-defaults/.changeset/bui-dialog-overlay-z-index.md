---
'@red-hat-developer-hub/backstage-plugin-app-defaults': patch
---

Raise BUI dialog overlay z-index to 1300 in `component-overrides.css` so modals stack above the docked application drawer and other shell chrome at 1200–1300. Masthead-specific overlay offsets in `createComponents` remain unchanged; overlay z-index is no longer duplicated there.
