# Replica Coordination Safety

Consumes the [platform lifecycle ownership contract](../../../ai-catalog-provider-sdk-contracts/specs/sdk-delta-sync-contracts/spec.md).
This is a boundary on provider/SDK responsibilities, not a new HA subsystem.

## ADDED Requirements

### Requirement: Coordination belongs exclusively to Backstage

Providers SHALL use Backstage scheduling and native lifecycle facilities.
Supported multi-replica configurations use effective global `SchedulerService`
execution and stable provider task identity. The native module schedules its
own ingestion task; adapters MUST NOT register a second loop for that work.
Providers and the SDK MUST NOT implement leader election, replica-state-transfer
protocols, custom distributed locks/fencing, or other coordination machinery.
This prohibition also applies when a platform limitation is discovered.

Backstage owns coordination and native persistent state. Adoption verifies its
selected platform configuration and documents supported limitations. A problem
in a supported path is handled through platform/adoption work, not a replacement
provider coordination layer. This contract does not assert that scheduling alone
proves every possible late-write or lock-expiry guarantee.

#### Scenario: Native ingestion has one platform scheduler

- **GIVEN** a native adapter is registered through the incremental extension point
- **WHEN** ingestion starts
- **THEN** the upstream module owns its scheduled task
- **AND** the adapter starts no second scheduler or polling loop

#### Scenario: Multiple replicas use the shared platform task

- **GIVEN** the same provider configuration runs in multiple replicas
- **WHEN** its supported global Backstage task is scheduled
- **THEN** execution is coordinated through Backstage's scheduler
- **AND** the provider registers no custom leader-election or state-transfer mechanism

### Requirement: Existing catalog identity and ownership

Adapters SHALL preserve the accepted provider identity and catalog ownership
keys for their adopted configuration. Mutations remain scoped through the
existing provider connection. Ownership changes/migration belong to adoption
profiles, not automatic inheritance or an SDK overlap-detection registry.

Ordinary source tokens or source-specific protocol state are distinct from
replica coordination. Native cursors/marks remain platform-owned; adapters do
not transfer those records between replicas themselves.

#### Scenario: Restart uses the configured provider identity

- **GIVEN** a provider restarts with the same accepted configuration
- **WHEN** it registers its platform task and catalog ownership
- **THEN** the accepted provider identity is unchanged

#### Scenario: Provider rename is not an ownership-transfer algorithm

- **GIVEN** an operator changes a provider's ownership identity
- **WHEN** the renamed provider is registered
- **THEN** it does not claim that its new identity automatically transfers the old ownership records
- **AND** the adapter starts no replica-transfer or custom coordination protocol

## Withdrawn drafting history

The struck-through items below are canceled history, excluded from active
requirements, implementation tasks, and later canonical-spec promotion.

### ~~Requirement: SDK replica handoff orchestration~~ REMOVED FROM SHARED MINIMUM

~~The SDK/provider must orchestrate replica handoff and prove or implement its
own late-write fencing across every lock-expiry/crash window.~~ Use supported
Backstage behavior; platform limitations are platform/adoption concerns.

### ~~Requirement: Provider-managed state transfer between replicas~~ REMOVED FROM SHARED MINIMUM

~~The SDK/provider supplies a replica state-transfer mechanism for cursors,
marks, committed entity sets, and pending acknowledgments.~~ Backstage owns
its state and coordination; source-specific protocol storage is separate.
