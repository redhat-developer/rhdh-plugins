---
'@red-hat-developer-hub/backstage-plugin-scorecard': patch
---

Fix entity scorecard card title and description truncation in narrow masonry columns by letting the header and description use the card content width (`minWidth: 0`) instead of a fixed 316px minimum, while keeping the one-line title and two-line description clamp with tooltips unchanged.
