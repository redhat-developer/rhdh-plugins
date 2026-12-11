# kserve-kubeflow-connector

A Backstage backend plugin that discovers KServe InferenceService resources on Kubernetes clusters and generates `AiModelServerAPI` catalog entities from them.

## Installation

This plugin is installed via the `@red-hat-developer-hub/backstage-plugin-kserve-kubeflow-connector-backend` package. To install it to your backend package, run the following command:

```bash
# From your root directory
yarn --cwd packages/backend add @red-hat-developer-hub/backstage-plugin-kserve-kubeflow-connector-backend
```

Then add the plugin to your backend in `packages/backend/src/index.ts`:

```ts
const backend = createBackend();
// ...
backend.add(
  import(
    '@red-hat-developer-hub/backstage-plugin-kserve-kubeflow-connector-backend'
  ),
);
```

## Configuration

This plugin follows the same convention you'll see in the Backstage community plugins with respect to providing the information needed to connect to a Kubernetes cluster. There are two basic categories.

In both cases, you need to make sure the `ServiceAccount` referenced has sufficient permissions to access:

- `InferenceServices`
- `Routes` (unless you specific the `KUBEFLOW_MODEL_CATALOG_URL`)
- `ServiceAccounts`

### Backstage Kubernetes Plugin Already Configured

If access to the cluster hosting KServe and Kubeflow is already set up, point the plugin's configuration to that Backstage Kubernetes plugin configuration.

```yaml
catalog:
  rules:
    - allow:
        [
          Component,
          System,
          API,
          AiModelServerAPI,
          Resource,
          Location,
          User,
          Group,
          AiResource,
        ]
  providers:
    modelCatalog:
      # The field underneath should list the connector plugin ID that the entity provider accesses through the discovery service
      kserve-kubeflow-connector:
        cluster-1:
          name: my-k8s-cluster
          kubernetesPluginRef: my-k8s-cluster
          default-owner: '${OWNER:-default-owner}'
          default-lifecycle: '${LIFECYCLE:-production}'
kubernetes:
  serviceLocatorMethod:
    type: 'multiTenant'
  clusterLocatorMethods:
    - type: 'config'
      clusters:
        - name: my-k8s-cluster
          url: '${K8S_CLUSTER_URL}'
          serviceAccountToken: '${K8S_SA_TOKEN}'
          authProvider: serviceAccount
          skipTLSVerify: false
          caData: '${K8S_CA_DATA:-}'
```

### No prior use of Backstage Kubernetes Plugin, nor references to the clusters you need if used

You can essentially replicate the configuration the Backstage Kubernetes Plugin employs to collect connection information.

```yaml
catalog:
  rules:
    - allow:
        [
          Component,
          System,
          API,
          AiModelServerAPI,
          Resource,
          Location,
          User,
          Group,
          AiResource,
        ]
  providers:
    modelCatalog:
      # The field underneath should list the connector plugin ID that the entity provider accesses through the discovery service
      kserve-kubeflow-connector:
        cluster-1:
          name: my-k8s-cluster
          url: '${K8S_CLUSTER_URL:-}'
          serviceAccountToken: '${K8S_SA_TOKEN:-}'
          skipTLSVerify: false
          caData: '${K8S_CA_DATA:-}'
          default-owner: '${OWNER:-default-owner}'
          default-lifecycle: '${LIFECYCLE:-production}'
```

The model-catalog entity provider treats `ingestion` under the connector key
as its native ingestion block. The connector never reads it as a cluster
entry.

## Inventory completeness (`GET /list`)

The model-catalog entity provider reads `/list` to decide which models
exist. An empty answer removes every previously imported model, so `/list`
answers HTTP 200 only when the inventory is trustworthy and complete:

- **Before the first complete enumeration** at startup, `/list` returns
  `503 { "error": "Inventory incomplete" }`.
- **After a successful pass**, `/list` returns `200 { "uris": [...] }`.
  The pass must list every supported kind. Ready services must be reconciled
  before they are reported. An empty list is a real empty inventory.
