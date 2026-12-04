# Replica Coordination Safety

Replica handoff, duplicate-owner prevention, and state-transfer boundaries.
Consumes the [lifecycle multi-replica contract](../../../ai-catalog-incremental-ingestion/specs/ai-catalog-incremental-ingestion/spec.md)
and [SDK provider identity](../../../ai-catalog-provider-sdk-contracts/specs/sdk-delta-sync-contracts/spec.md).

Backstage `SchedulerService` with effective `scope: 'global'` coordinates
scheduled task ownership across replicas. This specification defines
the safety boundaries when that lock transfers between replicas, and when
configuration or identity changes create duplicate-owner conditions.

## ADDED Requirements

### Requirement: Lock-based single-owner execution

A provider's scheduled ingestion task SHALL execute on exactly one replica at a
time, using `SchedulerService` with effective `scope: 'global'`. The provider
MUST NOT implement custom distributed coordination (leader election, database
advisory locks, or inter-process signaling) for ingestion scheduling.

The native incremental module creates its own `SchedulerService` task using
`getProviderName()` as the task identifier. The adapter MUST NOT register a
second concurrent scheduler for the same provider's ingestion work.

Global scheduling is not proof that an expired task's in-flight writes are
fenced. Task execution MUST honor cancellation/deadlines and cease further
fetches, mutations, checkpoints, and acknowledgments after ownership loss.
Adoption must qualify late completion of in-flight work using supported
platform behavior; scheduling alone cannot establish safe handoff. An unsafe
path blocks adoption rather than authorizing a second coordination engine.

#### Scenario: Single replica executes the task

- **GIVEN** three replicas run the same provider configuration
- **WHEN** the scheduled ingestion task fires
- **THEN** exactly one replica acquires the global lock and executes
- **AND** the other two replicas skip this execution or wait for the next cycle

#### Scenario: No duplicate scheduler for native ingestion

- **GIVEN** a native incremental provider is registered via the extension point
- **WHEN** the upstream module schedules ingestion
- **THEN** no second scheduler loop runs the same provider's scan concurrently

### Requirement: Replica handoff safety

Replica handoff SHALL be safe when the scheduler lock transfers after graceful
shutdown, crash, or lock expiry, under these conditions:

1. The new replica reads from durable state (database-persisted cursors, marks,
   committed entity sets). It does not inherit in-memory state from the
   previous replica.
2. If the previous replica was mid-scan and crashed, the new replica's recovery
   behavior follows the
   [crash-recovery-boundaries](../crash-recovery-boundaries/spec.md) contract.
3. The new replica does not assume the previous replica's scan completed. It
   evaluates its own checkpoint state and either resumes or restarts.

The lock expiry timeout determines how long a stale lock prevents the next
replica from acquiring it. During this window, no ingestion runs. This is a
configuration-dependent gap, not a safety violation.

#### Scenario: Clean handoff after graceful shutdown

- **GIVEN** replica A completed a scan, persisted state, and shut down gracefully
- **WHEN** replica B acquires the scheduler lock on the next cycle
- **THEN** replica B reads the persisted state from the database
- **AND** replica B begins a new scan from the last completed checkpoint

#### Scenario: Handoff after crash with mid-scan state

- **GIVEN** replica A crashed mid-scan with partially persisted marks
- **WHEN** replica B acquires the lock after the stale-lock timeout
- **THEN** replica B evaluates the persisted checkpoint state
- **AND** replica B follows the crash-recovery contract (resume or restart)
- **AND** replica B does not assume replica A's scan completed

#### Scenario: Lock expiry gap does not cause data loss

- **GIVEN** replica A crashed and its lock has not yet expired
- **WHEN** no replica can acquire the lock during the expiry window
- **THEN** no ingestion runs during the gap
- **AND** previously committed entities remain unchanged

### Requirement: Duplicate-owner prevention

Two distinct provider instances (different `getProviderName()` values) MUST
NOT write to the same entity ownership scope. If an operator deploys a new
provider instance intended to replace an old one, both MUST NOT run
concurrently with overlapping ownership.

Deployment/configuration validation and supported catalog ownership checks
SHALL reject conflicting writes, with diagnostic context. Logging a conflict
without stopping it is not prevention. Reaching the same upstream service is
not itself overlap when the providers own disjoint entity sets.

Ownership scope is determined by `getProviderName()`. A provider whose name
changes (due to reconfiguration or migration) creates a new ownership scope.
Entities in the old scope are not automatically transferred; they become
orphaned from the new provider's perspective.

Concrete ownership migration (transferring entities from old to new provider
identity) is a provider adoption concern (RHIDP-18849/RHIDP-18850), not a
safety contract. This specification requires only that concurrent duplicate
owners are prevented.

#### Scenario: Renamed provider does not inherit old entities

- **GIVEN** a provider ran as `ogx-model-v1` and was reconfigured to `ogx-model-v2`
- **WHEN** `ogx-model-v2` completes its first scan
- **THEN** its ownership scope includes only entities it ingested under the new name
- **AND** entities previously owned by `ogx-model-v1` are not automatically claimed

#### Scenario: Concurrent duplicate owners are detected

- **GIVEN** two provider instances with different names but overlapping source configurations are deployed
- **WHEN** both instances attempt to ingest entities from the same source
- **THEN** conflicting `locationKey` values or duplicate entity references identify the overlap
- **AND** conflicting writes are rejected rather than applied by both providers
- **AND** the conflict is logged with available provider and entity identity context

### Requirement: State transfer between replicas

Replicas MUST access shared durable state through
the database, not through in-memory transfer. Any state required for safe
handoff (cursors, marks, committed entity sets, pending acknowledgments) MUST
be persisted durably.

In-memory state that is lost on restart (cached entities, rate-limit counters,
retry budgets) is reconstructed by the new replica from configuration and
source queries. The new replica does not require the previous replica's
in-memory state to operate safely.

#### Scenario: In-memory cache loss does not cause unsafe mutation

- **GIVEN** a provider cached 100 entities in memory from a successful scan
- **AND** the provider crashed and another replica takes over
- **WHEN** the new replica's first scan attempt fails to reach the source
- **THEN** the new replica does not submit a full mutation with an empty set
- **AND** previously committed entities (from durable state) are preserved

#### Scenario: Rate-limit state is per-replica

- **GIVEN** replica A tracked rate-limit backoff state for a source
- **WHEN** replica B acquires the lock and begins ingesting the same source
- **THEN** replica B starts with fresh rate-limit state
- **AND** replica B independently handles rate-limit responses from the source
