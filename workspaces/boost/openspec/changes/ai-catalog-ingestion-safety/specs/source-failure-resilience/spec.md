# Source Failure Resilience

Consumes the [lifecycle contract](../../../ai-catalog-incremental-ingestion/design.md).
The normal response to an unsuccessful attempt is to wait for the next
Backstage-scheduled poll/native invocation. Normal page enumeration within a
successful native burst is not a retry loop.

## ADDED Requirements

### Requirement: Source outage preservation

A provider SHALL report collection failures without submitting an empty or
partial authoritative replacement. Already committed catalog contents are not
removed on evidence of an outage. Diagnostics use the existing logger with
provider/source context and safe error information.

#### Scenario: Failed ordinary poll preserves its previous set

- **GIVEN** a provider previously submitted 50 entities
- **WHEN** its next full fetch fails
- **THEN** it logs/reports the unsuccessful attempt
- **AND** it submits no destructive full replacement for that attempt

#### Scenario: Recovery on a later scheduled poll

- **GIVEN** a prior scheduled attempt failed to read the source
- **WHEN** Backstage invokes a later poll and the source responds successfully
- **THEN** the provider processes that response normally
- **AND** only the successful observation can establish absence-based removals

### Requirement: Partial page handling

The provider SHALL treat an unfinished collection read as incomplete, preserving
normal platform handling of pages already submitted. It MUST NOT turn a
truncated response, unread remaining pages, or a rejected pagination request
into a successful end-of-scan result. Valid short final pages follow the source
contract rather than an assumed page-size threshold.

#### Scenario: Page failure leaves the scan incomplete

- **GIVEN** native pages 1 through 3 were emitted successfully
- **WHEN** fetching page 4 fails
- **THEN** the adapter reports the failure without returning `done: true`
- **AND** it makes no provider-managed retry of that failed request

#### Scenario: Short valid final page can complete

- **GIVEN** the source contract identifies a short page as its valid final page
- **WHEN** that page is received after the required preceding pages
- **THEN** its smaller size does not make the collection incomplete

### Requirement: Empty-result handling

The provider SHALL accept a valid complete empty collection as an enumeration
outcome. Normal reconciliation may remove all previous assets, subject only to
optional existing platform policy selected by the adoption/deployment profile.
Configured passive Locations remain present. An unreadable collection payload
or an HTTP error is not that outcome.

#### Scenario: Successful empty collection permits normal removal

- **GIVEN** a source previously had three assets and remains configured
- **WHEN** its valid complete enumeration now contains zero assets
- **AND** the ownership scope is otherwise complete and no optional platform guard blocks removal
- **THEN** normal reconciliation removes the three assets
- **AND** the configured passive Location remains

### Requirement: Platform-owned polling and backoff

The provider SHALL return control and report an unsuccessful attempt to
Backstage. Waiting for the next Backstage-scheduled poll/native invocation is
the norm. Backstage owns scheduling, native backoff, and the next execution.
The shared SDK and source adapters MUST NOT add retry loops, sleeps, timers,
retry budgets, jitter, queued immediate retries, or a second scheduler.

An HTTP 429/5xx response is an unsuccessful collection attempt, not an empty
page. Source-specific timing constraints and existing platform/client settings
are adoption concerns; this contract does not introduce a generic Retry-After
implementation. Cursor recovery follows the existing supported path on a later
scheduled invocation, not an immediate provider-managed second fetch.

#### Scenario: Failed request is not retried within an invocation

- **GIVEN** a scheduled provider invocation receives HTTP 503 from its source request
- **WHEN** it handles the failure
- **THEN** it reports the failed attempt and returns control to Backstage
- **AND** it makes no second attempt at that failed request or provider-managed delay in that invocation

#### Scenario: Rate limit is reported without a local retry

- **GIVEN** the source request returns HTTP 429 with Retry-After information
- **WHEN** the adapter handles that response
- **THEN** it reports the unsuccessful attempt through the existing platform path
- **AND** it neither emits a successful empty result nor starts a local retry timer

#### Scenario: Only the platform starts the later attempt

- **GIVEN** a provider invocation ended unsuccessfully
- **WHEN** no later Backstage-scheduled invocation has occurred
- **THEN** the provider has not started another source attempt

## Withdrawn drafting history

The struck-through items below are canceled history, excluded from active
requirements, implementation tasks, and later canonical-spec promotion.

### ~~Requirement: Stale-state detection and reporting framework~~ REMOVED FROM SHARED MINIMUM

~~Every provider must track observation revisions and skip stale/equal snapshots
through shared SDK state.~~ Source-specific change detection remains governed by
accepted lifecycle/version contracts and concrete adoption profiles.

### ~~Requirement: Provider-managed rate-limit handling and backoff~~ REMOVED FROM SHARED MINIMUM

~~Providers implement Retry-After waits or exponential backoff independently of
native burst pacing.~~ Scheduling/backoff remains Backstage-owned.

### ~~Requirement: Transient error retry policy~~ REMOVED FROM SHARED MINIMUM

~~Each source gets mandatory retry attempts, retry budgets, and jitter before
its attempt is considered failed.~~ Report the failure and normally wait for
the next Backstage-scheduled invocation.
