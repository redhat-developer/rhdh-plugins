# @red-hat-developer-hub/backstage-plugin-catalog-backend-module-model-catalog

## 1.2.1

### Patch Changes

- 54ebd90: Bump ai-integrations workspace to Backstage v1.57.4
- Updated dependencies [54ebd90]
  - @red-hat-developer-hub/backstage-plugin-catalog-model-ai-model-server@0.3.1

## 1.2.0

### Minor Changes

- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

### Patch Changes

- Updated dependencies [0a42ebd]
  - @red-hat-developer-hub/backstage-plugin-catalog-model-ai-model-server@0.3.0

## 1.1.0

### Minor Changes

- e15e722: Add support for the `rhdh.io/api-entity-ref` annotation on KServe InferenceServices. The annotation value is normalized to a fully qualified entity reference and set as `spec.apiEntityRef` on the generated `AiModelServerAPI` entity.

## 1.0.2

### Patch Changes

- dbce029: Bump ai-integrations workspace to Backstage v1.54.0
- Updated dependencies [dbce029]
  - @red-hat-developer-hub/backstage-plugin-catalog-model-ai-model-server@0.2.1

## 1.0.1

### Patch Changes

- f7984e7: add remaining unit tests needed for feature readiness

## 1.0.0

### Major Changes

- 8bf7bc3: Add AiModelServerAPI kind (`spec.type: ai-model-server`) in a dedicated
  catalog-model package with types, JSON schema, KindValidator, type guard,
  and CatalogModelLayer registration. Uses a dedicated kind to avoid
  colliding with the upstream API kind; the schema mirrors
  backstage/backstage#34476 exactly. The backend module registers the
  AiModelServerAPI kind with the catalog via `catalogModelExtensionPoint`.

  The model catalog entity provider now emits a single AiModelServerAPI
  entity per model server instead of separate Component, Resource, and API
  entities. Model names are collected into `spec.models.available`.

### Patch Changes

- Updated dependencies [8bf7bc3]
  - @red-hat-developer-hub/backstage-plugin-catalog-model-ai-model-server@0.2.0

## 0.11.0

### Minor Changes

- 6c752b6: K8s credentials (url, serviceAccountToken, skipTLSVerify, caData) are now configurable via app-config.yaml, either directly or via kubernetesPluginRef. The `baseUrl` config field has been removed from model-catalog; the connector base URL is now resolved via Backstage's DiscoveryService.

## 0.10.0

### Minor Changes

- 56c40be: Integrate Backstage discovery and auth services for connector communication.

  The model-catalog entity provider now resolves the connector base URL via the
  discovery service and authenticates with backend-to-backend service tokens
  instead of unauthenticated direct HTTP calls. The `fromConfig` factory method
  accepts `discovery` and `auth` as additional required dependencies.

  The techdoc URL reader adds bearer-token authentication when fetching model
  cards and replaces hostname-based bridge URL matching with path-based matching
  that uses the connector plugin ID.

### Patch Changes

- c2e3749: bump workspace to 1.52.0

## 0.9.1

### Patch Changes

- 4418084: Upgrade workspace to Backstage 1.49.4

## 0.9.0

### Minor Changes

- f57ad78: Backstage version bump to v1.45.3

## 0.8.0

### Minor Changes

- 44c967a: Backstage version bump to v1.44.2

## 0.7.0

### Minor Changes

- 7b81c3d: copy model/modelServer annotations to resource/component annotations

## 0.6.0

### Minor Changes

- 986f8ad: Backstage version bump to v1.42.5

## 0.5.0

### Minor Changes

- 7dc735d: a new backstage plugin, a sevice factory, is delivered to provide a URLReader that interacts with the model catalog bridges techdoc/model card endpoint; the catalog backend module is also updated so that the bridge configration information is exported and reusable by the techdoc plugin

## 0.4.0

### Minor Changes

- 21f35a2: Add TechDocs annotations to generated Resource entities when present in the JSON object

### Patch Changes

- f99bda6: add a log message around registering the 'rhdh-rhoai-bridge' location type
- 23dccda: Bug fixes to the model catalog plugin to resolve issues setting the user, license URL and authentication metadata in the generated catalog entities

## 0.3.0

### Minor Changes

- 340bf72: simplifying model catalog entity provider configuration until running the bridge as a pod is officially supported

### Patch Changes

- 13a7a3a: Add null check when retrieving keys from catalog bridge

## 0.2.0

### Minor Changes

- 4273bc9: Switch model catalog entity provider and custom processor to use JSON object provided by the bridge

## 0.1.1

### Patch Changes

- ff20aa6: Initial code drop of prototype model catalog plugin originally from redhat-ai-dev fork
