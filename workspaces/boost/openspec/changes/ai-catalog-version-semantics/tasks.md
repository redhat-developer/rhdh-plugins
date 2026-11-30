<!-- After each completed task, commit the changes. -->

<!-- These are provisional future tasks for code, conformance tests, and
     code documentation. No implementation tasks are defined in this
     planning stage. Planning verification checks are in
     acceptance-checklist.md. All tasks remain unchecked until their
     implementation and required verification are completed in future
     coding stories. -->

## 1. SDK Version Scheme Classification

- [ ] 1.1 Implement version scheme classifier function in `ai-catalog-entity-provider-sdk` that maps an original version string to one of the seven scheme values (`semver`, `semver-like`, `commit`, `digest`, `date`, `opaque`, `unknown`)
- [ ] 1.2 Add unit tests for scheme classification covering every row of the version example matrix in the spec
- [ ] 1.3 Export the classifier and scheme type from the SDK package entry point

## 2. Original-Value Preservation

- [ ] 2.1 Add `rhdh.io/ai-version-original` annotation constant to `ai-catalog-entity-provider-sdk` annotation constants
- [ ] 2.2 Add `rhdh.io/ai-version-scheme` annotation constant to `ai-catalog-entity-provider-sdk` annotation constants
- [ ] 2.3 Update SDK normalizer or provider-level helpers to populate original-value and scheme annotations according to the conditional rules (original omitted when it equals normalized; absent when source provides no version)
- [ ] 2.4 Add unit tests for original-value preservation, covering pass-through omission, lossy-transform inclusion, and absent-source handling

## 3. Provider Adoption — OGX

- [ ] 3.1 Update `OgxModelEntityProvider` to populate `rhdh.io/ai-version-scheme` and conditional `rhdh.io/ai-version-original` alongside existing `rhdh.io/ai-asset-version`
- [ ] 3.2 Update `OgxAgentEntityProvider` to populate scheme and original annotations
- [ ] 3.3 Add or update integration tests for OGX providers verifying version metadata completeness

## 4. Provider Adoption — ai-integrations

- [ ] 4.1 Coordinate `SkillsCatalogProvider` version metadata population with the existing `resolveVersion` output and skill-record digest context
- [ ] 4.2 Coordinate `McpRegistryEntityProvider` version metadata population, preserving native `modelcontextprotocol.io/version` alongside the new annotations
- [ ] 4.3 Coordinate `ModelCatalogResourceEntityProvider` version metadata population with its source annotation handling
- [ ] 4.4 Add or update integration tests for ai-integrations providers verifying version metadata completeness

## 5. Conformance Tests

- [ ] 5.1 Add conformance test: every scheme value in the taxonomy has at least one test case in the classifier
- [ ] 5.2 Add conformance test: normalization collision cases from Decision 3 — verify that colliding originals produce the same normalized value and can be distinguished through original/scheme metadata
- [ ] 5.3 Add conformance test: upstream artifact digest and skill-record digest are stored and interpreted independently
- [ ] 5.4 Add conformance test: absent source version results in absent original annotation and `unknown` scheme, not empty string or placeholder

## 6. Code Documentation

- [ ] 6.1 Update `ai-catalog-entity-provider-sdk` package README with version semantics annotation documentation
- [ ] 6.2 Document version scheme taxonomy and comparison constraints in SDK JSDoc
- [ ] 6.3 Update relevant `app-config.*.yaml` examples if version-related configuration changes
