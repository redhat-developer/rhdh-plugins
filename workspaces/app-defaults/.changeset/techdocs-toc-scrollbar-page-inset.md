---
'@red-hat-developer-hub/backstage-plugin-app-defaults': patch
---

Prevent the TechDocs ToC scrollbar from overlapping the page scrollbar (RHDHBUGS-4159). On TechDocs pages the scrollport now runs to the viewport edge, keeping the content inset on whichever wrapper hosts TechDocs (`<main>` or an NFS BUI container), so the ToC scrollbar stays grabbable.
