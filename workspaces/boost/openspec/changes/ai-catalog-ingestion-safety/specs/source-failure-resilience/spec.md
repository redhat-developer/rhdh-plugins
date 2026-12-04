# Source Failure Resilience

Source outages, partial pages, empty results, stale-state detection, rate
limits, retries, and backoff policy. Consumes the
[lifecycle contract](../../../ai-catalog-incremental-ingestion/design.md) and
the [SDK burst pacing](../../../ai-catalog-provider-sdk-contracts/specs/sdk-delta-sync-contracts/spec.md).

Source APIs fail in predictable ways: timeouts, HTTP errors, rate-limit
responses, partial pages, and stale data. This specification defines the
minimum safety behavior for each failure mode, independent of the source type.
Detailed load/SLA/disconnected qualification is a stretch goal beyond this
minimum-safety boundary.

## ADDED Requirements

### Requirement: Source outage preservation

The provider SHALL preserve previously committed entities when their source is
unreachable or returns an HTTP error status (4xx, 5xx).
The outage MUST NOT trigger removal of entities that were successfully
ingested in a prior scan.

The provider SHALL log the source outage with provider name, source Location
reference, HTTP status or transport error, and timestamp. Consecutive outages
for the same source SHOULD be reported with decreasing verbosity (e.g., count
of consecutive failures rather than repeating the full diagnostic on every
cycle).

#### Scenario: Source outage preserves committed entities

- **GIVEN** source A was successfully ingested in the previous scan with 50 entities
- **WHEN** source A returns HTTP 503 on the current scan
- **THEN** the 50 previously committed entities from source A are preserved
- **AND** the outage is logged with the source Location reference and HTTP status

#### Scenario: Intermittent outage does not accumulate removal evidence

- **GIVEN** source A failed on scan N and scan N+1
- **WHEN** source A succeeds on scan N+2 and returns 48 entities
- **THEN** the 2 entities absent from the scan N+2 result are removal candidates (subject to removal-safety guards)
- **AND** the previous two failed scans did not contribute to removal evidence

### Requirement: Partial page handling

The provider SHALL treat a scan with an incomplete page as incomplete.
An incomplete page is a truncated response or a response indicating that more
data is available but cannot be retrieved. Successfully received, valid records
remain eligible for ingestion.

A partial page does not invalidate records already received in earlier pages of
the same scan. The provider SHALL retain the successfully received records and
log the partial-page condition.

A short page is not inherently incomplete. Completion follows the source's
documented pagination contract; a valid short final page can complete a scan.

#### Scenario: Partial final page does not complete the scan

- **GIVEN** a paginated source returns pages 1 through 4 successfully
- **WHEN** page 5 returns a partial response (truncated or transport error mid-page)
- **THEN** records from pages 1 through 4 are retained
- **AND** the scan is not signaled as complete
- **AND** previously committed entities not covered by pages 1 through 4 are preserved

#### Scenario: Pagination cursor error mid-scan

- **GIVEN** a source returns a next-page cursor that the source subsequently rejects
- **WHEN** the provider attempts to fetch the next page using the rejected cursor
- **THEN** the provider logs the cursor rejection and treats the scan as incomplete
- **AND** records already received in earlier pages are retained

### Requirement: Empty-result handling

The provider SHALL treat authoritative empty results as valid enumerations.
An authoritative empty result is a valid HTTP 200 response with zero records
under the source's pagination contract. However, an empty result that would
remove a large number of previously committed entities is subject to the
[removal-safety](../removal-safety/spec.md) large-removal guard.

The provider SHALL distinguish an authoritatively empty result from:

1. A source that returned an error (not an empty result).
2. A source that returned only a subset due to pagination failure (partial, not
   empty).
3. A source that was not queried at all (not enumerated).

#### Scenario: Genuinely empty source passes through removal guard

- **GIVEN** a source that previously had 3 entities now returns HTTP 200 with zero records
- **WHEN** the provider processes this authoritatively empty result
- **THEN** the 3 entities are removal candidates
- **AND** the removal-safety large-removal guard evaluates whether the removal count exceeds the configured threshold

#### Scenario: Error response is not treated as empty

- **GIVEN** a source returns HTTP 200 with an empty error message body instead of a valid empty list
- **WHEN** the provider parses the response
- **THEN** the provider treats this as a parse error, not an authoritatively empty result
- **AND** previously committed entities are preserved

### Requirement: Stale-state detection and reporting

