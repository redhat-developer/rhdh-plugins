---
'@red-hat-developer-hub/backstage-plugin-adoption-insights': patch
---

No-op patch release so adoption-insights 1.2.1 can be published from main. The 1.2.0 Version Packages release (PR #5557) merged without the Release workflow ever running, so npm still serves 1.1.1 and downstream consumers (the plugin catalog index) are blocked waiting for a published 1.2.x. This changeset carries no code change: 1.2.1 is 1.2.0's content plus this release marker.

https://redhat.atlassian.net/browse/RHIDP-20604
