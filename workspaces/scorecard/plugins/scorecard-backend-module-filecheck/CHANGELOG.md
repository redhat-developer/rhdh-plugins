# @red-hat-developer-hub/backstage-plugin-scorecard-backend-module-filecheck

## 1.4.0

### Minor Changes

- c5f857d: Backstage version bump to v1.57.1

### Patch Changes

- Updated dependencies [c5f857d]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.8.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.8.0

## 1.3.0

### Minor Changes

- 35e4256: Backstage version bump to v1.56.4

### Patch Changes

- Updated dependencies [35e4256]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.7.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.7.0

## 1.2.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@4.6.1
- @red-hat-developer-hub/backstage-plugin-scorecard-node@4.6.1

## 1.2.0

### Minor Changes

- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

### Patch Changes

- Updated dependencies [0a42ebd]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.6.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.6.0

## 1.1.7

### Patch Changes

- fc01181: Add local development harnesses and contributor guides for the Scorecard plugin, backend, and metric modules. Tests cover the drill-down namespace query, the collectors route, and New Frontend System plugin wiring. No runtime behavior change.
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.5.2
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.5.2

## 1.1.6

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@4.5.1
- @red-hat-developer-hub/backstage-plugin-scorecard-node@4.5.1

## 1.1.5

### Patch Changes

- dfcbf0d: Add missing `@public` release tags to all scorecard backend module exports and common types, and re-enable `ae-missing-release-tag` api-extractor warning.
- Updated dependencies [dfcbf0d]
- Updated dependencies [b8d8662]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.5.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.5.0

## 1.1.4

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@4.4.2
- @red-hat-developer-hub/backstage-plugin-scorecard-node@4.4.2

## 1.1.3

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@4.4.1
- @red-hat-developer-hub/backstage-plugin-scorecard-node@4.4.1

## 1.1.2

### Patch Changes

- 8c690d2: Remove unused package dependencies reported by knip. Add the missing `@backstage/config` dependency used by threshold config helpers.
- Updated dependencies [8c690d2]
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.4.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.4.0

## 1.1.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@4.3.1
- @red-hat-developer-hub/backstage-plugin-scorecard-node@4.3.1

## 1.1.0

### Minor Changes

- a7a1b4a: Backstage version bump to v1.54.6

### Patch Changes

- Updated dependencies [9c1936e]
- Updated dependencies [2bb0ec5]
- Updated dependencies [485fadb]
- Updated dependencies [befccc2]
- Updated dependencies [c380e6b]
- Updated dependencies [fea86e8]
- Updated dependencies [ff6683f]
- Updated dependencies [ecb789b]
- Updated dependencies [47ac76d]
- Updated dependencies [c7b7410]
- Updated dependencies [f3f71a5]
- Updated dependencies [a7a1b4a]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.3.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.3.0

## 1.0.2

### Patch Changes

- Updated dependencies [e486f80]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.2.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.2.0

## 1.0.1

### Patch Changes

- Updated dependencies [3af0fb2]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.1.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.1.0

## 1.0.0

### Major Changes

- 8c14679: **BREAKING**: Scorecard provider configuration now lives under top-level `scorecard.metricProviders` instead of `scorecard.plugins`. Provider IDs must be `<datasource>.<providerName>` (no longer equal to the datasource alone). Entity annotations for thresholds use now the full metric ID instead of provider ID.

  Thresholds from configuration are determined by the most specific setting (**metric > provider**):

  1. `metricProviders.<datasource>.<providerName>.metrics.<metricName>.thresholds`
  2. `metricProviders.<datasource>.<providerName>.thresholds`

  Config keys are local names (no datasource prefix). Entity annotations use the full metric ID:
  `scorecard.io/<metricId>.thresholds.rules.<key>`.

  Filecheck provider ID is now `filecheck.fileExistence`; files move under `options`:

  ```diff
   scorecard:
  -  plugins:
  -    filecheck:
  -      files:
  -        license: LICENSE
  -        codeowners: CODEOWNERS
  -      thresholds: ...
  -      schedule: ...
  +  metricProviders:
  +    filecheck:
  +      fileExistence:
  +        options:
  +          files:
  +            license: LICENSE
  +            codeowners: CODEOWNERS
  +        thresholds: ...
  +        schedule: ...
  ```

  Migration from the previous `scorecard.plugins` layout:

  ```diff
   scorecard:
  -  plugins:
  +  metricProviders:
       github:
         openPRs:
           schedule: ...
           thresholds: ...
  ```

### Patch Changes

- Updated dependencies [8c14679]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@4.0.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@4.0.0

## 0.3.1

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@3.0.1
- @red-hat-developer-hub/backstage-plugin-scorecard-node@3.0.1

## 0.3.0

### Minor Changes

- 50447ac: Backstage version bump to v1.52.0

### Patch Changes

- Updated dependencies [c7f89e7]
- Updated dependencies [50447ac]
- Updated dependencies [6ea1575]
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@3.0.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@3.0.0

## 0.2.1

### Patch Changes

- 7ead71c: Correct default threshold documentation and add missing threshold documentation in scorecard backend module READMEs to match provider code defaults.
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.8.1
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.8.1

## 0.2.0

### Minor Changes

- 8c85bd4: Backstage version bump to v1.51.1

### Patch Changes

- Updated dependencies [efb4c4f]
- Updated dependencies [8c85bd4]
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.8.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.8.0

## 0.1.11

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.9
- @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.9

## 0.1.10

### Patch Changes

- d37da53: **BREAKING**: Restrict filecheck metric collection to Component catalog entities by adding a kind: component catalog filter.

## 0.1.9

### Patch Changes

- 6699550: Custom thresholds for filecheck, openssf, and dependabot are now
  configurable. Custom threshold handling has been centralized in
  `scorecard-backend`, you can define custom thresholds under
  `scorecard.plugins.<providerId>.thresholds`. Provider IDs typically
  follow the format `<datasource>.<metric>`.
- Updated dependencies [6699550]
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.8
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.8

## 0.1.8

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.7
- @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.7

## 0.1.7

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.6
- @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.6

## 0.1.6

### Patch Changes

- Updated dependencies [5115044]
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.5
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.5

## 0.1.5

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.4
- @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.4

## 0.1.4

### Patch Changes

- 5148408: Migrated to Jest 30 as required by @backstage/cli 0.36.0.
- Updated dependencies [5148408]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.3
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.3

## 0.1.3

### Patch Changes

- @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.2
- @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.2

## 0.1.2

### Patch Changes

- Updated dependencies [91e724f]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.1
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.1

## 0.1.1

### Patch Changes

- Updated dependencies [bf72ffc]
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.7.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.7.0

## 0.1.0

### Minor Changes

- 4ecaacd: Add support for batch metric providers, allowing a single provider to handle multiple metrics efficiently. Introduce a new backend module for configurable file existence checks (filecheck.\*) that verify whether required files (like README, LICENSE, or CODEOWNERS) are present in a repository.

### Patch Changes

- Updated dependencies [4ecaacd]
  - @red-hat-developer-hub/backstage-plugin-scorecard-node@2.6.0
  - @red-hat-developer-hub/backstage-plugin-scorecard-common@2.6.0