The provider SHALL use documented observation semantics to detect stale or
repeated observations. Only ordered revisions may establish older/newer state;
opaque ETags establish equality, not ordering. Stale or equal observations may
avoid redundant mapping, but MUST NOT cause committed entities to disappear
from a completed scan's marks. Re-emit retained entities through the native
provider path, or withhold completion when the required set is unavailable.

The provider SHALL log stale observations with the source Location reference,
the stale revision, and the last processed revision. Replaying a known equal
observation is a normal no-op only when committed entities remain protected.
An older observation alone is not authoritative current-state evidence.

For sources without observation metadata, the provider relies on mark/sweep or
content comparison to detect changes. The absence of observation metadata does
not violate this requirement.

#### Scenario: Stale snapshot is skipped

- **GIVEN** the provider last processed a snapshot with `observedAt: 2026-12-01T10:00:00Z`
- **WHEN** a new snapshot arrives with `observedAt: 2026-12-01T09:00:00Z`
- **THEN** the provider skips redundant processing
- **AND** the older snapshot does not authorize sweep or overwrite newer committed state

#### Scenario: Equal observation is idempotent

- **GIVEN** the provider last processed a snapshot with revision R
- **WHEN** a new snapshot arrives with the same revision R
- **THEN** the provider skips redundant mapping while preserving the committed entity set in any completed scan's marks
- **AND** the committed entity set is unchanged

### Requirement: Rate-limit handling and backoff

The provider SHALL respect the source's retry-after period on rate-limit
responses (HTTP 429 or equivalent). Rate-limit
backoff is independent of the native module's burst pacing; both constraints
apply concurrently.

The provider MUST NOT retry a rate-limited request immediately. If the
source provides a `Retry-After` header, the provider SHALL wait at least the
indicated duration. If no retry-after guidance is provided, the provider SHALL
use exponential backoff with a minimum delay.

Rate limiting leaves enumeration incomplete until the request succeeds and all
remaining pages are processed. The provider MAY resume the scan after backoff
within the same or a subsequent burst; it MUST NOT convert HTTP 429 into a
successful empty page or signal completion while required data is missing.

#### Scenario: Rate-limited request respects retry-after

- **GIVEN** the source API returns HTTP 429 with `Retry-After: 30`
- **WHEN** the provider processes this response
- **THEN** the provider waits at least 30 seconds before retrying the request
- **AND** no immediate retry is attempted

#### Scenario: Rate limit without retry-after uses backoff

- **GIVEN** the source API returns HTTP 429 without a `Retry-After` header
- **WHEN** the provider processes this response
- **THEN** the provider applies exponential backoff before retrying
- **AND** the backoff delay increases on consecutive rate-limit responses

#### Scenario: Rate-limit backoff coexists with burst pacing

- **GIVEN** a native provider is within its burst time budget
- **WHEN** a source API returns HTTP 429
- **THEN** the provider's rate-limit backoff applies independently of the burst timer
- **AND** the burst may yield to a later scheduled burst if the backoff exceeds the remaining budget

### Requirement: Transient error retry policy

The provider SHALL retry transient errors with bounded attempts and backoff
before treating the source as failed for the current scan. These include HTTP
5xx, connection resets, and DNS resolution failures. The retry budget is bounded:

1. Maximum retry attempts per source per scan (minimum safety: at least 1
   retry when the execution budget permits, configurable upper bound).
2. Backoff between retries (exponential or fixed, with jitter to prevent
   thundering herd).
3. Total retry duration bounded by the burst time budget or scan timeout.

After exhausting retries, the source is marked as failed for the current scan.
Previously committed entities from that source are preserved per the
source-outage requirement.

If the execution deadline or cancellation prevents a retry, the scan remains
incomplete and retry is deferred to a later platform-scheduled execution.
Backoff does not extend the scheduler's ownership lease.

#### Scenario: Transient error is retried

- **GIVEN** a source returns HTTP 502 on the first attempt
- **WHEN** the provider retries after backoff
- **AND** the second attempt succeeds
- **THEN** the scan continues from the successful response
- **AND** no entities are lost due to the transient error

#### Scenario: Retries exhausted marks source as failed

- **GIVEN** a source returns HTTP 500 on all retry attempts
- **WHEN** the provider exhausts its retry budget
- **THEN** the source is marked as failed for the current scan
- **AND** previously committed entities from this source are preserved
- **AND** the failure is logged with the retry count and final error
