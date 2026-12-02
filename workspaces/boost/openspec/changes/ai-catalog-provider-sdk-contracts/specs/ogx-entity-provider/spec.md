## ADDED Requirements

### Requirement: OGX conformance gap assessment

The design SHALL document the specific gaps between the current `ogx-entity-provider` implementation and the SDK adapter conformance checklist. This assessment is informational and does not change the provider's current behavior. Implementation of conformance adaptations belongs to RHIDP-18849.

#### Scenario: Version annotation gap identified

- **GIVEN** the current `ogx-entity-provider` emits entities with `rhdh.io/ai-asset-version`
- **WHEN** its annotations are compared against the SDK conformance checklist
- **THEN** the gap assessment notes that `rhdh.io/ai-asset-version-scheme` and `rhdh.io/ai-asset-version-original` are not yet emitted

#### Scenario: Source Location emission gap identified

- **GIVEN** the current `ogx-entity-provider` emits model-server and agent entities
- **WHEN** its entity output is compared against the SDK conformance checklist
- **THEN** the gap assessment notes that no passive source Location entity is emitted for the OGX source

#### Scenario: Synchronization boundary gap identified

- **GIVEN** the current `ogx-entity-provider` uses `connection.applyMutation({ type: 'full' })` directly
- **WHEN** its sync implementation is compared against the SDK conformance checklist
- **THEN** the gap assessment notes that the provider does not use `DeltaSyncManager` and does not emit scan-lifecycle signals

#### Scenario: Annotation completeness confirmed

- **GIVEN** the current `ogx-entity-provider` emits `rhdh.io/ai-asset-category`, `rhdh.io/ai-asset-version`, and `rhdh.io/ai-asset-source`
- **WHEN** its annotations are compared against the SDK conformance checklist
- **THEN** the assessment confirms annotation completeness is already satisfied
