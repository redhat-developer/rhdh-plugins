# @red-hat-developer-hub/backstage-plugin-catalog-model-ai-resource-agent

## 1.0.1

### Patch Changes

- 54ebd90: Bump ai-integrations workspace to Backstage v1.57.4

## 1.0.0

### Major Changes

- 564b576: Revert the RHDH chat-specific `spec.inferenceProvider` and `spec.executionMode` additions to the legacy `AiResource` agent contract (`spec.type: agent`). These fields now belong to the separate `agent-rhdh-chat` spec type provided by `@red-hat-developer-hub/backstage-plugin-catalog-model-ai-resource-agent-rhdh-chat`.

  **Breaking changes**

  - `AgentAiResourceEntityV1alpha1['spec']` no longer declares `inferenceProvider` or `executionMode`, and the agent JSON schema no longer defines them.
  - The agent catalog processor no longer validates `spec.inferenceProvider` or `spec.executionMode`. Entities that need these fields should use `spec.type: agent-rhdh-chat` instead.

## 0.6.0

### Minor Changes

- 8af3d2f: Add the optional agent `spec.inferenceProvider` object with required non-empty
  `name` (inference provider identifier) and `model` (model identifier) strings.
  Keep the existing optional `spec.model` string unchanged.
  Update schema and ingestion validation, tests, documentation, and examples accordingly.

## 0.5.0

### Minor Changes

- 9e107b2: Add optional `spec.executionMode` field to the agent AiResource entity definition. Accepts `'in-process'` (runs inside the LCore process, no isolation), `'subprocess'` (runs in a child process managed by LCore), or `'sandbox'` (runs in an administrator-predefined sandbox profile). Omitting the field preserves backward compatibility.

## 0.4.0

### Minor Changes

- 0a42ebd: Bump minor after the release-2.1 cut so main patch versions do not collide with the maintenance line on npm.

## 0.3.1

### Patch Changes

- dbce029: Bump ai-integrations workspace to Backstage v1.54.0

## 0.3.0

### Minor Changes

- 6ddfd98: Make `spec.instructions` optional on agent AiResource entities so agents
  with a baked-in default prompt can be registered without a catalog-side
  system prompt.

## 0.2.0

### Minor Changes

- 51a6bc2: Add AiResource agent typed schema (`spec.type: agent`) in a dedicated
  catalog-model package with types, JSON schema, KindValidator, type guard,
  and CatalogModelLayer registration. The backend module registers the agent
  specType with the catalog via `catalogModelExtensionPoint`.
