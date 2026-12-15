# @red-hat-developer-hub/backstage-plugin-homepage-common

## 0.8.0

### Minor Changes

- 2692c50: Backstage version bump to v1.57.4

## 0.7.0

### Minor Changes

- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

## 0.6.0

### Minor Changes

- 5f73bdc: Backstage version bump to v1.54.6

## 0.5.0

### Minor Changes

- a98b8cd: Backstage version bump to v1.54.0

## 0.4.0

### Minor Changes

- a6fced5: Backstage version bump to v1.52.1

## 0.3.0

### Minor Changes

- 0186e63: Add `unless` exclusion block and `tags` for RBAC conditional policy filtering to homepage default widgets.

  `unless` is the denylist counterpart to `if` — it uses the same shape (`users`, `groups`, `permissions`) and hides a widget when any condition matches. Deny wins over `if`, and on group nodes it prunes the entire subtree.

  `tags` is an optional string array on leaf nodes (e.g. `['admin', 'developer']`) used with the new `HAS_TAG` permission rule for RBAC conditional filtering. Widgets without tags bypass tag-based filtering.

## 0.2.1

### Patch Changes

- a25f33d: Renamed the frontend homepage plugin from `@red-hat-developer-hub/backstage-plugin-dynamic-home-page` to `@red-hat-developer-hub/backstage-plugin-homepage` for consistency with the sibling `homepage-backend` and `homepage-common` packages.

## 0.2.0

### Minor Changes

- 1aa10e7: Backsatge version bump to v1.51.0

## 0.1.2

### Patch Changes

- faf1cbd: Make default widgets response optional when no widgets are configured, so that no widget is shown when no conditional widget can be shown.

## 0.1.1

### Patch Changes

- 5148408: Migrated to Jest 30 as required by @backstage/cli 0.36.0.

## 0.1.0

### Minor Changes

- a5a1846: Homepage default content is now resolved through a new backend with RBAC, widget-oriented configuration, and translated titles. Bumps `@red-hat-developer-hub/backstage-plugin-theme` to `^0.14.1`.

  **`@red-hat-developer-hub/backstage-plugin-dynamic-home-page`**

  - Load default widgets from the homepage backend API (permission-aware), with a frontend API client and hooks.

  **`@red-hat-developer-hub/backstage-plugin-homepage-backend` and `@red-hat-developer-hub/backstage-plugin-homepage-common`**

  - Initial release: backend resolves default widgets using user context, `if` conditions; shared types and permission definitions live in homepage-common.