- **After a failed or partial pass**, `/list` returns 503 until a later pass
  succeeds. Failures include InferenceService list errors, LLMInferenceService
  errors other than 404, and reconcile errors. Existing entries are kept, not
  pruned.
- **Missing LLMInferenceService CRD.** A 404 means the optional CRD is not
  installed. The connector treats that as a known absence and does not mark
  the inventory incomplete.

Workload readiness is evaluated per service and stays separate from
inventory completeness. A service that is not Ready is not listed, and it
does not make the inventory incomplete.

## Supported `rhdh.io/` annotations

The plugin reads the following annotations from InferenceService resources to control how `AiModelServerAPI` entities are generated. Add these annotations to the `metadata.annotations` section of your InferenceService.

### `rhdh.io/system`

Sets the `spec.system` field on the generated entity, linking it to a Backstage System.

```yaml
metadata:
  annotations:
    rhdh.io/system: my-ai-platform
```

When absent, the entity has no `spec.system` field.

### `rhdh.io/serverType`

Overrides the `spec.serverType` field on the generated entity. Without this annotation the server type falls back to the API type (e.g. `openapi`, `grpc`).

```yaml
metadata:
  annotations:
    rhdh.io/serverType: openai-v1
```

### `rhdh.io/default`

Overrides which model is set as `spec.models.default` on the generated entity. The value is sanitized (whitespace stripped) before use. Without this annotation the default is the first model in the available list.

```yaml
metadata:
  annotations:
    rhdh.io/default: gpt-4
```

### `rhdh.io/owner`

Overrides the `owner` field on the generated Model and ModelServer objects. Without this annotation, the owner falls back to the configured default owner.

```yaml
metadata:
  annotations:
    rhdh.io/owner: team-ai
```

### `rhdh.io/lifecycle`

Overrides the `lifecycle` field on the generated Model and ModelServer objects. Without this annotation, the lifecycle falls back to the configured default lifecycle.

```yaml
metadata:
  annotations:
    rhdh.io/lifecycle: experimental
```

### `rhdh.io/model-*`

When one or more `rhdh.io/model-` prefixed annotations are present, the plugin creates a Model object for each annotation value instead of deriving a single model from the InferenceService name. The suffix after `model-` is a user-chosen key; the annotation value becomes the model name.

```yaml
metadata:
  annotations:
    rhdh.io/model-granite: ibm-granite-8b
    rhdh.io/model-llama: meta-llama-3
```

Without any `rhdh.io/model-*` annotations, a single model is created using the InferenceService namespace and name (e.g. `vllm-my-service`).

### `rhdh.io/api-entity-ref`

Sets the `spec.apiEntityRef` field on the generated entity, linking it to an existing Backstage API entity. The value is normalized to a fully qualified entity reference:

- Bare name (e.g. `my-api`) → `api:default/my-api`
- Namespace-qualified (e.g. `default/my-api` or `production/my-api`) → `api:default/my-api` or `api:production/my-api`
- Fully qualified (e.g. `api:default/my-api`) → used as-is

```yaml
metadata:
  annotations:
    rhdh.io/api-entity-ref: my-api
```

When absent, the entity has no `spec.apiEntityRef` field.

> **Note:** All seven `rhdh.io/` control annotations are consumed during entity generation and are **not** propagated to the entity's `metadata.annotations`.

## Development

This plugin backend can be started in a standalone mode from directly in this
package with `yarn start`. It is a limited setup that is most convenient when
developing the plugin backend itself.

If you want to run the entire project, including the frontend, run `yarn start` from the root directory.

Inventory reconciliation rejects successful Kubernetes responses without an
explicit `items` array; malformed, failed or partial observations keep existing
entries and leave `/list` unavailable. Concurrent event/poll requests for the
same source share the in-flight pass. This adds no retry loop or scheduling
policy; the existing polling mechanism drives subsequent attempts.
