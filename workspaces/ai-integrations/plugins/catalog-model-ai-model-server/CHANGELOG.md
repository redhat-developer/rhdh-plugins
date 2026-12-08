# @red-hat-developer-hub/backstage-plugin-catalog-model-ai-model-server

## 0.3.1

### Patch Changes

- 54ebd90: Bump ai-integrations workspace to Backstage v1.57.4

## 0.3.0

### Minor Changes

- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

## 0.2.1

### Patch Changes

- dbce029: Bump ai-integrations workspace to Backstage v1.54.0

## 0.2.0

### Minor Changes

- 8bf7bc3: Add AiModelServerAPI kind (`spec.type: ai-model-server`) in a dedicated
  catalog-model package with types, JSON schema, KindValidator, type guard,
  and CatalogModelLayer registration. Uses a dedicated kind to avoid
  colliding with the upstream API kind; the schema mirrors
  backstage/backstage#34476 exactly. The backend module registers the
  AiModelServerAPI kind with the catalog via `catalogModelExtensionPoint`.

  The model catalog entity provider now emits a single AiModelServerAPI
  entity per model server instead of separate Component, Resource, and API
  entities. Model names are collected into `spec.models.available`.
