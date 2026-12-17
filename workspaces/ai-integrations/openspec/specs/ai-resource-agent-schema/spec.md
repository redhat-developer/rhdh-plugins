# ai-resource-agent-schema Specification

## Purpose

Defines the typed schema and validation for agent `AiResource` entities. Synced from the archived change `airesource-agent-typed-schema` (delivered in RHDH 2.1 via #4164/#4246; tasks reconciled in #5474).

## Requirements

### Requirement: Agent type discriminator

AiResource entities that represent agents MUST declare `spec.type` with the exact value `agent` (singular). The schema MUST NOT treat `agents` as a valid agent type discriminator.

#### Scenario: Singular agent type accepted

- **WHEN** an AiResource entity declares `spec.type: agent` with otherwise valid agent fields
- **THEN** the agent schema accepts the entity

#### Scenario: Plural agents type rejected for agent schema

- **WHEN** an entity is validated as an agent-shaped AiResource and declares `spec.type: agents`
- **THEN** the agent schema rejects it as an invalid agent type value

---

### Requirement: Agent instructions field

An agent-shaped AiResource (`spec.type: agent`) MAY omit `spec.instructions` when the agent image/runtime already provides a default prompt. When present, `spec.instructions` MUST be a string. Entity identity uses `metadata.name` (there is no separate `spec.name`). Standard catalog fields such as `spec.owner` and `spec.lifecycle` remain normal AiResource/entity expectations and are not redefined by this agent schema capability.

These are schema-layer requirements for agent authoring and tests; catalog processor behavior for agent-specific fields is specified under `ai-resource-agent-ingestion`.

#### Scenario: Minimal valid agent accepted

- **WHEN** an AiResource entity declares `spec.type: agent` and a valid `metadata.name` (with or without `spec.instructions`)
- **THEN** the agent schema accepts the entity

#### Scenario: Missing instructions accepted

- **WHEN** an AiResource entity declares `spec.type: agent` but omits `spec.instructions`
- **THEN** the agent schema accepts the entity

#### Scenario: Wrong-type instructions rejected

- **WHEN** an AiResource entity declares `spec.type: agent` but sets `spec.instructions` to a non-string value (for example a number or array)
- **THEN** the agent schema rejects the entity with an error that names `spec.instructions`

---

### Requirement: Optional fields per design mapping

The agent schema MUST allow the optional agent fields defined in the agent field mapping below (under `spec` / `metadata`, not agent-specific annotations). Optional field membership and shapes SHALL follow that mapping rather than a divergent inventory in code.

Agent field mapping (v1). This table reproduces the catalog columns of decision D3 in the archived change design ([`D3 — Spike mapping`](../../changes/archive/2026-12-07-airesource-agent-typed-schema/design.md#d3--spike-mapping-research-reference--airesource-v1)), which also records the research-reference column and the out-of-scope fields. The `spec.toolUseBehavior` row describes the delivered validator, which does not restrict string values to the presets D3 lists:

| AiResource field                 | Required | Shape                                                                                                                                                                              |
| -------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `metadata.name`                  | Yes      | Entity name; there is no `spec.name` (optional `metadata.title` for display)                                                                                                       |
| `spec.instructions`              | No       | string (no function form)                                                                                                                                                          |
| `spec.handoffDescription`        | No       | string                                                                                                                                                                             |
| `spec.model`                     | No       | string model id                                                                                                                                                                    |
| `spec.handoffs`                  | No       | `string[]`, opaque (no entity-ref format check)                                                                                                                                    |
| `spec.tools`                     | No       | `string[]`, opaque (no entity-ref format check)                                                                                                                                    |
| `spec.toolUseBehavior`           | No       | Any non-empty string or an array of non-empty strings (`'run_llm_again'` and `'stop_on_first_tool'` are example presets, not an enum); function/object callback forms out of scope |
| `spec.resetToolChoice`           | No       | boolean                                                                                                                                                                            |
| `spec.modelSettings.temperature` | No       | number                                                                                                                                                                             |
| `spec.modelSettings.maxTokens`   | No       | number                                                                                                                                                                             |
| `spec.modelSettings.toolChoice`  | No       | string (`auto` / `none` / `required`) or structured object as typed in the schema                                                                                                  |
| `spec.outputSchema`              | No       | JSON Schema object and/or simple string type name (not a runtime type or class reference)                                                                                          |

Other `modelSettings` keys and function-valued `instructions` / `toolUseBehavior` are out of scope for v1.

#### Scenario: Optional fields from mapping accepted

- **WHEN** a valid agent entity includes optional fields from the agent field mapping with correctly typed values
- **THEN** the agent schema accepts the entity

#### Scenario: Omitted optional fields accepted

- **WHEN** a minimal valid agent entity omits all optional agent-specific fields
- **THEN** the agent schema accepts the entity

#### Scenario: Invalid optional field type rejected

- **WHEN** an agent entity sets `spec.handoffs` to a non-array value or `spec.resetToolChoice` to a non-boolean value
- **THEN** the agent schema rejects the entity with an error naming the invalid field

#### Scenario: Opaque handoffs and tools strings accepted

- **WHEN** an agent entity sets `spec.handoffs` and `spec.tools` to arrays of arbitrary non-empty strings
- **THEN** the agent schema accepts them without requiring catalog entity-ref format

---

### Requirement: Agent fields in spec and metadata only

Agent configuration fields from the agent field mapping MUST be represented on the entity as `metadata.*` / `spec.*` fields. The agent schema MUST NOT introduce agent-specific annotations for those configuration fields.

#### Scenario: Spec-placed instructions accepted

- **WHEN** an agent entity provides `spec.instructions` (and omits agent-config annotations for the same data)
- **THEN** the agent schema accepts the entity

---

### Requirement: No OpenAI Agents SDK package dependency

The rhdh-plugins agent schema implementation MUST NOT import `@openai/agents-core` or other OpenAI Agents SDK packages.

#### Scenario: Schema module has no agents-core import

- **WHEN** the agent schema TypeScript sources and their direct dependencies are inspected
- **THEN** they do not import `@openai/agents-core` or `@openai/agents`

---

### Requirement: Examples and fixtures for agent entities

The workspace MUST provide example catalog YAML and/or test fixtures that demonstrate a representative agent entity covering required core fields and a non-empty subset of optional fields from the agent field mapping (including at least one of `handoffs` or `modelSettings`).

#### Scenario: Example catalog YAML exists

- **WHEN** a developer opens the workspace examples (or equivalent fixtures) for agent AiResources
- **THEN** at least one `kind: AiResource` document with `spec.type: agent` is present

#### Scenario: Fixture usable by schema tests

- **WHEN** schema/unit tests run
- **THEN** they load a representative agent fixture (or inline equivalent) that exercises core and optional fields

---

### Requirement: Schema-layer validation tests

Unit or schema tests MUST cover acceptance of valid agent entities and rejection of clearly invalid shapes at the schema layer (wrong `spec.type` for agent validation, wrong types on optional fields).

#### Scenario: Valid agent test passes

- **WHEN** the agent schema test suite runs against a minimal valid agent entity
- **THEN** the suite reports acceptance (no schema validation errors)

#### Scenario: Invalid agent test fails closed

- **WHEN** the agent schema test suite runs against an agent entity with a wrong-type optional field (for example `spec.handoffs` as a non-array)
- **THEN** the suite asserts a schema validation failure

---

### Requirement: Dual-track documentation for agent type

In-repo OpenSpec/design materials for agent typing MUST describe AiResource agent typing as owned under RHDHPLAN-1507 in rhdh-plugins, with upstream contribution tracked in parallel and not a merge gate. Materials MUST NOT leave agent typing described as blocked solely on RHDHPLAN-1113. The agent field mapping in this spec (from decision D3 of the [archived change design](../../changes/archive/2026-12-07-airesource-agent-typed-schema/design.md)) MUST remain the shared field-set source for RHIDP-15866, RHIDP-15867, and RHIDP-15868.

#### Scenario: Design states dual-track ownership and field mapping

- **WHEN** a reader opens the archived `airesource-agent-typed-schema` change's design/proposal artifacts
- **THEN** they find explicit dual-track (rhdh-plugins + upstream) language, RHDHPLAN-1507 ownership for the agent type, and the AiResource agent field mapping table
